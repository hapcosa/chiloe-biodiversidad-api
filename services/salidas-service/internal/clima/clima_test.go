package clima

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"salidas-service/internal/area"
)

func f(v float64) *float64 { return &v }
func i(v int) *int         { return &v }

func TestCeldaDe(t *testing.T) {
	c, err := CeldaDe(-42.4823, -73.7627) // Castro
	if err != nil {
		t.Fatal(err)
	}
	if c.Lat != -42.5 || c.Lng != -73.75 || c.Clave() != "-42.50:-73.75" {
		t.Fatalf("celda inesperada: %+v %s", c, c.Clave())
	}

	cerca, _ := CeldaDe(-42.49, -73.77)
	if cerca != c {
		t.Fatalf("dos puntos a 1 km deberían compartir celda: %+v vs %+v", cerca, c)
	}

	for _, punto := range [][2]float64{{-33.45, -70.66}, {-42.5, -80}, {-45, -73.7}} {
		if _, err := CeldaDe(punto[0], punto[1]); !errors.Is(err, area.ErrFueraDeArea) {
			t.Errorf("%v debería estar fuera del área", punto)
		}
	}
}

// horasDesde arma una serie horaria constante desde `inicio` (UTC).
func horasDesde(inicio time.Time, n int, h Hora) []Hora {
	horas := make([]Hora, n)
	for i := range horas {
		horas[i] = h
		horas[i].Instante = inicio.Add(time.Duration(i) * time.Hour)
	}
	return horas
}

func TestArmarBloquesYVeredicto(t *testing.T) {
	// 2026-12-01 10:30 en Chiloé (UTC-3 en verano).
	ahora := time.Date(2026, 12, 1, 13, 30, 0, 0, time.UTC)
	inicio := time.Date(2026, 12, 1, 12, 0, 0, 0, time.UTC) // 09:00 local
	horas := horasDesde(inicio, 48, Hora{
		TempC: 12, VientoMS: 3, RafagasMS: f(6), LluviaMM: f(0), ProbLluvia: f(10), Simbolo: "fair_day",
	})
	// Mañana por la tarde (15:00 local = 18:00 UTC del 2): chubasco fuerte.
	for i := range horas {
		if horas[i].Instante.Equal(time.Date(2026, 12, 2, 18, 0, 0, 0, time.UTC)) {
			horas[i].LluviaMM = f(2.4)
			horas[i].ProbLluvia = f(80)
			horas[i].Simbolo = "heavyrainshowers_day"
		}
	}

	p := Armar(Celda{-42.5, -73.75}, horas, ahora)

	if p.Ahora == nil || p.Ahora.Estado != "despejado" || p.Ahora.VientoKMH != 11 {
		t.Fatalf("ahora inesperado: %+v", p.Ahora)
	}
	if len(p.Dias) != 2 {
		t.Fatalf("esperaba hoy y mañana, obtuve %d días", len(p.Dias))
	}

	hoy := p.Dias[0]
	if hoy.Fecha != "2026-12-01" || len(hoy.Bloques) != 3 || hoy.Bloques[0].Franja != Manana {
		t.Fatalf("hoy inesperado: %s %+v", hoy.Fecha, hoy.Bloques)
	}
	// La mañana de hoy empezó a las 6 pero la serie arranca a las 9: 3 horas.
	if hoy.Veredicto.Nivel != Verde || len(hoy.Veredicto.Motivos) != 0 {
		t.Fatalf("hoy debería ser verde: %+v", hoy.Veredicto)
	}

	manana := p.Dias[1]
	tarde := manana.Bloques[1]
	if tarde.Franja != Tarde || tarde.LluviaMM != 2.4 || tarde.Estado != "chubascos" ||
		tarde.Simbolo != "heavyrainshowers" || *tarde.ProbLluvia != 80 {
		t.Fatalf("tarde de mañana inesperada: %+v", tarde)
	}
	if manana.Veredicto.Nivel != Amarillo || manana.Veredicto.Texto != "Lleva capa" {
		t.Fatalf("mañana debería ser amarillo: %+v", manana.Veredicto)
	}
	if strings.Join(manana.Veredicto.Motivos, "|") != "2,4 mm de lluvia|80 % de probabilidad de lluvia" {
		t.Fatalf("motivos inesperados: %q", manana.Veredicto.Motivos)
	}
}

func TestArmarOmiteFranjasPasadas(t *testing.T) {
	ahora := time.Date(2026, 12, 1, 22, 0, 0, 0, time.UTC) // 19:00 local
	horas := horasDesde(ahora.Add(-time.Hour), 40, Hora{TempC: 10, VientoMS: 2, Simbolo: "cloudy"})

	p := Armar(Celda{-42.5, -73.75}, horas, ahora)
	if len(p.Dias[0].Bloques) != 1 || p.Dias[0].Bloques[0].Franja != Noche {
		t.Fatalf("a las 19:00 solo queda la noche de hoy: %+v", p.Dias[0].Bloques)
	}
	// La noche decide cuando es lo único que queda.
	if p.Dias[0].Veredicto.Nivel != Verde {
		t.Fatalf("veredicto inesperado: %+v", p.Dias[0].Veredicto)
	}
}

