package clima

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

// Hora es una entrada de la serie horaria, ya reducida a lo que usa el
// servicio. Es también lo que se guarda en caché: los bloques y el veredicto
// se calculan al responder, para que "hoy" no incluya horas ya pasadas.
type Hora struct {
	Instante   time.Time `json:"t"`
	TempC      float64   `json:"temp"`
	VientoMS   float64   `json:"viento"`
	RafagasMS  *float64  `json:"rafagas,omitempty"`
	LluviaMM   *float64  `json:"lluvia,omitempty"`
	ProbLluvia *float64  `json:"prob,omitempty"`
	Simbolo    string    `json:"simbolo,omitempty"`
}

type Proveedor interface {
	Pronostico(ctx context.Context, celda Celda) ([]Hora, error)
}

// MetNorway consulta Locationforecast 2.0 "complete" (la variante compact no
// trae ráfagas ni probabilidad de lluvia). Términos: https://api.met.no/doc/TermsOfService
// — User-Agent identificable, caché obligatoria y no más de 4 decimales.
type MetNorway struct {
	BaseURL   string
	UserAgent string
	HTTP      *http.Client
}

func NewMetNorway(userAgent string) *MetNorway {
	return &MetNorway{
		BaseURL:   "https://api.met.no/weatherapi/locationforecast/2.0/complete",
		UserAgent: userAgent,
		HTTP:      &http.Client{Timeout: 10 * time.Second},
	}
}

type respuestaMet struct {
	Properties struct {
		Timeseries []struct {
			Time time.Time `json:"time"`
			Data struct {
				Instant struct {
					Details struct {
						AirTemperature  float64  `json:"air_temperature"`
						WindSpeed       float64  `json:"wind_speed"`
						WindSpeedOfGust *float64 `json:"wind_speed_of_gust"`
					} `json:"details"`
				} `json:"instant"`
				Next1Hours *struct {
					Summary struct {
						SymbolCode string `json:"symbol_code"`
					} `json:"summary"`
					Details struct {
						PrecipitationAmount        *float64 `json:"precipitation_amount"`
						ProbabilityOfPrecipitation *float64 `json:"probability_of_precipitation"`
					} `json:"details"`
				} `json:"next_1_hours"`
			} `json:"data"`
		} `json:"timeseries"`
	} `json:"properties"`
}

func (m *MetNorway) Pronostico(ctx context.Context, celda Celda) ([]Hora, error) {
	url := fmt.Sprintf("%s?lat=%.2f&lon=%.2f", m.BaseURL, celda.Lat, celda.Lng)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", m.UserAgent)
	req.Header.Set("Accept", "application/json")

	res, err := m.HTTP.Do(req)
	if err != nil {
		return nil, fmt.Errorf("met.no request: %w", err)
	}
	defer res.Body.Close()

	if res.StatusCode != http.StatusOK {
		cuerpo, _ := io.ReadAll(io.LimitReader(res.Body, 512))
		return nil, fmt.Errorf("met.no status %d: %s", res.StatusCode, strings.TrimSpace(string(cuerpo)))
	}

	var datos respuestaMet
	if err := json.NewDecoder(io.LimitReader(res.Body, 4<<20)).Decode(&datos); err != nil {
		return nil, fmt.Errorf("met.no decode: %w", err)
	}

	horas := make([]Hora, 0, len(datos.Properties.Timeseries))
	for _, punto := range datos.Properties.Timeseries {
		// Más allá de ~60 h la serie pasa a pasos de 6 h sin next_1_hours: no
		// sirve para bloques de hoy y mañana.
		if punto.Data.Next1Hours == nil {
			continue
		}
		detalle := punto.Data.Instant.Details
		siguiente := punto.Data.Next1Hours
		horas = append(horas, Hora{
			Instante:   punto.Time,
			TempC:      detalle.AirTemperature,
			VientoMS:   detalle.WindSpeed,
			RafagasMS:  detalle.WindSpeedOfGust,
			LluviaMM:   siguiente.Details.PrecipitationAmount,
			ProbLluvia: siguiente.Details.ProbabilityOfPrecipitation,
			Simbolo:    siguiente.Summary.SymbolCode,
		})
	}
	if len(horas) == 0 {
		return nil, fmt.Errorf("met.no returned no hourly data")
	}
	return horas, nil
}
