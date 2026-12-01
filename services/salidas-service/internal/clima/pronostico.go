package clima

import (
	"fmt"
	"math"
	"strings"
	"time"
	_ "time/tzdata" // la imagen final no trae zoneinfo
)

var zonaChiloe = mustZona("America/Santiago")

func mustZona(nombre string) *time.Location {
	zona, err := time.LoadLocation(nombre)
	if err != nil {
		panic(err)
	}
	return zona
}

type Nivel string

const (
	Verde    Nivel = "verde"
	Amarillo Nivel = "amarillo"
	Rojo     Nivel = "rojo"
)

var textoNivel = map[Nivel]string{
	Verde:    "Buen día para salir",
	Amarillo: "Lleva capa",
	Rojo:     "Mejor otro día",
}

// Regla es pública en la respuesta: el veredicto no es una caja negra, los
// clientes muestran con qué umbrales se decidió.
type Regla struct {
	Nivel     Nivel  `json:"nivel"`
	Condicion string `json:"condicion"`
	cumple    func(b Bloque) bool
	motivo    func(b Bloque) string
}

var Reglas = []Regla{
	{Rojo, "Tormenta eléctrica", func(b Bloque) bool { return b.Estado == "tormenta" },
		func(Bloque) string { return "Tormenta eléctrica" }},
	{Rojo, "Ráfagas de 70 km/h o más", func(b Bloque) bool { return b.RafagasKMH != nil && *b.RafagasKMH >= 70 },
		func(b Bloque) string { return fmt.Sprintf("Ráfagas de hasta %d km/h", *b.RafagasKMH) }},
	{Rojo, "Viento sostenido de 45 km/h o más", func(b Bloque) bool { return b.VientoKMH >= 45 },
		func(b Bloque) string { return fmt.Sprintf("Viento de %d km/h", b.VientoKMH) }},
	{Rojo, "10 mm de lluvia o más en un bloque", func(b Bloque) bool { return b.LluviaMM >= 10 },
		func(b Bloque) string { return fmt.Sprintf("%s mm de lluvia", formatoMM(b.LluviaMM)) }},
	{Amarillo, "Ráfagas de 45 km/h o más", func(b Bloque) bool { return b.RafagasKMH != nil && *b.RafagasKMH >= 45 },
		func(b Bloque) string { return fmt.Sprintf("Ráfagas de hasta %d km/h", *b.RafagasKMH) }},
	{Amarillo, "Viento sostenido de 25 km/h o más", func(b Bloque) bool { return b.VientoKMH >= 25 },
		func(b Bloque) string { return fmt.Sprintf("Viento de %d km/h", b.VientoKMH) }},
	{Amarillo, "1 mm de lluvia o más en un bloque", func(b Bloque) bool { return b.LluviaMM >= 1 },
		func(b Bloque) string { return fmt.Sprintf("%s mm de lluvia", formatoMM(b.LluviaMM)) }},
	{Amarillo, "Probabilidad de lluvia de 50 % o más", func(b Bloque) bool {
		return b.ProbLluvia != nil && *b.ProbLluvia >= 50
	}, func(b Bloque) string { return fmt.Sprintf("%d %% de probabilidad de lluvia", *b.ProbLluvia) }},
}

type Franja string

const (
	Manana Franja = "manana"
	Tarde  Franja = "tarde"
	Noche  Franja = "noche"
)

// Horas locales [desde, hasta) de cada franja. La madrugada queda fuera: nadie
// planifica una salida de observación a las 3 de la mañana.
var franjas = []struct {
	nombre       Franja
	desde, hasta int
}{
	{Manana, 6, 12},
	{Tarde, 12, 18},
	{Noche, 18, 24},
}

type Bloque struct {
	Franja     Franja    `json:"franja"`
	Desde      time.Time `json:"desde"`
	Hasta      time.Time `json:"hasta"`
	TempMinC   float64   `json:"temp_min_c"`
	TempMaxC   float64   `json:"temp_max_c"`
	LluviaMM   float64   `json:"lluvia_mm"`
	ProbLluvia *int      `json:"prob_lluvia"`
	VientoKMH  int       `json:"viento_kmh"`
	// Ráfagas y probabilidad de lluvia vienen nulas fuera de la región nórdica
	// de MET Norway (Chiloé incluido); sus reglas solo aplican cuando hay dato.
	RafagasKMH *int   `json:"rafagas_kmh"`
	Estado     string `json:"estado"`
	Simbolo    string `json:"simbolo"`
}

