#include "../../include/services/especie_service.hpp"
#include "../../include/models/promocion_foto.hpp"
#include <algorithm>
#include <stdexcept>
#include <filesystem>
#include <fstream>
#include <chrono>
#include <set>
#include <utility>

// Constructor
EspecieService::EspecieService(std::shared_ptr<IEspecieRepository> repo,
                                std::shared_ptr<AtributosSchemaValidator> validator,
                                std::shared_ptr<UploadPresignService> storageService)
        : repository(std::move(repo)),
          schemaValidator(std::move(validator)),
          storageService(std::move(storageService)) {}

// Validación: invariantes locales + atributos_especificos por reino.
void EspecieService::validateEspecie(const Especie& especie) {
    if (especie.getNombreCientifico().empty()) {
        throw std::invalid_argument("El nombre científico no puede estar vacío");
    }
    if (especie.getGeneroId() <= 0) {
        throw std::invalid_argument("'genero_id' debe ser > 0");
    }
    // Validación de atributos por reino contra JSON Schema. Lanza
    // std::invalid_argument con un mensaje detallado si no cumple.
    schemaValidator->validate(especie.getReino(),
                              especie.getAtributosEspecificos());
}

void EspecieService::validateFotoKeyExists(const std::string& key) const {
    const std::string& bucket = storageService->getConfig().especiesBucket;
    if (!storageService->objectExists(bucket, key)) {
        throw std::invalid_argument(
            "La key de foto no existe en object storage: " + key);
    }
}

// La BD solo guarda keys; el cliente necesita URLs. `especies-fotos` es un
// bucket de lectura pública, así que basta componer la URL: firmarla daría una
// distinta en cada respuesta, incacheable, y el catálogo devuelve decenas de
// fotos por página.
//
// La portada va primera —la app usa imagenes_urls[0] como imagen principal— y
// no se repite si además está en fotos_keys. Una key ilegible se salta en vez
// de tumbar la respuesta: mejor una foto menos que un 500.
void EspecieService::resolverImagenesUrls(Especie& especie) const {
    if (!storageService) {
        return;
    }
    const std::string& bucket = storageService->getConfig().especiesBucket;

    std::vector<std::string> keys;
    if (especie.getFotoPortadaKey() && !especie.getFotoPortadaKey()->empty()) {
        keys.push_back(*especie.getFotoPortadaKey());
    }
    for (const auto& item : especie.getFotosKeys()) {
        if (!item.is_string()) {
            continue;
        }
        auto key = item.get<std::string>();
        if (!key.empty() &&
            std::find(keys.begin(), keys.end(), key) == keys.end()) {
            keys.push_back(std::move(key));
        }
    }

    std::vector<std::string> urls;
    urls.reserve(keys.size());
    for (const auto& key : keys) {
        try {
            urls.push_back(storageService->createPublicUrl(bucket, key));
        } catch (const std::exception&) {
            continue;
        }
    }
    especie.setImagenesUrls(urls);
}

// Métodos de consulta
EspecieSearchResult EspecieService::searchEspecies(const EspecieFilters& filters) {
    auto result = repository->find(filters);
    for (auto& especie : result.data) {
        resolverImagenesUrls(especie);
    }
    return result;
}

std::optional<Especie> EspecieService::getEspecieById(int id) {
    if (id <= 0) {
        throw std::invalid_argument("ID debe ser mayor que 0");
    }
    auto especie = repository->findById(id);
    if (especie) {
        resolverImagenesUrls(*especie);
    }
    return especie;
}

std::optional<Especie> EspecieService::searchByNombreCientifico(const std::string& nombre) {
    if (nombre.empty()) {
        throw std::invalid_argument("El nombre científico no puede estar vacío");
    }
    auto especie = repository->getByNombreCientifico(nombre);
    if (especie) {
        resolverImagenesUrls(*especie);
    }
    return especie;
}

Especie EspecieService::createEspecie(const Especie& especie) {
    validateEspecie(especie);

    // Verificar que no exista una especie con el mismo nombre científico
    if (repository->getByNombreCientifico(especie.getNombreCientifico())) {
        throw std::runtime_error("Ya existe una especie con ese nombre científico");
    }

    auto creada = repository->create(especie);
    resolverImagenesUrls(creada);
    return creada;
}

