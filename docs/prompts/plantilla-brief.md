# Plantilla de brief para un agente

> La usa el agente orquestador para preparar una tarea para otro agente (de la
> misma compañía o de otra). Copiar, completar todo lo que está entre `<>`,
> borrar lo que no aplique. Metodología: `docs/AGENTES.md`.

---

## Tarea `<plan>/<id>` — <título corto>

**Repo:** `<repo>` · **Plan:** `<docs/plans/…md>` · **Agente:** `<claude|codex|kimi|gemini>`

### Antes de tocar nada

```bash
scripts/agent-task.py list                     # si <plan>/<id> ya tiene dueño, PARÁ y avisá
scripts/agent-task.py start <scope> --task <plan>/<id> --agent <agente> [--path <ruta>] [--branch <rama>]
cd <ruta-del-worktree>
git branch --show-current                      # debe decir <rama>
```

Leé primero: `CLAUDE.md` / `AGENTS.md` del repo <y el del módulo, si aplica>.

### Objetivo

<Qué tiene que existir al terminar, en 2–4 líneas. Qué problema resuelve.>

### Decisiones que ya están tomadas (no reabrir)

- `<D-n>`: <una línea> — ver `<plan>` §Decisiones.
- <…>

Si algo de esto parece mal, decilo en el reporte antes de desviarte; no lo
cambies por tu cuenta.

### Alcance

**Archivos que podés tocar:**
- `<ruta>` — <para qué>

**Archivos que NO tocás** (otros agentes trabajan ahí o son compartidos):
- `<ruta>`

**Fuera de alcance:** <lo que no se hace en esta tarea>.

### Criterios de aceptación

- [ ] <comportamiento verificable 1, con el comando o test que lo prueba>
- [ ] <…>
- [ ] Validación: `<comando exacto de tests/lint>` en verde.

### Restricciones

- <prod solo lectura, sin deploy, sin push a la rama principal, etc.>
- Toda decisión propia (default, aproximación, campo omitido) va listada en el
  reporte con su motivo.

### Reporte esperado

1. Archivos tocados.
2. Output de la validación (pegado, no resumido).
3. Decisiones propias y desvíos, cada uno con su porqué.
4. Lo que quedó pendiente o dudoso.
5. Link al PR (abierto, **sin** mergear).
