package clima

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"time"
)

const (
	// Vigencia de un pronóstico en caché antes de volver a pedirlo. MET Norway
	// actualiza cada hora y pide no consultar antes de su `Expires` (~30 min).
	Vigencia = time.Hour
	// Cuánto se conserva para servirlo marcado como desactualizado si el
	// proveedor falla.
	Retencion = 24 * time.Hour
)

var ErrSinDatos = errors.New("forecast unavailable")

type Cache interface {
	Get(ctx context.Context, clave string) ([]byte, error) // nil, nil si no existe
	Set(ctx context.Context, clave string, valor []byte, ttl time.Duration) error
}

type entrada struct {
	Obtenido time.Time `json:"obtenido"`
	Horas    []Hora    `json:"horas"`
}

type Servicio struct {
	proveedor Proveedor
	cache     Cache
	ahora     func() time.Time
}

func NewServicio(proveedor Proveedor, cache Cache) *Servicio {
	return &Servicio{proveedor: proveedor, cache: cache, ahora: time.Now}
}

func (s *Servicio) Consultar(ctx context.Context, lat, lng float64) (Pronostico, error) {
	celda, err := CeldaDe(lat, lng)
	if err != nil {
		return Pronostico{}, err
	}
	clave := "salidas:clima:v1:" + celda.Clave()
	ahora := s.ahora()

	guardada := s.leer(ctx, clave)
	if guardada != nil && ahora.Sub(guardada.Obtenido) < Vigencia {
		return s.responder(celda, guardada, false, ahora), nil
	}

	horas, err := s.proveedor.Pronostico(ctx, celda)
	if err != nil {
		log.Printf("clima %s: %v", celda.Clave(), err)
		if guardada != nil {
			return s.responder(celda, guardada, true, ahora), nil
		}
		return Pronostico{}, ErrSinDatos
	}

	nueva := &entrada{Obtenido: ahora, Horas: horas}
	if datos, err := json.Marshal(nueva); err == nil {
		if err := s.cache.Set(ctx, clave, datos, Retencion); err != nil {
			log.Printf("clima cache set %s: %v", clave, err)
		}
	}
	return s.responder(celda, nueva, false, ahora), nil
}

// leer trata un fallo de Redis como caché vacía: el clima sigue respondiendo,
// solo que consultando al proveedor.
func (s *Servicio) leer(ctx context.Context, clave string) *entrada {
	datos, err := s.cache.Get(ctx, clave)
	if err != nil {
		log.Printf("clima cache get %s: %v", clave, err)
		return nil
	}
	if datos == nil {
		return nil
	}
	var e entrada
	if err := json.Unmarshal(datos, &e); err != nil {
		return nil
	}
	return &e
}

func (s *Servicio) responder(celda Celda, e *entrada, desactualizado bool, ahora time.Time) Pronostico {
	p := Armar(celda, e.Horas, ahora)
	p.Actualizado = e.Obtenido.UTC()
	p.Desactualizado = desactualizado
	return p
}