Especie EspecieService::updateEspecie(const Especie& especie) {
    if (especie.getId() <= 0) {
        throw std::invalid_argument("ID debe ser mayor que 0");
    }

    if (!repository->findById(especie.getId())) {
        throw std::runtime_error("Especie no encontrada");
    }

    validateEspecie(especie);

    // Verificar que no exista otra especie con el mismo nombre científico
    auto existing = repository->getByNombreCientifico(especie.getNombreCientifico());
    if (existing && existing->getId() != especie.getId()) {
        throw std::runtime_error("Ya existe otra especie con ese nombre científico");
    }

    auto actualizada = repository->update(especie);
    resolverImagenesUrls(actualizada);
    return actualizada;
}

Especie EspecieService::updateFotoKeys(int id, const FotoKeysUpdate& update) {
    if (id <= 0) {
        throw std::invalid_argument("ID debe ser mayor que 0");
    }
    if (!update.updateFotoPortadaKey && !update.updateFotosKeys) {
        throw std::invalid_argument("No hay campos de fotos para actualizar");
    }

    auto existing = repository->findById(id);
    if (!existing) {
        throw std::runtime_error("Especie no encontrada");
    }

    Especie updated = *existing;
    if (update.updateFotoPortadaKey) {
        if (update.fotoPortadaKey) {
            validateFotoKeyExists(*update.fotoPortadaKey);
        }
        updated.setFotoPortadaKey(update.fotoPortadaKey);
    }

    if (update.updateFotosKeys) {
        std::set<std::string> uniqueKeys;
        for (const auto& key : update.fotosKeys) {
            if (!uniqueKeys.insert(key).second) {
                throw std::invalid_argument("fotos_keys contiene keys duplicadas");
            }
            validateFotoKeyExists(key);
        }
        updated.setFotosKeys(update.fotosKeys);
    }

    validateEspecie(updated);
    auto guardada = repository->update(updated);
    resolverImagenesUrls(guardada);
    return guardada;
}

Especie EspecieService::promoverFotoDeEncuentro(int especieId, const Avistamiento& encuentro) {
    if (const auto motivo = motivoNoPromovible(encuentro, especieId)) {
        throw PromocionRechazada(*motivo);
    }
    const auto existing = repository->findById(especieId);
    if (!existing) {
        throw std::runtime_error("Especie no encontrada");
    }
    const std::string key = keyDePromocion(encuentro);
    for (const auto& actual : existing->getFotosKeys()) {
        if (actual.is_string() && actual.get<std::string>() == key) {
            throw FotoYaEnLaFicha();
        }
    }
    if (!storageService) {
        throw std::runtime_error("storage service no configurado");
    }

    // Primero el storage y después la BD: si la copia falla no queda una key
    // sin objeto en la ficha. Si falla la BD queda un objeto huérfano, que el
    // reintento sobrescribe (la key es determinista).
    const auto& config = storageService->getConfig();
    storageService->copyObject(config.avistamientosBucket, encuentro.getFotoKey(),
                               config.especiesBucket, key);
    if (!repository->agregarFotoConCredito(especieId, key, creditoDePromocion(encuentro))) {
        throw std::runtime_error("Especie no encontrada");
    }

    auto guardada = repository->findById(especieId);
    if (!guardada) {
        throw std::runtime_error("Especie no encontrada");
    }
    resolverImagenesUrls(*guardada);
    return *guardada;
}

Especie EspecieService::publicarEspecie(int id, int publicadoPor) {
    if (id <= 0) {
        throw std::invalid_argument("ID debe ser mayor que 0");
    }

    auto existing = repository->findById(id);
    if (!existing) {
        throw std::runtime_error("Especie no encontrada");
    }
    if (!existing->esBorrador()) {
        throw std::invalid_argument("La especie ya está publicada");
    }

    // Publicar es hacer pública la ficha: si sus atributos por reino no
    // cumplen el schema, este es el último punto donde se puede parar.
    validateEspecie(*existing);

    auto publicada = repository->setEstado(id, EspecieEstado::Publicada, publicadoPor);
    resolverImagenesUrls(publicada);
    return publicada;
}

Especie EspecieService::despublicarEspecie(int id) {
    if (id <= 0) {
        throw std::invalid_argument("ID debe ser mayor que 0");
    }

    auto existing = repository->findById(id);
    if (!existing) {
        throw std::runtime_error("Especie no encontrada");
    }
    if (existing->esBorrador()) {
        throw std::invalid_argument("La especie ya es un borrador");
    }

    auto borrador = repository->setEstado(id, EspecieEstado::Borrador, std::nullopt);
    resolverImagenesUrls(borrador);
    return borrador;
}

