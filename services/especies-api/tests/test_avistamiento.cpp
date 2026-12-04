// Serialización del avistamiento. Solo lo que el cliente lee y podría romperse
// sin que nadie se entere; el resto del modelo se cubre end-to-end.
#include <gtest/gtest.h>

#include <nlohmann/json.hpp>

#include <stdexcept>

#include "models/avistamiento.hpp"

namespace {

TEST(AvistamientoTest, ToJsonIncluyeConteoDeIdentificaciones) {
    Avistamiento avistamiento;
    avistamiento.setId(1);
    avistamiento.setFotoKey("avistamientos/1.jpg");

    // El feed muestra "N identificaciones" por tarjeta: la clave tiene que
    // estar siempre, también cuando no hay ninguna.
    EXPECT_EQ(avistamiento.toJson()["identificaciones_count"], 0);

    avistamiento.setIdentificacionesCount(3);
    EXPECT_EQ(avistamiento.toJson()["identificaciones_count"], 3);
}

// El conteo lo calcula la BD, no el cliente: si llegara en el cuerpo de un POST
// se ignora.
TEST(AvistamientoTest, FromJsonIgnoraElConteo) {
    const auto avistamiento = Avistamiento::fromJson(nlohmann::json{
        {"reino", "fungi"},
        {"foto_key", "avistamientos/1.jpg"},
        {"geo_lat", -42.5},
        {"geo_lng", -73.8},
        {"identificaciones_count", 99}});

    EXPECT_EQ(avistamiento.getIdentificacionesCount(), 0);
}

// Un encuentro nace privado y solo se publica por PATCH /compartir, así que
// tampoco puede llegar en el cuerpo del POST.
TEST(AvistamientoTest, NaceEnPrivadoYFromJsonNoLoCambia) {
    const auto avistamiento = Avistamiento::fromJson(nlohmann::json{
        {"reino", "fungi"},
        {"foto_key", "avistamientos/1.jpg"},
        {"geo_lat", -42.5},
        {"geo_lng", -73.8},
        {"visibilidad", "publico"}});

    EXPECT_EQ(avistamiento.getVisibilidad(), AvistamientoVisibilidad::Privado);
    EXPECT_EQ(avistamiento.toJson()["visibilidad"], "privado");
}

TEST(AvistamientoTest, VisibilidadRoundTripDeString) {
    EXPECT_EQ(avistamientoVisibilidadToString(AvistamientoVisibilidad::Publico), "publico");
    EXPECT_EQ(avistamientoVisibilidadFromString("privado"), AvistamientoVisibilidad::Privado);
    EXPECT_THROW(avistamientoVisibilidadFromString("oculto"), std::invalid_argument);
}

// La precisión declarada la afirma quien registra —a diferencia de
// `visibilidad`— porque habla de su propio dato, no de un permiso.
TEST(AvistamientoTest, PrecisionDeclaradaPorDefectoEsExacto) {
    const auto avistamiento = Avistamiento::fromJson(nlohmann::json{
        {"reino", "fungi"},
        {"foto_key", "avistamientos/1.jpg"},
        {"geo_lat", -42.5},
        {"geo_lng", -73.8}});

    EXPECT_EQ(avistamiento.getPrecisionDeclarada(), PrecisionDeclarada::Exacto);
    EXPECT_EQ(avistamiento.toJson()["precision_declarada"], "exacto");
}

TEST(AvistamientoTest, PrecisionDeclaradaSeLeeDelCuerpo) {
    const auto avistamiento = Avistamiento::fromJson(nlohmann::json{
        {"reino", "plantae"},
        {"foto_key", "avistamientos/2.jpg"},
        {"geo_lat", -42.5},
        {"geo_lng", -73.8},
        {"precision_declarada", "zona"}});

    EXPECT_EQ(avistamiento.getPrecisionDeclarada(), PrecisionDeclarada::Zona);
    EXPECT_EQ(avistamiento.toJson()["precision_declarada"], "zona");
}

TEST(AvistamientoTest, PrecisionDeclaradaInvalidaRevienta) {
    EXPECT_THROW(precisionDeclaradaFromString("mas o menos"), std::invalid_argument);
    EXPECT_EQ(precisionDeclaradaToString(PrecisionDeclarada::Aproximado), "aproximado");
}

// La licencia de la foto la elige su autor al compartir (migración 0016): no
// puede llegar en el cuerpo del POST, igual que la visibilidad.
TEST(AvistamientoTest, NaceSinLicenciaYFromJsonNoLaCambia) {
    const auto avistamiento = Avistamiento::fromJson(nlohmann::json{
        {"reino", "fungi"},
        {"foto_key", "avistamientos/1.jpg"},
        {"geo_lat", -42.5},
        {"geo_lng", -73.8},
        {"foto_licencia", "cc0"},
        {"permite_entrenamiento", true}});

    EXPECT_FALSE(avistamiento.getFotoLicencia().has_value());
    EXPECT_FALSE(avistamiento.getPermiteEntrenamiento());
    const auto json = avistamiento.toJson();
    EXPECT_TRUE(json["foto_licencia"].is_null());
    EXPECT_EQ(json["permite_entrenamiento"], false);
}

TEST(AvistamientoTest, ToJsonPublicaLaLicencia) {
    Avistamiento avistamiento;
    avistamiento.setFotoKey("avistamientos/1.jpg");
    avistamiento.setFotoLicencia(LicenciaFoto::CcBySa);
    avistamiento.setPermiteEntrenamiento(true);

    const auto json = avistamiento.toJson();
    EXPECT_EQ(json["foto_licencia"], "cc-by-sa");
    EXPECT_EQ(json["permite_entrenamiento"], true);
}

// Los códigos abiertos son los de `fotos_creditos` del catálogo (0015).
TEST(AvistamientoTest, LicenciaRoundTripDeString) {
    for (const auto licencia : {LicenciaFoto::CcBy, LicenciaFoto::CcBySa, LicenciaFoto::CcByNc,
                                LicenciaFoto::Cc0, LicenciaFoto::TodosLosDerechosReservados}) {
        EXPECT_EQ(licenciaFotoFromString(licenciaFotoToString(licencia)), licencia);
    }
    EXPECT_EQ(licenciaFotoToString(LicenciaFoto::CcBy), "cc-by");
    EXPECT_EQ(licenciaFotoToString(LicenciaFoto::Cc0), "cc0");
    EXPECT_THROW(licenciaFotoFromString("CC-BY"), std::invalid_argument);
    EXPECT_THROW(licenciaFotoFromString("gpl"), std::invalid_argument);
}

TEST(AvistamientoTest, ParseLicenciaAlCompartirEsOpcional) {
    // Sin campos (apps ya instaladas): no cambia nada.
    const auto vacia = parseLicenciaEncuentro(nlohmann::json::object(), false);
    EXPECT_FALSE(vacia.foto_licencia.has_value());
    EXPECT_FALSE(vacia.permite_entrenamiento.has_value());

    const auto elegida = parseLicenciaEncuentro(
        nlohmann::json{{"foto_licencia", "cc-by-nc"}, {"permite_entrenamiento", false}}, false);
    EXPECT_EQ(elegida.foto_licencia, LicenciaFoto::CcByNc);
    EXPECT_EQ(elegida.permite_entrenamiento, false);
}

TEST(AvistamientoTest, ParseLicenciaObligatoriaYTipos) {
    EXPECT_THROW(parseLicenciaEncuentro(nlohmann::json::object(), true), std::invalid_argument);
    EXPECT_THROW(parseLicenciaEncuentro(nlohmann::json{{"foto_licencia", nullptr}}, true),
                 std::invalid_argument);
    EXPECT_THROW(parseLicenciaEncuentro(nlohmann::json{{"foto_licencia", 3}}, false),
                 std::invalid_argument);
    EXPECT_THROW(parseLicenciaEncuentro(nlohmann::json{{"foto_licencia", "propia"}}, false),
                 std::invalid_argument);
    EXPECT_THROW(
        parseLicenciaEncuentro(nlohmann::json{{"foto_licencia", "cc-by"}, {"permite_entrenamiento", "si"}},
                               true),
        std::invalid_argument);
    EXPECT_THROW(parseLicenciaEncuentro(nlohmann::json::array(), false), std::invalid_argument);
}

} // namespace
