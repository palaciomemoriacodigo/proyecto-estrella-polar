"""Validaciones cruzadas del contenido (lo que pydantic no puede ver fichero a fichero)."""

from __future__ import annotations

import re
from collections import Counter, defaultdict
from pathlib import Path

from . import followups as follow
from . import models as m
from .load import ROOT, Content


def question_dims(q: m.Question) -> list[str]:
    """Dimensiones que toca una pregunta, en orden de aparición y sin repetir."""
    seen: dict[str, None] = {}
    for e in q.effects:
        seen[e.dim] = None
    for o in q.options:
        for e in o.effects:
            seen[e.dim] = None
    return list(seen)


def _count_missing_en(c: Content) -> int:
    """Cuenta los textos sin versión inglesa en todo el contenido."""
    n = 0
    stack: list[object] = [c.catalogs, c.dimensions, c.groups, c.lenses, c.questions, c.rules, c.modifiers, c.steps, c.ideas, c.themes, c.followups, c.progression, c.ui]
    while stack:
        x = stack.pop()
        if isinstance(x, m.Text):
            n += x.en is None
        elif isinstance(x, m.BaseModel):
            stack.extend(getattr(x, f) for f in type(x).model_fields)
        elif isinstance(x, (list, tuple)):
            stack.extend(x)
        elif isinstance(x, dict):
            stack.extend(x.values())
    return n


def _dupes(kind: str, ids: list[str]) -> list[str]:
    return [f"{kind} duplicado: {i}" for i, n in Counter(ids).items() if n > 1]


UI_KEY = re.compile(r"""\bt\(\s*['"]([a-z0-9_.-]+)['"]""")


def ui_keys_used(src: Path = ROOT / "web" / "src") -> set[str]:
    keys: set[str] = set()
    if not src.exists():
        return keys
    for path in src.rglob("*"):
        if path.suffix in {".ts", ".svelte"} and not path.name.endswith(".test.ts"):
            keys.update(UI_KEY.findall(path.read_text(encoding="utf-8")))
    return keys


def _check_reading(lens: m.Lens, dims: dict[str, m.Dimension]) -> list[str]:
    """Cada tipo de lectura solo puede usar dimensiones de su rama y del tipo adecuado."""
    r = lens.reading
    where = f"rama {lens.id}"
    errors: list[str] = []

    def need(dim: str, kinds: set[str], what: str) -> None:
        if dim not in lens.dimensions:
            errors.append(f"{where}: {what} {dim} no es dimensión de la rama")
        elif dims.get(dim) and dims[dim].kind not in kinds:
            errors.append(f"{where}: {what} {dim} debe ser {' o '.join(sorted(kinds))}")

    if isinstance(r, m.RadarReading):
        for axis in r.axes:
            need(axis, {"scale"}, "el eje")
        for d in r.explanations:
            if d not in r.axes:
                errors.append(f"{where}: explicación para {d}, que no es un eje")
    elif isinstance(r, m.PillarsReading):
        for p in r.pillars:
            need(p, {"scale"}, "el pilar")
        for d in r.reflections:
            if d not in r.pillars:
                errors.append(f"{where}: reflexión para {d}, que no es un pilar")
    elif isinstance(r, m.VennReading):
        for c in r.circles:
            need(c, {"affinity"}, "el círculo")
        catalogs = {dims[c].catalog for c in r.circles if c in dims}
        if len(catalogs) > 1:
            errors.append(f"{where}: los círculos deben compartir catálogo")
        for inter in r.intersections:
            for d in inter.dims:
                if d not in r.circles:
                    errors.append(f"{where}: la intersección {inter.id} usa {d}, que no es un círculo")
        for d in [*r.circle_names, *r.circle_phrases]:
            if d not in r.circles:
                errors.append(f"{where}: nombre o frase para {d}, que no es un círculo")
    elif isinstance(r, m.QuadrantReading):
        need(r.x, {"affinity"}, "el eje x")
        need(r.y, {"affinity"}, "el eje y")
        if r.x in dims and r.y in dims and dims[r.x].catalog != dims[r.y].catalog:
            errors.append(f"{where}: los ejes del cuadrante deben compartir catálogo")
        errors += _dupes(f"zona de {lens.id}", [q.id for q in r.quadrants])
    elif isinstance(r, m.ScoreboardReading):
        errors += _dupes(f"opción de {lens.id}", [o.id for o in r.options])
        errors += _dupes(f"criterio de {lens.id}", [c.id for c in r.criteria])
        for o in r.options:
            for c in r.criteria:
                need(r.cell(o.id, c.id), {"scale"}, "la celda")
    elif isinstance(r, m.SentenceReading):
        for part in r.parts:
            for d in part.dims:
                need(d, {"affinity", "selection"}, f"la parte {part.id} usa")
            if len({dims[d].catalog for d in part.dims if d in dims}) > 1:
                errors.append(f"{where}: la parte {part.id} mezcla catálogos")
            for lang in ("es", "en"):
                tpl = getattr(r.template, lang)
                if tpl is not None and "{" + part.id + "}" not in tpl:
                    errors.append(f"{where}: la plantilla ({lang}) no usa {{{part.id}}}")
    return errors


