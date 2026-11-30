#ifndef CUENTA_SERVICE_HPP
#define CUENTA_SERVICE_HPP

#include <functional>
#include <memory>
#include <optional>
#include <string>

#include "../repository/cuenta_repository.hpp"

struct PurgaUsuario {
    int avistamientosBorrados = 0;
    int avistamientosAnonimizados = 0;
    int fotosBorradas = 0;
    bool avatarBorrado = false;
};

// La key de un avatar subido a nuestro bucket de perfiles, a partir de la URL
// pública que guarda el auth-service. std::nullopt si la URL es de otro origen
// (la foto de Google) o no tiene forma de key nuestra: esos no se tocan.
std::optional<std::string> keyDeAvatar(const std::string& avatarUrl,
                                       const std::string& prefijoPublico);

// Borrado de los datos de una persona que pidió eliminar su cuenta (ADR #31).
// Lo invoca el auth-service antes de borrar la cuenta en su propia base.
class CuentaService {
public:
    using BorrarObjeto =
        std::function<void(const std::string& bucket, const std::string& key)>;

    CuentaService(std::shared_ptr<ICuentaRepository> repository,
                  BorrarObjeto borrarObjeto,
                  std::string avistamientosBucket,
                  std::string perfilesBucket,
                  std::string prefijoPublicoPerfiles);

    PurgaUsuario purgarUsuario(int usuarioId,
                               const std::optional<std::string>& avatarUrl);

private:
    std::shared_ptr<ICuentaRepository> repository;
    BorrarObjeto borrarObjeto;
    std::string avistamientosBucket;
    std::string perfilesBucket;
    std::string prefijoPublicoPerfiles;
};

#endif  // CUENTA_SERVICE_HPP
