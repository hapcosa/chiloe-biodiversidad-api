#!/usr/bin/env python3
"""Hook PreToolUse de Claude Code: una sesión no escribe en el worktree de otra.

Incidente que lo motiva (2026-12-09, signalsTrading): dos sesiones hicieron la
misma tarea en el mismo worktree y cada una pisó un archivo de la otra. La
regla "un agente = un worktree" estaba escrita, pero nada la hacía cumplir.

Portable: el mismo archivo sirve en cualquier repo (no depende de dónde estén
los worktrees). Para Edit / Write / MultiEdit / NotebookEdit:

- El archivo no está en un worktree **enlazado** (``git worktree add``) → pasa.
  El checkout principal y los submódulos no se tocan.
- El worktree no tiene reclamo → lo reclama esta sesión y pasa.
- El reclamo es de esta sesión → pasa (y refresca ``last_seen``).
- Reclamo de ``agent: claude`` sin sesión (lo creó ``scripts/agent-task.py
  start``) → lo adopta esta sesión y pasa.
- Reclamo de otra sesión de Claude sin escrituras hace más de
  ``AGENT_CLAIM_TTL_HOURS`` (default 8) → lo adopta: es la misma tarea
  retomada en una sesión nueva. Queda anotado en ``history``.
- Cualquier otro caso (otra sesión activa, o un agente de otra compañía) →
  **bloquea** (exit 2) y explica qué hacer.

Los reclamos viven en ``<git-common-dir>/agent-claims/<worktree>.json``: los
ven todos los worktrees del repo y nunca se commitean. Es el mismo tablero de
``scripts/agent-task.py``.

No cubre escrituras por Bash (sed, heredocs): para eso está la regla escrita.
Ante un error propio deja pasar (fail-open): un hook roto no frena el trabajo.
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

TOUCH_EVERY = timedelta(minutes=5)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _fmt(dt: datetime) -> str:
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def _parse(s: str | None) -> datetime | None:
    try:
        return datetime.strptime(s or "", "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    except ValueError:
        return None


def _ttl() -> timedelta:
    try:
        return timedelta(hours=float(os.environ.get("AGENT_CLAIM_TTL_HOURS", "8")))
    except ValueError:
        return timedelta(hours=8)


def linked_worktree(path: Path) -> tuple[Path, Path] | None:
    """(raíz del worktree enlazado, git-common-dir) o None."""
    d = path.parent
    while not d.is_dir():
        if d.parent == d:
            return None
        d = d.parent
    try:
        out = subprocess.check_output(
            ["git", "-C", str(d), "rev-parse", "--path-format=absolute",
             "--show-toplevel", "--git-dir", "--git-common-dir"],
            text=True, stderr=subprocess.DEVNULL).split("\n")
    except (subprocess.CalledProcessError, FileNotFoundError):
        return None
    top, git_dir, common = (Path(x) for x in out[:3])
    if git_dir == common:          # checkout principal o submódulo
        return None
    return top, common


def save(p: Path, claim: dict) -> None:
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(claim, indent=2, ensure_ascii=False) + "\n")
    os.replace(tmp, p)


def decide(payload: dict) -> tuple[int, str]:
    ti = payload.get("tool_input") or {}
    raw = ti.get("file_path") or ti.get("notebook_path")
    if not raw:
        return 0, ""
    path = Path(raw)
    if not path.is_absolute():
        path = Path(payload.get("cwd") or os.getcwd()) / path
    found = linked_worktree(Path(os.path.normpath(path)))
    if found is None:
        return 0, ""
    wt, common = found
    session = payload.get("session_id") or ""
    claims = common / "agent-claims"
    claims.mkdir(exist_ok=True)
    p = claims / f"{wt.name}.json"
    now = _now()
    if not p.exists():
        save(p, {"task": None, "agent": "claude", "session": session, "worktree": str(wt),
                 "branch": None, "created": _fmt(now), "last_seen": _fmt(now),
                 "note": "reclamado por el hook en la primera escritura"})
        return 0, ""
    claim = json.loads(p.read_text())
    owner = claim.get("session")
    last = _parse(claim.get("last_seen")) or _parse(claim.get("created"))
    is_claude = claim.get("agent") == "claude"
    adopt = is_claude and (not owner or (last is not None and now - last > _ttl()))
    if owner == session or adopt:
        if owner != session:
            if owner:
                claim.setdefault("history", []).append(
                    {"session": owner, "last_seen": claim.get("last_seen")})
            claim["session"] = session
        if owner != session or last is None or now - last > TOUCH_EVERY:
            claim["last_seen"] = _fmt(now)
            save(p, claim)
        return 0, ""
    return 2, (
        f"BLOQUEADO: el worktree {wt} tiene otro dueño "
        f"(agente={claim.get('agent')}, tarea={claim.get('task')}, sesión={owner or '-'}, "
        f"última escritura={claim.get('last_seen') or claim.get('created')}).\n"
        "No escribas acá. Opciones: (1) avisale a ese agente (ListAgents + SendMessage si es "
        "una sesión de Claude Code en esta máquina); (2) pedile al usuario que decida quién "
        "sigue; (3) si el usuario te da la tarea, liberá el reclamo con su OK: "
        f"`scripts/agent-task.py release {wt.name}` (o borrá {p}). "
        "Para trabajar en paralelo, creá tu propio worktree con `scripts/agent-task.py start`."
    )


def main() -> int:
    try:
        payload = json.load(sys.stdin)
        code, msg = decide(payload)
    except Exception as exc:  # noqa: BLE001 — fail-open
        print(f"worktree_owner: error del hook, dejo pasar: {exc}", file=sys.stderr)
        return 0
    if msg:
        print(msg, file=sys.stderr)
    return code


if __name__ == "__main__":
    raise SystemExit(main())
