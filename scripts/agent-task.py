#!/usr/bin/env python3
"""Tablero de tareas de los agentes: quién tiene cada tarea y en qué worktree.

    scripts/agent-task.py start <scope> --task <id> --agent <nombre> [--path P] [--branch B]
    scripts/agent-task.py list
    scripts/agent-task.py show <scope>
    scripts/agent-task.py release <scope>        # solo con el OK del usuario

Portable: el mismo archivo sirve en cualquier repo (solo stdlib). La
metodología de cada repo está en su CLAUDE.md / AGENTS.md.

``start`` es el boot de tarea con reclamo: se niega si la tarea (``--task``,
p. ej. ``replay-fondeo/A2``) o el worktree ya tienen dueño vivo; si no, crea
el worktree desde la rama por defecto de ``origin`` y anota el reclamo. Dónde:
``--path`` si se da (repos con worktrees hermanos, p. ej. ``../rayadito-foo``);
si no, la carpeta del agente dentro del repo
(``.claude|.codex|.kimi|.gemini/worktrees/<scope>``). Rama: ``--branch`` o
``feat/<scope>``.

Los reclamos viven en ``<git-common-dir>/agent-claims/<scope>.json`` (scope =
nombre de la carpeta del worktree): dentro del ``.git`` compartido, así los ven
todos los worktrees y todos los agentes de esta máquina, y nunca se commitean.
Un reclamo cuyo worktree ya no existe cuenta como vencido (``list`` lo marca y
``start`` lo pisa).

El hook de Claude Code ``.claude/hooks/worktree_owner.py`` usa los mismos
reclamos para bloquear que una sesión escriba en el worktree de otra.
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

AGENT_DIRS = {
    "claude": ".claude/worktrees",
    "codex": ".codex/worktrees",
    "kimi": ".kimi/worktrees",
    "gemini": ".gemini/worktrees",
}


def _git(*args: str, cwd: str | None = None) -> str:
    return subprocess.check_output(["git", *args], cwd=cwd, text=True).strip()


def common_dir(cwd: str | None = None) -> Path:
    return Path(_git("rev-parse", "--path-format=absolute", "--git-common-dir", cwd=cwd))


def main_checkout(cwd: str | None = None) -> Path:
    """Raíz del checkout principal, también desde un worktree o un submódulo."""
    common = common_dir(cwd)
    if common.name == ".git":
        return common.parent
    try:  # submódulo: el gitdir vive en .git/modules/<x> y apunta con core.worktree
        wt = _git("--git-dir", str(common), "config", "core.worktree")
        return (common / wt).resolve()
    except subprocess.CalledProcessError:
        return Path(_git("rev-parse", "--path-format=absolute", "--show-toplevel", cwd=cwd))


def claims_dir(cwd: str | None = None) -> Path:
    d = common_dir(cwd) / "agent-claims"
    d.mkdir(exist_ok=True)
    return d


def load_claims(cwd: str | None = None) -> list[dict]:
    out = []
    for p in sorted(claims_dir(cwd).glob("*.json")):
        try:
            c = json.loads(p.read_text())
        except (OSError, ValueError):
            continue
        c["_file"] = str(p)
        c["_alive"] = bool(c.get("worktree")) and Path(c["worktree"]).is_dir()
        out.append(c)
    return out


def write_claim(scope: str, claim: dict, cwd: str | None = None) -> Path:
    p = claims_dir(cwd) / f"{scope}.json"
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps({k: v for k, v in claim.items() if not k.startswith("_")},
                              indent=2, ensure_ascii=False) + "\n")
    os.replace(tmp, p)
    return p


def default_base(cwd: str | None = None) -> str:
    """``origin/<rama por defecto>`` (master, main, …) según ``origin/HEAD``."""
    try:
        ref = _git("symbolic-ref", "--short", "refs/remotes/origin/HEAD", cwd=cwd)
        if ref:
            return ref
    except subprocess.CalledProcessError:
        pass
    for cand in ("origin/main", "origin/master"):
        try:
            _git("rev-parse", "--verify", "--quiet", cand, cwd=cwd)
            return cand
        except subprocess.CalledProcessError:
            continue
    return "origin/master"


def _now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _fmt(c: dict) -> str:
    state = "vivo" if c["_alive"] else "VENCIDO (worktree borrado)"
    return (f"{Path(c['_file']).stem:28} tarea={c.get('task') or '-':24} "
            f"agente={c.get('agent') or '-':8} rama={c.get('branch') or '-'} "
            f"última={c.get('last_seen') or c.get('created') or '-'} [{state}]")


def cmd_list(_args) -> int:  # noqa: ARG001
    claims = load_claims()
    if not claims:
        print("sin reclamos")
    for c in claims:
        print(_fmt(c))
    return 0


def cmd_show(args) -> int:
    p = claims_dir() / f"{args.scope}.json"
    if not p.exists():
        print(f"{args.scope}: sin reclamo")
        return 1
    print(p.read_text(), end="")
    return 0


def cmd_start(args) -> int:
    agent = args.agent.strip().lower()
    root = main_checkout()
    if args.path:
        wt = Path(args.path)
        wt = (wt if wt.is_absolute() else Path.cwd() / wt).resolve()
    elif agent in AGENT_DIRS:
        wt = root / AGENT_DIRS[agent] / args.scope
    else:
        print(f"--agent {agent}: sin carpeta por defecto; pasá --path", file=sys.stderr)
        return 2
    scope = wt.name
    for c in load_claims():
        if not c["_alive"]:
            continue
        same_scope = Path(c["_file"]).stem == scope
        same_task = args.task and c.get("task") == args.task
        if same_scope or same_task:
            print("YA TIENE DUEÑO — no arranques esta tarea:\n  " + _fmt(c) +
                  f"\n  worktree: {c['worktree']}\n"
                  "Coordiná con ese agente o pedile al usuario que decida.",
                  file=sys.stderr)
            return 3
    branch = args.branch or f"feat/{args.scope}"
    if wt.exists():
        print(f"{wt} ya existe y no tiene reclamo vivo: revisalo antes "
              "(puede ser de otro agente que no usó este script).", file=sys.stderr)
        return 3
    _git("fetch", "origin", cwd=str(root))
    base = args.base or default_base(str(root))
    subprocess.check_call(["git", "worktree", "add", "-b", branch, str(wt), base],
                          cwd=str(root))
    claim = {"task": args.task, "agent": agent, "session": None,
             "worktree": str(wt), "branch": branch, "created": _now(),
             "note": args.note or None}
    p = write_claim(scope, claim)
    print(f"reclamado: {p}\nworktree: {wt}\nrama: {branch} (desde {base})")
    return 0


def cmd_release(args) -> int:
    p = claims_dir() / f"{args.scope}.json"
    if not p.exists():
        print(f"{args.scope}: sin reclamo")
        return 0
    p.unlink()
    print(f"liberado: {args.scope}")
    return 0


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="tablero de tareas de los agentes")
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("start", help="reclamar tarea + crear worktree")
    s.add_argument("scope")
    s.add_argument("--task", required=True, help="id de la tarea en el plan, p. ej. replay-fondeo/A2")
    s.add_argument("--agent", required=True,
                   help="claude, codex, kimi, gemini u otro (con --path)")
    s.add_argument("--path", help="carpeta del worktree (default: la del agente en el repo)")
    s.add_argument("--branch", help="default: feat/<scope>")
    s.add_argument("--base", help="default: origin/<rama por defecto del repo>")
    s.add_argument("--note")
    s.set_defaults(fn=cmd_start)
    sub.add_parser("list", help="reclamos").set_defaults(fn=cmd_list)
    sh = sub.add_parser("show")
    sh.add_argument("scope")
    sh.set_defaults(fn=cmd_show)
    r = sub.add_parser("release", help="borrar un reclamo (con OK del usuario)")
    r.add_argument("scope")
    r.set_defaults(fn=cmd_release)
    args = ap.parse_args(argv)
    return args.fn(args)


if __name__ == "__main__":
    raise SystemExit(main())
