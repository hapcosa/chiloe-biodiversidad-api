# Fase 10 — Portal web público, salidas y saberes de Chiloé

Plan de trabajo derivado de la sesión del 2026-11-30. Complementa
[PLAN_MAESTRO.md](PLAN_MAESTRO.md) y [PLAN_FASE_9_TURISMO_Y_COMUNIDAD.md](PLAN_FASE_9_TURISMO_Y_COMUNIDAD.md);
las decisiones de arquitectura que salgan de aquí se anotan en el §10 del plan
maestro **en el mismo PR que las implemente**. Las ADR de §2 están *propuestas*,
no aceptadas.

**Hilo conductor**: además de mostrar qué vive en Chiloé, la plataforma ayuda a
**salir** (clima, mareas, eventos cerca) y a **rescatar lo que la gente sabe**
de esas especies (recetas, usos, tradiciones), con moderación asistida por una IA
local barata y con la última palabra siempre en una persona.

---

## 0. Revisión del portal web que armó DeepSeek

Worktree: `~/.local/share/opencode/worktree/a969d4/feat/web-publica-curaduria`,
rama `feat/web-publica-curaduria`, **nada commiteado**.

### Lo que está bien

- `services/web-publica/` (Vite + React + TS) compila: `tsc --noEmit` limpio en el
  portal y en el panel; los 27 tests del panel pasan.
- Buena separación: capa de API (`api/cliente.ts`, `api/tipos.ts`), metadatos de
  reino, formateo de atributos, favoritos en `localStorage`, páginas que calcan las
  pantallas de la APK (inicio, catálogo, ficha, encuentros, guardados).
- El panel conserva rutas y funcionalidad; solo cambia el *shell* y el CSS.

### Lo que hay que corregir antes de un PR

