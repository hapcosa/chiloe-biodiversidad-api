# salidas-service

Datos externos para planificar una salida al terreno en Chiloé: hoy, el
**clima**; después, mareas y eventos (Fase 10 en
[docs/PLAN_FASE_10_SABERES_Y_SALIDAS.md](../../docs/PLAN_FASE_10_SABERES_Y_SALIDAS.md),
ADR #33 en [docs/PLAN_MAESTRO.md](../../docs/PLAN_MAESTRO.md)).

Go con la biblioteca estándar (`net/http`) y Redis como caché. Puerto `8082`.
El gateway lo expone sin sesión en `/api/v1/clima`.

## `GET /api/v1/clima?lat=&lng=`

- La coordenada se lleva a una **celda de 0,05°** (~5 km) antes de consultar
  al proveedor: la ubicación exacta de la persona nunca sale del servidor.
- Solo responde dentro del área de Chiloé y alrededores
  (lat −44,5 a −40,5; lng −75,5 a −72,0); fuera, `422`.
- Caché en Redis por celda: se sirve **1 h** sin volver a preguntar y se
  conserva **24 h** para responder con `"desactualizado": true` si el proveedor
  falla. Sin caché ni proveedor, `503`.

Respuesta (resumida):

```json
{
  "ubicacion": { "lat": -42.5, "lng": -73.75 },
  "actualizado": "2026-12-01T12:26:53Z",
  "desactualizado": false,
  "ahora": { "temp_c": 12.2, "viento_kmh": 20, "estado": "despejado", "simbolo": "clearsky" },
  "dias": [
    {
      "fecha": "2026-12-01",
      "veredicto": { "nivel": "amarillo", "texto": "Lleva capa", "motivos": ["2,4 mm de lluvia"] },
      "bloques": [
        { "franja": "tarde", "temp_min_c": 11.0, "temp_max_c": 14.2, "lluvia_mm": 2.4,
          "prob_lluvia": null, "viento_kmh": 22, "rafagas_kmh": null,
          "estado": "chubascos", "simbolo": "rainshowers" }
      ]
    }
  ],
  "reglas": [{ "nivel": "rojo", "condicion": "Tormenta eléctrica" }],
  "fuente": { "nombre": "MET Norway", "licencia": "CC BY 4.0", "url": "https://api.met.no/" }
}
```

- `dias`: hoy y mañana en franjas mañana (6–12), tarde (12–18) y noche (18–24),
  hora de Chile. Las franjas ya terminadas no aparecen.
- `veredicto`: verde *Buen día para salir* · amarillo *Lleva capa* · rojo *Mejor
  otro día*. Lo deciden mañana y tarde (la noche solo si es lo único que queda),
  con las `reglas` que viajan en la misma respuesta para que los clientes las
  muestren.
- `estado` resume los símbolos de MET Norway en: despejado, parcial, nublado,
  niebla, chubascos, lluvia, aguanieve, nieve, tormenta. `simbolo` es el código
  original sin `_day`/`_night`.
- **`rafagas_kmh` y `prob_lluvia` son `null` en Chiloé**: MET Norway solo los
  publica para la región nórdica. Las reglas de ráfagas y probabilidad quedan
  listas por si se suma otra fuente.
- Los clientes deben mostrar la atribución de `fuente` (CC BY 4.0).

## Configuración

| Variable | Por defecto | |
|----------|-------------|---|
| `MET_USER_AGENT` | — (obligatoria) | Nombre de la app y URL de contacto; MET Norway bloquea peticiones sin ella |
| `API_PORT` | `8082` | |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` | `localhost` / `6379` / vacío | Sin Redis responde igual, consultando al proveedor cada vez |

## Desarrollo

```bash
go test ./...
MET_USER_AGENT="chiloe-dev/0.1 +https://example.org" go run ./cmd
curl 'localhost:8082/api/v1/clima?lat=-42.48&lng=-73.76'
```

`internal/clima/testdata/` guarda una respuesta real de MET Norway (CC BY 4.0)
para que los tests fijen el formato sin salir a internet.