VAR = re.compile(r"\{([a-z0-9_]+)\}")


def _reading_ref_errors(where: str, ref: str, lenses: dict[str, m.Lens]) -> list[str]:
    """Comprueba una referencia «rama.campo» a una lectura (reglas y pequeños pasos)."""
    lid, field = ref.split(".", 1)
    lens = lenses.get(lid)
    if lens is None or lens.reading is None:
        return [f"{where}: {ref} apunta a una rama sin lectura"]
    kind = lens.reading.kind
    sub = field.split(".", 1)[1] if "." in field else ""
    if kind == "quadrant":
        if not (field.startswith("quadrant.") and sub in {q.id for q in lens.reading.quadrants}):
            return [f"{where}: {ref} no es una zona del cuadrante de {lid}"]
    elif kind == "sentence":
        if not (field.startswith("parts.") and sub in {p.id for p in lens.reading.parts}):
            return [f"{where}: {ref} no es una parte de la frase de {lid}"]
    elif kind == "scoreboard" and field.startswith("leaders."):
        if sub not in {c.id for c in lens.reading.criteria}:
            return [f"{where}: {ref} no es un criterio del marcador de {lid}"]
    elif field not in m.READING_FIELDS[kind]:
        return [f"{where}: {ref}: una lectura {kind} no tiene el campo {field}"]
    return []


