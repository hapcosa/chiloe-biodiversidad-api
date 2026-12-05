#ifndef NOMBRES_PUBLICOS_CLIENT_HPP
#define NOMBRES_PUBLICOS_CLIENT_HPP

#include <string>
#include <unordered_map>
#include <vector>

#include "../models/avistamiento.hpp"

// Nombres de autor para el crédito de las fotos de encuentros (ADR #36).
//
// El nombre vive en el auth-service y solo se publica si la persona activó su
// perfil público (ADR #21). Esta API lo pide por la ruta interna
// `/internal/usuarios/nombres-publicos`, que no pasa por el gateway; quien no
// lo publicó simplemente no viene en la respuesta.
class INombresPublicos {
public:
    virtual ~INombresPublicos() = default;

    // Nunca lanza: si el auth-service no responde, devuelve un mapa vacío y el
    // crédito cae en "Persona de la comunidad". Un feed sin nombres es mucho
    // mejor que un feed caído.
    virtual std::unordered_map<int, std::string> nombres(const std::vector<int>& ids) = 0;
};

// Separadas del transporte para poder probarlas.
std::string urlDeNombresPublicos(const std::string& baseUrl, const std::vector<int>& ids);
// Lanza std::runtime_error si el cuerpo no tiene la forma esperada.
std::unordered_map<int, std::string> parsearNombresPublicos(const std::string& cuerpo);

// Pone `autor_nombre` a cada avistamiento con una sola consulta por lote.
// Sin cliente, o sin autores, no consulta nada y deja todo en null.
void ponerAutores(std::vector<Avistamiento>& avistamientos, INombresPublicos* cliente);

class NombresPublicosClient : public INombresPublicos {
private:
    std::string baseUrl;
    long timeoutMs;

public:
    // Por defecto sale de AUTH_SERVICE_URL, como AuthUsuariosClient. El
    // timeout es más corto que el de ese cliente porque esto va en el camino
    // del feed público, no en una pantalla de administración.
    NombresPublicosClient();
    NombresPublicosClient(std::string baseUrl, long timeoutMs);

    std::unordered_map<int, std::string> nombres(const std::vector<int>& ids) override;
};

#endif // NOMBRES_PUBLICOS_CLIENT_HPP
