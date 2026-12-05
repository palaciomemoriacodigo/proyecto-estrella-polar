"""Tests del motor con un contenido sintético pequeño, calculado a mano."""

from __future__ import annotations

import copy
import math
import random

import pytest

from estrella import engine as e


def text(s: str) -> dict:
    return {"es": s, "en": s}


def make_content() -> dict:
    """Dos ramas activas que comparten `talento` (nodo puente) y una sellada."""
    dims = [
        {"id": "s.a", "kind": "scale", "name": text("A")},
        {"id": "s.b", "kind": "scale", "name": text("B")},
        {"id": "s.c", "kind": "scale", "name": text("C")},
        {"id": "talento", "kind": "affinity", "catalog": "domains", "name": text("T")},
        {"id": "valores", "kind": "selection", "catalog": "values", "name": text("V")},
    ]
    questions = [
        {"id": "q1", "node": "uno.n1", "format": "slider", "min": 0, "max": 10, "evidence": 1.0,
         "effects": [{"dim": "s.a", "weight": 1.0}], "options": [], "dims": ["s.a"], "text": text("q1")},
        {"id": "q2", "node": "uno.n1", "format": "slider", "min": 0, "max": 10, "evidence": 1.0,
         "effects": [{"dim": "s.a", "weight": 3.0}, {"dim": "s.b", "weight": 1.0}], "options": [],
         "dims": ["s.a", "s.b"], "text": text("q2")},
        {"id": "q3", "node": "uno.n2", "format": "dilemma", "min": 0, "max": 10, "evidence": 1.0, "effects": [],
         "options": [
             {"id": "alto", "text": text("alto"), "effects": [{"dim": "s.c", "value": 1.0, "weight": 1.0}]},
             {"id": "bajo", "text": text("bajo"), "effects": [{"dim": "s.c", "value": 0.0, "weight": 1.0}]},
         ], "dims": ["s.c"], "text": text("q3")},
        {"id": "q4", "node": "dos.n1", "format": "chips", "pick": 2, "min": 0, "max": 10, "evidence": 2.0,
         "effects": [], "options": [
             {"id": "ens", "text": text("ens"), "effects": [{"dim": "talento", "item": "ensenar", "weight": 1.0}]},
             {"id": "ana", "text": text("ana"), "effects": [{"dim": "talento", "item": "analizar", "weight": 2.0}]},
             {"id": "cre", "text": text("cre"), "effects": [{"dim": "talento", "item": "crear", "weight": 1.0}]},
         ], "dims": ["talento"], "text": text("q4")},
        {"id": "q5", "node": "dos.n1", "format": "rank", "pick": 3, "min": 0, "max": 10, "evidence": 1.0,
         "effects": [], "options": [
             {"id": "lib", "text": text("lib"), "effects": [{"dim": "valores", "item": "libertad", "weight": 1.0}]},
             {"id": "paz", "text": text("paz"), "effects": [{"dim": "valores", "item": "paz", "weight": 1.0}]},
             {"id": "fam", "text": text("fam"), "effects": [{"dim": "valores", "item": "familia", "weight": 1.0}]},
         ], "dims": ["valores"], "text": text("q5")},
    ]
    th = {"provisional": 0.6, "min_dim": 0.3, "complete": 1.0}
    lenses = [
        {"id": "uno", "status": "active", "group": "g", "order": 1,
         "dimensions": {"s.a": {"need": 2}, "s.b": {"need": 1}, "s.c": {"need": 1}}, "thresholds": th,
         "reading": {"kind": "radar", "scope": "global", "axes": ["s.a", "s.b", "s.c"],
                     "highlights": {"lowest": 1, "highest": 1},
                     "balance": {"min_answered": 3, "bands": [{"max": 10}, {"max": 100}]}},
         "nodes": [
             {"id": "uno.n1", "lens": "uno", "questions": ["q1", "q2"], "evidence": {"s.a": 2.0, "s.b": 1.0},
              "lenses": ["uno"], "bridge": False},
             {"id": "uno.n2", "lens": "uno", "questions": ["q3"], "evidence": {"s.c": 1.0},
              "lenses": ["uno"], "bridge": False},
         ]},
        {"id": "dos", "status": "active", "group": "g", "order": 2,
         "dimensions": {"talento": {"need": 2}, "valores": {"need": 1}}, "thresholds": th,
         "reading": {"kind": "radar", "scope": "lens", "axes": ["s.a", "s.b", "s.c"],
                     "highlights": {"lowest": 1, "highest": 1}},
         "nodes": [
             {"id": "dos.n1", "lens": "dos", "questions": ["q4", "q5"], "evidence": {"talento": 2.0, "valores": 1.0},
              "lenses": ["dos", "tres"], "bridge": True},
         ]},
        {"id": "tres", "status": "sealed", "group": "g", "order": 3,
         "dimensions": {"talento": {"need": 4}}, "thresholds": th, "nodes": []},
    ]
    progression = {
        "xp": {"answer": 10, "nuance": 5, "node_complete": 30, "branch_complete": 150},
        "levels": [{"id": "a", "xp": 0}, {"id": "b", "xp": 100}],
        "achievements": [
            {"id": "luz", "when": {"nodes_lit": {"gte": 1}}},
            {"id": "puente", "when": {"bridge_nodes_lit": {"gte": 1}}},
        ],
    }
    rules = [
        {"id": "t.x", "kind": "tension", "priority": 10, "requires_lenses": ["uno"],
         "when": {"all": [{"score": "s.a", "gte": 70}, {"score": "s.c", "lte": 0}]}},
        {"id": "t.sellada", "kind": "tension", "priority": 99, "requires_lenses": ["tres"],
         "when": {"score": "s.a", "gte": 0}},
    ]
    return {"dimensions": dims, "questions": questions, "lenses": lenses, "rules": rules, "progression": progression}


