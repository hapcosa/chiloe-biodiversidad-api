#include "../../include/repository/postgres_cuenta_repository.hpp"

#include <iostream>
#include <utility>

#include <pqxx/pqxx>

PostgresCuentaRepository::PostgresCuentaRepository(
    std::shared_ptr<Database> database)
    : database(std::move(database)) {}

PurgaUsuarioBd PostgresCuentaRepository::purgarUsuario(
    int usuarioId,
    const std::function<void(const std::vector<std::string>&)>&
        antesDeConfirmar) {
    try {
        auto conn = database->createConnection();
        pqxx::work txn(*conn);
        PurgaUsuarioBd purga;

        // Se conserva solo lo que la comunidad puede ver o está revisando:
        // público y no rechazado. Un rechazado solo lo veía su autor. Las
        // identificaciones ajenas sobre lo borrado caen por el ON DELETE
        // CASCADE de avistamiento_identificaciones.
        const auto borrados = txn.exec_params(
            "DELETE FROM avistamientos"
            " WHERE creado_por = $1"
            "   AND (visibilidad = 'privado' OR estado = 'rechazado')"
            " RETURNING foto_key",
            usuarioId);
        std::vector<std::string> fotoKeys;
        fotoKeys.reserve(borrados.size());
        for (const auto& row : borrados) {
            fotoKeys.push_back(row["foto_key"].as<std::string>());
        }
        purga.avistamientosBorrados = static_cast<int>(borrados.size());

        // NULL y no el id: el recálculo de insignias cuenta por creado_por y
        // le volvería a otorgar insignias a una cuenta que ya no existe.
        const auto anonimizados = txn.exec_params(
            "UPDATE avistamientos SET creado_por = NULL, updated_at = NOW()"
            " WHERE creado_por = $1",
            usuarioId);
        purga.avistamientosAnonimizados =
            static_cast<int>(anonimizados.affected_rows());

        txn.exec_params("DELETE FROM postulaciones_curador WHERE usuario_id = $1",
                        usuarioId);
        txn.exec_params("DELETE FROM moderador_categorias WHERE usuario_id = $1",
                        usuarioId);
        txn.exec_params("DELETE FROM usuario_insignias WHERE usuario_id = $1",
                        usuarioId);

        antesDeConfirmar(fotoKeys);
        txn.commit();
        return purga;
    } catch (const std::exception& error) {
        std::cerr << "Error al purgar datos del usuario " << usuarioId << ": "
                  << error.what() << std::endl;
        throw;
    }
}
