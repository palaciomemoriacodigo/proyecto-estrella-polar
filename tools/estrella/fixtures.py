"""Fixtures compartidos: estados de jugador -> resultado esperado del motor.

Los genera el motor de referencia en Python a partir del contenido real, y los
tests de TypeScript (Vitest) comprueban que el motor del navegador produce
exactamente lo mismo. Si cambias el contenido o el motor, regenera con
`uv run estrella fixtures`; el CI falla si están desactualizados.
"""

from __future__ import annotations

import json
import random
from pathlib import Path

from .engine import derive, next_node, Index
from .load import ROOT

FIXTURES = ROOT / "fixtures"

T0 = "2026-12-01T10:00:00Z"


def _at(i: int) -> str:
    return f"2026-12-01T10:{i:02d}:00Z"


def _state(**kw) -> dict:
    base = {
        "schemaVersion": 3,
        "contentVersion": "2026.12.0",
        "createdAt": T0,
        "settings": {"lang": "es", "style": "equilibrado"},
        "seed": 48213,
        "answers": {},
        "skipped": [],
        "notes": {},
        "sourcesOpened": [],
        "seenAchievements": [],
        "snapshots": [],
        "steps": [],
    }
    base.update(kw)
    return base


RUEDA = ["salud", "dinero", "carrera", "crecimiento", "familia", "pareja", "amistad", "ocio"]


def random_answers(content: dict, seed: int, share: float) -> dict:
    """Respuestas reproducibles a una fracción de las preguntas, en todos los formatos."""
    rng = random.Random(seed)
    out = {}
    qs = [q for q in content["questions"] if rng.random() < share]
    for i, q in enumerate(qs):
        at = f"2026-12-01T11:{i // 60:02d}:{i % 60:02d}Z"
        if q["format"] == "slider":
            out[q["id"]] = {"value": rng.randint(q["min"], q["max"]), "at": at}
        else:
            ids = [o["id"] for o in q["options"]]
            k = 1 if q["format"] == "dilemma" else rng.randint(1, q.get("pick") or len(ids))
            out[q["id"]] = {"options": rng.sample(ids, k=k), "at": at}
    return out


