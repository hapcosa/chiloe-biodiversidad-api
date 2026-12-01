package api

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"

	"salidas-service/internal/clima"
)

type ConsultorClima interface {
	Consultar(ctx context.Context, lat, lng float64) (clima.Pronostico, error)
}

func Rutas(consultor ConsultorClima) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		responder(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	mux.HandleFunc("GET /api/v1/clima", climaHandler(consultor))
	return mux
}

func climaHandler(consultor ConsultorClima) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		lat, errLat := strconv.ParseFloat(r.URL.Query().Get("lat"), 64)
		lng, errLng := strconv.ParseFloat(r.URL.Query().Get("lng"), 64)
		if errLat != nil || errLng != nil {
			fallar(w, http.StatusBadRequest, "lat and lng are required numbers")
			return
		}

		pronostico, err := consultor.Consultar(r.Context(), lat, lng)
		switch {
		case errors.Is(err, clima.ErrFueraDeArea):
			fallar(w, http.StatusUnprocessableEntity, err.Error())
			return
		case errors.Is(err, clima.ErrSinDatos):
			fallar(w, http.StatusServiceUnavailable, err.Error())
			return
		case err != nil:
			fallar(w, http.StatusInternalServerError, "internal error")
			return
		}

		// El navegador puede reutilizarlo unos minutos al navegar entre
		// páginas; el pronóstico no cambia más rápido que eso.
		w.Header().Set("Cache-Control", "public, max-age=300")
		responder(w, http.StatusOK, pronostico)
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
