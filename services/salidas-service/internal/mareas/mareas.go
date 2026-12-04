// Package mareas sirve las pleamares y bajamares del puerto más cercano a
// partir de las tablas anuales del SHOA, cargadas con `importar-mareas`.
package mareas

import (
	"context"
	"errors"
	"log"
	"math"
	"time"

	"salidas-service/internal/area"
)

const (
	Pleamar = "pleamar"
	Bajamar = "bajamar"

	// Más lejos que esto la marea del puerto ya no dice nada útil del lugar.
	DistanciaMaximaKm = 50
)

var (
	ErrSinPuerto = errors.New("no tide port near the coordinates")
	ErrSinDatos  = errors.New("tide predictions unavailable")
)

// Las tablas y la respuesta se piensan en días de Chile, como el clima.
var zonaChile = func() *time.Location {
	z, err := time.LoadLocation("America/Santiago")
	if err != nil {
		panic(err)
	}
	return z
}()

type Puerto struct {
	ID     string  `json:"id"`
	Nombre string  `json:"nombre"`
	Lat    float64 `json:"lat"`
	Lng    float64 `json:"lng"`
}

type Evento struct {
	Instante time.Time `json:"instante"`
	Tipo     string    `json:"tipo"`
	AlturaM  float64   `json:"altura_m"`
}

type Fuente struct {
	Nombre      string `json:"nombre"`
	Descripcion string `json:"descripcion"`
	URL         string `json:"url"`
}

type Mareas struct {
	Puerto       Puerto    `json:"puerto"`
	DistanciaKm  float64   `json:"distancia_km"`
	Eventos      []Evento  `json:"eventos"`
	VigenteHasta time.Time `json:"vigente_hasta"`
	Fuente       Fuente    `json:"fuente"`
	Aviso        string    `json:"aviso"`
}

var fuenteSHOA = Fuente{
	Nombre:      "SHOA",
	Descripcion: "Tablas de Marea de la Costa de Chile (Pub. SHOA 3009), Servicio Hidrográfico y Oceanográfico de la Armada",
	URL:         "https://www.shoa.cl/",
}

const aviso = "Predicción astronómica: el viento y la presión pueden adelantar, atrasar o cambiar la altura de la marea. No sirve para navegar."

type Repositorio interface {
	Puertos(ctx context.Context) ([]Puerto, error)
	// Eventos entre desde (incluido) y hasta (excluido), ordenados por instante.
	Eventos(ctx context.Context, puerto string, desde, hasta time.Time) ([]Evento, error)
	// Último instante cargado del puerto; cero si no hay ninguno.
	VigenteHasta(ctx context.Context, puerto string) (time.Time, error)
}

type Servicio struct {
	repo  Repositorio
	ahora func() time.Time
}

func NewServicio(repo Repositorio) *Servicio {
	return &Servicio{repo: repo, ahora: time.Now}
}

func (s *Servicio) Consultar(ctx context.Context, lat, lng float64) (Mareas, error) {
	if err := area.Validar(lat, lng); err != nil {
		return Mareas{}, err
	}
	puertos, err := s.repo.Puertos(ctx)
	if err != nil {
		log.Printf("mareas puertos: %v", err)
		return Mareas{}, ErrSinDatos
	}
	puerto, km, ok := MasCercano(puertos, lat, lng)
	if !ok || km > DistanciaMaximaKm {
		return Mareas{}, ErrSinPuerto
	}

	ahora := s.ahora()
	inicioHoy, finManana := ventana(ahora)
	// Se pide medio día antes de hoy para tener la marea anterior a "ahora"
	// aunque sea de madrugada: sin ella no se sabe si está subiendo o bajando.
	eventos, err := s.repo.Eventos(ctx, puerto.ID, inicioHoy.Add(-13*time.Hour), finManana)
	if err != nil {
		log.Printf("mareas eventos %s: %v", puerto.ID, err)
		return Mareas{}, ErrSinDatos
	}
	eventos = recortar(eventos, inicioHoy, ahora)
	if len(eventos) == 0 {
		return Mareas{}, ErrSinDatos
	}
	vigente, err := s.repo.VigenteHasta(ctx, puerto.ID)
	if err != nil {
		log.Printf("mareas vigencia %s: %v", puerto.ID, err)
		return Mareas{}, ErrSinDatos
	}

	return Mareas{
		Puerto:       puerto,
		DistanciaKm:  math.Round(km*10) / 10,
		Eventos:      eventos,
		VigenteHasta: vigente.UTC(),
		Fuente:       fuenteSHOA,
		Aviso:        aviso,
	}, nil
}

// ventana devuelve el inicio de hoy y el fin de mañana en hora de Chile.
func ventana(ahora time.Time) (time.Time, time.Time) {
	local := ahora.In(zonaChile)
	inicio := time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, zonaChile)
	return inicio, inicio.AddDate(0, 0, 2)
}

// recortar deja las mareas de hoy y mañana y, si ninguna de hoy quedó atrás,
// la última de ayer: la respuesta siempre trae la marea anterior a "ahora".
func recortar(eventos []Evento, inicioHoy, ahora time.Time) []Evento {
	primera := len(eventos)
	for i, e := range eventos {
		if !e.Instante.Before(inicioHoy) {
			primera = i
			break
		}
	}
	if primera > 0 && (primera == len(eventos) || eventos[primera].Instante.After(ahora)) {
		primera--
	}
	return append([]Evento{}, eventos[primera:]...)
}

// MasCercano elige el puerto a menor distancia (haversine) del punto.
func MasCercano(puertos []Puerto, lat, lng float64) (Puerto, float64, bool) {
	var mejor Puerto
	menor := math.Inf(1)
	for _, p := range puertos {
		if d := distanciaKm(lat, lng, p.Lat, p.Lng); d < menor {
			mejor, menor = p, d
		}
	}
	return mejor, menor, len(puertos) > 0
}

func distanciaKm(lat1, lng1, lat2, lng2 float64) float64 {
	const radioTierraKm = 6371.0
	rad := math.Pi / 180
	dLat := (lat2 - lat1) * rad
	dLng := (lng2 - lng1) * rad
	a := math.Sin(dLat/2)*math.Sin(dLat/2) +
		math.Cos(lat1*rad)*math.Cos(lat2*rad)*math.Sin(dLng/2)*math.Sin(dLng/2)
	return 2 * radioTierraKm * math.Asin(math.Sqrt(a))
}
