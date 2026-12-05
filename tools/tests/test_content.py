"""El contenido real valida, compila y sus fixtures están al día."""

from __future__ import annotations

import copy

from estrella import fixtures
from estrella.compile import compile_content
from estrella.load import load
from estrella.validate import validate


def test_real_content_is_valid():
    errors, _ = validate(load())
    assert errors == []


def test_every_lens_has_credits_with_links():
    for lens in load().lenses:
        assert lens.credits.links, lens.id
        assert lens.credits.authors, lens.id


def test_fixtures_are_up_to_date():
    assert fixtures.stale(compile_content(load())) == []


def test_validation_catches_broken_references():
    c = load()
    q = c.questions[0]
    broken = copy.copy(c)
    object.__setattr__(broken, "questions", [q.model_copy(update={"node": "no.existe"})] + c.questions[1:])
    errors, _ = validate(broken)
    assert any("nodo inexistente" in err for err in errors)


def test_validation_catches_uncovered_need():
    c = load()
    rueda_q = [q for q in c.questions if q.id != "q.rueda.ocio"]
    broken = copy.copy(c)
    object.__setattr__(broken, "questions", rueda_q)
    errors, _ = validate(broken)
    assert any("area.ocio" in err for err in errors)


def test_every_lens_brings_ideas_and_an_exercise():
    c = load()
    with_ideas = {f.lens for f in c.ideas if f.ideas and f.exercise}
    assert {lens.id for lens in c.lenses if lens.status == "active"} <= with_ideas


def test_validation_catches_unbound_vars_in_ideas_and_proposals():
    from estrella import models as m

    c = load()
    f = c.ideas[0]
    bad_idea = f.ideas[0].model_copy(update={"text": m.Text(es="Hola {nadie}")})
    bad_file = f.model_copy(update={"ideas": [bad_idea] + f.ideas[1:]})
    rule = c.rules[0]
    bad_rule = rule.model_copy(update={"propose": m.Proposal(effort="minutos", title=m.Text(es="{otro}"), text=m.Text(es="x"))})
    broken = copy.copy(c)
    object.__setattr__(broken, "ideas", [bad_file] + c.ideas[1:])
    object.__setattr__(broken, "rules", [bad_rule] + c.rules[1:])
    errors, _ = validate(broken)
    assert any("{nadie}" in err for err in errors)
    assert any("{otro}" in err for err in errors)


def test_every_branch_is_complete_when_the_journey_reaches_its_end():
    """Al encender el último nodo de una rama siguiendo el camino, la rama está completa:
    lo que no pregunta ella misma llega por puentes de ramas anteriores (D77, D78). Así,
    terminar una rama en el viaje nunca deja un «En camino» que obligue a buscar fuera."""
    import random

    from estrella import engine as e
    from estrella.compile import compile_content
    from estrella.load import load
    from estrella.simulate import _answer

    c = compile_content(load())
    ix = e.Index(c)
    for seed in range(5):
        rng = random.Random(seed)
        answers: dict = {}
        for lens in ix.path:
            for n in lens["nodes"]:
                for q in n["questions"]:
                    answers[q] = {**_answer(rng, ix.questions[q]), "at": f"{len(answers):04d}"}
            progress = e.derive(c, {"seed": 1, "answers": answers, "skipped": []})["progress"]
            status = progress[lens["id"]]["status"]
            assert status == "complete", f"{lens['id']} queda {status} al terminarla en el viaje"
            # Y ninguna rama de más adelante se da por completa antes de pasar por ella (D85).
            ahead = ix.path[ix.path.index(lens) + 1:]
            early = [x["id"] for x in ahead if progress[x["id"]]["status"] == "complete"]
            assert early == [], f"{early} ya están completas sin haber pasado por ellas"


