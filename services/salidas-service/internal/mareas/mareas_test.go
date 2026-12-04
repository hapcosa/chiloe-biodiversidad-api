package mareas

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"salidas-service/internal/area"
)

// Valores inventados con la forma de una tabla del SHOA (no son datos reales).
const csvEjemplo = `# Castro, inventado para tests
puerto,fecha,hora,altura_m
castro,2026-12-04,03:10,0.62
castro,2026-12-04,09:25,5.81
castro,2026-12-04,15:40,0.95
castro,2026-12-04,21:55,6.10
ancud,2026-12-04,01:00,0.40
ancud,2026-12-04,07:15,3.20
`

func TestLeerCSV(t *testing.T) {
	filas, err := LeerCSV(strings.NewReader(csvEjemplo), -4*time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	if len(filas) != 6 {
		t.Fatalf("esperaba 6 filas, hubo %d", len(filas))
	}
	// 03:10 en UTC-4 son las 07:10 UTC, sin importar el horario de verano.
	if got := filas[0].Instante; !got.Equal(time.Date(2026, 12, 4, 7, 10, 0, 0, time.UTC)) {
		t.Errorf("instante mal convertido: %s", got)
	}
	if filas[1].AlturaM != 5.81 || filas[1].Puerto != "castro" {
		t.Errorf("fila mal leída: %+v", filas[1])
	}
}

func TestLeerCSVRechaza(t *testing.T) {
	casos := map[string]string{
		"sin encabezado":   "castro,2026-12-04,03:10,0.62\n",
		"fecha mala":       "puerto,fecha,hora,altura_m\ncastro,04-12-2026,03:10,0.62\n",
		"altura con coma":  "puerto,fecha,hora,altura_m\ncastro,2026-12-04,03:10,\"0,62\"\n",
		"altura absurda":   "puerto,fecha,hora,altura_m\ncastro,2026-12-04,03:10,62\n",
		"columnas de más":  "puerto,fecha,hora,altura_m\ncastro,2026-12-04,03:10,0.62,x\n",
		"sin filas":        "puerto,fecha,hora,altura_m\n",
		"puerto en blanco": "puerto,fecha,hora,altura_m\n ,2026-12-04,03:10,0.62\n",
	}
	for nombre, contenido := range casos {
		if _, err := LeerCSV(strings.NewReader(contenido), -4*time.Hour); err == nil {
			t.Errorf("%s: debería fallar", nombre)
		}
	}
}

func TestClasificar(t *testing.T) {
	filas, _ := LeerCSV(strings.NewReader(csvEjemplo), -4*time.Hour)
	porPuerto, err := Clasificar(filas)
	if err != nil {
		t.Fatal(err)
	}
	var tipos []string
	for _, e := range porPuerto["castro"] {
		tipos = append(tipos, e.Tipo)
	}
	if strings.Join(tipos, ",") != "bajamar,pleamar,bajamar,pleamar" {
		t.Errorf("tipos inesperados: %v", tipos)
	}
	if got := porPuerto["ancud"]; len(got) != 2 || got[1].Tipo != Pleamar {
		t.Errorf("ancud mal clasificado: %+v", got)
	}
}

func TestClasificarDetectaFilasMalCopiadas(t *testing.T) {
	casos := map[string]string{
		// La tercera altura debería ser baja: quedan dos pleamares seguidas.
		"no alterna":    "castro,2026-12-04,03:10,0.62\ncastro,2026-12-04,09:25,5.81\ncastro,2026-12-04,15:40,5.95\ncastro,2026-12-04,21:55,6.10\n",
		"hora repetida": "castro,2026-12-04,03:10,0.62\ncastro,2026-12-04,03:10,5.81\n",
		"una sola":      "castro,2026-12-04,03:10,0.62\n",
	}
	for nombre, cuerpo := range casos {
		filas, err := LeerCSV(strings.NewReader("puerto,fecha,hora,altura_m\n"+cuerpo), -4*time.Hour)
		if err != nil {
			t.Fatalf("%s: %v", nombre, err)
		}
		if _, err := Clasificar(filas); err == nil {
			t.Errorf("%s: debería fallar", nombre)
		}
	}
}

func TestMasCercano(t *testing.T) {
	p, km, ok := MasCercano(puertosPrueba, -42.47, -73.77) // centro de Castro
	if !ok || p.ID != "castro" || km > 2 {
		t.Errorf("esperaba Castro a menos de 2 km, fue %s a %.1f km", p.ID, km)
	}
	p, _, _ = MasCercano(puertosPrueba, -41.95, -73.85) // Chacao→Ancud
	if p.ID != "ancud" {
		t.Errorf("esperaba Ancud, fue %s", p.ID)
	}
	if _, _, ok := MasCercano(nil, -42, -73); ok {
		t.Error("sin puertos no hay más cercano")
	}
}

var puertosPrueba = []Puerto{
	{ID: "ancud", Nombre: "Ancud", Lat: -41.8667, Lng: -73.8333},
	{ID: "castro", Nombre: "Castro", Lat: -42.4833, Lng: -73.7667},
	{ID: "quellon", Nombre: "Quellón", Lat: -43.1167, Lng: -73.6167},
}

type repoFalso struct {
	eventos []Evento
	err     error
}

func (r repoFalso) Puertos(context.Context) ([]Puerto, error) { return puertosPrueba, r.err }

func (r repoFalso) Eventos(_ context.Context, _ string, desde, hasta time.Time) ([]Evento, error) {
	var res []Evento
	for _, e := range r.eventos {
		if !e.Instante.Before(desde) && e.Instante.Before(hasta) {
			res = append(res, e)
		}
	}
	return res, r.err
}

func (r repoFalso) VigenteHasta(context.Context, string) (time.Time, error) {
	if len(r.eventos) == 0 {
		return time.Time{}, r.err
	}
	return r.eventos[len(r.eventos)-1].Instante, r.err
}

// Mareas cada ~6 h 12 min desde el 3 de diciembre (hora de Chile, UTC-3 en verano).
func serie() []Evento {
	inicio := time.Date(2026, 12, 3, 2, 0, 0, 0, zonaChile)
	var eventos []Evento
	for i := 0; i < 16; i++ {
		tipo, altura := Bajamar, 0.5
		if i%2 == 1 {
			tipo, altura = Pleamar, 5.8
		}
		eventos = append(eventos, Evento{Instante: inicio.Add(time.Duration(i) * 372 * time.Minute).UTC(), Tipo: tipo, AlturaM: altura})
	}
	return eventos
}

func TestConsultar(t *testing.T) {
	s := NewServicio(repoFalso{eventos: serie()})
	// 4 de diciembre a la 01:00 de Chile: aún no hay marea de hoy, así que
	// debe venir la última del 3.
	s.ahora = func() time.Time { return time.Date(2026, 12, 4, 1, 0, 0, 0, zonaChile) }

	m, err := s.Consultar(context.Background(), -42.47, -73.77)
	if err != nil {
		t.Fatal(err)
	}
	if m.Puerto.ID != "castro" || m.Fuente.Nombre != "SHOA" || m.Aviso == "" {
		t.Errorf("respuesta incompleta: %+v", m)
	}
	primera := m.Eventos[0].Instante.In(zonaChile)
	if primera.Day() != 3 || !primera.Before(s.ahora()) {
		t.Errorf("la primera marea debería ser la anterior a ahora, del día 3: %s", primera)
	}
	if len(m.Eventos) < 2 || m.Eventos[1].Instante.In(zonaChile).Day() != 4 {
		t.Errorf("después deberían venir las del 4: %+v", m.Eventos)
	}
	ultima := m.Eventos[len(m.Eventos)-1].Instante.In(zonaChile)
	if ultima.Day() != 5 {
		t.Errorf("la última debería ser de mañana (día 5): %s", ultima)
	}
	if !m.VigenteHasta.Equal(serie()[15].Instante) {
		t.Errorf("vigente_hasta inesperado: %s", m.VigenteHasta)
	}
}

func TestConsultarConMareasDeHoyYaPasadas(t *testing.T) {
	s := NewServicio(repoFalso{eventos: serie()})
	s.ahora = func() time.Time { return time.Date(2026, 12, 4, 18, 0, 0, 0, zonaChile) }
	m, err := s.Consultar(context.Background(), -42.47, -73.77)
	if err != nil {
		t.Fatal(err)
	}
	// Hay mareas de hoy antes de ahora: no hace falta la de ayer.
	if d := m.Eventos[0].Instante.In(zonaChile).Day(); d != 4 {
		t.Errorf("la primera debería ser de hoy, fue del %d", d)
	}
}

func TestConsultarErrores(t *testing.T) {
	ahora := func() time.Time { return time.Date(2026, 12, 4, 12, 0, 0, 0, zonaChile) }
	casos := []struct {
		nombre   string
		repo     repoFalso
		lat, lng float64
		esperado error
	}{
		{"fuera del área", repoFalso{eventos: serie()}, -33.45, -70.66, area.ErrFueraDeArea},
		{"lejos de todo puerto", repoFalso{eventos: serie()}, -44.4, -74.5, ErrSinPuerto},
		{"tabla sin cargar", repoFalso{}, -42.47, -73.77, ErrSinDatos},
		{"base caída", repoFalso{err: errors.New("conexión rechazada")}, -42.47, -73.77, ErrSinDatos},
	}
	for _, c := range casos {
		s := NewServicio(c.repo)
		s.ahora = ahora
		if _, err := s.Consultar(context.Background(), c.lat, c.lng); !errors.Is(err, c.esperado) {
			t.Errorf("%s: esperaba %v, obtuve %v", c.nombre, c.esperado, err)
		}
	}
}

func TestConsultarTablaVencida(t *testing.T) {
	s := NewServicio(repoFalso{eventos: serie()})
	s.ahora = func() time.Time { return time.Date(2027, 1, 10, 12, 0, 0, 0, zonaChile) }
	if _, err := s.Consultar(context.Background(), -42.47, -73.77); !errors.Is(err, ErrSinDatos) {
		t.Errorf("sin mareas para hoy debería ser ErrSinDatos, fue %v", err)
	}
}
