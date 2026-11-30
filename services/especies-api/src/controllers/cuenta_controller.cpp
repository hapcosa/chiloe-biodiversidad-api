#include "../../include/controllers/cuenta_controller.hpp"

#include <nlohmann/json.hpp>

#include <optional>
#include <stdexcept>
#include <string>
#include <utility>

using json = nlohmann::json;

namespace {

void sendJson(Pistache::Http::ResponseWriter& response,
              Pistache::Http::Code code,
              const json& payload) {
    response.headers().add<Pistache::Http::Header::ContentType>(
        MIME(Application, Json));
    response.send(code, payload.dump());
}

}  // namespace

CuentaController::CuentaController(std::shared_ptr<CuentaService> service)
    : service(std::move(service)) {}

void CuentaController::purgarUsuario(const Pistache::Rest::Request& request,
                                     Pistache::Http::ResponseWriter response) {
    try {
        int usuarioId = 0;
        try {
            usuarioId = std::stoi(request.param(":id").as<std::string>());
        } catch (const std::exception&) {
            throw std::invalid_argument("'id' de usuario inválido");
        }

        std::optional<std::string> avatarUrl;
        if (!request.body().empty()) {
            const auto payload = json::parse(request.body());
            if (payload.contains("avatar_url") && payload["avatar_url"].is_string()) {
                avatarUrl = payload["avatar_url"].get<std::string>();
            }
        }

        const PurgaUsuario purga = service->purgarUsuario(usuarioId, avatarUrl);
        sendJson(response, Pistache::Http::Code::Ok,
                 {{"success", true},
                  {"avistamientos_borrados", purga.avistamientosBorrados},
                  {"avistamientos_anonimizados", purga.avistamientosAnonimizados},
                  {"fotos_borradas", purga.fotosBorradas},
                  {"avatar_borrado", purga.avatarBorrado}});
    } catch (const json::parse_error& error) {
        sendJson(response, Pistache::Http::Code::Bad_Request,
                 {{"success", false},
                  {"error", "JSON inválido: " + std::string(error.what())}});
    } catch (const std::invalid_argument& error) {
        sendJson(response, Pistache::Http::Code::Bad_Request,
                 {{"success", false}, {"error", error.what()}});
    } catch (const std::exception& error) {
        sendJson(response, Pistache::Http::Code::Service_Unavailable,
                 {{"success", false}, {"error", error.what()}});
    }
}
