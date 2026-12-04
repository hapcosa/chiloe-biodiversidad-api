package api

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"

	"salidas-service/internal/area"
	"salidas-service/internal/clima"
	"salidas-service/internal/mareas"
)

type ConsultorClima interface {
	Consultar(ctx context.Context, lat, lng float64) (clima.Pronostico, error)
}

type ConsultorMareas interface {
	Consultar(ctx context.Context, lat, lng float64) (mareas.Mareas, error)
}

func Rutas(consultorClima ConsultorClima, consultorMareas ConsultorMareas) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		responder(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	// El navegador puede reutilizar el clima unos minutos al navegar entre
	// páginas; el pronóstico no cambia más rápido que eso. Las mareas son una
	// tabla anual: lo único que cambia es qué tramo cae en "hoy y mañana".
	mux.HandleFunc("GET /api/v1/clima", porUbicacion(consultorClima.Consultar, "public, max-age=300"))
	mux.HandleFunc("GET /api/v1/mareas", porUbicacion(consultorMareas.Consultar, "public, max-age=600"))
	return mux
}

func porUbicacion[T any](consultar func(context.Context, float64, float64) (T, error), cache string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		lat, errLat := strconv.ParseFloat(r.URL.Query().Get("lat"), 64)
		lng, errLng := strconv.ParseFloat(r.URL.Query().Get("lng"), 64)
		if errLat != nil || errLng != nil {
			fallar(w, http.StatusBadRequest, "lat and lng are required numbers")
			return
		}

		resultado, err := consultar(r.Context(), lat, lng)
		switch {
		case errors.Is(err, area.ErrFueraDeArea):
			fallar(w, http.StatusUnprocessableEntity, err.Error())
			return
		case errors.Is(err, mareas.ErrSinPuerto):
			fallar(w, http.StatusNotFound, err.Error())
			return
		case errors.Is(err, clima.ErrSinDatos), errors.Is(err, mareas.ErrSinDatos):
			fallar(w, http.StatusServiceUnavailable, err.Error())
			return
		case err != nil:
			fallar(w, http.StatusInternalServerError, "internal error")
			return
		}

		w.Header().Set("Cache-Control", cache)
		responder(w, http.StatusOK, resultado)
	}
}

func fallar(w http.ResponseWriter, codigo int, mensaje string) {
	responder(w, codigo, map[string]any{"error": mensaje, "code": codigo})
}

func responder(w http.ResponseWriter, codigo int, cuerpo any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(codigo)
	_ = json.NewEncoder(w).Encode(cuerpo)
}
