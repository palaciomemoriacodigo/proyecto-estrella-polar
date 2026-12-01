"""Lecturas pillars, venn y sentence sobre un contenido sintético calculado a mano."""

from __future__ import annotations

import pytest

from estrella import engine as e


def text(s: str) -> dict:
    return {"es": s, "en": s}


def chips(qid, node, dim, items, pick=3, fmt="chips", weight=1.0):
    return {
        "id": qid, "node": node, "format": fmt, "pick": pick, "min": 0, "max": 10, "evidence": 1.0,
        "effects": [], "dims": [dim], "text": text(qid),
        "options": [{"id": i, "text": text(i), "effects": [{"dim": dim, "item": i, "weight": weight}]} for i in items],
    }


def slider(qid, node, dim):
    return {"id": qid, "node": node, "format": "slider", "min": 0, "max": 10, "evidence": 1.0,
            "effects": [{"dim": dim, "weight": 1.0}], "options": [], "dims": [dim], "text": text(qid)}


DOMS = ["a", "b", "c", "d"]
TH = {"provisional": 0.6, "min_dim": 0.3, "complete": 1.0}

CONTENT = {
    "dimensions": [
        {"id": "p", "kind": "affinity", "catalog": "domains", "name": text("p")},
        {"id": "t", "kind": "affinity", "catalog": "domains", "name": text("t")},
        {"id": "s", "kind": "affinity", "catalog": "domains", "name": text("s")},
        {"id": "v", "kind": "selection", "catalog": "values", "name": text("v")},
        {"id": "x.1", "kind": "scale", "name": text("1")},
        {"id": "x.2", "kind": "scale", "name": text("2")},
        {"id": "x.3", "kind": "scale", "name": text("3")},
    ],
    "questions": [
        chips("qp", "venn.n", "p", DOMS),
        chips("qt", "venn.n", "t", DOMS),
        chips("qs", "venn.n", "s", DOMS),
        chips("qv", "frase.n", "v", ["paz", "libertad", "familia"], fmt="rank"),
        slider("q1", "pil.n", "x.1"),
        slider("q2", "pil.n", "x.2"),
        slider("q3", "pil.n", "x.3"),
    ],
    "lenses": [
        {"id": "venn", "status": "active", "group": "g", "order": 1, "thresholds": TH,
         "dimensions": {"p": {"need": 1}, "t": {"need": 1}, "s": {"need": 1}},
         "reading": {"kind": "venn", "scope": "global", "circles": ["p", "t", "s"], "top": 2,
                     "intersections": [{"id": "pt", "dims": ["p", "t"]}]},
         "nodes": [{"id": "venn.n", "lens": "venn", "questions": ["qp", "qt", "qs"], "evidence": {}, "lenses": [], "bridge": False}]},
        {"id": "pil", "status": "active", "group": "g", "order": 2, "thresholds": TH,
         "dimensions": {"x.1": {"need": 1}, "x.2": {"need": 1}, "x.3": {"need": 1}},
         "reading": {"kind": "pillars", "scope": "global", "pillars": ["x.1", "x.2", "x.3"]},
         "nodes": [{"id": "pil.n", "lens": "pil", "questions": ["q1", "q2", "q3"], "evidence": {}, "lenses": [], "bridge": False}]},
        {"id": "frase", "status": "active", "group": "g", "order": 3, "thresholds": TH,
         "dimensions": {"v": {"need": 1}},
         "reading": {"kind": "sentence", "parts": [
             {"id": "porque", "dims": ["v"], "take": 2, "scope": "lens"},
             {"id": "que", "dims": ["p", "s"], "take": 1, "scope": "global"},
         ]},
         "nodes": [{"id": "frase.n", "lens": "frase", "questions": ["qv"], "evidence": {}, "lenses": [], "bridge": False}]},
    ],
    "rules": [],
    "progression": {"xp": {"answer": 0, "nuance": 0, "node_complete": 0, "branch_complete": 0},
                    "levels": [{"id": "a", "xp": 0}], "achievements": []},
}


def derive(answers: dict) -> dict:
    return e.derive(CONTENT, {"seed": 1, "answers": {k: {**v, "at": "1"} for k, v in answers.items()}})


def test_venn_center_intersections_near_and_best():
    r = derive({
        "qp": {"options": ["a", "b"]},
        "qt": {"options": ["a", "b", "c"]},
        "qs": {"options": ["a", "c"]},
    })["readings"]["venn"]
    # top 2 por círculo, con empates en el corte: p={a,b}, t={a,b,c}, s={a,c}
    assert [c["dim"] for c in r["circles"]] == ["p", "t", "s"]
    assert r["center"] == ["a"]
    assert r["intersections"] == [{"id": "pt", "items": ["a", "b"]}]
    assert r["near"] == [{"item": "b", "missing": "s"}, {"item": "c", "missing": "p"}]
    assert [x["item"] for x in r["circles"][1]["top"]] == ["a", "b", "c"]
    assert r["best"] == {"item": "a", "score": 1.0}


