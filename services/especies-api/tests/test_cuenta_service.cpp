// Borrado de datos al eliminar una cuenta (ADR #31). Se cubre la orquestación
// entre la base y el storage, y qué URLs de avatar se reconocen como nuestras.
// Las sentencias SQL viven en PostgresCuentaRepository y no se prueban aquí.
#include <gtest/gtest.h>

#include <memory>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

#include "services/cuenta_service.hpp"

namespace {

const std::string kPrefijo = "https://fotos.ejemplo.cl/perfiles-fotos/";

class FakeCuentaRepository : public ICuentaRepository {
public:
    std::vector<std::string> fotoKeys;
    PurgaUsuarioBd resultado;
    int usuarioPurgado = 0;
    bool confirmada = false;

    PurgaUsuarioBd purgarUsuario(
        int usuarioId,
        const std::function<void(const std::vector<std::string>&)>&
            antesDeConfirmar) override {
        usuarioPurgado = usuarioId;
        antesDeConfirmar(fotoKeys);
        confirmada = true;
        return resultado;
    }
};

struct Borrado {
    std::string bucket;
    std::string key;
};

struct Escenario {
    std::shared_ptr<FakeCuentaRepository> repository =
        std::make_shared<FakeCuentaRepository>();
    std::vector<Borrado> borrados;
    bool storageFalla = false;

    CuentaService servicio() {
        return CuentaService(
            repository,
            [this](const std::string& bucket, const std::string& key) {
                if (storageFalla) throw std::runtime_error("storage caído");
                borrados.push_back({bucket, key});
            },
            "avistamientos-fotos", "perfiles-fotos", kPrefijo);
    }
};

}  // namespace

TEST(KeyDeAvatar, ReconoceUnaUrlDeNuestroBucket) {
    EXPECT_EQ(keyDeAvatar(kPrefijo + "perfiles/2026/11/30/abc-yo.jpg", kPrefijo),
              "perfiles/2026/11/30/abc-yo.jpg");
}

TEST(KeyDeAvatar, IgnoraLaFotoDeGoogle) {
    EXPECT_FALSE(keyDeAvatar("https://lh3.googleusercontent.com/a/xyz", kPrefijo));
}

TEST(KeyDeAvatar, IgnoraUnaUrlVaciaOSoloElPrefijo) {
    EXPECT_FALSE(keyDeAvatar("", kPrefijo));
    EXPECT_FALSE(keyDeAvatar(kPrefijo, kPrefijo));
}

TEST(KeyDeAvatar, NoSaleDelPrefijoPerfiles) {
    // Una URL manipulada en el perfil no debe poder borrar otro objeto.
    EXPECT_FALSE(keyDeAvatar(kPrefijo + "especies/2026/01/01/x.jpg", kPrefijo));
    EXPECT_FALSE(keyDeAvatar(kPrefijo + "perfiles/../especies/x.jpg", kPrefijo));
    EXPECT_FALSE(keyDeAvatar(kPrefijo + "perfiles/x.jpg?X-Amz-Signature=1", kPrefijo));
    EXPECT_FALSE(keyDeAvatar(kPrefijo + "perfiles/%2e%2e/x.jpg", kPrefijo));
}

TEST(CuentaService, BorraLasFotosDeLosAvistamientosBorrados) {
    Escenario escenario;
    escenario.repository->fotoKeys = {"avistamientos/a.jpg", "avistamientos/b.jpg"};
    escenario.repository->resultado = {2, 3};

    const PurgaUsuario purga = escenario.servicio().purgarUsuario(7, std::nullopt);

    EXPECT_EQ(escenario.repository->usuarioPurgado, 7);
    EXPECT_EQ(purga.avistamientosBorrados, 2);
    EXPECT_EQ(purga.avistamientosAnonimizados, 3);
    EXPECT_EQ(purga.fotosBorradas, 2);
    EXPECT_FALSE(purga.avatarBorrado);
    ASSERT_EQ(escenario.borrados.size(), 2u);
    EXPECT_EQ(escenario.borrados[0].bucket, "avistamientos-fotos");
    EXPECT_EQ(escenario.borrados[1].key, "avistamientos/b.jpg");
}

TEST(CuentaService, BorraElAvatarSiEsNuestro) {
    Escenario escenario;

    const PurgaUsuario purga = escenario.servicio().purgarUsuario(
        7, kPrefijo + "perfiles/2026/11/30/abc-yo.jpg");

    EXPECT_TRUE(purga.avatarBorrado);
    ASSERT_EQ(escenario.borrados.size(), 1u);
    EXPECT_EQ(escenario.borrados[0].bucket, "perfiles-fotos");
    EXPECT_EQ(escenario.borrados[0].key, "perfiles/2026/11/30/abc-yo.jpg");
}

TEST(CuentaService, NoTocaUnAvatarAjeno) {
    Escenario escenario;

    const PurgaUsuario purga = escenario.servicio().purgarUsuario(
        7, std::string("https://lh3.googleusercontent.com/a/xyz"));

    EXPECT_FALSE(purga.avatarBorrado);
    EXPECT_TRUE(escenario.borrados.empty());
}

TEST(CuentaService, SiElStorageFallaLaBaseNoConfirma) {
    Escenario escenario;
    escenario.repository->fotoKeys = {"avistamientos/a.jpg"};
    escenario.storageFalla = true;

    auto servicio = escenario.servicio();
    EXPECT_THROW(servicio.purgarUsuario(7, std::nullopt), std::runtime_error);
    EXPECT_FALSE(escenario.repository->confirmada);
}

TEST(CuentaService, RechazaUnIdInvalido) {
    Escenario escenario;

    auto servicio = escenario.servicio();
    EXPECT_THROW(servicio.purgarUsuario(0, std::nullopt), std::invalid_argument);
    EXPECT_EQ(escenario.repository->usuarioPurgado, 0);
}