def test_every_theme_crosses_branches_once_the_journey_is_done():
    """Con la partida completa, todos los temas tienen dos voces o más (D82)."""
    import random

    from estrella import engine
    from estrella.simulate import _answer

    content = compile_content(load())
    rng = random.Random(4)
    answers = {q["id"]: {**_answer(rng, q), "at": "2026-01-01T00:00:00Z"} for q in content["questions"]}
    themes = engine.derive(content, {"answers": answers})["themes"]
    assert len(themes) == len(content["themes"]["themes"]) >= 5
    for th in themes:
        assert th["state"] is not None, th["id"]
        assert len(th["views"]) >= 2, th["id"]


def test_validation_catches_themes_that_do_not_cross_branches():
    c = load()
    one = c.themes.themes[0].model_copy(update={"dims": ["area.salud", "area.dinero"]})
    broken = copy.copy(c)
    object.__setattr__(broken, "themes", c.themes.model_copy(update={"themes": [one]}))
    errors, _ = validate(broken)
    assert any("debe cruzar al menos dos ramas" in err for err in errors)


# ------------------------------------------------------------ profundizaciones (D89)


def _real():
    from estrella import engine

    content = compile_content(load())
    return content, engine, engine.Index(content)


def _rueda(**values: int) -> dict:
    base = dict(salud=7, dinero=8, carrera=5, crecimiento=7)  # desparejo y sin extremos: no toca nada
    return {f"q.rueda.{k}": {"value": v, "at": "1"} for k, v in {**base, **values}.items()}


def test_followups_only_exist_for_whoever_meets_their_condition():
    content, e, ix = _real()
    assert e.derive(content, {"answers": _rueda()})["followups"] == []
    fired = e.derive(content, {"answers": _rueda(salud=2, dinero=4)})["followups"]
    # La respuesta más extrema va primero; las dos cuelgan del nodo de sus preguntas madre.
    assert [f["id"] for f in fired] == ["f.importa.salud", "f.importa.dinero"]
    assert {f["node"] for f in fired} == {"rueda.cimientos"}
    assert e.pending_followups(ix, fired, "rueda.cimientos") == ["f.importa.salud", "f.importa.dinero"]
    assert e.pending_followups(ix, fired, "rueda.lazos") == []


def test_followup_answers_count_only_while_their_condition_holds():
    content, e, _ = _real()
    deep = {"f.importa.salud": {"value": 9, "at": "2"}}
    low = e.derive(content, {"answers": {**_rueda(salud=2), **deep}})
    assert low["profile"]["scales"]["importa.salud"] == 90
    assert low["gaps"] == [
        {"dim": "area.salud", "score": 20.0, "importance": 90.0, "gap": 70.0, "state": "priority", "confidence": None}
    ]
    # Al importarle mucho, ahora le toca también la de confianza, que cuelga de esta (D90).
    assert {f["id"]: (f["answered"], f["reflect"]) for f in low["followups"]} == {
        "f.importa.salud": (True, 0),
        "f.confia.salud": (False, None),
    }
    # Si la respuesta madre cambia y ya no toca, la profundización se guarda pero deja de contar.
    high = e.derive(content, {"answers": {**_rueda(salud=8), **deep}})
    assert "importa.salud" not in high["profile"]["scales"]
    assert high["followups"] == [] and high["gaps"] == []


def test_followups_never_add_evidence_or_light_nodes():
    content, e, _ = _real()
    plain = e.derive(content, {"answers": _rueda(salud=2, dinero=1)})
    deep = e.derive(content, {"answers": {**_rueda(salud=2, dinero=1), "f.importa.salud": {"value": 9, "at": "2"}}, "skipped": ["f.importa.dinero"]})
    for key in ("evidence", "progress", "nodes"):
        assert plain[key] == deep[key], key
    assert {f["id"]: f["skipped"] for f in deep["followups"]} == {
        "f.importa.salud": False, "f.importa.dinero": True, "f.confia.salud": False,
    }
    assert deep["progression"]["xp"] == plain["progression"]["xp"] + content["progression"]["xp"]["answer"]