def test_venn_without_overlap_reports_emptiest_circle():
    r = derive({"qp": {"options": ["a"]}, "qt": {"options": ["b"]}})["readings"]["venn"]
    assert r["center"] == [] and r["best"] is None
    assert r["emptiest"] == "s"  # sin respuestas: el más vacío


def test_pillars_strongest_and_weakest():
    r = derive({"q1": {"value": 3}, "q2": {"value": 9}, "q3": {"value": 3}})["readings"]["pil"]
    assert r["strongest"] == "x.2"
    assert r["weakest"] == "x.1"  # empate con x.3: gana el primero en orden
    assert r["values"][1]["score"] == pytest.approx(90)


def test_pillars_single_answer_has_no_weakest():
    r = derive({"q2": {"value": 5}})["readings"]["pil"]
    assert r["strongest"] == "x.2" and r["weakest"] is None


def test_sentence_parts_respect_order_and_scope():
    r = derive({
        "qv": {"options": ["libertad", "paz"]},
        "qp": {"options": ["c"]},
        "qs": {"options": ["c", "d"]},
    })["readings"]["frase"]
    assert r["parts"]["porque"] == {"catalog": "values", "items": ["libertad", "paz"]}
    # que = p + s normalizados: c = 1 + 1, d = 1 -> c
    assert r["parts"]["que"] == {"catalog": "domains", "items": ["c"]}


def test_top_with_ties_keeps_everything_tied_at_the_cut():
    assert e.top_with_ties({"a": 1.0, "b": 0.5, "c": 0.5, "d": 0.2}, 2) == [("a", 1.0), ("b", 0.5), ("c", 0.5)]
    assert e.top_with_ties({"a": 1.0, "z": 0.0}, 3) == [("a", 1.0)]


def test_top_with_ties_drops_a_flat_tie():
    flat = {k: 1.0 for k in "abcdefg"}
    assert e.top_with_ties(flat, 3) == []
    assert e.top_with_ties({**flat, "z": 2.0}, 3) == [("z", 2.0)]


def test_spread_and_has_bind_dimensions():
    ix = e.Index(CONTENT)
    d = derive({"q1": {"value": 1}, "q2": {"value": 9}, "q3": {"value": 5}})
    ctx = (ix, d["profile"], d["progress"], d["readings"])
    ok, b = e._cond({"spread": {"dims": ["x.1", "x.2", "x.3"], "gte": 70, "bind_high": "hi", "bind_low": "lo"}}, *ctx)
    assert ok and b == {"hi": {"dim": "x.2"}, "lo": {"dim": "x.1"}}
    assert e._cond({"spread": {"dims": ["x.1", "x.2"], "lte": 50}}, *ctx) == (False, {})
    ok, b = e._cond({"has": {"field": "pil.weakest", "bind": "p"}}, *ctx)
    assert ok and b == {"p": {"dim": "x.1"}}
    assert e._cond({"has": {"field": "venn.best", "bind": "x"}}, *ctx) == (False, {})


def test_quadrant_places_items_by_two_affinities():
    c = {
        **CONTENT,
        "lenses": CONTENT["lenses"] + [{
            "id": "cuad", "status": "active", "group": "g", "order": 9, "thresholds": TH,
            "dimensions": {"p": {"need": 1}, "t": {"need": 1}},
            "reading": {"kind": "quadrant", "scope": "global", "x": "t", "y": "p", "threshold": 0.5, "quadrants": [
                {"id": "genio", "x": "high", "y": "high"}, {"id": "exc", "x": "high", "y": "low"},
                {"id": "cult", "x": "low", "y": "high"}, {"id": "resto", "x": "low", "y": "low"}]},
            "nodes": [{"id": "cuad.n", "lens": "cuad", "questions": [], "evidence": {}, "lenses": [], "bridge": False}],
        }],
    }
    # t: a=1, b=1 (dos respuestas a a), c=0.5 ; p: a=1, d=1
    answers = {"qt": {"options": ["a", "b"], "at": "1"}, "qp": {"options": ["a", "d"], "at": "2"}}
    r = e.derive(c, {"seed": 1, "answers": answers})["readings"]["cuad"]
    assert r["zones"] == {"genio": ["a"], "exc": ["b"], "cult": ["d"], "resto": []}
    assert r["catalog"] == "domains"
    assert [p["item"] for p in r["points"]] == ["a", "b", "d"]
