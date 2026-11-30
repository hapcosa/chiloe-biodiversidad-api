#ifndef POSTGRES_CUENTA_REPOSITORY_HPP
#define POSTGRES_CUENTA_REPOSITORY_HPP

#include <memory>

#include "../utils/database.hpp"
#include "cuenta_repository.hpp"

class PostgresCuentaRepository : public ICuentaRepository {
private:
    std::shared_ptr<Database> database;

public:
    explicit PostgresCuentaRepository(std::shared_ptr<Database> database);

    PurgaUsuarioBd purgarUsuario(
        int usuarioId,
        const std::function<void(const std::vector<std::string>&)>&
            antesDeConfirmar) override;
};

#endif  // POSTGRES_CUENTA_REPOSITORY_HPP
