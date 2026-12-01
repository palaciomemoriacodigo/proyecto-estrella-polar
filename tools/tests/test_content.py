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
