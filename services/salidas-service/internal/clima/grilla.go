package clima

import (
	"errors"
	"fmt"
	"math"
)

// PasoGrilla es el tamaño de celda en grados: unos 5,5 km de norte a sur y
// unos 4 km de este a oeste a la latitud de Chiloé. La coordenada se lleva a
// la celda antes de consultar al proveedor, así que la ubicación exacta de la
// persona nunca sale del servidor, y la celda es la clave de caché.
const PasoGrilla = 0.05

// Área cubierta: el archipiélago con margen para Puerto Montt, Chaitén y las
// Guaitecas. Fuera de ella el servicio no responde, para no convertirse en un
// proxy abierto que gaste la cuota del proveedor.
const (
	latMin = -44.5
	latMax = -40.5
	lngMin = -75.5
	lngMax = -72.0
)

var ErrFueraDeArea = errors.New("coordinates outside the covered area")

type Celda struct {
	Lat float64 `json:"lat"`
	Lng float64 `json:"lng"`
}

func (c Celda) Clave() string {
	return fmt.Sprintf("%.2f:%.2f", c.Lat, c.Lng)
}

func CeldaDe(lat, lng float64) (Celda, error) {
	if math.IsNaN(lat) || math.IsNaN(lng) ||
		lat < latMin || lat > latMax || lng < lngMin || lng > lngMax {
		return Celda{}, ErrFueraDeArea
	}
	return Celda{Lat: redondear(lat), Lng: redondear(lng)}, nil
}

func redondear(v float64) float64 {
	celda := math.Round(v/PasoGrilla) * PasoGrilla
	// Quita el ruido de coma flotante (-42.050000000000004) para que la clave
	// y el JSON salgan limpios.
	return math.Round(celda*100) / 100
}
