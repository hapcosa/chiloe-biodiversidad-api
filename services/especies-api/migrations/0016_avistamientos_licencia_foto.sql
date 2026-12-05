-- =============================================================================
-- 0016_avistamientos_licencia_foto.sql
-- =============================================================================
-- Licencia de la foto de un encuentro (ADR #35, "Licencias de fotografías" de
-- la Fase 10).
--
-- Hasta ahora, compartir un encuentro publicaba la foto sin que la persona
-- eligiera licencia ni diera permiso explícito. Desde esta migración la elige
-- al compartir, con las opciones de iNaturalist:
--   cc-by (por defecto en los clientes), cc-by-sa, cc-by-nc, cc0 o
--   todos-los-derechos-reservados.
-- Los códigos abiertos son los mismos de `especies.fotos_creditos` (0015), para
-- que promover una foto de encuentro al catálogo copie el código tal cual.
--
-- NULL = sin elegir: las fotos compartidas antes de esto se tratan como "todos
-- los derechos reservados, con permiso de mostrarla", que es lo único que se
-- aceptó implícitamente. Nunca se promueven al catálogo ni sirven para
-- entrenar, salvo que su autor elija una licencia después.
--
-- `permite_entrenamiento` es aparte y opcional aunque una CC BY lo permita: usar
-- la foto para entrenar IA se pregunta explícitamente.
-- =============================================================================

BEGIN;

ALTER TABLE avistamientos
    ADD COLUMN IF NOT EXISTS foto_licencia TEXT
        CHECK (foto_licencia IN ('cc-by', 'cc-by-sa', 'cc-by-nc', 'cc0',
                                 'todos-los-derechos-reservados')),
    ADD COLUMN IF NOT EXISTS permite_entrenamiento BOOLEAN NOT NULL DEFAULT false;

COMMIT;