func TestVeredictoRojoPorRafagas(t *testing.T) {
	b := []Bloque{
		{Franja: Manana, RafagasKMH: i(30)},
		{Franja: Tarde, RafagasKMH: i(75), VientoKMH: 30},
		{Franja: Noche, RafagasKMH: i(120)}, // de noche no decide
	}
	v := veredictoDe(b)
	if v.Nivel != Rojo || strings.Join(v.Motivos, "|") != "Ráfagas de hasta 75 km/h" {
		t.Fatalf("veredicto inesperado: %+v", v)
	}
}

// Así llega Chiloé desde MET Norway: sin ráfagas ni probabilidad.
func TestVeredictoSinRafagasNiProbabilidad(t *testing.T) {
	ahora := time.Date(2026, 12, 1, 13, 0, 0, 0, time.UTC)
	horas := horasDesde(ahora, 40, Hora{TempC: 10, VientoMS: 8, LluviaMM: f(0), Simbolo: "cloudy"})
	p := Armar(Celda{-42.5, -73.75}, horas, ahora)
	b := p.Dias[0].Bloques[0]
	if b.RafagasKMH != nil || b.ProbLluvia != nil {
		t.Fatalf("sin dato deben quedar nulos, no inventados: %+v", b)
	}
	v := p.Dias[0].Veredicto
	if v.Nivel != Amarillo || strings.Join(v.Motivos, "|") != "Viento de 29 km/h" {
		t.Fatalf("veredicto inesperado: %+v", v)
	}
}

func TestEstadoDe(t *testing.T) {
	casos := map[string]string{
		"clearsky_day": "despejado", "partlycloudy_night": "parcial", "cloudy": "nublado",
		"fog": "niebla", "lightrainshowers_day": "chubascos", "heavyrain": "lluvia",
		"rainandthunder": "tormenta", "sleet": "aguanieve", "lightsnow": "nieve", "": "desconocido",
	}
	for simbolo, esperado := range casos {
		if got := estadoDe(simbolo); got != esperado {
			t.Errorf("estadoDe(%q) = %q, esperado %q", simbolo, got, esperado)
		}
	}
	if severidad("heavyrain") <= severidad("lightrain") || severidad("lightrain") <= severidad("cloudy") {
		t.Error("la severidad debe ordenar por estado e intensidad")
	}
}

const respuestaMetEjemplo = `{"properties":{"timeseries":[
 {"time":"2026-12-01T12:00:00Z","data":{"instant":{"details":{"air_temperature":11.2,"wind_speed":4.0,"wind_speed_of_gust":9.5}},
  "next_1_hours":{"summary":{"symbol_code":"lightrain"},"details":{"precipitation_amount":0.4,"probability_of_precipitation":60.0}}}},
 {"time":"2026-12-04T00:00:00Z","data":{"instant":{"details":{"air_temperature":9.0,"wind_speed":2.0}},
  "next_6_hours":{"summary":{"symbol_code":"cloudy"}}}}
]}}`

func TestMetNorway(t *testing.T) {
	var ua, query string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ua, query = r.UserAgent(), r.URL.RawQuery
		_, _ = w.Write([]byte(respuestaMetEjemplo))
	}))
	defer srv.Close()

	m := NewMetNorway("chiloe-test/1.0 +https://example.org")
	m.BaseURL = srv.URL
	horas, err := m.Pronostico(context.Background(), Celda{-42.5, -73.75})
	if err != nil {
		t.Fatal(err)
	}
	if ua != "chiloe-test/1.0 +https://example.org" || query != "lat=-42.50&lon=-73.75" {
		t.Fatalf("petición inesperada: ua=%q query=%q", ua, query)
	}
	// La entrada de 6 h (sin next_1_hours) se descarta.
	if len(horas) != 1 || *horas[0].RafagasMS != 9.5 || *horas[0].ProbLluvia != 60 || horas[0].Simbolo != "lightrain" {
		t.Fatalf("horas inesperadas: %+v", horas)
	}
}

func TestMetNorwayError(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		http.Error(w, "slow down", http.StatusTooManyRequests)
	}))
	defer srv.Close()

	m := NewMetNorway("x")
	m.BaseURL = srv.URL
	if _, err := m.Pronostico(context.Background(), Celda{-42.5, -73.75}); err == nil ||
		!strings.Contains(err.Error(), "429") {
		t.Fatalf("esperaba error 429, obtuve %v", err)
	}
}

type cacheMemoria struct {
	datos map[string][]byte
	falla bool
}

func (c *cacheMemoria) Get(_ context.Context, k string) ([]byte, error) {
	if c.falla {
		return nil, errors.New("redis caído")
	}
	return c.datos[k], nil
}

func (c *cacheMemoria) Set(_ context.Context, k string, v []byte, _ time.Duration) error {
	if c.falla {
		return errors.New("redis caído")
	}
	c.datos[k] = v
	return nil
}

type proveedorFalso struct {
	llamadas int
	err      error
	celdas   []Celda
}

