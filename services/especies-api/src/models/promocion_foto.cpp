#include "../../include/models/promocion_foto.hpp"

namespace {

bool licenciaParaCatalogo(LicenciaFoto licencia) {
    return licencia == LicenciaFoto::Cc0 || licencia == LicenciaFoto::CcBy ||
           licencia == LicenciaFoto::CcBySa;
}

bool tieneNombre(const Avistamiento& encuentro) {
    const auto& nombre = encuentro.getAutorNombre();
    return nombre && nombre->find_first_not_of(" \t\n") != std::string::npos;
}

} // namespace

std::optional<std::string> motivoNoPromovible(const Avistamiento& encuentro, int especieId) {
    if (encuentro.getEstado() != AvistamientoEstado::Aprobado ||
        encuentro.getVisibilidad() != AvistamientoVisibilidad::Publico) {
        return "el encuentro no está aprobado y compartido";
    }
    if (encuentro.getEspecieId() != especieId) {
        return "el encuentro no está identificado como esta especie";
    }
    if (encuentro.getFotoKey().empty()) {
        return "el encuentro no tiene foto";
    }
    const auto& licencia = encuentro.getFotoLicencia();
    if (!licencia || !licenciaParaCatalogo(*licencia)) {
        return "la licencia de la foto no permite usarla en el catálogo "
               "(se necesita CC0, CC BY o CC BY-SA)";
    }
    if (*licencia != LicenciaFoto::Cc0 && !tieneNombre(encuentro)) {
        return "su licencia obliga a citar al autor y su perfil no es público";
    }
    return std::nullopt;
}

std::string keyDePromocion(const Avistamiento& encuentro) {
    const auto& origen = encuentro.getFotoKey();
    const auto barra = origen.find_last_of('/');
    const std::string archivo = barra == std::string::npos ? origen : origen.substr(barra + 1);
    return "especies/encuentros/" + std::to_string(encuentro.getId()) + "-" + archivo;
}

nlohmann::json creditoDePromocion(const Avistamiento& encuentro) {
    nlohmann::json credito = {
        {"licencia", licenciaFotoToString(*encuentro.getFotoLicencia())},
        {"fuente", "Encuentro en Chiloé Silvestre"},
        {"avistamiento_id", encuentro.getId()},
    };
    // CC0 sin perfil público: no se cita a nadie, y no se inventa un nombre.
    credito["autor"] = tieneNombre(encuentro) ? nlohmann::json(*encuentro.getAutorNombre())
                                              : nlohmann::json("Persona de la comunidad");
    return credito;
}