def _check_rule(r: m.Rule | m.Reflection | m.Idea, lenses: dict[str, m.Lens], dims: dict[str, m.Dimension], known: dict | None = None) -> list[str]:
    where = f"{'idea' if isinstance(r, m.Idea) else 'regla'} {r.id}"
    errors: list[str] = []
    for lid in r.requires_lenses:
        if lid not in lenses:
            errors.append(f"{where}: rama inexistente {lid}")

    def affinity(d: str) -> None:
        if d not in dims or dims[d].kind != "affinity":
            errors.append(f"{where}: {d} no es una afinidad existente")

    def reading_ref(ref: str) -> None:
        lid = ref.split(".", 1)[0]
        errors.extend(_reading_ref_errors(where, ref, lenses))
        if lid not in r.requires_lenses:
            errors.append(f"{where}: usa la lectura de {lid} pero no la incluye en requires_lenses")

    bound: set[str] = set()
    stack: list[m.Condition] = [r.when] if r.when is not None else []
    while stack:
        cond = stack.pop()
        if isinstance(cond, m.All):
            stack += cond.all
        elif isinstance(cond, m.Any_):
            stack += cond.any
        elif isinstance(cond, m.Leaf):
            d = dims.get(cond.score)
            if d is None or d.kind != "scale":
                errors.append(f"{where}: {cond.score} no es una escala existente")
        elif isinstance(cond, m.TopSharedCond):
            for d in cond.top_shared.dims:
                affinity(d)
            if cond.top_shared.min > len(cond.top_shared.dims):
                errors.append(f"{where}: min mayor que el número de dimensiones")
            bound.add(cond.top_shared.bind)
        elif isinstance(cond, m.TopMissingCond):
            affinity(cond.top_missing.source)
            affinity(cond.top_missing.absent_in)
            for d in cond.top_missing.also_in:
                affinity(d)
            bound.add(cond.top_missing.bind)
        elif isinstance(cond, m.StatusCond):
            if cond.status.lens not in lenses:
                errors.append(f"{where}: rama inexistente {cond.status.lens}")
        elif isinstance(cond, m.SpreadCond):
            for d in cond.spread.dims:
                if d not in dims or dims[d].kind != "scale":
                    errors.append(f"{where}: {d} no es una escala existente")
            bound.update(b for b in (cond.spread.bind_high, cond.spread.bind_low) if b)
        elif isinstance(cond, m.HasCond):
            reading_ref(cond.has.field)
            if cond.has.bind:
                bound.add(cond.has.bind)
            lid = cond.has.field.split(".", 1)[0]
            lens = lenses.get(lid)
            if cond.has.item and lens and lens.reading and lens.reading.kind in ("radar", "pillars"):
                axes = lens.reading.axes if lens.reading.kind == "radar" else lens.reading.pillars
                if cond.has.item not in axes:
                    errors.append(f"{where}: {cond.has.item} no es un eje de la lectura de {lid}")
        elif isinstance(cond, m.AgreeCond):
            reading_ref(cond.agree.a)
            reading_ref(cond.agree.b)
            if cond.agree.bind:
                bound.add(cond.agree.bind)
        elif isinstance(cond, m.AnswerCond):
            target = (known or {}).get(cond.answer.q or "")
            if target is None:
                errors.append(f"{where}: `answer` apunta a una pregunta inexistente ({cond.answer.q})")
            else:
                errors.extend(_answer_errors(where, cond.answer, target))
    texts = [r.text] + ([r.title] if isinstance(r, m.Idea) else [])
    if isinstance(r, m.Rule) and r.propose:
        texts += [r.propose.title, r.propose.text]
    for txt in texts:
        for lang in ("es", "en"):
            for var in VAR.findall(getattr(txt, lang) or ""):
                if var not in bound:
                    errors.append(f"{where}: el texto ({lang}) usa {{{var}}}, que ninguna condición liga")
    return errors


def _effect_errors(where: str, effects: list, dims: dict[str, m.Dimension], catalogs: dict[str, m.Catalog]) -> list[str]:
    errors: list[str] = []
    for e in effects:
        d = dims.get(e.dim)
        if d is None:
            errors.append(f"{where}: dimensión inexistente {e.dim}")
        elif isinstance(e, m.CatalogEffect):
            if d.kind == "scale":
                errors.append(f"{where}: {e.dim} es una escala, no lleva `item`")
            elif e.item not in {i.id for i in catalogs[d.catalog].items}:
                errors.append(f"{where}: {e.item} no está en el catálogo {d.catalog}")
        elif d.kind != "scale":
            errors.append(f"{where}: {e.dim} es {d.kind}, necesita `item`")
    return errors


def _answer_errors(where: str, a: m.AnswerIs, target) -> list[str]:
    """¿Encaja la condición `answer` con la pregunta a la que mira?"""
    if a.any is not None:
        if target.format == "slider":
            return [f"{where}: `answer.any` no vale para un slider ({target.id})"]
        known = {o.id for o in target.options}
        return [f"{where}: {o} no es una opción de {target.id}" for o in a.any if o not in known]
    return [] if target.format == "slider" else [f"{where}: {target.id} no es un slider; usa `answer.any`"]