func (p *proveedorFalso) Pronostico(_ context.Context, c Celda) ([]Hora, error) {
	p.llamadas++
	p.celdas = append(p.celdas, c)
	if p.err != nil {
		return nil, p.err
	}
	return horasDesde(time.Date(2026, 12, 1, 12, 0, 0, 0, time.UTC), 48, Hora{TempC: 12, Simbolo: "cloudy"}), nil
}

func TestServicioCacheaPorCelda(t *testing.T) {
	prov := &proveedorFalso{}
	s := NewServicio(prov, &cacheMemoria{datos: map[string][]byte{}})
	reloj := time.Date(2026, 12, 1, 13, 0, 0, 0, time.UTC)
	s.ahora = func() time.Time { return reloj }

	if _, err := s.Consultar(context.Background(), -42.4823, -73.7627); err != nil {
		t.Fatal(err)
	}
	// Otro punto de la misma celda, 40 minutos después: sale de la caché.
	reloj = reloj.Add(40 * time.Minute)
	p, err := s.Consultar(context.Background(), -42.49, -73.77)
	if err != nil {
		t.Fatal(err)
	}
	if prov.llamadas != 1 || p.Desactualizado {
		t.Fatalf("esperaba 1 llamada al proveedor, hubo %d", prov.llamadas)
	}
	// Al proveedor solo llega la celda, nunca la coordenada exacta.
	if prov.celdas[0] != (Celda{-42.5, -73.75}) {
		t.Fatalf("el proveedor recibió %+v", prov.celdas[0])
	}

	// Pasada la vigencia se vuelve a consultar.
	reloj = reloj.Add(30 * time.Minute)
	if _, err := s.Consultar(context.Background(), -42.49, -73.77); err != nil {
		t.Fatal(err)
	}
	if prov.llamadas != 2 {
		t.Fatalf("pasada la vigencia esperaba otra llamada, hubo %d", prov.llamadas)
	}
}

func TestServicioSirveDesactualizadoSiFallaElProveedor(t *testing.T) {
	prov := &proveedorFalso{}
	s := NewServicio(prov, &cacheMemoria{datos: map[string][]byte{}})
	reloj := time.Date(2026, 12, 1, 13, 0, 0, 0, time.UTC)
	s.ahora = func() time.Time { return reloj }
	if _, err := s.Consultar(context.Background(), -42.5, -73.75); err != nil {
		t.Fatal(err)
	}

	prov.err = errors.New("met.no caído")
	reloj = reloj.Add(3 * time.Hour)
	p, err := s.Consultar(context.Background(), -42.5, -73.75)
	if err != nil {
		t.Fatal(err)
	}
	if !p.Desactualizado || !p.Actualizado.Equal(time.Date(2026, 12, 1, 13, 0, 0, 0, time.UTC)) {
		t.Fatalf("esperaba el pronóstico viejo marcado: %+v %v", p.Desactualizado, p.Actualizado)
	}
}

func TestServicioSinCacheNiProveedor(t *testing.T) {
	s := NewServicio(&proveedorFalso{err: errors.New("caído")}, &cacheMemoria{falla: true})
	if _, err := s.Consultar(context.Background(), -42.5, -73.75); !errors.Is(err, ErrSinDatos) {
		t.Fatalf("esperaba ErrSinDatos, obtuve %v", err)
	}
	// Con Redis caído pero el proveedor arriba, el clima sigue respondiendo.
	s = NewServicio(&proveedorFalso{}, &cacheMemoria{falla: true})
	if _, err := s.Consultar(context.Background(), -42.5, -73.75); err != nil {
		t.Fatalf("Redis caído no debería impedir responder: %v", err)
	}
}

// Respuesta real de MET Norway para la celda de Castro (CC BY 4.0, MET
// Norway), capturada el 2026-12-01: fija el formato que llega para Chiloé.
func TestMetNorwayRespuestaReal(t *testing.T) {
	cuerpo, err := os.ReadFile("testdata/met_castro_2026-12-01.json")
	if err != nil {
		t.Fatal(err)
	}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write(cuerpo)
	}))
	defer srv.Close()

	m := NewMetNorway("x")
	m.BaseURL = srv.URL
	horas, err := m.Pronostico(context.Background(), Celda{-42.5, -73.75})
	if err != nil {
		t.Fatal(err)
	}
	if len(horas) != 60 || horas[0].Simbolo != "clearsky_day" || horas[0].TempC != 12.2 {
		t.Fatalf("serie inesperada: %d horas, primera %+v", len(horas), horas[0])
	}

	p := Armar(Celda{-42.5, -73.75}, horas, time.Date(2026, 12, 1, 12, 30, 0, 0, time.UTC))
	if p.Ahora == nil || len(p.Dias) != 2 || len(p.Dias[1].Bloques) != 3 {
		t.Fatalf("pronóstico incompleto: %+v", p)
	}
	for _, d := range p.Dias {
		if d.Veredicto.Texto == "" {
			t.Errorf("%s sin veredicto", d.Fecha)
		}
	}
}