def test_answering_followups_never_changes_the_base_profile_they_are_decided_with():
    """Se decide con el perfil de las respuestas de base: contestar profundizaciones solo puede
    añadir las que cuelgan de ellas (D90), nunca quitar ni cambiar las de primer nivel."""
    import random

    from estrella.simulate import _answer

    content, e, ix = _real()
    chained = {q["id"] for q in ix.follow if any(p.startswith("f.") for p in q["follow"]["after"])}
    assert chained, "tiene que haber alguna encadenada"
    for seed in range(8):
        rng = random.Random(seed)
        base = {q["id"]: {**_answer(rng, q), "at": "1"} for q in content["questions"] if not q.get("follow")}
        deep = {q["id"]: {**_answer(rng, q), "at": "2"} for q in ix.follow}
        before = e.derive(content, {"answers": base})
        after = e.derive(content, {"answers": {**base, **deep}})
        first = [f["id"] for f in before["followups"]]
        assert not chained & set(first)
        assert [f["id"] for f in after["followups"] if f["id"] not in chained] == first
        assert all(f["answered"] for f in after["followups"])
        assert after["evidence"] == before["evidence"] and after["nodes"] == before["nodes"]


def test_a_followup_can_hang_from_another_one():
    """Importancia → confianza → freno: cada una solo toca si la anterior se respondió así (D90)."""
    content, e, ix = _real()
    base = _rueda(salud=2)
    ids = lambda **deep: [f["id"] for f in e.derive(content, {"answers": {**base, **deep}})["followups"]]  # noqa: E731
    v = lambda x: {"value": x, "at": "2"}  # noqa: E731
    assert ids() == ["f.importa.salud"]
    assert ids(**{"f.importa.salud": v(3)}) == ["f.importa.salud"]  # le importa poco: no se pregunta más
    assert ids(**{"f.importa.salud": v(9)}) == ["f.confia.salud", "f.importa.salud"]
    assert ids(**{"f.importa.salud": v(9), "f.confia.salud": v(8)}) == ["f.confia.salud", "f.importa.salud"]
    assert ids(**{"f.importa.salud": v(9), "f.confia.salud": v(2)}) == ["f.confia.salud", "f.freno.salud", "f.importa.salud"]
    # Una respuesta guardada a una encadenada no cuenta si su madre ya no la justifica.
    d = e.derive(content, {"answers": {**base, "f.importa.salud": v(3), "f.confia.salud": v(2)}})
    assert "confia.salud" not in d["profile"]["scales"]
    # Tras la primera tanda solo sigue el hilo de lo preguntado, de una en una y lo más hondo antes (D92).
    low = _rueda(salud=2, dinero=1)
    first = ["f.importa.dinero", "f.importa.salud"]
    two = {**low, "f.importa.salud": v(9), "f.importa.dinero": v(9)}
    nxt = lambda answers, asked: e.pending_followups(ix, e.derive(content, {"answers": answers})["followups"], "rueda.cimientos", asked)  # noqa: E731
    assert sorted(nxt(low, [])) == first
    assert nxt(two, first) == ["f.confia.dinero"]  # una sola, la que nace de la respuesta más extrema
    three = {**two, "f.confia.dinero": v(2)}
    assert nxt(three, [*first, "f.confia.dinero"]) == ["f.freno.dinero"]  # el hilo abierto va antes que la otra confianza
    four = {**three, "f.freno.dinero": {"options": ["momento"], "at": "3"}}
    assert nxt(four, [*first, "f.confia.dinero", "f.freno.dinero"]) == ["f.plan.dinero"]
    assert nxt(four, [*first, "f.confia.dinero", "f.freno.dinero", "f.plan.dinero"]) == []  # tope de cinco por nodo
    assert nxt(two, ["f.contraste.cimientos"]) == []  # lo que no cuelga de lo preguntado espera en la rama
    gap = next(g for g in e.derive(content, {"answers": {**base, "f.importa.salud": v(9), "f.confia.salud": v(2)}})["gaps"])
    assert (gap["state"], gap["confidence"]) == ("priority", 20.0)


