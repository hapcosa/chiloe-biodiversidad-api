# salidas-service

Datos externos para planificar una salida al terreno en Chiloé: el
**clima** y las **mareas**; después, eventos (Fase 10 en
[docs/PLAN_FASE_10_SABERES_Y_SALIDAS.md](../../docs/PLAN_FASE_10_SABERES_Y_SALIDAS.md),
ADR #33 y #34 en [docs/PLAN_MAESTRO.md](../../docs/PLAN_MAESTRO.md)).

Go con la biblioteca estándar (`net/http`), Redis como caché del clima y el
schema `salidas` de Postgres para las mareas. Puerto `8082`. El gateway lo
expone sin sesión en `/api/v1/clima` y `/api/v1/mareas`.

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

## `GET /api/v1/mareas?lat=&lng=`

Pleamares y bajamares del **puerto patrón más cercano** (Puerto Montt, Ancud,
Castro o Quellón), según la tabla anual del SHOA.

- Trae las mareas de hoy y mañana (hora de Chile) y, si ninguna de hoy quedó
  atrás todavía, la última de ayer: siempre viene la anterior a "ahora", para
  saber si la marea sube o baja.
- `422` fuera del área; `404` si el puerto más cercano está a más de 50 km;
  `503` si la tabla de ese puerto no está cargada o ya venció.
- `vigente_hasta` es la última marea cargada del puerto: cuando se acerca,
  toca cargar la tabla del año siguiente.
- Los clientes deben citar al SHOA (`fuente`) y mostrar el `aviso`.

```json
{
  "puerto": { "id": "castro", "nombre": "Castro", "lat": -42.4833, "lng": -73.7667 },
  "distancia_km": 1.5,
  "eventos": [
    { "instante": "2026-12-04T06:47:00Z", "tipo": "bajamar", "altura_m": 0.68 },
    { "instante": "2026-12-04T13:03:00Z", "tipo": "pleamar", "altura_m": 6.1 }
  ],
  "vigente_hasta": "2027-12-31T23:10:00Z",
  "fuente": { "nombre": "SHOA", "descripcion": "Tablas de Marea de la Costa de Chile (Pub. SHOA 3009), …", "url": "https://www.shoa.cl/" },
  "aviso": "Predicción astronómica: el viento y la presión pueden adelantar, atrasar o cambiar la altura de la marea. No sirve para navegar."
}
```

### Cargar la tabla del año

El SHOA no tiene API: la tabla anual (Pub. 3009) se pasa a un CSV con una
fila por pleamar o bajamar, **tal como viene en la tabla** (hora en UTC-4, sin
horario de verano):

```csv
puerto,fecha,hora,altura_m
castro,2027-01-01,03:10,0.62
castro,2027-01-01,09:25,5.81
```

`puerto` es el `id` de `salidas.puertos_marea`. No hace falta indicar si es
pleamar o bajamar: se deduce de la altura, y si dos seguidas no alternan el
importador rechaza el archivo indicando las filas. Primero se revisa sin tocar
la base y después se carga (en producción, dentro del contenedor):

```bash
docker exec -i chiloe-salidas salidas-service importar-mareas -revisar - < mareas-2027.csv
docker exec -i chiloe-salidas salidas-service importar-mareas - < mareas-2027.csv
```

Cada puerto se carga en su propia transacción y reemplaza lo que hubiera en el
mismo tramo de fechas, así que reimportar un archivo corregido es seguro.

## Configuración

| Variable | Por defecto | |
|----------|-------------|---|
| `MET_USER_AGENT` | — (obligatoria) | Nombre de la app y URL de contacto; MET Norway bloquea peticiones sin ella |
| `API_PORT` | `8082` | |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` | `localhost` / `6379` / vacío | Sin Redis responde igual, consultando al proveedor cada vez |
| `DB_HOST` / `DB_PORT` / `DB_NAME` / `DB_USER` / `DB_PASSWORD` / `DB_SSLMODE` | `localhost` / `5432` / `chiloe_flora` / `postgres` / `postgres` / `disable` | Las mismas que `especies-api`. Sin Postgres el clima sigue respondiendo y las mareas dan `503` |

Las tablas se crean con `scripts/migrate.sh` (migraciones en `migrations/`,
tracking en `salidas.schema_migrations`); en compose lo corre el contenedor
`salidas-service-migrate` antes de arrancar el servicio.

## Desarrollo

```bash
go test ./...
MET_USER_AGENT="chiloe-dev/0.1 +https://example.org" go run ./cmd
curl 'localhost:8082/api/v1/clima?lat=-42.48&lng=-73.76'
```

`internal/clima/testdata/` guarda una respuesta real de MET Norway (CC BY 4.0)
para que los tests fijen el formato sin salir a internet.