def scenarios(content: dict) -> dict[str, dict]:
    full = {f"q.rueda.{a}": {"value": v, "at": _at(i)} for i, (a, v) in enumerate(zip(RUEDA, [3, 6, 4, 8, 9, 5, 7, 2]))}
    half = {k: v for k, v in full.items() if k.split(".")[-1] in RUEDA[:4]}
    return {
        "empty": _state(),
        "one-answer": _state(answers={"q.rueda.salud": {"value": 7, "at": _at(1)}}),
        "first-node-lit": _state(answers=half, notes={"q.rueda.salud": "Duermo poco"}),
        "skip-and-retry": _state(
            answers={k: v for k, v in full.items() if not k.endswith("pareja")},
            skipped=["q.rueda.pareja"],
        ),
        "rueda-complete": _state(answers=full, sourcesOpened=["rueda:0"]),
        "with-snapshot": _state(
            answers=full,
            snapshots=[{"id": "s1", "at": _at(0), "label": "Antes", "answers": half}],
        ),
        "with-steps": _state(
            seed=21,
            answers=random_answers(content, 5, 1.0),
            steps=[
                {"id": "k1", "text": "Caminar diez minutos", "prompt": "p.rueda", "created": _at(0), "done": _at(3)},
                {"id": "k2", "text": "Escribir a una amiga", "created": _at(1)},
                {"id": "k3", "text": "sin fecha válida", "created": _at(2), "done": 7},
                "basura",
            ],
        ),
        # Rumbo elegido (La Encrucijada): no cambia el viaje (D76), solo «Tu plan» y el
        # atajo del árbol; una constelación inexistente no cambia nada.
        "with-focus": _state(
            settings={"lang": "es", "style": "equilibrado", "focus": "encrucijada"},
            answers=half,
        ),
        "with-unknown-focus": _state(
            settings={"lang": "es", "style": "equilibrado", "focus": "no-existe"},
            answers=half,
        ),
        # Profundizaciones (D89): tres áreas bajas disparan «importancia»; una se responde alta, otra
        # baja y otra se salta. La de dinero está respondida pero no le toca (un 6): se ignora.
        "with-followups": _state(
            answers={
                **full,
                "f.importa.salud": {"value": 9, "at": _at(20)},
                "f.importa.ocio": {"value": 2, "at": _at(21)},
                "f.importa.dinero": {"value": 10, "at": _at(22)},
            },
            skipped=["f.importa.carrera"],
            notes={"f.importa.salud": "Llevo meses durmiendo mal"},
        ),
        # Cadenas (D90, D91): importancia → confianza → freno → plan, y la coherencia con su hueco.
        "with-chain": _state(
            answers={
                **full,
                "q.valores.top": {"options": ["libertad", "familia", "paz"], "at": _at(19)},
                "f.importa.salud": {"value": 9, "at": _at(20)},
                "f.confia.salud": {"value": 2, "at": _at(21)},
                "f.freno.salud": {"options": ["momento", "energia"], "at": _at(22)},
                "f.plan.salud": {"options": ["anclar"], "at": _at(23)},
                "f.coherencia.valores": {"value": 3, "at": _at(24)},
                "f.coherencia.hueco": {"options": ["gente"], "at": _at(25)},
            },
        ),
        # Todo parejo: la elección forzada deshace el empate (D89).
        "flat-wheel-contrast": _state(
            answers={
                **{f"q.rueda.{a}": {"value": 5, "at": _at(i)} for i, a in enumerate(RUEDA)},
                "f.contraste.cimientos": {"options": ["dinero"], "at": _at(20)},
                "f.contraste.lazos": {"options": ["igual"], "at": _at(21)},
            }
        ),
        "flat-wheel": _state(answers={f"q.rueda.{a}": {"value": 5, "at": _at(i)} for i, a in enumerate(RUEDA)}),
        "garbage-tolerant": _state(
            seed=7,
            answers={
                "q.rueda.salud": {"value": 42, "at": _at(1)},
                "q.ya-no-existe": {"value": 3, "at": _at(2)},
                "q.rueda.dinero": {"value": "mucho", "at": _at(3)},
            },
            skipped=["q.rueda.dinero", "q.inventada"],
            notes={"q.inventada": "x", "q.rueda.salud": "   "},
        ),
        "all-lenses-full-a": _state(seed=11, answers=random_answers(content, 1, 1.0)),
        "all-lenses-full-b": _state(seed=12, answers=random_answers(content, 2, 1.0)),
        "all-lenses-half": _state(seed=13, answers=random_answers(content, 3, 0.5)),
        "all-lenses-sparse": _state(seed=14, answers=random_answers(content, 4, 0.2)),
    }


def rule_cover(content: dict, extra: int = 4, seeds: range = range(1, 300)) -> dict[str, dict]:
    """Partidas completas elegidas para que salte el máximo de reglas y reflexiones
    distintas, y así la paridad Python/TS cubra todas sus condiciones. Se eligen
    solas en cada generación, de modo que siguen sirviendo cuando cambia el contenido."""
    fired: dict[int, set[str]] = {}
    for seed in seeds:
        d = derive(content, _state(seed=seed, answers=random_answers(content, seed, 1.0)))
        ids = {x["id"] for x in d["rules"]["coincidences"] + d["rules"]["tensions"]}
        ids |= {x["id"] for refl in d["modifiers"].values() for x in refl}
        fired[seed] = ids
    covered: set[str] = set()
    out: dict[str, dict] = {}
    for i in range(extra):
        seed = max(fired, key=lambda s: (len(fired[s] - covered), -s))
        if not fired[seed] - covered:
            break
        covered |= fired.pop(seed)
        out[f"rules-cover-{i + 1}"] = _state(seed=seed, answers=random_answers(content, seed, 1.0))
    return out


def build(content: dict) -> dict[str, dict]:
    ix = Index(content)
    out = {}
    for name, state in {**scenarios(content), **rule_cover(content)}.items():
        expected = derive(content, state)
        expected["next_by_lens"] = {lens["id"]: next_node(ix, state, lens["id"]) for lens in ix.active}
        out[name] = {"state": state, "expected": expected}
    return out


def write(content: dict, folder: Path = FIXTURES) -> list[Path]:
    folder.mkdir(parents=True, exist_ok=True)
    paths = []
    for name, data in build(content).items():
        path = folder / f"{name}.json"
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        paths.append(path)
    return paths


def stale(content: dict, folder: Path = FIXTURES) -> list[str]:
    """Nombres de fixtures que no coinciden con lo que genera el motor ahora."""
    bad = []
    for name, data in build(content).items():
        path = folder / f"{name}.json"
        fresh = json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
        if not path.exists() or path.read_text(encoding="utf-8") != fresh:
            bad.append(name)
    return bad