def test_the_obstacle_leads_to_an_if_then_plan():
    """Freno → plan: el cuarto eslabón solo existe si se nombró un obstáculo (D91)."""
    content, e, ix = _real()
    v = lambda x: {"value": x, "at": "2"}  # noqa: E731
    chain = {**_rueda(salud=2), "f.importa.salud": v(9), "f.confia.salud": v(2)}
    ids = lambda **deep: [f["id"] for f in e.derive(content, {"answers": {**chain, **deep}})["followups"]]  # noqa: E731
    assert "f.plan.salud" not in ids()
    assert "f.plan.salud" in ids(**{"f.freno.salud": {"options": ["momento"], "at": "3"}})
    done = {**chain, "f.freno.salud": {"options": ["momento"], "at": "3"}, "f.plan.salud": {"options": ["dos"], "at": "4"}}
    d = e.derive(content, {"answers": done})
    assert d["profile"]["selections"]["planes"] == {"dos": 1.0}
    plan = next(f for f in d["followups"] if f["id"] == "f.plan.salud")
    assert plan["answered"] and plan["reflect"] == 1  # el reflejo «si aparece…, entonces…»
    # Si la confianza sube, el freno y el plan guardados dejan de contar.
    d = e.derive(content, {"answers": {**done, "f.confia.salud": v(8)}})
    assert "planes" not in d["profile"]["selections"]


def test_values_are_followed_by_how_much_the_week_looked_like_them():
    """Coherencia: quien ordena sus valores recibe cuánto se pareció su semana; si poco, dónde cabría más (D91)."""
    content, e, ix = _real()
    top = {"q.valores.top": {"options": ["libertad", "familia", "paz"], "at": "1"}}
    ids = lambda **deep: [f["id"] for f in e.derive(content, {"answers": {**top, **deep}})["followups"]]  # noqa: E731
    assert e.derive(content, {"answers": {}})["followups"] == []
    assert ids() == ["f.coherencia.valores"]
    assert ids(**{"f.coherencia.valores": {"value": 8, "at": "2"}}) == ["f.coherencia.valores"]
    assert ids(**{"f.coherencia.valores": {"value": 3, "at": "2"}}) == ["f.coherencia.valores", "f.coherencia.hueco"]
    d = e.derive(content, {"answers": {**top, "f.coherencia.valores": {"value": 3, "at": "2"}}})
    assert d["profile"]["scales"]["coherencia.valores"] == 30.0


def test_care_needs_several_low_signals_at_once():
    content, e, ix = _real()
    cfg = content["followups"]["care"]
    low = {"scales": {s["score"]: 0.0 for s in cfg["signals"][: cfg["min"]]}}
    assert e.needs_care(ix, low) is True
    assert e.needs_care(ix, {"scales": {s["score"]: 0.0 for s in cfg["signals"][: cfg["min"] - 1]}}) is False
    assert e.derive(content, {"answers": {}})["care"] is False


def test_flat_wheel_gets_a_forced_choice_that_breaks_the_tie():
    content, e, _ = _real()
    flat = _rueda(salud=5, dinero=5, carrera=5, crecimiento=5)
    assert [f["id"] for f in e.derive(content, {"answers": flat})["followups"]] == ["f.contraste.cimientos"]
    d = e.derive(content, {"answers": {**flat, "f.contraste.cimientos": {"options": ["carrera"], "at": "2"}}})
    assert d["readings"]["rueda"]["lowest"][0] == "area.carrera"
    assert d["followups"][0]["reflect"] == 1


def test_every_followup_tells_why_and_gives_something_back():
    content, _, ix = _real()
    assert len(ix.follow) >= 20
    for q in ix.follow:
        assert q["follow"]["why"]["es"].strip(), q["id"]
        assert q["follow"]["reflect"], q["id"]
        assert q["follow"]["reflect"][-1].get("when") is None, f"{q['id']}: el último reflejo debe valer siempre"
        assert q["evidence"] == 0 and q["node"] in ix.nodes


def test_validation_catches_followups_hanging_from_nothing():
    c = load()
    bad = c.followups.followups[0].model_copy(update={"each": [], "after": ["q.no.existe"]})
    broken = copy.copy(c)
    object.__setattr__(broken, "followups", c.followups.model_copy(update={"followups": [bad]}))
    errors, _ = validate(broken)
    assert any("pregunta inexistente" in err for err in errors)
