"""CLI: `estrella validate | build | fixtures [--check] | simulate`."""

from __future__ import annotations

import argparse
import sys

from . import fixtures
from .compile import compile_content, write
from .load import ContentError, load
from .validate import validate


def _load_valid():
    try:
        content = load()
    except ContentError as e:
        _report(e.problems, [])
        sys.exit(1)
    errors, warnings = validate(content)
    _report(errors, warnings)
    if errors:
        sys.exit(1)
    return content


def _report(errors: list[str], warnings: list[str]) -> None:
    for w in warnings:
        print(f"aviso  {w}")
    for e in errors:
        print(f"ERROR  {e}", file=sys.stderr)


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="estrella", description="Contenido de Estrella Polar")
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("validate", help="valida todo content/")
    sub.add_parser("build", help="valida y genera web/public/content.json")
    fx = sub.add_parser("fixtures", help="regenera fixtures/ con el motor de referencia")
    fx.add_argument("--check", action="store_true", help="falla si los fixtures están desactualizados")
    sim = sub.add_parser("simulate", help="simula jugadores al azar y escribe un informe de calibración")
    sim.add_argument("--players", type=int, default=300)
    sim.add_argument("--out", default=None, help="fichero Markdown de salida (por defecto, pantalla)")
    args = parser.parse_args(argv)

    content = _load_valid()
    if args.cmd == "validate":
        print(f"ok  {len(content.lenses)} ramas, {len(content.questions)} preguntas, {len(content.rules)} reglas")
        return
    compiled = compile_content(content)
    if args.cmd == "build":
        out = write(compiled)
        print(f"ok  {out}")
        return
    if args.cmd == "simulate":
        from .simulate import run

        report = run(compiled, args.players)
        if args.out:
            from pathlib import Path

            Path(args.out).write_text(report + "\n", encoding="utf-8")
            print(f"ok  {args.out}")
        else:
            print(report)
        return
    if args.check:
        bad = fixtures.stale(compiled)
        if bad:
            print("ERROR  fixtures desactualizados: " + ", ".join(bad), file=sys.stderr)
            print("       ejecuta `uv run estrella fixtures` y revisa el diff", file=sys.stderr)
            sys.exit(1)
        print("ok  fixtures al día")
        return
    for p in fixtures.write(compiled):
        print(f"ok  {p}")


if __name__ == "__main__":
    main()
