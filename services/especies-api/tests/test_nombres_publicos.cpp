// Nombre del autor en el crédito de las fotos de encuentros (ADR #36). Solo se
// muestra el de quien publicó su perfil (ADR #21); el auth-service decide quién
// es, y esta API no puede inventar nombres ni tumbar el feed si no responde.
#include <gtest/gtest.h>

#include <stdexcept>

#include "services/nombres_publicos_client.hpp"

namespace {

class NombresFalsos : public INombresPublicos {
public:
    std::unordered_map<int, std::string> respuesta;
    int llamadas = 0;
    std::vector<int> pedidos;

    std::unordered_map<int, std::string> nombres(const std::vector<int>& ids) override {
        ++llamadas;
        pedidos = ids;
        return respuesta;
    }
};

Avistamiento deAutor(std::optional<int> autor) {
    Avistamiento avistamiento;
    avistamiento.setCreadoPor(autor);
    return avistamiento;
}

} // namespace

TEST(NombresPublicosTest, UnaSolaConsultaSinRepetirAutores) {
    NombresFalsos cliente;
    cliente.respuesta = {{3, "Ana"}};
    std::vector<Avistamiento> pagina{deAutor(3), deAutor(5), deAutor(3), deAutor(std::nullopt)};

    ponerAutores(pagina, &cliente);

    EXPECT_EQ(cliente.llamadas, 1);
    EXPECT_EQ(cliente.pedidos, (std::vector<int>{3, 5}));
    EXPECT_EQ(pagina[0].getAutorNombre(), std::optional<std::string>("Ana"));
    EXPECT_EQ(pagina[2].getAutorNombre(), std::optional<std::string>("Ana"));
    // 5 no publicó su perfil: el auth-service no lo devuelve y queda en null.
    EXPECT_FALSE(pagina[1].getAutorNombre());
    // Cuenta borrada (ADR #31): el encuentro público queda sin autor.
    EXPECT_FALSE(pagina[3].getAutorNombre());
    EXPECT_TRUE(pagina[3].toJson()["autor_nombre"].is_null());
}

TEST(NombresPublicosTest, SinAutoresOSinClienteNoConsulta) {
    NombresFalsos cliente;
    std::vector<Avistamiento> sinAutor{deAutor(std::nullopt)};
    ponerAutores(sinAutor, &cliente);
    EXPECT_EQ(cliente.llamadas, 0);

    std::vector<Avistamiento> conAutor{deAutor(3)};
    ponerAutores(conAutor, nullptr);
    EXPECT_FALSE(conAutor[0].getAutorNombre());
}

TEST(NombresPublicosTest, ArmaLaUrlInterna) {
    EXPECT_EQ(urlDeNombresPublicos("http://auth-service:8081/", {3, 5}),
              "http://auth-service:8081/internal/usuarios/nombres-publicos?ids=3,5");
}

TEST(NombresPublicosTest, LeeLaRespuestaYDescartaFilasRaras) {
    const auto nombres = parsearNombresPublicos(
        R"({"usuarios":[{"id":3,"name":"Ana"},{"id":"4","name":"X"},{"id":6,"name":""},{"id":7}]})");

    EXPECT_EQ(nombres.size(), 1u);
    EXPECT_EQ(nombres.at(3), "Ana");
}

TEST(NombresPublicosTest, RespuestaSinFormaLanza) {
    EXPECT_ANY_THROW(parsearNombresPublicos("no es json"));
    EXPECT_THROW(parsearNombresPublicos(R"({"data":[]})"), std::runtime_error);
}

TEST(NombresPublicosTest, ElClienteDegradaSiElAuthServiceNoResponde) {
    // Puerto cerrado en localhost: falla de conexión inmediata.
    NombresPublicosClient cliente("http://127.0.0.1:9", 500);
    EXPECT_TRUE(cliente.nombres({3}).empty());
}
