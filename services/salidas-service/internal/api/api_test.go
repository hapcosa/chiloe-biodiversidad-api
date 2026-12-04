package api

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"salidas-service/internal/area"
	"salidas-service/internal/clima"
	"salidas-service/internal/mareas"
)

type consultorFalso struct {
	err error
}

func (c consultorFalso) Consultar(_ context.Context, lat, lng float64) (clima.Pronostico, error) {
	if c.err != nil {
		return clima.Pronostico{}, c.err
	}
	return clima.Pronostico{Ubicacion: clima.Celda{Lat: lat, Lng: lng}, Dias: []clima.Dia{}}, nil
}

type mareasFalsas struct {
	err error
}

func (m mareasFalsas) Consultar(_ context.Context, _, _ float64) (mareas.Mareas, error) {
	if m.err != nil {
		return mareas.Mareas{}, m.err
	}
	return mareas.Mareas{Puerto: mareas.Puerto{ID: "castro"}, Eventos: []mareas.Evento{}}, nil
}

func pedir(h http.Handler, metodo, url string) *httptest.ResponseRecorder {
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(metodo, url, nil))
	return rec
}

func TestClima(t *testing.T) {
	h := Rutas(consultorFalso{}, mareasFalsas{})

	rec := pedir(h, http.MethodGet, "/api/v1/clima?lat=-42.48&lng=-73.76")
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), `"ubicacion":{"lat":-42.48,"lng":-73.76}`) {
		t.Fatalf("respuesta inesperada: %d %s", rec.Code, rec.Body)
	}
	if rec.Header().Get("Cache-Control") == "" {
		t.Error("falta Cache-Control")
	}

	for url, codigo := range map[string]int{
		"/api/v1/clima":                 http.StatusBadRequest,
		"/api/v1/clima?lat=abc&lng=-73": http.StatusBadRequest,
	} {
		if rec := pedir(h, http.MethodGet, url); rec.Code != codigo || !strings.Contains(rec.Body.String(), `"code":`) {
			t.Errorf("%s: esperaba %d JSON, obtuve %d %s", url, codigo, rec.Code, rec.Body)
		}
	}

	if rec := pedir(h, http.MethodPost, "/api/v1/clima?lat=-42&lng=-73"); rec.Code != http.StatusMethodNotAllowed {
		t.Errorf("POST debería ser 405, fue %d", rec.Code)
	}
}

func TestClimaErrores(t *testing.T) {
	casos := map[error]int{
		area.ErrFueraDeArea: http.StatusUnprocessableEntity,
		clima.ErrSinDatos:   http.StatusServiceUnavailable,
	}
	for err, codigo := range casos {
		rec := pedir(Rutas(consultorFalso{err: err}, mareasFalsas{}), http.MethodGet, "/api/v1/clima?lat=-33&lng=-70")
		if rec.Code != codigo {
			t.Errorf("%v: esperaba %d, obtuve %d", err, codigo, rec.Code)
		}
	}
}

func TestMareas(t *testing.T) {
	rec := pedir(Rutas(consultorFalso{}, mareasFalsas{}), http.MethodGet, "/api/v1/mareas?lat=-42.48&lng=-73.76")
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), `"id":"castro"`) {
		t.Fatalf("respuesta inesperada: %d %s", rec.Code, rec.Body)
	}
	if rec.Header().Get("Cache-Control") == "" {
		t.Error("falta Cache-Control")
	}
	if rec := pedir(Rutas(consultorFalso{}, mareasFalsas{}), http.MethodGet, "/api/v1/mareas?lat=x"); rec.Code != http.StatusBadRequest {
		t.Errorf("sin coordenadas debería ser 400, fue %d", rec.Code)
	}

	casos := map[error]int{
		area.ErrFueraDeArea: http.StatusUnprocessableEntity,
		mareas.ErrSinPuerto: http.StatusNotFound,
		mareas.ErrSinDatos:  http.StatusServiceUnavailable,
	}
	for err, codigo := range casos {
		rec := pedir(Rutas(consultorFalso{}, mareasFalsas{err: err}), http.MethodGet, "/api/v1/mareas?lat=-42&lng=-73")
		if rec.Code != codigo {
			t.Errorf("%v: esperaba %d, obtuve %d", err, codigo, rec.Code)
		}
	}
}