def _check_followups(c: Content, dims: dict[str, m.Dimension], catalogs: dict[str, m.Catalog], node_lens: dict[str, str], lenses: dict[str, m.Lens]) -> tuple[list[str], list[str]]:
    """Profundizaciones (D89): madres que existen, condiciones admitidas, efectos y variables."""
    errors: list[str] = []
    warnings: list[str] = []
    questions = {q.id: q for q in c.questions}
    cfg = c.followups
    try:
        expanded = follow.expand(cfg)
    except Exception as e:  # una plantilla mal formada no debe tumbar el resto del informe
        return [f"profundizaciones: {e}"], warnings
    errors += _dupes("profundización", [f.id for f in expanded] + list(questions))
    scale = lambda d: d in dims and dims[d].kind == "scale"  # noqa: E731
    # Una profundización puede colgar de otra (D90): se resuelven nodo, raíz y profundidad.
    by_id = {f.id: f for f in expanded}
    node_of = {q.id: q.node for q in c.questions}
    root_of = {q.id: q for q in c.questions}
    depth = {q.id: 0 for q in c.questions}
    for _ in range(len(expanded) + 1):
        for f in expanded:
            if f.id not in node_of and f.after and all(p in node_of for p in f.after):
                node_of[f.id], root_of[f.id] = node_of[f.after[0]], root_of[f.after[0]]
                depth[f.id] = 1 + max(depth[p] for p in f.after)
    for f in expanded:
        where = f"profundización {f.id}"
        if f.id not in node_of:
            errors.append(f"{where}: `after` apunta a una pregunta inexistente ({', '.join(f.after)})")
            continue
        if depth[f.id] > 4:
            errors.append(f"{where}: cadena demasiado larga (máximo, cuatro profundizaciones seguidas)")
        parents = [questions.get(q) or by_id[q] for q in f.after]
        if len({node_of[p.id] for p in parents}) != 1:
            errors.append(f"{where}: sus preguntas madre deben ser del mismo nodo")
        if node_of[f.id] not in node_lens or lenses[node_lens[node_of[f.id]]].status != "active":
            errors.append(f"{where}: su nodo no es de una rama activa")
        effects = list(f.effects) + [e for o in f.options for e in o.effects]
        if any(e.dim == "each" for e in effects):
            errors.append(f"{where}: `dim: each` necesita `each` con su `dim`")
        else:
            errors += _effect_errors(where, effects, dims, catalogs)
        if f.format in ("chips", "rank") and f.pick and f.pick > len(f.options):
            errors.append(f"{where}: pick mayor que el número de opciones")
        errors += _dupes(f"opción de {f.id}", [o.id for o in f.options])

        def walk(cond: m.Condition, own: bool, bound: set[str]) -> None:
            stack = [cond]
            while stack:
                x = stack.pop()
                if isinstance(x, m.All):
                    stack += x.all
                elif isinstance(x, m.Any_):
                    stack += x.any
                elif isinstance(x, m.Leaf):
                    if not scale(x.score):
                        errors.append(f"{where}: {x.score} no es una escala existente")
                elif isinstance(x, m.SpreadCond):
                    errors.extend(f"{where}: {d} no es una escala existente" for d in x.spread.dims if not scale(d))
                    bound.update(b for b in (x.spread.bind_high, x.spread.bind_low) if b)
                elif isinstance(x, (m.TopSharedCond, m.TopMissingCond)):
                    ds = x.top_shared.dims if isinstance(x, m.TopSharedCond) else [x.top_missing.source, x.top_missing.absent_in, *x.top_missing.also_in]
                    errors.extend(f"{where}: {d} no es una afinidad existente" for d in ds if d not in dims or dims[d].kind != "affinity")
                    bound.add(x.top_shared.bind if isinstance(x, m.TopSharedCond) else x.top_missing.bind)
                elif isinstance(x, m.AnswerCond):
                    qid = x.answer.q
                    if own and qid == f.id:
                        errors.extend(_answer_errors(where, x.answer, f))
                    elif qid in f.after:
                        errors.extend(_answer_errors(where, x.answer, questions.get(qid) or by_id[qid]))
                    else:
                        errors.append(f"{where}: `answer` solo puede mirar a sus preguntas madre{' o a ella misma' if own else ''}")
                else:
                    errors.append(f"{where}: las profundizaciones no admiten condiciones sobre lecturas o estados")

        bound: set[str] = set()
        walk(f.when, False, bound)
        parent = parents[0] if len(parents) == 1 else None
        auto = set()
        if parent is not None:
            if any(scale(d) for d in question_dims(root_of[f.id])):  # {tema} sale de la pregunta de origen
                auto.add("tema")
            if parent.format == "slider":
                auto.add("valor")
            else:
                auto.add("antes")  # lo elegido en la pregunta madre (D91)
        own = {"resp"} if f.format == "slider" else {"elegido"}

        def check_text(txt: m.Text, allowed: set[str], what: str) -> None:
            for lang in ("es", "en"):
                for var in VAR.findall(getattr(txt, lang) or ""):
                    if var not in allowed:
                        errors.append(f"{where}: {what} ({lang}) usa {{{var}}}, que aquí no existe")

        check_text(f.text, bound | auto, "el texto")
        check_text(f.why, bound | auto, "el porqué")
        if not f.reflect:
            warnings.append(f"{where}: no devuelve ningún reflejo")
        for r in f.reflect:
            if r.when is not None:
                walk(r.when, True, set())
            check_text(r.text, bound | auto | own, "el reflejo")
    if cfg.importance:
        imp = cfg.importance
        if not imp.low < imp.high:
            errors.append("profundizaciones: en `importance`, `low` debe quedar por debajo de `high`")
        for a, b in [*imp.pairs.items(), *imp.confidence.items()]:
            errors.extend(f"profundizaciones: {d} no es una escala existente" for d in (a, b) if not scale(d))
        errors.extend(f"profundizaciones: confianza para {d}, que no tiene par de importancia" for d in imp.confidence if d not in imp.pairs)
    if cfg.care:
        errors.extend(f"profundizaciones: la señal de cuidado {s.score} no es una escala existente" for s in cfg.care.signals if not scale(s.score))
        if cfg.care.min > len(cfg.care.signals):
            errors.append("profundizaciones: `care.min` supera el número de señales")
    if cfg.max_total < cfg.max_per_node:
        errors.append("profundizaciones: `max_total` no puede ser menor que `max_per_node`")
    return errors, warnings


