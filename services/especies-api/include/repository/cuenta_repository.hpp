#ifndef CUENTA_REPOSITORY_HPP
#define CUENTA_REPOSITORY_HPP

#include <functional>
#include <string>
#include <vector>

struct PurgaUsuarioBd {
    int avistamientosBorrados = 0;
    int avistamientosAnonimizados = 0;
};

class ICuentaRepository {
public:
    virtual ~ICuentaRepository() = default;

    // Borra en una sola transacción lo que la persona nunca ofreció a la
    // comunidad y desliga de ella lo que sí. Antes de confirmar llama a
    // `antesDeConfirmar` con las keys de las fotos de los avistamientos
    // borrados: si lanza, la transacción se revierte y no queda nada a medias
    // que no pueda completar un reintento.
    virtual PurgaUsuarioBd purgarUsuario(
        int usuarioId,
        const std::function<void(const std::vector<std::string>&)>&
            antesDeConfirmar) = 0;
};

#endif  // CUENTA_REPOSITORY_HPP
