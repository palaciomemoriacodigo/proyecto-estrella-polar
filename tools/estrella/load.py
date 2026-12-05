"""Carga del contenido YAML en modelos tipados."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import yaml
from pydantic import ValidationError

from . import models as m

ROOT = Path(__file__).resolve().parents[2]
CONTENT = ROOT / "content"


class ContentError(Exception):
    """Error de contenido con la lista de problemas encontrados."""

    def __init__(self, problems: list[str]):
        super().__init__("\n".join(problems))
        self.problems = problems


@dataclass(frozen=True)
class Content:
    meta: m.Meta
    catalogs: list[m.Catalog]
    dimensions: list[m.Dimension]
    groups: list[m.Group]
    lenses: list[m.Lens]
    questions: list[m.Question]
    rules: list[m.Rule]
    modifiers: list[m.Modifier]
    steps: m.Steps
    ideas: list[m.IdeasFile]
    themes: m.ThemesFile
    followups: m.FollowupsFile
    progression: m.Progression
    ui: m.UiFile


def _read(path: Path) -> object:
    with path.open(encoding="utf-8") as f:
        return yaml.safe_load(f)


def load(content_dir: Path = CONTENT) -> Content:
    problems: list[str] = []

    def parse(model, path: Path):
        try:
            return model.model_validate(_read(path))
        except ValidationError as e:
            for err in e.errors():
                loc = ".".join(str(p) for p in err["loc"])
                problems.append(f"{path.relative_to(content_dir.parent)}: {loc}: {err['msg']}")
        except yaml.YAMLError as e:
            problems.append(f"{path.relative_to(content_dir.parent)}: YAML mal formado: {e}")
        except FileNotFoundError:
            problems.append(f"falta el fichero {path.relative_to(content_dir.parent)}")
        return None

    meta = parse(m.Meta, content_dir / "meta.yaml")
    catalogs = [parse(m.Catalog, p) for p in sorted((content_dir / "catalogs").glob("*.yaml"))]
    dims = parse(m.DimensionsFile, content_dir / "dimensions.yaml")
    groups = parse(m.GroupsFile, content_dir / "groups.yaml")
    lenses = [parse(m.Lens, p) for p in sorted((content_dir / "lenses").glob("*.yaml"))]
    qfiles = [parse(m.QuestionsFile, p) for p in sorted((content_dir / "questions").glob("*.yaml"))]
    rules = parse(m.RulesFile, content_dir / "rules.yaml")
    modifiers = [parse(m.Modifier, p) for p in sorted((content_dir / "modifiers").glob("*.yaml"))]
    steps = parse(m.Steps, content_dir / "steps.yaml")
    ideas = [parse(m.IdeasFile, p) for p in sorted((content_dir / "ideas").glob("*.yaml"))]
    themes = parse(m.ThemesFile, content_dir / "themes.yaml")
    followups = parse(m.FollowupsFile, content_dir / "followups.yaml")
    progression = parse(m.Progression, content_dir / "progression.yaml")
    ui = parse(m.UiFile, content_dir / "ui.yaml")

    if problems:
        raise ContentError(problems)

    return Content(
        meta=meta,
        catalogs=catalogs,
        dimensions=dims.dimensions,
        groups=groups.groups,
        lenses=lenses,
        questions=[q for f in qfiles for q in f.questions],
        rules=rules.rules,
        modifiers=modifiers,
        steps=steps,
        ideas=ideas,
        themes=themes,
        followups=followups,
        progression=progression,
        ui=ui,
    )
