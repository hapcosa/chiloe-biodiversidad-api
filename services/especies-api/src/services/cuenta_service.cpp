#include "../../include/services/cuenta_service.hpp"

#include <stdexcept>
#include <utility>
#include <vector>

std::optional<std::string> keyDeAvatar(const std::string& avatarUrl,
                                       const std::string& prefijoPublico) {
    if (prefijoPublico.empty() || avatarUrl.size() <= prefijoPublico.size() ||
        avatarUrl.compare(0, prefijoPublico.size(), prefijoPublico) != 0) {
        return std::nullopt;
    }

    const std::string key = avatarUrl.substr(prefijoPublico.size());
    // Solo keys que este servicio pudo haber emitido al firmar la subida: así
    // una URL manipulada en el perfil no puede apuntar a otro objeto.
    if (key.rfind("perfiles/", 0) != 0 || key.size() > 500 ||
        key.find("..") != std::string::npos ||
        key.find_first_of("?#\\%") != std::string::npos) {
        return std::nullopt;
    }
    return key;
}

CuentaService::CuentaService(std::shared_ptr<ICuentaRepository> repository,
                             BorrarObjeto borrarObjeto,
                             std::string avistamientosBucket,
                             std::string perfilesBucket,
                             std::string prefijoPublicoPerfiles)
    : repository(std::move(repository)),
      borrarObjeto(std::move(borrarObjeto)),
      avistamientosBucket(std::move(avistamientosBucket)),
      perfilesBucket(std::move(perfilesBucket)),
      prefijoPublicoPerfiles(std::move(prefijoPublicoPerfiles)) {}

PurgaUsuario CuentaService::purgarUsuario(
    int usuarioId, const std::optional<std::string>& avatarUrl) {
    if (usuarioId <= 0) {
        throw std::invalid_argument("'id' de usuario inválido");
    }

    PurgaUsuario resultado;
    // Las fotos se borran dentro de la transacción: si el storage falla, la
    // base no confirma y un reintento vuelve a encontrar las mismas keys.
    const PurgaUsuarioBd bd = repository->purgarUsuario(
        usuarioId, [&](const std::vector<std::string>& fotoKeys) {
            for (const auto& key : fotoKeys) {
                borrarObjeto(avistamientosBucket, key);
            }
            resultado.fotosBorradas = static_cast<int>(fotoKeys.size());
        });
    resultado.avistamientosBorrados = bd.avistamientosBorrados;
    resultado.avistamientosAnonimizados = bd.avistamientosAnonimizados;

    if (avatarUrl) {
        if (const auto key = keyDeAvatar(*avatarUrl, prefijoPublicoPerfiles)) {
            borrarObjeto(perfilesBucket, *key);
            resultado.avatarBorrado = true;
        }
    }
    return resultado;
}