def state(answers=None, **kw) -> dict:
    return {"seed": 1, "answers": answers or {}, "skipped": [], "notes": {}, **kw}


C = make_content()


def test_scale_is_weighted_mean():
    # q1 = 2/10 con peso 1, q2 = 8/10 con peso 3 -> s.a = 100 * (0.2 + 2.4) / 4 = 65
    d = e.derive(C, state({"q1": {"value": 2, "at": "1"}, "q2": {"value": 8, "at": "2"}}))
    assert d["profile"]["scales"]["s.a"] == pytest.approx(65)
    assert d["profile"]["scales"]["s.b"] == pytest.approx(80)


def test_affinity_normalised_by_max_and_chips_respect_pick():
    d = e.derive(C, state({"q4": {"options": ["ens", "ana", "cre"], "at": "1"}}))
    # pick = 2: "cre" se descarta; analizar pesa 2 y es el máximo
    assert d["profile"]["affinities"]["talento"] == {"analizar": 1.0, "ensenar": 0.5}


def test_rank_gives_decreasing_weights():
    d = e.derive(C, state({"q5": {"options": ["paz", "lib", "fam"], "at": "1"}}))
    sel = d["profile"]["selections"]["valores"]
    assert sel == pytest.approx({"paz": 1.0, "libertad": 2 / 3, "familia": 1 / 3})


def test_evidence_counts_questions_not_options():
    d = e.derive(C, state({"q4": {"options": ["ens", "ana"], "at": "1"}}))
    assert d["evidence"]["talento"] == 2.0  # evidence de la pregunta, no 2 opciones
    assert d["progress"]["dos"]["dims"]["talento"] == 1.0


def test_progress_caps_each_dimension():
    d = e.derive(C, state({"q2": {"value": 5, "at": "1"}}))
    # s.a: 1/2, s.b: 1/1, s.c: 0 -> media 0.5
    assert d["progress"]["uno"]["progress"] == pytest.approx(0.5)
    assert d["progress"]["uno"]["status"] == "open"


def test_provisional_needs_min_dim():
    d = e.derive(C, state({"q1": {"value": 5, "at": "1"}, "q2": {"value": 5, "at": "2"}}))
    # 2/3 >= 0.6 pero s.c = 0 < 0.3 -> sigue abierto
    assert d["progress"]["uno"]["progress"] == pytest.approx(2 / 3)
    assert d["progress"]["uno"]["status"] == "open"


def test_sealed_lens_never_progresses_to_status():
    d = e.derive(C, state({"q4": {"options": ["ens"], "at": "1"}}))
    assert d["progress"]["tres"]["status"] == "sealed"


def test_node_lit_with_skips_but_not_only_skips():
    d = e.derive(C, state({"q1": {"value": 5, "at": "1"}}, skipped=["q2"]))
    assert d["nodes"]["uno.n1"]["lit"]
    d = e.derive(C, state({}, skipped=["q3"]))
    assert not d["nodes"]["uno.n2"]["lit"]


def test_next_node_follows_lens_and_node_order():
    # Sin regiones, el camino es el orden de las ramas y de sus nodos (D76).
    ix = e.Index(C)
    assert e.next_node(ix, state()) == "uno.n1"
    # Contestar un nodo más adelante no mueve el viaje: sigue en el primero pendiente.
    s = state({"q4": {"options": ["ens"], "at": "1"}})
    assert e.next_node(ix, s) == "uno.n1"


def test_next_node_in_lens_mode_follows_order():
    assert e.next_node(e.Index(C), state(), "uno") == "uno.n1"
    assert e.next_node(e.Index(C), state(), "dos") == "dos.n1"


