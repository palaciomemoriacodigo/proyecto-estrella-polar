"""Compila el contenido validado a un único JSON que lee la web.

Además de copiar el contenido, precalcula datos derivados que el motor
necesita a menudo (dimensiones de cada pregunta, evidencia por nodo, nodos
puente), para que el navegador no los recalcule y para que escale a cientos de
preguntas sin coste.
"""

from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path

from .load import ROOT, Content
from .validate import question_dims

OUT = ROOT / "web" / "public" / "content.json"


def _dump(model) -> object:
    return model.model_dump(mode="json", exclude_none=True)


def compile_content(c: Content) -> dict:
    lens_dims = {lens.id: set(lens.dimensions) for lens in c.lenses}

    questions = []
    by_node: dict[str, list[dict]] = defaultdict(list)
    for q in c.questions:
        data = _dump(q)
        data["dims"] = question_dims(q)
        questions.append(data)
        by_node[q.node].append(data)

    lenses = []
    for lens in sorted(c.lenses, key=lambda x: (x.group, x.order, x.id)):
        data = _dump(lens)
        nodes = []
        for n in lens.nodes:
            qs = by_node[n.id]
            evidence: dict[str, float] = defaultdict(float)
            for q in qs:
                for d in q["dims"]:
                    evidence[d] += q.get("evidence", 1.0)
            touched = [lid for lid, ds in lens_dims.items() if ds & set(evidence)]
            nodes.append(
                {
                    **_dump(n),
                    "lens": lens.id,
                    "questions": [q["id"] for q in qs],
                    "evidence": dict(sorted(evidence.items())),
                    "lenses": sorted(touched),
                    "bridge": len(touched) >= 2,
                }
            )
        data["nodes"] = nodes
        lenses.append(data)

    return {
        "version": c.meta.version,
        "default_lang": c.meta.default_lang,
        "langs": c.meta.langs,
        "catalogs": {cat.id: _dump(cat) for cat in c.catalogs},
        "dimensions": [_dump(d) for d in c.dimensions],
        "groups": [_dump(g) for g in sorted(c.groups, key=lambda g: g.order)],
        "lenses": lenses,
        "questions": questions,
        "rules": [_dump(r) for r in c.rules],
        "modifiers": [_dump(x) for x in sorted(c.modifiers, key=lambda x: (x.order, x.id))],
        "steps": _dump(c.steps),
        # Ideas y ejercicios de todas las ramas, cada uno con su rama (D67).
        "ideas": [{**_dump(i), "lens": f.lens} for f in sorted(c.ideas, key=lambda f: f.lens) for i in f.ideas],
        "exercises": [{**_dump(f.exercise), "lens": f.lens} for f in sorted(c.ideas, key=lambda f: f.lens) if f.exercise],
        # Temas que cruzan ramas (D82).
        "themes": _dump(c.themes),
        "progression": _dump(c.progression),
        "ui": {k: _dump(v) for k, v in sorted(c.ui.strings.items())},
    }


def write(compiled: dict, out: Path = OUT) -> Path:
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(compiled, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return out
