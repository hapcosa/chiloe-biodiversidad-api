#!/usr/bin/env bash
# Tests de las rutas públicas del gateway: lectura sin sesión (ADR #29), el
# portal servido en la raíz (ADR #32) y el clima y las mareas de salidas-service (ADR #33, #34).
#
# Levanta nginx con la configuración real (dev, prod y el ConfigMap de K8s)
# delante de dos dobles: un auth-service que acepta solo "Bearer valido" y un
# especies-api que devuelve las cabeceras de identidad que le llegaron. Así se
# comprueba lo que importa del gateway —quién llega con qué identidad— sin
# compilar el C++ ni levantar Postgres.
#
# Uso: services/gateway/tests/lectura_anonima.sh   (requiere Docker)
set -euo pipefail

NGINX_IMAGE="nginx:1.25-alpine"
RAIZ="$(cd "$(dirname "$0")/../../.." && pwd)"
TRABAJO="$(mktemp -d)"
RED="gw-test-$$"
FALLOS=0

limpiar() {
    docker rm -f "${RED}-gw" "${RED}-auth" "${RED}-api" >/dev/null 2>&1 || true
    docker network rm "$RED" >/dev/null 2>&1 || true
    rm -rf "$TRABAJO"
}
trap limpiar EXIT

cat >"$TRABAJO/auth.conf" <<'EOF'
events {}
http {
    server {
        listen 8081;
        location = /api/v1/auth/verify {
            if ($http_authorization = "Bearer valido") {
                add_header X-User-ID 7;
                add_header X-User-Role user;
                return 200 '{"valid":true}';
            }
            return 401 '{"error":"Unauthorized"}';
        }
    }
}
EOF

cat >"$TRABAJO/api.conf" <<'EOF'
events {}
http {
    server {
        listen 9080;
        listen 9081;
        listen 8082;
        location / {
            default_type text/plain;
            return 200 "api id=[$http_x_user_id] role=[$http_x_user_role]\n";
        }
    }
}
EOF

# El ConfigMap de K8s embebe el nginx.conf bajo `nginx.conf: |` con 4 espacios.
awk '/^  nginx.conf: \|/{dentro=1; next} dentro && /^---/{exit} dentro{sub(/^    /, ""); print}' \
    "$RAIZ/infrastructure/kubernetes/base/services/gateway.yml" >"$TRABAJO/k8s.conf"

# Contenido estático mínimo: lo que hornea el Dockerfile (portal en la raíz,
# panel bajo /curaduria/, docs-api.json).
mkdir -p "$TRABAJO/html/curaduria" "$TRABAJO/html/assets"
echo "portal-index" >"$TRABAJO/html/index.html"
echo "portal-asset" >"$TRABAJO/html/assets/app-abc123.js"
echo "panel-index" >"$TRABAJO/html/curaduria/index.html"
echo '{"docs":true}' >"$TRABAJO/html/docs-api.json"

docker network create "$RED" >/dev/null
docker run -d --name "${RED}-auth" --network "$RED" --network-alias auth-service \
    -v "$TRABAJO/auth.conf:/etc/nginx/nginx.conf:ro" "$NGINX_IMAGE" >/dev/null
# El mismo doble responde también como salidas-service (puerto 8082).
docker run -d --name "${RED}-api" --network "$RED" --network-alias especies-api \
    --network-alias salidas-service \
    -v "$TRABAJO/api.conf:/etc/nginx/nginx.conf:ro" "$NGINX_IMAGE" >/dev/null

# Peticiones desde un contenedor en la misma red: no publica puertos en el host.
pedir() {
    docker run --rm --network "$RED" curlimages/curl:8.10.1 -s -o - -w '\n%{http_code}' "$@"
}

esperar() {
    local esperado_codigo="$1" esperado_cuerpo="$2" descripcion="$3"; shift 3
    local salida codigo cuerpo
    salida="$(pedir "$@")"
    codigo="${salida##*$'\n'}"
    cuerpo="${salida%$'\n'*}"
    if [[ "$codigo" == "$esperado_codigo" && "$cuerpo" == *"$esperado_cuerpo"* ]]; then
        echo "  ok   $descripcion"
    else
        echo "  FALLA $descripcion: esperado $esperado_codigo '$esperado_cuerpo', obtenido $codigo '$cuerpo'"
        FALLOS=$((FALLOS + 1))
    fi
}

