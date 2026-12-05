#ifndef AVISTAMIENTO_SERVICE_HPP
#define AVISTAMIENTO_SERVICE_HPP

#include <memory>
#include <optional>

#include "../repository/avistamiento_repository.hpp"
#include "nombres_publicos_client.hpp"
#include "upload_presign_service.hpp"

class AvistamientoService {
private:
    std::shared_ptr<IAvistamientoRepository> repository;
    std::shared_ptr<UploadPresignService> storageService;
    std::shared_ptr<INombresPublicos> nombresPublicos;

    void validateAvistamiento(const Avistamiento& avistamiento) const;
    void resolverFotoUrl(Avistamiento& avistamiento) const;

public:
    // Sin `nombresPublicos`, `autor_nombre` sale siempre null.
    AvistamientoService(std::shared_ptr<IAvistamientoRepository> repository,
                        std::shared_ptr<UploadPresignService> storageService,
                        std::shared_ptr<INombresPublicos> nombresPublicos = nullptr);

    Avistamiento createAvistamiento(const Avistamiento& avistamiento);
    AvistamientoSearchResult searchAvistamientos(const AvistamientoFilters& filters);
    std::optional<Avistamiento> getAvistamientoById(int id);
    Avistamiento moderateAvistamiento(int id, const ModeracionAvistamiento& moderacion);
    std::optional<Avistamiento> compartirAvistamiento(int id, int usuarioId,
                                                      const LicenciaEncuentro& licencia);
    std::optional<Avistamiento> actualizarLicencia(int id, int usuarioId,
                                                   const LicenciaEncuentro& licencia);
    std::vector<CeldaMapa> mapaAvistamientos(const MapaFilters& filters);
};

#endif // AVISTAMIENTO_SERVICE_HPP