bool EspecieService::deleteEspecie(int id) {
    if (id <= 0) {
        throw std::invalid_argument("ID debe ser mayor que 0");
    }

    if (!repository->findById(id)) {
        throw std::runtime_error("Especie no encontrada");
    }

    return repository->remove(id);
}

// Métodos para imágenes
std::string EspecieService::addImagenToEspecie(int especie_id, const std::string& image_data, bool es_principal) {
    if (especie_id <= 0) {
        throw std::invalid_argument("ID de especie debe ser mayor que 0");
    }

    if (image_data.empty()) {
        throw std::invalid_argument("Los datos de la imagen no pueden estar vacíos");
    }

    // 1. Verificar que la especie existe
    if (!repository->findById(especie_id)) {
        throw std::runtime_error("Especie no encontrada");
    }

    // 2. Crear directorio si no existe
    std::string dir_path = "./static/images/especies/";
    if (!std::filesystem::exists(dir_path)) {
        std::filesystem::create_directories(dir_path);
    }

    // 3. Generar nombre único y guardar imagen
    auto now = std::chrono::system_clock::now();
    auto timestamp = std::chrono::duration_cast<std::chrono::milliseconds>(now.time_since_epoch()).count();
    std::string filename = "especie_" + std::to_string(especie_id) + "_" + std::to_string(timestamp) + ".jpg";
    std::string image_path = dir_path + filename;

    try {
        std::ofstream file(image_path, std::ios::binary);
        if (!file.is_open()) {
            throw std::runtime_error("No se pudo crear el archivo de imagen");
        }
        file.write(image_data.data(), image_data.size());
        file.close();

        // 4. Guardar referencia en la base de datos
        std::string public_url = "/api/images/especies/" + filename;
        if (!repository->agregarImagen(especie_id, public_url,false)) {
            std::filesystem::remove(image_path); // Revertir si falla la BD
            throw std::runtime_error("Error al guardar imagen en la base de datos");
        }

        return public_url;
    } catch (const std::exception& e) {
        std::filesystem::remove(image_path); // Limpiar en caso de error
        throw;
    }
}

bool EspecieService::removeImagenFromEspecie(int especie_id, const std::string& image_url) {
    if (especie_id <= 0) {
        throw std::invalid_argument("ID de especie debe ser mayor que 0");
    }

    if (image_url.empty()) {
        throw std::invalid_argument("URL de imagen no puede estar vacía");
    }

    // 1. Extraer el nombre del archivo de la URL
    std::string filename = image_url.substr(image_url.find_last_of('/') + 1);
    std::string filepath = "./static/images/especie/" + filename; // RUTA CORREGIDA

    // 2. Eliminar de la base de datos primero
    if (repository->eliminarImagen(especie_id, image_url)) {
        // 3. Si éxito en BD, eliminar el archivo
        std::filesystem::remove(filepath);
        return true;
    }
    return false;
}

bool EspecieService::setImagenPrincipal(int especie_id, const std::string& image_url) {
    if (especie_id <= 0) {
        throw std::invalid_argument("ID de especie debe ser mayor que 0");
    }

    if (image_url.empty()) {
        throw std::invalid_argument("URL de imagen no puede estar vacía");
    }

    // Verificar que la especie existe
    if (!repository->findById(especie_id)) {
        throw std::runtime_error("Especie no encontrada");
    }

    return repository->setImagenPrincipal(especie_id, image_url);
}

std::vector<std::string> EspecieService::getImagenesByEspecieId(int especie_id) {
    if (especie_id <= 0) {
        throw std::invalid_argument("ID de especie debe ser mayor que 0");
    }

    return repository->getImagenes(especie_id);
}

// Implementación del método que faltaba en el header
std::string EspecieService::subirImagen(int especie_id, const std::vector<uint8_t>& imagen_data,bool es_principal) {
    if (imagen_data.empty()) {
        throw std::invalid_argument("Los datos de la imagen no pueden estar vacíos");
    }

    // Convertir vector<uint8_t> a string para usar con addImagenToEspecie
    std::string image_data(imagen_data.begin(), imagen_data.end());
    return addImagenToEspecie(especie_id, image_data,es_principal);
}
