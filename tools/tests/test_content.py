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
