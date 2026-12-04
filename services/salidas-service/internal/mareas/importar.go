package mareas

import (
	"encoding/csv"
	"errors"
	"fmt"
	"io"
	"sort"
	"strconv"
	"strings"
	"time"
)

// Fila es una marea leída del CSV, antes de saber si es pleamar o bajamar.
type Fila struct {
	Puerto   string
	Instante time.Time
	AlturaM  float64
}

var encabezado = []string{"puerto", "fecha", "hora", "altura_m"}

// LeerCSV lee `puerto,fecha,hora,altura_m` (fecha AAAA-MM-DD, hora HH:MM,
// altura en metros con punto decimal). Las tablas del SHOA no cambian de hora
// en verano: `offset` es su huso fijo (UTC-4 en Chile continental).
// Las líneas que empiezan con # se ignoran.
func LeerCSV(r io.Reader, offset time.Duration) ([]Fila, error) {
	lector := csv.NewReader(r)
	lector.Comment = '#'
	lector.FieldsPerRecord = len(encabezado)
	lector.TrimLeadingSpace = true

	cabecera, err := lector.Read()
	if err != nil {
		return nil, fmt.Errorf("header: %w", err)
	}
	for i, campo := range cabecera {
		if strings.TrimSpace(strings.ToLower(campo)) != encabezado[i] {
			return nil, fmt.Errorf("header must be %s", strings.Join(encabezado, ","))
		}
	}

	huso := time.FixedZone("tabla", int(offset.Seconds()))
	var filas []Fila
	for {
		registro, err := lector.Read()
		if errors.Is(err, io.EOF) {
			break
		}
		if err != nil {
			return nil, err
		}
		linea, _ := lector.FieldPos(0)
		instante, err := time.ParseInLocation("2006-01-02 15:04", registro[1]+" "+registro[2], huso)
		if err != nil {
			return nil, fmt.Errorf("line %d: bad date/time %q %q", linea, registro[1], registro[2])
		}
		altura, err := strconv.ParseFloat(registro[3], 64)
		if err != nil || altura < -2 || altura > 10 {
			return nil, fmt.Errorf("line %d: bad height %q", linea, registro[3])
		}
		puerto := strings.TrimSpace(registro[0])
		if puerto == "" {
			return nil, fmt.Errorf("line %d: empty port", linea)
		}
		filas = append(filas, Fila{Puerto: puerto, Instante: instante.UTC(), AlturaM: altura})
	}
	if len(filas) == 0 {
		return nil, errors.New("no rows")
	}
	return filas, nil
}

// Clasificar agrupa por puerto, ordena y marca cada marea como pleamar o
// bajamar comparándola con la siguiente (con la anterior, la última). Las
// tablas no lo dicen: se deduce de la altura. Como pleamar y bajamar se
// alternan siempre, dos seguidas del mismo tipo delatan una fila mal copiada.
func Clasificar(filas []Fila) (map[string][]Evento, error) {
	porPuerto := map[string][]Fila{}
	for _, f := range filas {
		porPuerto[f.Puerto] = append(porPuerto[f.Puerto], f)
	}

	resultado := map[string][]Evento{}
	for puerto, lista := range porPuerto {
		sort.Slice(lista, func(i, j int) bool { return lista[i].Instante.Before(lista[j].Instante) })
		if len(lista) < 2 {
			return nil, fmt.Errorf("%s: need at least two tides", puerto)
		}
		eventos := make([]Evento, len(lista))
		for i, f := range lista {
			var alta bool
			if i+1 < len(lista) {
				alta = f.AlturaM > lista[i+1].AlturaM
			} else {
				alta = f.AlturaM > lista[i-1].AlturaM
			}
			tipo := Bajamar
			if alta {
				tipo = Pleamar
			}
			if i > 0 {
				if !f.Instante.After(lista[i-1].Instante) {
					return nil, fmt.Errorf("%s: duplicated time %s", puerto, f.Instante.Format(time.RFC3339))
				}
				if eventos[i-1].Tipo == tipo || f.AlturaM == lista[i-1].AlturaM {
					return nil, fmt.Errorf("%s: tides at %s and %s do not alternate high/low; check the row",
						puerto, lista[i-1].Instante.Format(time.RFC3339), f.Instante.Format(time.RFC3339))
				}
			}
			eventos[i] = Evento{Instante: f.Instante, Tipo: tipo, AlturaM: f.AlturaM}
		}
		resultado[puerto] = eventos
	}
	return resultado, nil
}