| # | Problema | Por qué importa | Arreglo |
|---|----------|-----------------|---------|
| R1 | **El gateway exige JWT para leer.** `auth-service` responde 401 sin `Authorization` y todas las `location /api/v1/...` de `nginx.*.conf` pasan por `auth_request`. El portal solo funciona en local porque el proxy de Vite salta el gateway | En producción el portal no carga ni una ficha | Lecturas anónimas: `auth_request` "opcional" para `GET` (ver ADR P1). Es cambio de seguridad: PR propio, con tests |
| R2 | `dist/` y `node_modules/` **no están ignorados** (no hay `.gitignore` en `web-publica/` ni regla en el raíz) | Un `git add` los sube | `.gitignore` local |
| R3 | Las fotos de respaldo de Wikimedia se acreditan con `licencia: 'Wikimedia Commons'` y sin autor | Incumple el ADR #28 y la propia CC-BY: hay que citar autor y licencia real | O se completa autor + licencia por foto, o se eliminan y se usan las fotos reales ya cargadas con `fotos_creditos` (recomendado: el catálogo ya tiene fotos abiertas desde el PR #111) |
| R4 | No está integrado al despliegue: el `Dockerfile` del gateway solo compila el panel, no hay `location /` para el portal | No se puede desplegar | Etapa de build extra en el gateway (mismo patrón que el ADR #15) |
| R5 | Portal **y** rediseño del panel en una sola rama (~1.150 líneas de CSS más un servicio nuevo) | Revisión imposible; mezcla riesgos | Dos PRs: `feat/web-publica` y `refactor/panel-rediseno` |
| R6 | El portal no tiene tests; nunca se probó contra datos reales (el backend no llegó a levantar) | Contratos de la API sin verificar (paginación, `fotos_creditos`, coordenadas difuminadas) | Vitest como el panel + una prueba manual contra el stack de dev |
| R7 | No hay ADR del portal público en el plan maestro | Regla del `CLAUDE.md` | ADR P1 (abajo) |
| R8 | ~3,3 MB de imágenes en el repo | Engorda la historia de git para siempre | Si se conservan tras R3, servirlas desde MinIO (`especies-fotos`), no desde el repo |

**Veredicto**: buena base para rescatar, no para mergear tal cual. Es la Fase 10.0.

---

## 1. Decisiones

### Resueltas (2026-11-30)

- **Uso comercial: no.** El proyecto se financia con donaciones y fondos de
  instituciones públicas y privadas. Consecuencia: el plan gratuito de Open-Meteo
  pasa a ser viable (ver §4.1); MET Norway se mantiene como principal porque sus
  términos no dejan zona gris si un financista privado pide visibilidad de marca.
  El ADR #28 (fotos sin NC) **no** se toca: sigue siendo la regla para fotos.
- **`salidas-service` en Go: sí** (ADR P3 aceptado).
- **Licencias: aceptadas tal como están propuestas.** Recetas: CC BY-SA 4.0 por
  defecto, CC BY 4.0 o CC BY-NC-SA 4.0 (§3.2). Fotos de encuentros: las mismas
  opciones que iNaturalist, **incluida "todos los derechos reservados"** ("Licencias
  de fotografías", §3).

- **Lecturas sin login: sí** (ADR P1 aceptado). Se abre solo `GET` en rutas
  públicas; las reglas de anónimo de `especies-api` deciden qué se ve.

### Pendientes

1. **Saberes indígenas**: buscar contacto con alguna organización williche o
   comunidad local para conversar el rescate de recetas tradicionales antes de
   abrir esa categoría (ver §3.2, "consentimiento cultural").

---

## 2. Decisiones propuestas (ADRs a confirmar)

| # | Decisión propuesta | Alternativas | Razón |
|---|--------------------|--------------|-------|
| P1 ✅ aceptada 2026-11-30 | **Portal público SPA** en `services/web-publica/`, compilado en la imagen del gateway y servido en `/`. El gateway deja pasar `GET` **sin token** a rutas públicas (`especies`, `avistamientos`, `areas-protegidas`, `portada`, `categorias`, `recetas`, `eventos`, `clima`): si hay token se verifica y se propagan `X-User-*`; si no, la petición llega anónima y `especies-api` aplica las reglas de anónimo que ya tiene (solo publicadas, solo aprobado+público, coordenadas difuminadas) | SSR con Next.js / mantener todo autenticado | Mismo patrón del ADR #15, sin procesos nuevos. Riesgo: SEO pobre en una SPA; si importa, prerender de fichas en build más adelante |
| P2 | **Recetas y saberes** son contenido de la comunidad con moderación previa, en `especies-api` (comparten especies, storage, moderación y panel). Se registra como excepción explícita al "fuera de alcance: comentarios o foros" del §1: no son conversación, son fichas con autor | Sistema de comentarios genérico / servicio aparte | Necesitan unirse a `especies` y reutilizar la bandeja de moderación ya construida |
| P3 ✅ aceptada 2026-11-30 | **`salidas-service` en Go** (Gin, como `auth-service`) para clima, mareas y eventos: todo es *datos externos que se ingieren, cachean y sirven por ubicación* | Meterlo en `especies-api` | En C++ cada cliente HTTP + JSON + cron cuesta el triple; en Go es la biblioteca estándar. Dominio distinto del catálogo. Usa el mismo Postgres (schema propio) y Redis |
| P4 | **Moderación asistida por IA local**: un worker Python + ONNX Runtime CPU puntúa fotos y textos y **solo ordena y marca** la cola; publicar o rechazar sigue siendo humano | IA que decide sola / API cloud de terceros | Coherente con el ADR #14 y con la preferencia de IA local del §12; volumen bajo (decenas al día) → latencia irrelevante; las fotos no salen del servidor |
| P5 | **Eventos híbridos**: carga curada + envíos de la comunidad + ingesta automática de fuentes con adaptadores; todo lo importado entra `pendiente` hasta que la fuente se marque confiable | Solo manual / solo scraping | No existe una API de eventos que cubra Chiloé rural (ver §4.3) |

---

## 3. Fases

Cada viñeta "PR" es un PR independiente contra `master`, en el orden propuesto.

### Fase 10.0 — Rescatar el portal público (1–2 semanas)

- **PR 1 `fix(gateway): lecturas anónimas en rutas públicas`** ✅ (ADR #29) — `auth_request`
  opcional para `GET` (un `location` interno que devuelve 200 sin headers cuando no
  hay `Authorization`), en `nginx.dev.conf`, `nginx.prod.conf` y el overlay K8s.
  Tests: anónimo ve solo lo publicado; un token inválido sigue dando 401; `POST`
  sigue exigiendo token. ADR P1.
- **Pendiente detectado en el PR 1**: `GET /avistamientos/{id}/identificaciones`
  no comprueba si el encuentro es privado (cualquier sesión ve las
  identificaciones de un encuentro privado ajeno). Aplicar `puedeVerAvistamiento`
  y después abrirlo a lectura anónima.
- **PR 2 `feat(web-publica): portal público v1`** ✅ (ADR #32) — el código de DeepSeek con R2,
  R3, R6 y R8 resueltos, más el build en el `Dockerfile` del gateway (R4).
- **PR 3 `refactor(panel): rediseño visual`** ✅ — el shell nuevo del panel, aparte.
- Paridad con la APK: listar en una tabla qué pantalla de `mobile/src/screens/`
  tiene equivalente web y cuál no (Mapa, Perfil público y Captura quedan fuera de
  v1).

### Fase 10.1 — Clima y mareas para la salida (1–2 semanas)

**Qué ve la persona**: un icono pequeño (☀️/🌦️/🌧️ + temperatura) en la cabecera
del inicio, en la ficha de cada área protegida y en el formulario de encuentro. Al
tocarlo se abre una hoja con:

- **Veredicto amigable** con regla visible: 🟢 *Buen día para salir* · 🟡 *Lleva
  capa* · 🔴 *Mejor otro día* (umbrales de lluvia, viento y ráfagas; las reglas se
  muestran, no son caja negra).
- Hoy y mañana por bloques (mañana / tarde / noche): lluvia (mm y probabilidad),
  viento y ráfagas, temperatura.
- **Mareas**: próxima bajamar y pleamar del puerto más cercano. En Chiloé importa
  más que en casi cualquier lugar: orilla, recolección de algas y mariscos, cruces a
  islas y la mitad de las observaciones costeras dependen de la marea.
- Amanecer y atardecer, calculados en el cliente (sin API).
- "Actualizado hace X h" y atribución del proveedor.

**Cómo funciona**:

- `GET /api/v1/clima?lat=&lng=` en `salidas-service`. La coordenada se redondea a
  una grilla de ~5 km **antes** de consultar al proveedor: la ubicación exacta de la
  persona nunca sale del servidor, y la grilla sirve de clave de caché en Redis
  (TTL 1 h). MET Norway exige cachear y un `User-Agent` identificable, cosas que un
  navegador o una APK no garantizan; por eso pasa por el backend.
- Ubicación: GPS si la persona da permiso → si no, el área protegida o la comuna
  elegida → si no, Castro.
- Mareas: tabla `mareas_prediccion (puerto, instante, tipo, altura_m)` cargada una
  vez al año (ver §4.2) y `GET /api/v1/mareas?lat=&lng=` que elige el puerto más
  cercano.
- APK: el último clima consultado queda en SQLite (offline-first); sin red muestra
  el último con su antigüedad bien visible.

**PRs**: `feat(salidas): servicio base + clima` ✅ (ADR #33) · `feat(web-publica): widget de clima` ✅ ·
`feat(salidas): mareas` ✅ (ADR #34) · `feat(web-publica): mareas en el widget` ✅ · `feat(mobile): widget de clima` ✅ (mobile#57).

**Mareas, cómo quedó** (ADR #34): el SHOA no tiene API y su página rechaza
clientes automatizados, así que la tabla anual (Pub. 3009) se pasa a CSV y se
carga con `salidas-service importar-mareas`. Puertos patrón cargables: Puerto
Montt, Ancud, Castro y Quellón. Hay que recargarla cada año.

**Hallazgo del PR base**: para Chiloé, MET Norway **no publica ráfagas ni
probabilidad de lluvia** (solo existen en su región nórdica). El servicio los
devuelve `null` y el veredicto se decide con lluvia acumulada, viento sostenido
y tormenta. Si las ráfagas resultan importantes para las salidas en bote, se
pueden sumar desde Open-Meteo (que sí las tiene, junto con oleaje) en el PR de
mareas/oleaje.

### Fase 10.2 — Recetas y saberes (3–4 semanas)

**Qué ve la persona**: al final de la ficha de cada especie, una sección **"Saberes
y recetas"** con las recetas aprobadas que la usan (p. ej. el tallo tierno de la
quila, *Chusquea quila*) y el botón **"Comparte tu receta o tradición"**. Página
propia de recetas en el portal y en la app, con filtros *tradicional /
contemporánea*, especie y comuna.

**Modelo** (migración `0017_recetas.sql`; la 0016 quedó para la licencia de fotos de encuentros):

- `recetas`: `titulo`, `tipo` (`tradicional` | `contemporanea`), `historia` (quién
  la enseñó, de qué localidad, en qué época — es el dato de rescate, no un adorno),
  `ingredientes JSONB` (`[{texto, especie_id?, parte_usada?}]`), `pasos JSONB`,
  `fotos_keys`, `comuna` (texto; **sin** coordenadas: el lugar de recolección de
  una especie no tiene por qué quedar publicado), `licencia`,
  `origen_conocimiento` (`personal` | `familiar` | `comunitario`),
  `estado` (`borrador` → `pendiente` → `aprobada` / `rechazada`), `creado_por`
  (de la identidad verificada, ADR #10), `revisado_por`, timestamps.
- `receta_especies (receta_id, especie_id, parte_usada)`: es lo que permite la
  sección al final de la ficha.

**Seguridad — no negociable**:

- **Comestibilidad**: una receta solo puede enlazar especies que una persona de
  curaduría haya marcado comestibles (propiedad en `atributos_especificos`, como
  la comestibilidad que ya existe en Fungi). Especie tóxica o sin dato → la receta
  no se publica sin revisión explícita, y la ficha nunca muestra una receta sobre
  una especie marcada tóxica.
- **Marea roja (FAN)**: toda receta con mariscos o algas de recolección lleva un
  aviso fijo de veda sanitaria con enlace a la autoridad de salud.
- **Conservación**: no se publican recetas que fomenten la extracción de especies
  amenazadas (reusar `utils/conservacion.hpp`, ADR #23) ni protegidas por ley.
- Aviso permanente: "comparte saberes, no reemplaza conocer la especie en
  terreno".

**Consentimiento cultural**: las recetas `comunitario` / indígenas se publican
citando a la comunidad o localidad si quien la sube lo autoriza, y la plataforma no
se adjudica el saber. Antes de abrir esta categoría conviene conversarlo con alguna
organización williche (decisión 4 de §1). Lineamientos de referencia: principios
CARE de gobernanza de datos indígenas.

**Licencias** (propuesta, a confirmar):

- Lo que se protege de una receta es el **texto** (historia, redacción de los
  pasos) y las **fotos**; la lista de ingredientes y el procedimiento en sí, como
  ideas, en general no. Por eso la licencia se elige igual, pero cubre sobre todo
  la historia y las fotos.
- Quien sube elige por receta: **CC BY-SA 4.0 (por defecto)**, CC BY 4.0 o
  CC BY-NC-SA 4.0. BY-SA por defecto porque obliga a que cualquier obra derivada
  siga abierta: protege contra que un tercero tome los saberes y los cierre. NC se
  permite (no hay uso comercial) pero se advierte que impide, por ejemplo, vender
  un recetario impreso para financiar el proyecto sin pedir permiso receta por
  receta.
- Términos de uso al enviar: la persona declara que puede compartir lo que sube y
  da a la plataforma permiso no exclusivo para mostrarlo, aunque elija NC.
- **Saberes `comunitario` / tradicionales**: no son de quien los sube, así que una
  licencia individual no alcanza. Se guarda la licencia de *la redacción y las
  fotos* y, aparte, la atribución a la comunidad o localidad, y se evalúa usar las
  etiquetas **TK (Traditional Knowledge) de Local Contexts**, pensadas para esto.
  Son etiquetas de procedencia y protocolo, no licencias legales, y se acuerdan con
  la comunidad (decisión pendiente 3).
- Columnas: `licencia` (enum de las tres) y `etiquetas_tk JSONB` (vacío salvo
  acuerdo).

**Flujo**: escribir (web o app, con cola offline como los encuentros) → IA puntúa
(Fase 10.3) → bandeja **Recetas** en el panel → curaduría aprueba/rechaza con
motivo. Al principio modera `admin`/`moderator`; *no* se crea una categoría
"Recetas" en `categorias_moderacion` porque el ADR #25 acopla ese eje con la
navegación del catálogo.

**PRs**: migración + endpoints (`GET` público, `POST`/`PATCH` con sesión) ·
bandeja en panel · sección en ficha y formulario (web) · ídem en mobile ·
marcar comestibilidad en las fichas del seed (contenido, curaduría).

### Fase 10.3 — Moderación asistida por IA de bajo consumo (2–3 semanas)

**Principio**: la IA **no publica ni rechaza**. Ordena la cola, pone etiquetas
("posible desnudo", "rostro visible", "no parece naturaleza", "menciona especie
tóxica") y como mucho **oculta de forma provisional** lo de puntaje extremo hasta
que una persona lo vea.

**Arquitectura**: contenedor `moderacion-worker` (Python, ONNX Runtime y
`llama.cpp` en CPU) que consume una cola en Redis (ya está en el stack) cada vez que
se sube una foto de encuentro o una receta, y escribe en `moderacion_ia (objeto,
objeto_id, modelo, version, etiquetas JSONB, puntaje, creado_en)`. El panel muestra
las etiquetas y ordena por riesgo. Límites en compose: `cpus: 1`, `mem_limit: 2g`
— el host es compartido con otro negocio (ADR #13).

| Chequeo | Candidato | Tamaño aprox. | Notas |
|---------|-----------|---------------|-------|
| Desnudos / NSFW en fotos | `Marqo/nsfw-image-detection-384` o ViT cuantizado de `nsfwpy-onnx` (MIT) | 20–60 MB | CPU, cientos de ms |
| Privacidad: rostros, patentes | YuNet (detector de rostros de OpenCV) | < 1 MB | Marca "rostro visible"; no identifica a nadie |
| ¿Es naturaleza? | CLIP pequeño (MobileCLIP / ViT-B/32 ONNX) en *zero-shot*: "planta / animal / hongo / alga" vs "selfie / captura de pantalla / meme" | ~150–350 MB | Filtra basura sin entrenar nada |
| ¿Coincide con la especie? (después) | BioCLIP (entrenado en el árbol de la vida) | ~600 MB | Abre la puerta al reconocimiento de especies del §12; **verificar licencia** |
| Duplicados / fotos robadas | Hash perceptual (pHash) | — | Detecta la misma foto subida dos veces |
| Texto ofensivo en recetas | `Qwen3Guard-0.6B` (Apache 2.0, multilingüe con español) en GGUF vía `llama.cpp` | ~0,5–1 GB RAM | Alternativa: Llama Guard 3 1B |
| Especies tóxicas, enlaces, spam | Reglas deterministas contra el catálogo | — | Lo más importante y lo más barato; va primero |

**Antes de confiar**: armar un set de evaluación con los avistamientos ya
moderados (aprobados/rechazados) y recetas de prueba; medir precisión y recall por
chequeo y elegir umbrales con datos. Guardar siempre la versión del modelo.

**Alternativa si la calidad local no alcanza**: un LLM o API de moderación en la
nube solo para textos (las fotos de encuentros no deberían salir del servidor).
Decidir con el set de evaluación en la mano, no antes.

**PRs**: tabla + cola + worker con reglas deterministas · NSFW + rostros · CLIP de
relevancia · Qwen3Guard para texto · etiquetas en el panel.

### Fase 10.4 — Calendario de eventos con ubicación (3–4 semanas)

**Qué ve la persona**: pestaña **Eventos** en portal y app con lista y mapa,
filtros por comuna, fecha y tipo (fiesta costumbrista, minga, feria, taller,
salida guiada, limpieza de playa, **evento natural**), "cerca de mí" por distancia
y botón "agregar a mi calendario" (`.ics`). Desde la ficha de un área protegida:
"próximos eventos aquí".

**Modelo** (en `salidas-service`): `eventos (titulo, descripcion, tipo, inicio,
fin, rrule, lugar, comuna, lat, lng, url, organizador, fuente, fuente_uid, estado,
especie_ids)`. `fuente` + `fuente_uid` evitan duplicados al reimportar; `rrule`
cubre lo que se repite cada año.

**Fuentes, de más a menos automática** (detalle en §4.3):

1. **Feeds iCal/RSS** de municipalidades y organizaciones (las 10 comunas de
   Chiloé, museos, ONGs). Adaptador ICS genérico: se agrega una URL y listo.
2. **Chile Cultura** (eventos culturales georreferenciados) y **chile.travel**:
   sin API documentada → inspeccionar si exponen JSON o pedir acceso a la
   Subsecretaría / Sernatur antes de recurrir a scraping.
3. **Envíos de la comunidad** (juntas de vecinos, organizadores, guías): un
   formulario y la misma moderación de 10.3. Es la única forma realista de cubrir
   fiestas costumbristas rurales y mingas.
4. **Eventos naturales derivados del propio catálogo**: temporadas de pingüinos,
   ballenas o aves migratorias y floraciones, calculadas desde los encuentros
   aprobados por mes (agregados, nunca puntos — ADR #23). Es lo más original y
   lo que nadie más tiene.
5. **Feriados** vía API pública de feriados de Chile, como contexto.
6. **Carga curada** en el panel: siempre hace falta para corregir y destacar.

**Geocodificación**: lo importado sin coordenadas se geocodifica con Nominatim
(OSM) respetando su política (1 petición/s, caché), y queda `pendiente` si el
resultado es ambiguo.

**Ingesta**: un *job* dentro de `salidas-service` (ticker interno, sin contenedor
cron aparte, como el criterio del ADR #26), cada 6 h, con un adaptador por fuente y
un registro de última corrida y errores visible en el panel.

**PRs**: modelo + `GET` público por bbox/fecha · adaptador ICS · formulario
comunitario + bandeja · pestaña web · pestaña mobile · eventos naturales · export
`.ics`.

### Transversal — Licencias de fotografías (1–2 semanas, junto con 10.2)

Hoy hay tres tipos de foto y solo uno tiene licencia resuelta:

| Foto | Situación actual | Propuesta |
|------|------------------|-----------|
| **Catálogo** (fichas de especie) | Resuelto por el ADR #28: solo CC0 / CC BY / CC BY-SA, con autor, licencia y origen en `fotos_creditos` | Se mantiene. Es la regla que decide si una foto puede *entrar* al catálogo |
| **Encuentros** subidos por usuarios | **Sin licencia.** Al compartir un encuentro (`PATCH .../compartir`) la foto pasa al feed público sin que la persona haya dado ningún permiso explícito ni elegido licencia | Elegir licencia al compartir (abajo) |
| **Recetas** | No existen todavía | La misma licencia que la receta (§3.2) o una aparte para la foto |
| Fotos de respaldo del portal (DeepSeek) | Crédito incompleto (R3) | Se resuelve en 10.0 |

**Fotos de encuentros — propuesta**:

- Al **compartir** un encuentro, la persona elige la licencia de su foto, con las
  mismas opciones que usa iNaturalist para que la comunidad las reconozca:
  **CC BY 4.0 (por defecto)**, CC BY-SA 4.0, CC BY-NC 4.0, CC0 o "todos los
  derechos reservados". Cualquier opción incluye el permiso no exclusivo para que
  la plataforma la muestre; sin ese permiso no se puede compartir.
- Mientras el encuentro sea privado no hace falta licencia: es solo
  almacenamiento.
- **Promover una foto de encuentro al catálogo** (que curaduría la use en la ficha)
  solo se puede si su licencia es CC0, CC BY o CC BY-SA, y al hacerlo se copia el
  crédito a `fotos_creditos`. Así el ADR #28 se aplica igual sin importar de dónde
  venga la foto.
- **Fotos ya compartidas sin licencia**: se tratan como "todos los derechos
  reservados, con permiso de mostrar" (que es lo que se aceptó implícitamente al
  compartir). Nunca se promueven al catálogo ni se usan para entrenar, salvo que
  la persona elija una licencia después desde "Mis encuentros".
- **Uso para entrenar IA** (reconocimiento de especies del §12, Fase 10.3):
  casilla **aparte y opcional** (`permite_entrenamiento`), aunque una CC BY lo
  permita técnicamente. Es lo que se espera por respeto y lo que genera confianza.
- **Personas en la foto**: si YuNet marca "rostro visible" (10.3), la moderación
  pide recortar o rechaza: la imagen de terceros no es algo que el autor pueda
  licenciar.
- Se muestra el crédito ("© Autor · CC BY") debajo de toda foto pública, en web y
  app (ya existen `PieDeFoto.tsx` y `utils/creditos.ts` en mobile para esto).
  El autor es el nombre de la cuenta solo si su perfil es público, y si no,
  "Persona de la comunidad" (ADR #36; `autor_nombre` en la API ✅).
- A futuro, el mismo campo permite exportar encuentros a GBIF o iNaturalist, que
  solo aceptan ciertas licencias abiertas.

**Por qué "todos los derechos reservados" está disponible**: para que fotógrafos
de naturaleza consagrados se animen a publicar en la app sin regalar su trabajo.
Lo que más les importa, y que el plan cubre:

- Crédito siempre visible, con enlace opcional a su portafolio desde el perfil
  público (ADR #21).
- Su foto no entra al catálogo ni sirve para entrenar IA sin que lo autoricen.
- Al público se sirve una versión reducida (p. ej. 1600 px de lado mayor); el
  original queda privado en MinIO.
- Al quitar el EXIF sensible (GPS, número de serie) se **conservan** los campos de
  autor y copyright.
- Botón "pedir permiso de uso", que contacta al autor sin exponer su correo.

**Modelo**: migración en `avistamientos`: `foto_licencia` (enum, `NULL` = sin
elegir) y `permite_entrenamiento BOOLEAN DEFAULT false`. `fromJson` no las acepta
en `POST`/`PATCH` genérico: solo `.../compartir` y un endpoint
`.../licencia` del dueño (mismo criterio que el ADR #19).

**PRs**: migración + endpoints ✅ (ADR #35, migración 0016) · selector de licencia en el flujo de compartir
(mobile) ✅ · crédito visible en feed y fichas (web y mobile) ✅ (ADR #36) · "promover a catálogo"
en el panel con validación de licencia ✅ (ADR #37).

---

## 4. Investigación de opciones

### 4.1 Clima

| Opción | Costo / términos | A favor | En contra | Uso propuesto |
|--------|------------------|---------|-----------|---------------|
| **MET Norway Locationforecast 2.0** | Gratis, **uso comercial permitido**, datos CC BY 4.0. Exige `User-Agent` identificable y cachear | Global, buena calidad, términos claros | Hay que pasar por backend (UA + caché) | **Principal** |
| **Open-Meteo** (pronóstico + marino) | Gratis solo **no comercial** (< 10.000 llamadas/día), plan pago para comercial; datos CC BY 4.0 | Sin key, API muy cómoda, oleaje y marejadas | Sin garantías de servicio en el plan gratuito | **Oleaje para salidas en bote** (viable: el proyecto es no comercial) y respaldo si MET Norway falla |
| **Dirección Meteorológica de Chile** (servicios JSON de climatologia.meteochile.gob.cl) | Servicios con usuario + token; no se encontró cómo pedirlo | Observación real de estaciones chilenas (p. ej. Mocopulli) | Proceso de acceso por confirmar | "Ahora mismo en la estación X", fase posterior |

### 4.2 Mareas

| Opción | Estado | Comentario |
|--------|--------|------------|
| **Tablas de marea del SHOA** (publicación anual oficial, incluye puertos de Chiloé) | **No hay API pública**; se publican como documento anual (Pub. 3009, a la venta en tienda.shoa.cl); datos para fines científicos por solicitud a CENDHOC (cendhoc@shoa.cl). La página web responde 403 a clientes automatizados | **Elegida (2026-12-04, ADR #34)**: el proyecto es sin fines de lucro y se cita al SHOA. Se carga una vez al año a `salidas.mareas_prediccion` |
| Predicción armónica propia (modelos globales como FES/TPXO) | Factible técnicamente | Poco precisa en el mar interior de Chiloé y con licencias académicas; no recomendado |
| APIs comerciales de mareas | De pago | Plan B si el SHOA no autoriza |

### 4.3 Eventos

| Opción | Estado verificado | Sirve para Chiloé |
|--------|-------------------|-------------------|
| Eventbrite | La búsqueda pública de eventos **se apagó en 2019–2020**; solo por organizador/ID | No |
| Ticketmaster Discovery | Cobertura en Chile **sin confirmar**; orientada a grandes recintos | Casi seguro que no |
| Eventos de Facebook/Meta | Sin búsqueda pública por API | No |
| Chile Cultura (chilecultura.gob.cl) | Eventos georreferenciados; **sin API documentada** | Sí, si conseguimos acceso |
| chile.travel (Sernatur) | Página de eventos; sin API conocida | Parcial |
| Feeds iCal/RSS municipales | Depende de cada municipio | Sí, cuando existan |
| Agregadores open source chilenos (scraping) | Existen como referencia | Referencia, no dependencia |
| API de feriados de Chile | Pública y gratuita | Contexto |
| Envíos de la comunidad | Lo construimos nosotros | **Sí: la fuente principal para lo rural** |
| Eventos naturales desde nuestros datos | Lo construimos nosotros | **Sí: diferenciador** |

Conclusión: no existe una API "enchufar y listo" para Chiloé. Lo más automático
que se puede lograr es un ingestor con adaptadores (ICS primero) + comunidad +
eventos naturales calculados.

### 4.4 Pendiente de verificar (no lo pude confirmar)

- Cómo obtener token de la DMC.
- ~~Licencia y forma de acceso a las tablas del SHOA para republicar.~~ Resuelto: se usan citando la fuente (ADR #34).
- Si Chile Cultura expone algún endpoint JSON o feed.
- Licencia de BioCLIP y rendimiento real de Qwen3Guard-0.6B en español (benchmark
  propio con textos chilotes).

---

## 5. Riesgos

| Riesgo | Mitigación |
|--------|------------|
| Una receta provoca una intoxicación | Solo especies marcadas comestibles por curaduría, aviso de marea roja, moderación previa obligatoria, aviso legal |
| Apropiación de saberes indígenas | Consentimiento y atribución explícitos, conversar con organizaciones williche antes de abrir la categoría |
| Recetas que fomentan extraer especies amenazadas | Bloqueo por estado de conservación (ADR #23) |
| La IA rechaza contenido legítimo o deja pasar basura | La IA no decide; set de evaluación y umbrales medidos |
| El worker de IA ahoga al host compartido | Límites de CPU/RAM, procesamiento en cola, modelos cuantizados |
| Términos del proveedor de clima cambian | Proveedor detrás de `salidas-service`: cambiarlo no toca los clientes |
| Abrir lecturas anónimas expone algo que hoy no se ve | Las reglas de anónimo ya viven en `especies-api` (ADR #17, #19, #23); PR propio con tests de lo que **no** se debe ver |
| Eventos importados desactualizados o duplicados | `fuente_uid`, `pendiente` por defecto, registro de errores de ingesta |

---

## 6. Orden recomendado

```
10.0 Portal público ──► 10.1 Clima y mareas ──► 10.2 Recetas ──► 10.3 IA moderación
                                   │                    ▲               │
                                   └──► 10.4 Eventos ───┴───────────────┘
                                        (usa la moderación de 10.3 para envíos comunitarios)
```

1. **10.0** primero: sin lecturas anónimas no hay dónde mostrar nada de lo demás.
2. **10.1** es lo más barato y visible, y crea `salidas-service`, que reutiliza 10.4.
3. **10.2** antes que 10.3: las reglas deterministas (comestibilidad, conservación)
   protegen desde el día uno y la IA se suma encima cuando haya datos para medirla.
4. **10.4** al final porque depende del servicio de 10.1 y de la moderación de
   10.3 para los envíos de la comunidad.
