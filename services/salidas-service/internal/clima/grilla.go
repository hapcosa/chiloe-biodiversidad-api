package clima

import (
	"fmt"
	"math"

	"salidas-service/internal/area"
)

// PasoGrilla es el tamaño de celda en grados: unos 5,5 km de norte a sur y
// unos 4 km de este a oeste a la latitud de Chiloé. La coordenada se lleva a
// la celda antes de consultar al proveedor, así que la ubicación exacta de la
// persona nunca sale del servidor, y la celda es la clave de caché.
const PasoGrilla = 0.05

type Celda struct {
	Lat float64 `json:"lat"`
	Lng float64 `json:"lng"`
}

func (c Celda) Clave() string {
	return fmt.Sprintf("%.2f:%.2f", c.Lat, c.Lng)
}

func CeldaDe(lat, lng float64) (Celda, error) {
	if err := area.Validar(lat, lng); err != nil {
		return Celda{}, err
	}
	return Celda{Lat: redondear(lat), Lng: redondear(lng)}, nil
}

func redondear(v float64) float64 {
	celda := math.Round(v/PasoGrilla) * PasoGrilla
	// Quita el ruido de coma flotante (-42.050000000000004) para que la clave
	// y el JSON salgan limpios.
	return math.Round(celda*100) / 100
}
