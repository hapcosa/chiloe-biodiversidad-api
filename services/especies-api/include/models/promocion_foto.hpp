#ifndef PROMOCION_FOTO_HPP
#define PROMOCION_FOTO_HPP

#include <nlohmann/json.hpp>
#include <optional>
#include <string>

#include "avistamiento.hpp"

// Reglas para que curaduría use la foto de un encuentro en una ficha del
// catálogo (ADR #37). Son funciones libres para probarlas sin BD ni storage.

// Por qué no se puede promover, o std::nullopt si se puede. Exige:
//   - un encuentro aprobado y público, identificado como esta especie;
//   - licencia CC0, CC BY o CC BY-SA (las mismas del catálogo, ADR #28);
//   - salvo con CC0, un nombre que citar: CC BY y CC BY-SA obligan a nombrar
//     al autor, y sin perfil público no hay nombre (ADR #36).
std::optional<std::string> motivoNoPromovible(const Avistamiento& encuentro, int especieId);

// Key en `especies-fotos`. Determinista: promover dos veces la misma foto da la
// misma key, y así se detecta (y el reintento sobrescribe en vez de duplicar).
std::string keyDePromocion(const Avistamiento& encuentro);

// Entrada de `fotos_creditos`, con la misma forma que las de la carga de fotos
// abiertas, más el encuentro de origen.
nlohmann::json creditoDePromocion(const Avistamiento& encuentro);

#endif // PROMOCION_FOTO_HPP
