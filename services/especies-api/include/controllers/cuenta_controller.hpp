#ifndef CUENTA_CONTROLLER_HPP
#define CUENTA_CONTROLLER_HPP

#include <memory>

#include <pistache/http.h>
#include <pistache/router.h>

#include "../services/cuenta_service.hpp"

class CuentaController {
private:
    std::shared_ptr<CuentaService> service;

public:
    explicit CuentaController(std::shared_ptr<CuentaService> service);

    void purgarUsuario(const Pistache::Rest::Request& request,
                       Pistache::Http::ResponseWriter response);

    static void setupRoutes(Pistache::Rest::Router& router,
                            std::shared_ptr<CuentaController> controller) {
        using namespace Pistache::Rest;

        // Ruta interna: el gateway solo enruta los prefijos que declara, y
        // /internal no es uno de ellos. La llama el auth-service por la red
        // de Docker al borrar una cuenta.
        Routes::Delete(router, "/internal/usuarios/:id/datos",
                       Routes::bind(&CuentaController::purgarUsuario, controller));
    }
};

#endif  // CUENTA_CONTROLLER_HPP