def validate(c: Content) -> tuple[list[str], list[str]]:
    """Devuelve (errores, avisos). Con errores, el build no publica."""
    errors: list[str] = []
    warnings: list[str] = []

    catalogs = {cat.id: cat for cat in c.catalogs}
    dims = {d.id: d for d in c.dimensions}
    groups = {g.id for g in c.groups}
    lenses = {lens.id: lens for lens in c.lenses}
    node_lens = {n.id: lens.id for lens in c.lenses for n in lens.nodes}

    errors += _dupes("catálogo", [cat.id for cat in c.catalogs])
    for cat in c.catalogs:
        errors += _dupes(f"elemento de {cat.id}", [i.id for i in cat.items])
    errors += _dupes("dimensión", list(d.id for d in c.dimensions))
    errors += _dupes("constelación", [g.id for g in c.groups])
    errors += _dupes("rama", [lens.id for lens in c.lenses])
    errors += _dupes("nodo", [n.id for lens in c.lenses for n in lens.nodes])
    errors += _dupes("pregunta", [q.id for q in c.questions])
    errors += _dupes("regla", [r.id for r in c.rules])
    errors += _dupes("logro", [a.id for a in c.progression.achievements])
    errors += _dupes("nivel", [lv.id for lv in c.progression.levels])

    if c.meta.default_lang not in c.meta.langs:
        errors.append("meta: default_lang no está en langs")

    # Dimensiones -> catálogos
    for d in c.dimensions:
        if d.catalog and d.catalog not in catalogs:
            errors.append(f"dimensión {d.id}: catálogo inexistente {d.catalog}")

    # Ramas
    for lens in c.lenses:
        where = f"rama {lens.id}"
        if lens.group not in groups:
            errors.append(f"{where}: constelación inexistente {lens.group}")
        for d in lens.dimensions:
            if d not in dims:
                errors.append(f"{where}: dimensión inexistente {d}")
        t = lens.thresholds
        if not t.provisional <= t.complete:
            errors.append(f"{where}: el umbral provisional supera al completo")
        errors += _check_reading(lens, dims)
        if lens.reading is not None and lens.reading.kind not in m.IMPLEMENTED_READINGS:
            errors.append(f"{where}: la lectura {lens.reading.kind} aún no está implementada en el motor")
        if lens.status == "sealed" and lens.nodes:
            warnings.append(f"{where}: está sellada pero ya tiene nodos")

    # Preguntas
    questions_by_node: dict[str, list[m.Question]] = defaultdict(list)
    for q in c.questions:
        where = f"pregunta {q.id}"
        if q.node not in node_lens:
            errors.append(f"{where}: nodo inexistente {q.node}")
            continue
        if lenses[node_lens[q.node]].status != "active":
            errors.append(f"{where}: su nodo pertenece a una rama sellada")
        questions_by_node[q.node].append(q)
        effects = list(q.effects) + [e for o in q.options for e in o.effects]
        if not effects:
            errors.append(f"{where}: no toca ninguna dimensión")
        for e in effects:
            d = dims.get(e.dim)
            if d is None:
                errors.append(f"{where}: dimensión inexistente {e.dim}")
            elif isinstance(e, m.CatalogEffect):
                if d.kind == "scale":
                    errors.append(f"{where}: {e.dim} es una escala, no lleva `item`")
                elif e.item not in {i.id for i in catalogs[d.catalog].items}:
                    errors.append(f"{where}: {e.item} no está en el catálogo {d.catalog}")
            elif d.kind != "scale":
                errors.append(f"{where}: {e.dim} es {d.kind}, necesita `item`")
        if q.format in ("chips", "rank") and q.pick and q.pick > len(q.options):
            errors.append(f"{where}: pick mayor que el número de opciones")
        if q.format == "chips" and not 6 <= len(q.options) <= 12:
            warnings.append(f"{where}: las preguntas de chips deberían tener de 6 a 12 opciones")
        errors += _dupes(f"opción de {q.id}", [o.id for o in q.options])

    # Nodos y cobertura de `need`
    for lens in c.lenses:
        if lens.status != "active":
            continue
        for n in lens.nodes:
            count = len(questions_by_node[n.id])
            if count == 0:
                errors.append(f"nodo {n.id}: está vacío")
            elif not 3 <= count <= 5:
                warnings.append(f"nodo {n.id}: tiene {count} preguntas (lo previsto es de 3 a 5)")
    playable = [q for q in c.questions if q.node in node_lens and lenses[node_lens[q.node]].status == "active"]
    evidence: dict[str, float] = defaultdict(float)
    for q in playable:
        for d in question_dims(q):
            evidence[d] += q.evidence
    for lens in c.lenses:
        if lens.status != "active":
            continue
        for d, need in lens.dimensions.items():
            if evidence[d] < need.need:
                errors.append(
                    f"rama {lens.id}: la dimensión {d} necesita {need.need} de evidencia y el banco solo da {evidence[d]}"
                )

    # Profundizaciones (D89)
    e2, w2 = _check_followups(c, dims, catalogs, node_lens, lenses)
    errors += e2
    warnings += w2

    # Reglas
    try:
        known = {q.id: q for q in c.questions} | {f.id: f for f in follow.expand(c.followups)}
    except Exception:
        known = {q.id: q for q in c.questions}
    for r in c.rules:
        errors += _check_rule(r, lenses, dims, known)

    # Miradas del mundo
    errors += _dupes("mirada", [x.id for x in c.modifiers])
    errors += _dupes("reflexión", [r.id for x in c.modifiers for r in x.reflections] + [r.id for r in c.rules])
    for mod in c.modifiers:
        for r in mod.reflections:
            errors += _check_rule(r, lenses, dims, known)

    # Pequeños pasos (Kaizen)
    errors += _dupes("pregunta pequeña", [p.id for p in c.steps.prompts])
    for p in c.steps.prompts:
        errors += _reading_ref_errors(f"paso {p.id}", p.source, lenses)
        for lang in ("es", "en"):
            txt = getattr(p.text, lang)
            if txt is not None and set(VAR.findall(txt)) - {"x"}:
                errors.append(f"paso {p.id}: solo admite la variable {{x}}")

    # Temas que cruzan ramas (D82)
    th = c.themes.thresholds
    if not th.low < th.high:
        errors.append("temas: el umbral `low` debe quedar por debajo de `high`")
    if not th.agree < th.split:
        errors.append("temas: el umbral `agree` debe quedar por debajo de `split`")
    errors += _dupes("tema", [x.id for x in c.themes.themes])
    errors += _dupes("escala en temas", [d for x in c.themes.themes for d in x.dims])
    scale_lens = {d: lens.id for lens in c.lenses if lens.status == "active" for d in lens.dimensions}
    dim_kind = {d.id: d.kind for d in c.dimensions}
    for x in c.themes.themes:
        for d in x.dims:
            if dim_kind.get(d) != "scale":
                errors.append(f"tema {x.id}: {d} no es una escala")
            elif d not in scale_lens:
                errors.append(f"tema {x.id}: {d} no pertenece a ninguna rama activa")
        if len({scale_lens[d] for d in x.dims if d in scale_lens}) < 2:
            errors.append(f"tema {x.id}: debe cruzar al menos dos ramas")

    # Ideas y ejercicios (D67)
    errors += _dupes("fichero de ideas", [f.lens for f in c.ideas])
    errors += _dupes("idea", [i.id for f in c.ideas for i in f.ideas])
    errors += _dupes("ejercicio", [f.exercise.id for f in c.ideas if f.exercise])
    for f in c.ideas:
        lens = lenses.get(f.lens)
        if lens is None:
            errors.append(f"ideas: rama inexistente {f.lens}")
            continue
        node_ids = {n.id for n in lens.nodes}
        for i in f.ideas:
            if i.node is not None and i.node not in node_ids:
                errors.append(f"idea {i.id}: el nodo {i.node} no es de la rama {f.lens}")
            errors += _check_rule(i, lenses, dims, known)
        if f.exercise:
            errors += _dupes(f"paso del ejercicio {f.exercise.id}", [st.id for st in f.exercise.steps])

    # Progresión
    xs = [lv.xp for lv in c.progression.levels]
    if xs[0] != 0 or xs != sorted(xs):
        errors.append("progresión: los niveles deben empezar en 0 XP y ir en orden creciente")

    # Inglés opcional (D16): solo un aviso agregado.
    missing_en = _count_missing_en(c)
    if missing_en:
        warnings.append(f"{missing_en} textos sin inglés (la web mostrará el español)")

    # Textos de interfaz usados en el frontend
    missing = sorted(ui_keys_used() - set(c.ui.strings))
    for key in missing:
        errors.append(f"ui: la clave «{key}» se usa en web/src pero no está en content/ui.yaml")

    return errors, warnings
