package api

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"salidas-service/internal/clima"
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

func pedir(h http.Handler, metodo, url string) *httptest.ResponseRecorder {
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(metodo, url, nil))
	return rec
}

func TestClima(t *testing.T) {
	h := Rutas(consultorFalso{})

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
		clima.ErrFueraDeArea: http.StatusUnprocessableEntity,
		clima.ErrSinDatos:    http.StatusServiceUnavailable,
	}
	for err, codigo := range casos {
		rec := pedir(Rutas(consultorFalso{err: err}), http.MethodGet, "/api/v1/clima?lat=-33&lng=-70")
		if rec.Code != codigo {
			t.Errorf("%v: esperaba %d, obtuve %d", err, codigo, rec.Code)
		}
	}
}
