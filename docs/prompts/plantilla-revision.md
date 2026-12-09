# Plantilla de revisión cruzada

> Para pedirle a un agente que **no escribió** el cambio (idealmente de otra
> compañía) que lo revise. Metodología: `docs/AGENTES.md` §5.

---

## Revisión de `<PR #n | rama>` — tarea `<plan>/<id>`

**Repo:** `<repo>` · **Autor:** `<agente>` · **Revisor:** `<agente>`

### Modo

Solo lectura. No commitees, no pushees, no edites la rama del autor. Si
necesitás correr tests, hacelo en un worktree propio:

```bash
scripts/agent-task.py start review-<scope> --task <plan>/<id>-review --agent <agente> --base origin/<rama-del-autor>
```

### Contexto

- Objetivo de la tarea: <2 líneas o link al brief>.
- Decisiones que aplican: `<D-n>`, … (en `<plan>`). No las cuestiones salvo que
  rompan algo concreto; si es así, explicá qué.
- Diff: `git diff origin/<rama-principal>...origin/<rama-del-autor>`.

### Qué buscar (en este orden)

1. **Correctitud**: casos borde, errores de off-by-one, unidades, zonas
   horarias, concurrencia, nulos.
2. **Reglas del repo** (`CLAUDE.md` / `AGENTS.md`): <las críticas, p. ej.
   paridad con live, RLS por tenant, dinero en enteros, sin look-ahead>.
3. **Tests**: ¿prueban el comportamiento o solo el camino feliz? ¿Falta uno
   que habría fallado antes del cambio?
4. **Seguridad**: secretos, inyección, permisos, datos de otro usuario/tenant.
5. **Lo que el PR dice vs lo que hace**: algo prometido que no está, o algo
   hecho que no se menciona.

No reportes estilo ni gustos salvo que el repo tenga una regla escrita.

### Formato del reporte

Por hallazgo, del más grave al menos grave:

```
[grave|medio|menor] archivo:línea — qué está mal
  Escenario: <entrada/estado concreto> → <resultado incorrecto>
  Sugerencia: <una línea>
```

Al final: "Sin hallazgos graves" o la lista de bloqueantes, y qué **no**
pudiste verificar (p. ej. tests que no corriste).
