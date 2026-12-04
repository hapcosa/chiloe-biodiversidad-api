-- Mareas para las salidas (ADR #34). Schema propio dentro del mismo Postgres
-- que especies-api (ADR P3 de la Fase 10): ningún servicio toca las tablas
-- del otro.

BEGIN;

CREATE SCHEMA IF NOT EXISTS salidas;

-- Puertos patrón de las tablas del SHOA (Pub. 3009, tabla I) en la zona.
-- La coordenada es la de la estación de marea, para elegir el más cercano.
CREATE TABLE salidas.puertos_marea (
    id     TEXT PRIMARY KEY CHECK (id ~ '^[a-z0-9_]+$'),
    nombre TEXT NOT NULL,
    lat    DOUBLE PRECISION NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng    DOUBLE PRECISION NOT NULL CHECK (lng BETWEEN -180 AND 180)
);

INSERT INTO salidas.puertos_marea (id, nombre, lat, lng) VALUES
    ('puerto_montt', 'Puerto Montt', -41.4833, -72.9667),
    ('ancud',        'Ancud',        -41.8667, -73.8333),
    ('castro',       'Castro',       -42.4833, -73.7667),
    ('quellon',      'Quellón',      -43.1167, -73.6167);

-- Una fila por pleamar o bajamar. Se carga una vez al año con
-- `salidas-service importar-mareas` desde la tabla anual del SHOA.
CREATE TABLE salidas.mareas_prediccion (
    puerto   TEXT NOT NULL REFERENCES salidas.puertos_marea (id),
    instante TIMESTAMPTZ NOT NULL,
    tipo     TEXT NOT NULL CHECK (tipo IN ('pleamar', 'bajamar')),
    altura_m NUMERIC(4, 2) NOT NULL,
    PRIMARY KEY (puerto, instante)
);

COMMIT;
