package services

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestEspeciesPurgadorLlamaALaRutaInterna(t *testing.T) {
	var metodo, ruta string
	var cuerpo map[string]string
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		metodo, ruta = r.Method, r.URL.Path
		if err := json.NewDecoder(r.Body).Decode(&cuerpo); err != nil {
			t.Errorf("cuerpo ilegible: %v", err)
		}
		w.WriteHeader(http.StatusOK)
	}))
	defer server.Close()

	purgador := newEspeciesPurgador(server.URL+"/", server.Client())
	if err := purgador.PurgarUsuario(context.Background(), 42, "https://fotos/perfiles-fotos/perfiles/a.jpg"); err != nil {
		t.Fatalf("PurgarUsuario: %v", err)
	}

	if metodo != http.MethodDelete {
		t.Errorf("método = %s, se esperaba DELETE", metodo)
	}
	if ruta != "/internal/usuarios/42/datos" {
		t.Errorf("ruta = %s", ruta)
	}
	if cuerpo["avatar_url"] != "https://fotos/perfiles-fotos/perfiles/a.jpg" {
		t.Errorf("avatar_url = %q", cuerpo["avatar_url"])
	}
}

func TestEspeciesPurgadorFallaSiEspeciesApiNoBorra(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.Error(w, `{"error":"storage caído"}`, http.StatusServiceUnavailable)
	}))
	defer server.Close()

	purgador := newEspeciesPurgador(server.URL, server.Client())
	if err := purgador.PurgarUsuario(context.Background(), 42, ""); err == nil {
		t.Fatal("se esperaba error con HTTP 503")
	}
}