probar() {
    local nombre="$1" conf="$2" sirve_estaticos="${3:-no}" gw="http://${RED}-gw"
    echo "== $nombre"
    docker rm -f "${RED}-gw" >/dev/null 2>&1 || true
    docker run -d --name "${RED}-gw" --network "$RED" \
        -v "$conf:/etc/nginx/nginx.conf:ro" -v "$TRABAJO/html:/etc/nginx/html:ro" \
        "$NGINX_IMAGE" >/dev/null
    for _ in $(seq 1 30); do
        pedir "$gw/health" >/dev/null 2>&1 && break
        sleep 0.5
    done

    local anonimo="api id=[] role=[]"
    local sesion="api id=[7] role=[user]"

    for ruta in /api/v1/especies /api/v1/especies/3 /api/v1/avistamientos \
                /api/v1/avistamientos/5 "/api/v1/avistamientos/mapa?bbox=1,2,3,4&zoom=8" \
                /api/v1/areas-protegidas /api/v1/portada /api/v1/categorias; do
        esperar 200 "$anonimo" "GET $ruta sin token llega anónimo" "$gw$ruta"
    done

    esperar 200 "$anonimo" "cabeceras X-User-* inventadas por el cliente se descartan" \
        -H 'X-User-Id: 1' -H 'X-User-Role: admin' "$gw/api/v1/especies"
    esperar 200 "$sesion" "GET con token válido llega con identidad" \
        -H 'Authorization: Bearer valido' "$gw/api/v1/especies"
    esperar 401 "" "GET con token inválido sigue siendo 401" \
        -H 'Authorization: Bearer falso' "$gw/api/v1/especies"

    esperar 401 "" "POST sin token se corta en el gateway" \
        -X POST -d '{}' "$gw/api/v1/especies"
    esperar 401 "" "PATCH sin token se corta en el gateway" \
        -X PATCH "$gw/api/v1/avistamientos/3/compartir"
    esperar 401 "" "DELETE sin token se corta en el gateway" \
        -X DELETE "$gw/api/v1/categorias/2"
    esperar 200 "$sesion" "POST con token válido llega con identidad" \
        -X POST -d '{}' -H 'Authorization: Bearer valido' "$gw/api/v1/avistamientos"

    esperar 200 "$anonimo" "GET identificaciones sin token llega anónimo" \
        "$gw/api/v1/avistamientos/5/identificaciones"
    esperar 401 "" "POST identificación sin token se corta en el gateway" \
        -X POST -d '{}' "$gw/api/v1/avistamientos/5/identificaciones"
    esperar 200 "$sesion" "POST identificación con token válido" \
        -X POST -d '{}' -H 'Authorization: Bearer valido' "$gw/api/v1/avistamientos/5/identificaciones"
    esperar 401 "" "rutas no públicas siguen exigiendo sesión" \
        "$gw/api/v1/curaduria/usuarios"

    esperar 200 "$anonimo" "GET clima sin token llega a salidas-service" \
        "$gw/api/v1/clima?lat=-42.48&lng=-73.76"
    esperar 405 "" "el clima es solo lectura" \
        -X POST -d '{}' "$gw/api/v1/clima"
    esperar 200 "$anonimo" "GET mareas sin token llega a salidas-service" \
        "$gw/api/v1/mareas?lat=-42.48&lng=-73.76"
    esperar 405 "" "las mareas son solo lectura" \
        -X DELETE "$gw/api/v1/mareas"

    # El ConfigMap de K8s no sirve estáticos (no hay portal ni panel ahí).
    [[ "$sirve_estaticos" == "si" ]] || return 0

    esperar 200 "portal-index" "/ sirve el portal" "$gw/"
    esperar 200 "portal-index" "una ruta del portal recarga en su index" "$gw/especies/12"
    esperar 200 "portal-asset" "los assets del portal se sirven tal cual" "$gw/assets/app-abc123.js"
    esperar 200 "panel-index" "el panel sigue bajo /curaduria/" "$gw/curaduria/especies/3"
    esperar 200 '"docs":true' "docs-api.json sigue disponible" "$gw/docs-api.json"
    esperar 404 '"code": 404' "una ruta /api/ inexistente es 404 JSON, no el portal" \
        "$gw/api/v1/no-existe"
}

# Sin IPv6 en la red de pruebas de Docker: se comenta el listen [::]:80.
sed 's/^\([[:space:]]*\)listen \[::\]:80;/\1# listen [::]:80;/' \
    "$RAIZ/services/gateway/nginx.dev.conf" >"$TRABAJO/dev.conf"
sed 's/^\([[:space:]]*\)listen \[::\]:80;/\1# listen [::]:80;/' \
    "$RAIZ/services/gateway/nginx.prod.conf" >"$TRABAJO/prod.conf"

probar "nginx.dev.conf" "$TRABAJO/dev.conf" si
probar "nginx.prod.conf" "$TRABAJO/prod.conf" si
probar "kubernetes gateway.yml" "$TRABAJO/k8s.conf"

if ((FALLOS > 0)); then
    echo "$FALLOS comprobaciones fallaron"
    exit 1
fi
echo "Todo en orden"