type Veredicto struct {
	Nivel   Nivel    `json:"nivel"`
	Texto   string   `json:"texto"`
	Motivos []string `json:"motivos"`
}

type Dia struct {
	Fecha     string    `json:"fecha"`
	Veredicto Veredicto `json:"veredicto"`
	Bloques   []Bloque  `json:"bloques"`
}

type Ahora struct {
	Instante  time.Time `json:"instante"`
	TempC     float64   `json:"temp_c"`
	VientoKMH int       `json:"viento_kmh"`
	Estado    string    `json:"estado"`
	Simbolo   string    `json:"simbolo"`
}

type Fuente struct {
	Nombre   string `json:"nombre"`
	Licencia string `json:"licencia"`
	URL      string `json:"url"`
}

var fuenteMet = Fuente{
	Nombre:   "MET Norway",
	Licencia: "CC BY 4.0",
	URL:      "https://api.met.no/",
}

type Pronostico struct {
	Ubicacion      Celda     `json:"ubicacion"`
	Actualizado    time.Time `json:"actualizado"`
	Desactualizado bool      `json:"desactualizado"`
	Ahora          *Ahora    `json:"ahora"`
	Dias           []Dia     `json:"dias"`
	Reglas         []Regla   `json:"reglas"`
	Fuente         Fuente    `json:"fuente"`
}

// Armar convierte la serie horaria en hoy y mañana por franjas, a partir de
// `ahora`. Las franjas de hoy que ya terminaron no se muestran.
func Armar(celda Celda, horas []Hora, ahora time.Time) Pronostico {
	local := ahora.In(zonaChiloe)
	hoy := time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, zonaChiloe)

	p := Pronostico{Ubicacion: celda, Reglas: Reglas, Fuente: fuenteMet, Dias: []Dia{}}

	for _, h := range horas {
		if !h.Instante.Add(time.Hour).After(ahora) {
			continue
		}
		p.Ahora = &Ahora{
			Instante:  h.Instante,
			TempC:     unDecimal(h.TempC),
			VientoKMH: kmh(h.VientoMS),
			Estado:    estadoDe(h.Simbolo),
			Simbolo:   simboloBase(h.Simbolo),
		}
		break
	}

	for d := 0; d < 2; d++ {
		inicioDia := hoy.AddDate(0, 0, d)
		dia := Dia{Fecha: inicioDia.Format("2006-01-02"), Bloques: []Bloque{}}
		for _, f := range franjas {
			desde := inicioDia.Add(time.Duration(f.desde) * time.Hour)
			hasta := inicioDia.Add(time.Duration(f.hasta) * time.Hour)
			if !hasta.After(ahora) {
				continue
			}
			if b, ok := armarBloque(f.nombre, desde, hasta, horas); ok {
				dia.Bloques = append(dia.Bloques, b)
			}
		}
		if len(dia.Bloques) == 0 {
			continue
		}
		dia.Veredicto = veredictoDe(dia.Bloques)
		p.Dias = append(p.Dias, dia)
	}
	return p
}