def test_next_node_retries_skipped_and_ends():
    ix = e.Index(C)
    full = {q: {"value": 5, "at": "1"} for q in ("q1", "q2")}
    full["q3"] = {"options": ["alto"], "at": "2"}
    full["q4"] = {"options": ["ens"], "at": "3"}
    s = state({k: v for k, v in full.items() if k != "q4"}, skipped=["q4"])
    assert e.next_node(ix, s) == "dos.n1"  # solo quedan saltadas: se vuelven a ofrecer
    full["q5"] = {"options": ["paz"], "at": "4"}
    assert e.next_node(ix, state(full)) is None


def test_rules_need_provisional_lenses():
    answers = {"q1": {"value": 9, "at": "1"}, "q2": {"value": 9, "at": "2"}, "q3": {"options": ["bajo"], "at": "3"}}
    d = e.derive(C, state(answers))
    assert d["rules"]["tensions"] == [{"id": "t.x", "vars": {}}]  # t.sellada nunca salta
    d = e.derive(C, state({k: v for k, v in answers.items() if k != "q3"}))
    assert d["rules"]["tensions"] == []


def test_progression():
    answers = {"q4": {"options": ["ens"], "at": "1"}, "q5": {"options": ["paz"], "at": "2"}}
    d = e.derive(C, state(answers, notes={"q4": "algo", "q5": " "}))
    p = d["progression"]
    # 2 respuestas*10 + 1 nota*5 + 1 nodo*30 + 1 rama*150 = 205
    assert p["xp"] == 205 and p["level"] == "b"
    assert p["achievements"] == ["luz", "puente"]


def test_garbage_is_ignored():
    s = state({"nope": {"value": 1}, "q1": {"value": "x"}, "q3": {"options": ["zzz"]}, "q2": {"value": 99, "at": "1"}})
    d = e.derive(C, s)
    assert d["profile"]["scales"] == {"s.a": pytest.approx(100), "s.b": pytest.approx(100)}


def test_mulberry32_known_values():
    # Valores de referencia de la implementación estándar en JavaScript
    assert e.mulberry32(0) == pytest.approx(0.26642920868471265)
    assert e.mulberry32(1) == pytest.approx(0.6270739405881613)


# ------------------------------------------------------------ propiedades


def random_answers(rng: random.Random, content: dict, n: int) -> dict:
    out = {}
    qs = rng.sample(content["questions"], k=min(n, len(content["questions"])))
    for i, q in enumerate(qs):
        if q["format"] == "slider":
            out[q["id"]] = {"value": rng.randint(q["min"], q["max"]), "at": f"{i:04d}"}
        else:
            ids = [o["id"] for o in q["options"]]
            out[q["id"]] = {"options": rng.sample(ids, k=rng.randint(1, len(ids))), "at": f"{i:04d}"}
    return out


@pytest.mark.parametrize("seed", range(40))
def test_properties(seed):
    rng = random.Random(seed)
    all_answers = random_answers(rng, C, len(C["questions"]))
    keys = list(all_answers)
    prev = None
    for k in range(len(keys) + 1):
        s = state({q: all_answers[q] for q in keys[:k]}, seed=seed)
        d = e.derive(C, s)
        assert d == e.derive(C, s)  # determinista
        for lid, p in d["progress"].items():
            assert 0 <= p["progress"] <= 1 + e.EPS
            if prev is not None:
                assert p["progress"] >= prev[lid]["progress"] - e.EPS  # nunca baja
        for sc in d["profile"]["scales"].values():
            assert 0 <= sc <= 100 and not math.isnan(sc)
        prev = d["progress"]


def test_travel_walks_the_map_from_camp_to_summit():
    """El búho va del campamento a la cumbre (D76): regiones y ramas por su `order`,
    nodos en orden; el rumbo no cambia el viaje (solo «Tu plan»)."""
    from estrella.compile import compile_content
    from estrella.load import load

    c = compile_content(load())
    ix = e.Index(c)
    path = [n["id"] for lens in ix.path for n in lens["nodes"]]
    groups = {g["id"]: g["order"] for g in c["groups"]}
    assert [groups[lens["group"]] for lens in ix.path] == sorted(groups[lens["group"]] for lens in ix.path)
    base = {"seed": 3, "answers": {}, "skipped": []}
    assert e.next_node(ix, base) == path[0]
    assert e.next_node(ix, {**base, "settings": {"focus": "encrucijada"}}) == path[0]
    # Recorriéndolo entero (con respuestas válidas al azar), nunca vuelve atrás ni se salta un nodo.
    import random

    from estrella.simulate import _answer

    rng = random.Random(3)
    answers: dict = {}
    seen: list[str] = []
    while (nid := e.next_node(ix, {**base, "answers": answers})) is not None and len(seen) <= len(path):
        seen.append(nid)
        for q in ix.nodes[nid]["questions"]:
            answers[q] = {**_answer(rng, ix.questions[q]), "at": f"{len(answers):04d}"}
    assert seen == path
    # Si juegas por tu cuenta una zona más adelante, el viaje sigue esperando donde iba.
    ahead = {q: {**_answer(rng, ix.questions[q]), "at": "1"} for q in ix.nodes[path[10]]["questions"]}
    assert e.next_node(ix, {**base, "answers": ahead}) == path[0]


