// Las identificaciones no pueden ser la puerta trasera de un avistamiento que
// `puedeVerAvistamiento` oculta: ni listarlas ni crearlas sobre un privado
// ajeno o uno sin aprobar. Repositorios en memoria: interesa quién pasa.
#include <gtest/gtest.h>

#include <map>
#include <memory>
#include <optional>
#include <stdexcept>
#include <vector>

#include "services/identificacion_service.hpp"

namespace {

constexpr int kAutor = 10;
constexpr int kOtro = 20;
constexpr int kEspecie = 5;

class FakeAvistamientos : public IAvistamientoRepository {
public:
    std::map<int, Avistamiento> filas;

    Avistamiento create(const Avistamiento& a) override { return a; }
    AvistamientoSearchResult find(const AvistamientoFilters&) override { return {}; }
    std::optional<Avistamiento> findById(int id) override {
        const auto it = filas.find(id);
        if (it == filas.end()) return std::nullopt;
        return it->second;
    }
    Avistamiento moderate(int, const ModeracionAvistamiento&) override { return {}; }
    std::optional<Avistamiento> compartir(int, int, const LicenciaEncuentro&) override {
        return std::nullopt;
    }
    std::optional<Avistamiento> actualizarLicencia(int, int, const LicenciaEncuentro&) override {
        return std::nullopt;
    }
    std::vector<CeldaMapa> mapa(const MapaFilters&) override { return {}; }
};

class FakeIdentificaciones : public IIdentificacionRepository {
public:
    std::vector<Identificacion> creadas;

    std::vector<Identificacion> findByAvistamiento(int) override { return creadas; }
    std::optional<Identificacion> findById(int) override { return std::nullopt; }
    Identificacion create(const Identificacion& i, const ReglaGrado&) override {
        creadas.push_back(i);
        return i;
    }
    std::optional<Identificacion> retirar(int, const ReglaGrado&) override {
        return std::nullopt;
    }
};

class FakeEspecies : public IEspecieRepository {
public:
    EspecieSearchResult find(const EspecieFilters&) override { return {}; }
    std::optional<Especie> findById(int id) override {
        if (id != kEspecie) return std::nullopt;
        Especie especie;
        especie.setId(kEspecie);
        especie.setReino(Reino::Plantae);
        return especie;
    }
    std::optional<Especie> getByNombreCientifico(const std::string&) override {
        return std::nullopt;
    }
    Especie create(const Especie& e) override { return e; }
    Especie update(const Especie& e) override { return e; }
    Especie setEstado(int, EspecieEstado, std::optional<int>) override { return {}; }
    bool remove(int) override { return false; }
    bool agregarFotoConCredito(int, const std::string&, const nlohmann::json&) override {
        return false;
    }
    bool agregarImagen(int, const std::string&, bool) override { return false; }
    bool eliminarImagen(int, const std::string&) override { return false; }
    std::vector<std::string> getImagenes(int) override { return {}; }
    bool setImagenPrincipal(int, const std::string&) override { return false; }
};

class FakeModeradores : public IModeradorCategoriaRepository {
public:
    bool esModeradorDe(int, int) override { return false; }
    std::vector<CategoriaModeracion> categoriasDe(int) override { return {}; }
    std::map<int, std::vector<CategoriaModeracion>> asignacionesDe(
        const std::vector<int>&) override {
        return {};
    }
    std::vector<int> usuariosConCuraduria() override { return {}; }
    bool asignar(int, int, int) override { return false; }
    bool quitar(int, int) override { return false; }
};

Avistamiento avistamiento(int id, AvistamientoEstado estado, AvistamientoVisibilidad visibilidad) {
    Avistamiento a;
    a.setId(id);
    a.setReino(Reino::Plantae);
    a.setCreadoPor(kAutor);
    a.setEstado(estado);
    a.setVisibilidad(visibilidad);
    return a;
}

VisibilidadSolicitante anonimo() { return {}; }

VisibilidadSolicitante usuario(int id, bool moderador = false) {
    VisibilidadSolicitante s;
    s.usuario_id = id;
    s.puede_moderar = moderador;
    return s;
}

Identificacion propuesta() {
    Identificacion i;
    i.setEspecieId(kEspecie);
    return i;
}

struct IdentificacionServiceTest : public ::testing::Test {
    std::shared_ptr<FakeAvistamientos> avistamientos = std::make_shared<FakeAvistamientos>();
    std::shared_ptr<FakeIdentificaciones> identificaciones =
        std::make_shared<FakeIdentificaciones>();
    IdentificacionService service{
        identificaciones, avistamientos, std::make_shared<FakeEspecies>(),
        std::make_shared<ModeracionService>(std::make_shared<FakeModeradores>())};

