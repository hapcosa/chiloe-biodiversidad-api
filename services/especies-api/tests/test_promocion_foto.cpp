// Qué foto de encuentro puede pasar a una ficha del catálogo (ADR #37). El
// catálogo publica con licencia abierta y cita al autor (ADR #28): una foto que
// no cumple eso no puede entrar por esta puerta trasera.
#include <gtest/gtest.h>

#include "models/promocion_foto.hpp"

namespace {

constexpr int kEspecie = 12;

Avistamiento promovible() {
    Avistamiento encuentro;
    encuentro.setId(40);
    encuentro.setEspecieId(kEspecie);
    encuentro.setFotoKey("avistamientos/2026/12/01/abc123.jpg");
    encuentro.setEstado(AvistamientoEstado::Aprobado);
    encuentro.setVisibilidad(AvistamientoVisibilidad::Publico);
    encuentro.setFotoLicencia(LicenciaFoto::CcBy);
    encuentro.setAutorNombre(std::string("Ana Pérez"));
    return encuentro;
}

} // namespace

TEST(PromocionFotoTest, AprobadoPublicoConLicenciaAbiertaYNombre) {
    EXPECT_FALSE(motivoNoPromovible(promovible(), kEspecie));

    auto bySa = promovible();
    bySa.setFotoLicencia(LicenciaFoto::CcBySa);
    EXPECT_FALSE(motivoNoPromovible(bySa, kEspecie));
}

TEST(PromocionFotoTest, SoloEncuentrosAprobadosYCompartidos) {
    auto pendiente = promovible();
    pendiente.setEstado(AvistamientoEstado::Pendiente);
    EXPECT_TRUE(motivoNoPromovible(pendiente, kEspecie));

    auto privado = promovible();
    privado.setVisibilidad(AvistamientoVisibilidad::Privado);
    EXPECT_TRUE(motivoNoPromovible(privado, kEspecie));
}

TEST(PromocionFotoTest, TieneQueEstarIdentificadoComoEsaEspecie) {
    EXPECT_TRUE(motivoNoPromovible(promovible(), kEspecie + 1));

    auto sinEspecie = promovible();
    sinEspecie.setEspecieId(std::nullopt);
    EXPECT_TRUE(motivoNoPromovible(sinEspecie, kEspecie));
}

TEST(PromocionFotoTest, LicenciasQueNoSirvenParaElCatalogo) {
    for (const auto licencia : {LicenciaFoto::CcByNc, LicenciaFoto::TodosLosDerechosReservados}) {
        auto encuentro = promovible();
        encuentro.setFotoLicencia(licencia);
        EXPECT_TRUE(motivoNoPromovible(encuentro, kEspecie)) << licenciaFotoToString(licencia);
    }
    // Compartida antes del ADR #35: solo se aceptó mostrarla en la app.
    auto sinLicencia = promovible();
    sinLicencia.setFotoLicencia(std::nullopt);
    EXPECT_TRUE(motivoNoPromovible(sinLicencia, kEspecie));
}

TEST(PromocionFotoTest, CcBySinNombreQueCitarNoSePuede) {
    auto anonimo = promovible();
    anonimo.setAutorNombre(std::nullopt);
    EXPECT_TRUE(motivoNoPromovible(anonimo, kEspecie));

    anonimo.setAutorNombre(std::string("   "));
    EXPECT_TRUE(motivoNoPromovible(anonimo, kEspecie));

    // CC0 no obliga a citar: pasa con un crédito genérico.
    anonimo.setFotoLicencia(LicenciaFoto::Cc0);
    EXPECT_FALSE(motivoNoPromovible(anonimo, kEspecie));
    EXPECT_EQ(creditoDePromocion(anonimo)["autor"], "Persona de la comunidad");
}

TEST(PromocionFotoTest, KeyDeterministaEnElPrefijoDelCatalogo) {
    EXPECT_EQ(keyDePromocion(promovible()), "especies/encuentros/40-abc123.jpg");
    EXPECT_EQ(keyDePromocion(promovible()), keyDePromocion(promovible()));
}

TEST(PromocionFotoTest, CreditoConLaFormaDeFotosCreditos) {
    const auto credito = creditoDePromocion(promovible());

    EXPECT_EQ(credito["autor"], "Ana Pérez");
    EXPECT_EQ(credito["licencia"], "cc-by");
    EXPECT_EQ(credito["avistamiento_id"], 40);
    EXPECT_TRUE(credito.contains("fuente"));
    // Sin URL de origen: `url_origen` solo se enlaza si es https externa.
    EXPECT_FALSE(credito.contains("url_origen"));
}