def test_ikigai_completes_with_its_own_nodes_and_lens_mode_crosses_bridges():
    """El Ikigai se completa con sus cuatro nodos, sin depender de otras ramas. El Foco, en
    cambio, toma la pasión y el talento del Ikigai: con su nodo hecho, el modo rama lleva a
    esos nodos puente hasta completarla (D77)."""
    import random

    from estrella.compile import compile_content
    from estrella.load import load
    from estrella.simulate import _answer

    c = compile_content(load())
    ix = e.Index(c)
    rng = random.Random(5)
    answers: dict = {}
    st = {"seed": 1, "answers": answers, "skipped": []}

    def play(nid: str) -> None:
        for q in ix.nodes[nid]["questions"]:
            answers[q] = {**_answer(rng, ix.questions[q]), "at": f"{len(answers):04d}"}

    for n in ix.lenses["erizo"]["nodes"]:
        play(n["id"])
    seen = []
    while (nid := e.next_node(ix, st, "erizo")) is not None and len(seen) < 10:
        assert ix.nodes[nid]["lens"] != "erizo"
        seen.append(nid)
        play(nid)
    assert seen and e.derive(c, st)["progress"]["erizo"]["status"] == "complete"

    answers.clear()
    for n in ix.lenses["ikigai"]["nodes"]:
        play(n["id"])
    assert e.derive(c, st)["progress"]["ikigai"]["status"] == "complete"
    assert e.next_node(ix, st, "ikigai") is None


# ---------------------------------------------------------------- temas que cruzan ramas (D82)


def _themes(scales: dict[str, float]) -> dict:
    from types import SimpleNamespace

    ix = SimpleNamespace(
        content={"themes": {
            "thresholds": {"high": 65, "low": 40, "agree": 25, "split": 55},
            "themes": [{"id": "t", "name": text("T"), "dims": ["u.a", "u.b", "d.a", "t.a"]}],
        }},
        dim_lens={"u.a": "uno", "u.b": "uno", "d.a": "dos", "t.a": "tres"},
        path=[{"id": "uno"}, {"id": "dos"}, {"id": "tres"}],
    )
    return e.compute_themes(ix, {"scales": scales})[0]


def test_theme_needs_two_branches_to_speak():
    # Dos escalas de la misma rama son una sola voz: no hay nada que cruzar.
    th = _themes({"u.a": 90, "u.b": 10})
    assert th["state"] is None
    assert [v["lens"] for v in th["views"]] == ["uno"]
    assert th["views"][0]["score"] == pytest.approx(50)


def test_theme_each_branch_speaks_once_with_the_mean_of_its_scales():
    th = _themes({"u.a": 80, "u.b": 60, "d.a": 70})
    assert [(v["lens"], v["score"]) for v in th["views"]] == [("uno", pytest.approx(70)), ("dos", pytest.approx(70))]
    assert th["state"] == "agree-high"
    assert th["mean"] == pytest.approx(70) and th["spread"] == pytest.approx(0)


@pytest.mark.parametrize(
    ("scales", "state", "top", "bottom"),
    [
        ({"u.a": 30, "d.a": 20, "t.a": 35}, "agree-low", "tres", "dos"),
        ({"u.a": 50, "d.a": 60}, "agree-mid", "dos", "uno"),
        ({"u.a": 90, "d.a": 20, "t.a": 60}, "split", "uno", "dos"),
        ({"u.a": 80, "d.a": 45}, "mixed", "uno", "dos"),
        # Justo en los umbrales: 25 de distancia aún coincide y 55 ya choca.
        ({"u.a": 40, "d.a": 65}, "agree-mid", "dos", "uno"),
        ({"u.a": 20, "d.a": 75}, "split", "dos", "uno"),
    ],
)
def test_theme_states(scales, state, top, bottom):
    th = _themes(scales)
    assert (th["state"], th["top"], th["bottom"]) == (state, top, bottom)


def test_themes_are_quiet_without_configuration():
    assert e.derive(C, state({}))["themes"] == []
