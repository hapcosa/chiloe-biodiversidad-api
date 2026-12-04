// Package area acota el servicio a Chiloé y alrededores.
package area

import (
	"errors"
	"math"
)

// El archipiélago con margen para Puerto Montt, Chaitén y las Guaitecas.
// Fuera de él el servicio no responde, para no convertirse en un proxy abierto
// que gaste la cuota de los proveedores.
const (
	latMin = -44.5
	latMax = -40.5
	lngMin = -75.5
	lngMax = -72.0
)

var ErrFueraDeArea = errors.New("coordinates outside the covered area")

func Validar(lat, lng float64) error {
	if math.IsNaN(lat) || math.IsNaN(lng) ||
		lat < latMin || lat > latMax || lng < lngMin || lng > lngMax {
		return ErrFueraDeArea
	}
	return nil
}