func armarBloque(franja Franja, desde, hasta time.Time, horas []Hora) (Bloque, bool) {
	b := Bloque{Franja: franja, Desde: desde, Hasta: hasta, TempMinC: math.Inf(1), TempMaxC: math.Inf(-1)}
	var n int
	var vientoMax, lluvia float64
	var rafaga, prob *float64
	peor := ""
	for _, h := range horas {
		if h.Instante.Before(desde) || !h.Instante.Before(hasta) {
			continue
		}
		n++
		b.TempMinC = math.Min(b.TempMinC, h.TempC)
		b.TempMaxC = math.Max(b.TempMaxC, h.TempC)
		vientoMax = math.Max(vientoMax, h.VientoMS)
		if h.RafagasMS != nil && (rafaga == nil || *h.RafagasMS > *rafaga) {
			rafaga = h.RafagasMS
		}
		if h.LluviaMM != nil {
			lluvia += *h.LluviaMM
		}
		if h.ProbLluvia != nil && (prob == nil || *h.ProbLluvia > *prob) {
			prob = h.ProbLluvia
		}
		if severidad(h.Simbolo) > severidad(peor) {
			peor = h.Simbolo
		}
	}
	if n == 0 {
		return Bloque{}, false
	}
	b.TempMinC = unDecimal(b.TempMinC)
	b.TempMaxC = unDecimal(b.TempMaxC)
	b.LluviaMM = unDecimal(lluvia)
	b.VientoKMH = kmh(vientoMax)
	if rafaga != nil {
		r := kmh(*rafaga)
		b.RafagasKMH = &r
	}
	if prob != nil {
		p := int(math.Round(*prob))
		b.ProbLluvia = &p
	}
	b.Estado = estadoDe(peor)
	b.Simbolo = simboloBase(peor)
	return b, true
}

// veredictoDe mira solo mañana y tarde: la noche informa pero no decide una
// salida de día. Si a esta hora solo queda la noche, decide ella.
func veredictoDe(bloques []Bloque) Veredicto {
	deDia := make([]Bloque, 0, len(bloques))
	for _, b := range bloques {
		if b.Franja != Noche {
			deDia = append(deDia, b)
		}
	}
	if len(deDia) == 0 {
		deDia = bloques
	}

	nivel := Verde
	motivos := []string{}
	for _, nivelRegla := range []Nivel{Rojo, Amarillo} {
		for _, r := range Reglas {
			if r.Nivel != nivelRegla {
				continue
			}
			for _, b := range deDia {
				if r.cumple(b) {
					motivos = append(motivos, r.motivo(b))
					break
				}
			}
		}
		if len(motivos) > 0 {
			nivel = nivelRegla
			break
		}
	}
	return Veredicto{Nivel: nivel, Texto: textoNivel[nivel], Motivos: motivos}
}

func simboloBase(simbolo string) string {
	for _, sufijo := range []string{"_day", "_night", "_polartwilight"} {
		simbolo = strings.TrimSuffix(simbolo, sufijo)
	}
	return simbolo
}

// estadoDe resume los ~40 símbolos de MET Norway en los pocos estados que los
// clientes dibujan.
func estadoDe(simbolo string) string {
	s := simboloBase(simbolo)
	switch {
	case s == "":
		return "desconocido"
	case strings.Contains(s, "thunder"):
		return "tormenta"
	case strings.Contains(s, "snow"):
		return "nieve"
	case strings.Contains(s, "sleet"):
		return "aguanieve"
	case strings.Contains(s, "showers"):
		return "chubascos"
	case strings.Contains(s, "rain"):
		return "lluvia"
	case s == "fog":
		return "niebla"
	case s == "cloudy":
		return "nublado"
	case s == "partlycloudy":
		return "parcial"
	default: // clearsky, fair
		return "despejado"
	}
}

var ordenEstados = map[string]int{
	"desconocido": 0, "despejado": 1, "parcial": 2, "nublado": 3, "niebla": 4,
	"chubascos": 5, "lluvia": 6, "aguanieve": 7, "nieve": 8, "tormenta": 9,
}

// severidad ordena primero por estado y desempata por intensidad, para que
// un bloque con "heavyrain" en alguna hora no se muestre como "lightrain".
func severidad(simbolo string) int {
	s := simboloBase(simbolo)
	intensidad := 1
	switch {
	case strings.HasPrefix(s, "light"):
		intensidad = 0
	case strings.HasPrefix(s, "heavy"):
		intensidad = 2
	}
	return ordenEstados[estadoDe(s)]*3 + intensidad
}

func kmh(ms float64) int { return int(math.Round(ms * 3.6)) }

func unDecimal(v float64) float64 { return math.Round(v*10) / 10 }

func formatoMM(v float64) string {
	return strings.Replace(fmt.Sprintf("%.1f", v), ".", ",", 1)
}
