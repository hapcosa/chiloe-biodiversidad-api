// ===== especie_service.hpp =====
#ifndef ESPECIE_SERVICE_HPP
#define ESPECIE_SERVICE_HPP

#include <vector>
#include <optional>
#include <memory>
#include <stdexcept>
#include "../models/avistamiento.hpp"
#include "../models/especie.hpp"
#include "../repository/especie_filters.hpp"
#include "../repository/especie_repository.hpp"
#include "../utils/atributos_schema_validator.hpp"
#include "upload_presign_service.hpp"

struct FotoKeysUpdate {
    bool updateFotoPortadaKey = false;
    std::optional<std::string> fotoPortadaKey;
    bool updateFotosKeys = false;
    std::vector<std::string> fotosKeys;
};

// La foto del encuentro no cumple las reglas de promoción (ADR #37): 422.
class PromocionRechazada : public std::runtime_error {
public:
    explicit PromocionRechazada(const std::string& motivo) : std::runtime_error(motivo) {}
};

// Esa foto ya está en la ficha: 409.
class FotoYaEnLaFicha : public std::runtime_error {
public:
    FotoYaEnLaFicha() : std::runtime_error("la foto de este encuentro ya está en la ficha") {}
};

class EspecieService {
private:
    std::shared_ptr<IEspecieRepository> repository;
    std::shared_ptr<AtributosSchemaValidator> schemaValidator;
    std::shared_ptr<UploadPresignService> storageService;

    // Validación básica (longitudes, requeridos) + atributos por reino.
    void validateEspecie(const Especie& especie);
    void validateFotoKeyExists(const std::string& key) const;

    // La BD guarda solo keys de object storage; `imagenes_urls` se resuelve al
    // responder, nunca se persiste.
    void resolverImagenesUrls(Especie& especie) const;

public:
    EspecieService(std::shared_ptr<IEspecieRepository> repo,
                   std::shared_ptr<AtributosSchemaValidator> validator,
                   std::shared_ptr<UploadPresignService> storageService);

    // Búsqueda unificada con filtros + paginación.
    EspecieSearchResult searchEspecies(const EspecieFilters& filters);

    std::optional<Especie> getEspecieById(int id);
    std::optional<Especie> searchByNombreCientifico(const std::string& nombre);

    // Métodos CRUD
    Especie createEspecie(const Especie& especie);
    Especie updateEspecie(const Especie& especie);
    Especie updateFotoKeys(int id, const FotoKeysUpdate& update);

    // Copia la foto de un encuentro al bucket del catálogo y la suma a la
    // ficha con su crédito (ADR #37). `encuentro` debe traer `autor_nombre`
    // ya resuelto. Lanza PromocionRechazada, FotoYaEnLaFicha o
    // std::runtime_error("Especie no encontrada").
    Especie promoverFotoDeEncuentro(int especieId, const Avistamiento& encuentro);

    // Transiciones editoriales. Lanzan std::runtime_error si la especie no
    // existe y std::invalid_argument si ya está en ese estado (la operación
    // no es un no-op silencioso: el cliente pidió algo que no aplica).
    Especie publicarEspecie(int id, int publicadoPor);
    Especie despublicarEspecie(int id);

    bool deleteEspecie(int id);

    // Métodos para manejo de imágenes
    std::string addImagenToEspecie(int especie_id, const std::string& image_data,bool es_principal);
    bool removeImagenFromEspecie(int especie_id, const std::string& image_url);
    bool setImagenPrincipal(int especie_id, const std::string& image_url);
    std::vector<std::string> getImagenesByEspecieId(int especie_id);
    std::string subirImagen(int especie_id, const std::vector<uint8_t>& imagen_data, bool es_principal);
};

#endif // ESPECIE_SERVICE_HPP