    static constexpr int kPublico = 1;
    static constexpr int kPrivado = 2;
    static constexpr int kPendiente = 3;

    void SetUp() override {
        avistamientos->filas[kPublico] = avistamiento(
            kPublico, AvistamientoEstado::Aprobado, AvistamientoVisibilidad::Publico);
        avistamientos->filas[kPrivado] = avistamiento(
            kPrivado, AvistamientoEstado::Aprobado, AvistamientoVisibilidad::Privado);
        avistamientos->filas[kPendiente] = avistamiento(
            kPendiente, AvistamientoEstado::Pendiente, AvistamientoVisibilidad::Publico);
    }
};

TEST_F(IdentificacionServiceTest, AnonimoListaLasDeUnAvistamientoPublicoAprobado) {
    EXPECT_NO_THROW(service.getIdentificaciones(kPublico, anonimo()));
}

TEST_F(IdentificacionServiceTest, PrivadoAjenoRespondeComoInexistente) {
    EXPECT_THROW(service.getIdentificaciones(kPrivado, anonimo()), std::out_of_range);
    EXPECT_THROW(service.getIdentificaciones(kPrivado, usuario(kOtro)), std::out_of_range);
    // Tampoco la moderación: un privado no se ofreció a nadie (ADR #19).
    EXPECT_THROW(service.getIdentificaciones(kPrivado, usuario(kOtro, true)),
                 std::out_of_range);
}

TEST_F(IdentificacionServiceTest, ElAutorVeLasDeSuPrivado) {
    EXPECT_NO_THROW(service.getIdentificaciones(kPrivado, usuario(kAutor)));
}

TEST_F(IdentificacionServiceTest, PendienteSoloLoVenAutorYModeracion) {
    EXPECT_THROW(service.getIdentificaciones(kPendiente, anonimo()), std::out_of_range);
    EXPECT_THROW(service.getIdentificaciones(kPendiente, usuario(kOtro)), std::out_of_range);
    EXPECT_NO_THROW(service.getIdentificaciones(kPendiente, usuario(kAutor)));
    EXPECT_NO_THROW(service.getIdentificaciones(kPendiente, usuario(kOtro, true)));
}

TEST_F(IdentificacionServiceTest, InexistenteSigueSiendo404) {
    EXPECT_THROW(service.getIdentificaciones(999, usuario(kAutor)), std::out_of_range);
}

TEST_F(IdentificacionServiceTest, NoSePuedeIdentificarUnPrivadoAjeno) {
    EXPECT_THROW(service.identificar(kPrivado, kOtro, "user", propuesta()),
                 std::out_of_range);
    EXPECT_THROW(service.identificar(kPrivado, kOtro, "admin", propuesta()),
                 std::out_of_range);
    EXPECT_TRUE(identificaciones->creadas.empty());
}

TEST_F(IdentificacionServiceTest, NoSePuedeIdentificarUnPendienteAjenoSinModerar) {
    EXPECT_THROW(service.identificar(kPendiente, kOtro, "user", propuesta()),
                 std::out_of_range);
    EXPECT_NO_THROW(service.identificar(kPendiente, kOtro, "moderator", propuesta()));
}

TEST_F(IdentificacionServiceTest, SeIdentificaLoPublicoYLoPropio) {
    EXPECT_NO_THROW(service.identificar(kPublico, kOtro, "user", propuesta()));
    EXPECT_NO_THROW(service.identificar(kPrivado, kAutor, "user", propuesta()));
    EXPECT_EQ(identificaciones->creadas.size(), 2u);
}

}  // namespace
