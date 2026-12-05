"""Motor de referencia de Estrella Polar.

Trabaja sobre el MISMO `content.json` compilado que lee la web, y debe dar
exactamente los mismos resultados que `web/src/engine/` (lo comprueban los
fixtures compartidos). Por eso:

- Todo son funciones puras: (contenido, estado) -> resultado.
- Las sumas se hacen con un bucle simple, de izquierda a derecha, igual que en
  JavaScript (el `sum()` de Python 3.12+ compensa errores y daría decimales
  distintos).
- El desempate usa mulberry32, reproducido bit a bit.
"""

from __future__ import annotations

import math
from typing import Any

EPS = 1e-9
LIT_STATUSES = ("provisional", "complete")

Json = dict[str, Any]


# ------------------------------------------------------------------ utilidades


def _sum(xs) -> float:
    acc = 0.0
    for x in xs:
        acc += x
    return acc


def mulberry32(seed: int) -> float:
    """Primer valor de mulberry32(seed), idéntico al de JavaScript."""

    def imul(a: int, b: int) -> int:
        return ((a & 0xFFFFFFFF) * (b & 0xFFFFFFFF)) & 0xFFFFFFFF

    a = (seed + 0x6D2B79F5) & 0xFFFFFFFF
    t = imul(a ^ (a >> 15), 1 | a)
    t = ((t + imul(t ^ (t >> 7), 61 | t)) & 0xFFFFFFFF) ^ t
    return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296


class Index:
    """Accesos rápidos al contenido compilado."""

    def __init__(self, content: Json):
        self.content = content
        self.dims = {d["id"]: d for d in content["dimensions"]}
        self.questions = {q["id"]: q for q in content["questions"]}
        self.lenses = {lens["id"]: lens for lens in content["lenses"]}
        self.active = [lens for lens in content["lenses"] if lens["status"] == "active"]
        self.nodes = {n["id"]: n for lens in content["lenses"] for n in lens["nodes"]}
        self.node_order = [n["id"] for lens in self.active for n in lens["nodes"]]
        # El camino del mapa, del campamento a la cumbre: regiones y ramas por su `order` (D76).
        group_order = {g["id"]: g.get("order", 0) for g in content.get("groups", [])}
        self.path = sorted(self.active, key=lambda lens: (group_order.get(lens.get("group"), 0), lens.get("order", 0)))
        # Profundizaciones (D89): preguntas condicionales, por prioridad.
        self.follow = sorted(
            (q for q in content["questions"] if q.get("follow")), key=lambda q: (-q["follow"].get("priority", 50), q["id"])
        )
        # Rama a la que pertenece cada dimensión; si la comparten varias, la primera del camino.
        self.dim_lens: dict[str, str] = {}
        for lens in self.path:
            for d in lens["dimensions"]:
                self.dim_lens.setdefault(d, lens["id"])


# ------------------------------------------------------------- estado y respuestas


def normalize_answers(ix: Index, state: Json) -> dict[str, Json]:
    """Respuestas válidas para el contenido actual; lo demás se ignora (sin borrarlo)."""
    out: dict[str, Json] = {}
    for qid, a in (state.get("answers") or {}).items():
        q = ix.questions.get(qid)
        if q is None or not isinstance(a, dict):
            continue
        at = a.get("at", "")
        if q["format"] == "slider":
            v = a.get("value")
            if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
                continue
            out[qid] = {"value": min(max(v, q["min"]), q["max"]), "at": at}
        else:
            known = {o["id"] for o in q["options"]}
            opts: list[str] = []
            for oid in a.get("options") or []:
                if oid in known and oid not in opts:
                    opts.append(oid)
            limit = 1 if q["format"] == "dilemma" else q.get("pick") or len(opts)
            opts = opts[:limit]
            if opts:
                out[qid] = {"options": opts, "at": at}
    return out


def normalize_skipped(ix: Index, state: Json, answers: dict[str, Json]) -> set[str]:
    return {q for q in state.get("skipped") or [] if q in ix.questions and q not in answers}


# ------------------------------------------------------------------- perfil


def compute_profile(ix: Index, answers: dict[str, Json], only: set[str] | None = None) -> Json:
    scale_num: dict[str, float] = {}
    scale_den: dict[str, float] = {}
    aff: dict[str, dict[str, float]] = {}
    sel: dict[str, dict[str, float]] = {}

    def add_scale(dim: str, w: float, v: float) -> None:
        scale_num[dim] = scale_num.get(dim, 0.0) + w * v
        scale_den[dim] = scale_den.get(dim, 0.0) + w

    for qid in sorted(answers):
        if only is not None and qid not in only:
            continue
        q, a = ix.questions[qid], answers[qid]
        if q["format"] == "slider":
            v = (a["value"] - q["min"]) / (q["max"] - q["min"])
            for e in q["effects"]:
                add_scale(e["dim"], e["weight"], v)
            continue
        options = {o["id"]: o for o in q["options"]}
        k = len(a["options"])
        for i, oid in enumerate(a["options"]):
            mult = (k - i) / k if q["format"] == "rank" else 1.0
            for e in options[oid]["effects"]:
                if "item" in e:
                    bucket = aff if ix.dims[e["dim"]]["kind"] == "affinity" else sel
                    d = bucket.setdefault(e["dim"], {})
                    d[e["item"]] = d.get(e["item"], 0.0) + e["weight"] * mult
                else:
                    add_scale(e["dim"], e["weight"], e["value"])

    scales = {d: 100 * scale_num[d] / scale_den[d] for d in sorted(scale_den) if scale_den[d] > 0}
    affinities = {}
    for dim in sorted(aff):
        top = max(aff[dim].values())
        affinities[dim] = {item: aff[dim][item] / top for item in sorted(aff[dim])}
    selections = {dim: {item: sel[dim][item] for item in sorted(sel[dim])} for dim in sorted(sel)}
    return {"scales": scales, "affinities": affinities, "selections": selections}


def compute_evidence(ix: Index, answers: dict[str, Json]) -> dict[str, float]:
    ev: dict[str, float] = {}
    for qid in sorted(answers):
        q = ix.questions[qid]
        if q.get("follow"):  # las profundizaciones no aportan evidencia (D89)
            continue
        for d in q["dims"]:
            ev[d] = ev.get(d, 0.0) + q["evidence"]
    return dict(sorted(ev.items()))


# ------------------------------------------------------------------- progreso


def lens_progress(lens: Json, evidence: dict[str, float]) -> Json:
    ratios = {d: min(1.0, evidence.get(d, 0.0) / cfg["need"]) for d, cfg in sorted(lens["dimensions"].items())}
    progress = _sum(ratios.values()) / len(ratios)
    t = lens["thresholds"]
    if lens["status"] == "sealed":
        status = "sealed"
    elif progress >= t["complete"] - EPS:
        status = "complete"
    elif progress >= t["provisional"] - EPS and min(ratios.values()) >= t["min_dim"] - EPS:
        status = "provisional"
    else:
        status = "open"
    return {"progress": progress, "dims": ratios, "status": status}


def compute_progress(ix: Index, evidence: dict[str, float]) -> Json:
    return {lens["id"]: lens_progress(lens, evidence) for lens in ix.content["lenses"]}


def node_states(ix: Index, answers: dict[str, Json], skipped: set[str]) -> Json:
    out: Json = {}
    for nid in ix.node_order:
        qs = ix.nodes[nid]["questions"]
        answered = [q for q in qs if q in answers]
        skip = [q for q in qs if q in skipped]
        lit = len(answered) >= 1 and len(answered) + len(skip) == len(qs)
        lit_at = max((answers[q]["at"] for q in answered), default="")
        out[nid] = {"answered": len(answered), "skipped": len(skip), "total": len(qs), "lit": lit, "lit_at": lit_at}
    return out


# ---------------------------------------------------------------- siguiente nodo


def next_node(ix: Index, state: Json, lens_id: str | None = None) -> str | None:
    """Siguiente nodo del viaje: el primero pendiente siguiendo el camino del mapa, del
    campamento a la cumbre (D76). Con `lens_id` (modo Especialización), el primero de esa rama;
    si sus nodos están hechos pero aún le falta alguna dimensión que se pregunta en otra rama
    (un puente, como el Talento del Ikigai, que vive en El Foco), el primer nodo del camino que
    la alimenta (D77). Primero se buscan preguntas sin contestar ni saltar; si solo quedan
    saltadas, se vuelve a ellas."""
    answers = normalize_answers(ix, state)
    skipped = normalize_skipped(ix, state, answers)
    if lens_id is None:
        own = ix.path
        missing: set[str] = set()
    else:
        own = [lens for lens in ix.path if lens["id"] == lens_id]
        dims = lens_progress(own[0], compute_evidence(ix, answers))["dims"] if own else {}
        missing = {d for d, r in dims.items() if r < 1.0 - EPS}

    def pending(n: Json, skip_aware: bool, feeds: set[str] | None = None) -> bool:
        return any(
            q not in answers
            and (not skip_aware or q not in skipped)
            and (feeds is None or feeds.intersection(ix.questions[q]["dims"]))
            for q in n["questions"]
        )

    for skip_aware in (True, False):
        for lens in own:
            for n in lens["nodes"]:
                if pending(n, skip_aware):
                    return n["id"]
        if missing:
            for lens in ix.path:
                for n in lens["nodes"]:
                    if pending(n, skip_aware, missing):
                        return n["id"]
    return None


# -------------------------------------------------------------------- lecturas


def _scoped(ix: Index, lens: Json, answers: dict[str, Json], scope: str) -> Json:
    """Perfil de toda la partida (global) o solo de las preguntas de la rama (lens)."""
    only = {q for n in lens["nodes"] for q in n["questions"]} if scope == "lens" else None
    return compute_profile(ix, answers, only)


def reading_radar(ix: Index, lens: Json, answers: dict[str, Json], status: str) -> Json:
    cfg = lens["reading"]
    scales = _scoped(ix, lens, answers, cfg["scope"])["scales"]
    values = [{"dim": d, "score": scales.get(d)} for d in cfg["axes"]]
    answered = [(i, v["dim"], v["score"]) for i, v in enumerate(values) if v["score"] is not None]
    lowest = [d for _, d, _ in sorted(answered, key=lambda x: (x[2], x[0]))[: cfg["highlights"]["lowest"]]]
    rest = [x for x in answered if x[1] not in lowest]
    highest = [d for _, d, _ in sorted(rest, key=lambda x: (-x[2], x[0]))[: cfg["highlights"]["highest"]]]
    balance = None
    bal = cfg.get("balance")
    if bal and len(answered) >= bal["min_answered"]:
        scores = [s for _, _, s in answered]
        mean = _sum(scores) / len(scores)
        sd = math.sqrt(_sum((s - mean) * (s - mean) for s in scores) / len(scores))
        band = next((i for i, b in enumerate(bal["bands"]) if sd <= b["max"] + EPS), len(bal["bands"]) - 1)
        balance = {"sd": sd, "band": band}
    return {"kind": "radar", "status": status, "values": values, "lowest": lowest, "highest": highest, "balance": balance}


def reading_pillars(ix: Index, lens: Json, answers: dict[str, Json], status: str) -> Json:
    cfg = lens["reading"]
    scales = _scoped(ix, lens, answers, cfg["scope"])["scales"]
    values = [{"dim": d, "score": scales.get(d)} for d in cfg["pillars"]]
    answered = [(i, v["dim"], v["score"]) for i, v in enumerate(values) if v["score"] is not None]
    strongest = min(answered, key=lambda x: (-x[2], x[0]))[1] if answered else None
    rest = [x for x in answered if x[1] != strongest]
    weakest = min(rest, key=lambda x: (x[2], x[0]))[1] if rest else None
    return {"kind": "pillars", "status": status, "values": values, "strongest": strongest, "weakest": weakest}


def reading_venn(ix: Index, lens: Json, answers: dict[str, Json], status: str) -> Json:
    cfg = lens["reading"]
    circles = cfg["circles"]
    aff = _scoped(ix, lens, answers, cfg["scope"])["affinities"]

    tops: dict[str, list[str]] = {}
    out_circles = []
    for c in circles:
        top = top_with_ties(aff.get(c, {}), cfg["top"])
        tops[c] = [k for k, _ in top]
        total = _sum(aff.get(c, {}).get(k, 0.0) for k in sorted(aff.get(c, {})))
        out_circles.append({"dim": c, "top": [{"item": k, "affinity": v} for k, v in top], "total": total})

    def strength(item: str, dims: list[str]) -> float:
        return _sum(aff.get(d, {}).get(item, 0.0) for d in dims)

    items = sorted({k for c in circles for k in tops[c]})
    member = {k: [c for c in circles if k in tops[c]] for k in items}

    def ranked_items(dims: list[str]) -> list[str]:
        hits = [k for k in items if all(k in tops[d] for d in dims)]
        return sorted(hits, key=lambda k: (-strength(k, dims), k))

    center = ranked_items(circles)
    intersections = [{"id": it["id"], "items": ranked_items(it["dims"])} for it in cfg.get("intersections", [])]
    near = []
    if len(circles) >= 3:
        for k in sorted(items, key=lambda k: (-strength(k, circles), k)):
            if len(member[k]) == len(circles) - 1:
                near.append({"item": k, "missing": next(c for c in circles if c not in member[k])})

    # Erizo: el elemento cuyo círculo más débil es el más fuerte (afinidad mínima máxima).
    candidates = sorted({k for c in circles for k in aff.get(c, {})})
    best = None
    best_key = None
    for k in candidates:
        score = min(aff.get(c, {}).get(k, 0.0) for c in circles)
        if score <= EPS:
            continue
        key = (score, strength(k, circles))  # desempate: el más presente en todos los círculos
        if best_key is None or key[0] > best_key[0] + EPS or (
            abs(key[0] - best_key[0]) <= EPS and key[1] > best_key[1] + EPS
        ):
            best, best_key = {"item": k, "score": score}, key
    emptiest = min(out_circles, key=lambda x: x["total"])["dim"] if out_circles else None
    return {
        "kind": "venn",
        "status": status,
        "circles": out_circles,
        "center": center,
        "intersections": intersections,
        "near": near,
        "best": best,
        "emptiest": emptiest,
    }


def reading_sentence(ix: Index, lens: Json, answers: dict[str, Json], status: str) -> Json:
    cfg = lens["reading"]
    parts: Json = {}
    for part in cfg["parts"]:
        profile = _scoped(ix, lens, answers, part["scope"])
        scores: dict[str, float] = {}
        catalog = ix.dims[part["dims"][0]]["catalog"]
        for d in part["dims"]:
            kind = ix.dims[d]["kind"]
            raw = profile["affinities" if kind == "affinity" else "selections"].get(d, {})
            top = max(raw.values()) if raw else 0.0
            for k in sorted(raw):
                if top > 0:
                    scores[k] = scores.get(k, 0.0) + raw[k] / top
        ranked = sorted((k for k, v in scores.items() if v > EPS), key=lambda k: (-scores[k], k))
        parts[part["id"]] = {"catalog": catalog, "items": ranked[: part["take"]]}
    return {"kind": "sentence", "status": status, "parts": parts}


def reading_quadrant(ix: Index, lens: Json, answers: dict[str, Json], status: str) -> Json:
    cfg = lens["reading"]
    aff = _scoped(ix, lens, answers, cfg["scope"])["affinities"]
    ax, ay = aff.get(cfg["x"], {}), aff.get(cfg["y"], {})
    t = cfg["threshold"]
    zone = {(q["x"], q["y"]): q["id"] for q in cfg["quadrants"]}
    points = []
    for k in sorted(set(ax) | set(ay)):
        x, y = ax.get(k, 0.0), ay.get(k, 0.0)
        if x <= EPS and y <= EPS:
            continue
        q = zone[("high" if x >= t - EPS else "low", "high" if y >= t - EPS else "low")]
        points.append({"item": k, "x": x, "y": y, "quadrant": q})
    points.sort(key=lambda p: (-(p["x"] + p["y"]), p["item"]))
    zones = {q["id"]: [p["item"] for p in points if p["quadrant"] == q["id"]] for q in cfg["quadrants"]}
    return {
        "kind": "quadrant",
        "status": status,
        "catalog": ix.dims[cfg["x"]]["catalog"],
        "points": points,
        "zones": zones,
    }


def reading_scoreboard(ix: Index, lens: Json, answers: dict[str, Json], status: str) -> Json:
    cfg = lens["reading"]
    scales = _scoped(ix, lens, answers, cfg["scope"])["scales"]

    def cell(o: str, c: str) -> str:
        return cfg["pattern"].replace("{option}", o).replace("{criterion}", c)

    table: Json = {}
    totals: Json = {}
    for o in cfg["options"]:
        row = {c["id"]: scales.get(cell(o["id"], c["id"])) for c in cfg["criteria"]}
        table[o["id"]] = row
        vals = [v for v in row.values() if v is not None]
        totals[o["id"]] = _sum(vals) / len(vals) if vals else None
    order = {o["id"]: i for i, o in enumerate(cfg["options"])}
    rated = [o for o in totals if totals[o] is not None]
    ranking = sorted(rated, key=lambda o: (-totals[o], order[o]))
    leaders: Json = {}
    for c in cfg["criteria"]:
        vals = [(table[o["id"]][c["id"]], o["id"]) for o in cfg["options"] if table[o["id"]][c["id"]] is not None]
        if vals:
            top = max(v for v, _ in vals)
            leaders[c["id"]] = [o for v, o in vals if v >= top - EPS]
        else:
            leaders[c["id"]] = []
    complete = all(v is not None for row in table.values() for v in row.values())
    return {
        "kind": "scoreboard",
        "status": status,
        "table": table,
        "totals": totals,
        "ranking": ranking,
        "leaders": leaders,
        "complete": complete,
    }


READINGS = {
    "radar": reading_radar,
    "pillars": reading_pillars,
    "venn": reading_venn,
    "sentence": reading_sentence,
    "quadrant": reading_quadrant,
    "scoreboard": reading_scoreboard,
}


def compute_readings(ix: Index, answers: dict[str, Json], progress: Json) -> Json:
    out: Json = {}
    for lens in ix.active:
        kind = lens["reading"]["kind"]
        out[lens["id"]] = READINGS[kind](ix, lens, answers, progress[lens["id"]]["status"])
    return out


# ---------------------------------------------------------------------- reglas


def top_with_ties(values: dict[str, float], n: int) -> list[tuple[str, float]]:
    """Los n mejores (valor > 0) y además todos los empatados con el n-ésimo.

    Cortar un empate por orden alfabético favorecería a unos dominios sobre otros
    sin que nadie los prefiera (lo detectó `estrella simulate`), así que los
    empates en el corte entran todos. Si eso hace que el top supere 2n, el
    empate no dice nada y se descarta entero (D14).
    """
    ranked = sorted(((k, v) for k, v in values.items() if v > EPS), key=lambda x: (-x[1], x[0]))
    if len(ranked) <= n:
        return ranked
    cut = ranked[n - 1][1]
    top = [(k, v) for k, v in ranked if v >= cut - EPS]
    if len(top) > 2 * n:
        # Perfil plano: demasiados empatados para decir que algo destaca.
        # Se queda solo con lo que está claramente por encima del corte.
        top = [(k, v) for k, v in top if v > cut + EPS]
    return top


def _top_items(values: dict[str, float], n: int) -> list[str]:
    return [k for k, _ in top_with_ties(values, n)]


def _reading_field(ix: Index, readings: Json, ref: str) -> tuple[list[str], Json]:
    """Elementos de «rama.campo» y cómo nombrarlos ({catalog} o {dim: True})."""
    lens_id, field = ref.split(".", 1)
    r = readings.get(lens_id)
    if r is None:
        return [], {}
    kind = r["kind"]
    if kind == "venn":
        catalog = {"catalog": ix.dims[r["circles"][0]["dim"]]["catalog"]}
        if field == "best":
            return ([r["best"]["item"]] if r["best"] else []), catalog
        if field == "center":
            return list(r["center"]), catalog
        if field == "near":
            return [x["item"] for x in r["near"]], catalog
    if kind == "radar" and field in ("lowest", "highest"):
        return list(r[field]), {"dim": True}
    if kind == "pillars" and field in ("strongest", "weakest"):
        return ([r[field]] if r[field] else []), {"dim": True}
    if kind == "quadrant" and field.startswith("quadrant."):
        return list(r["zones"].get(field.split(".", 1)[1], [])), {"catalog": r["catalog"]}
    if kind == "scoreboard":
        opt = {"lens": lens_id, "option": True}
        if field == "best" and r["ranking"]:
            top = r["totals"][r["ranking"][0]]
            return [o for o in r["ranking"] if abs(r["totals"][o] - top) < EPS], opt
        if field.startswith("leaders."):
            return list(r["leaders"].get(field.split(".", 1)[1], [])), opt
    if kind == "sentence" and field.startswith("parts."):
        part = r["parts"].get(field.split(".", 1)[1])
        if part:
            return list(part["items"]), {"catalog": part["catalog"]}
    return [], {}


def _var(ref: Json, item: str) -> Json:
    if ref.get("option"):
        return {"lens": ref["lens"], "option": item}
    return {"dim": item} if ref.get("dim") else {"catalog": ref["catalog"], "item": item}


def _cond(
    cond: Json, ix: Index, profile: Json, progress: Json, readings: Json, answers: dict[str, Json] | None = None
) -> tuple[bool, Json]:
    """Evalúa una condición y devuelve (se cumple, variables ligadas)."""
    if "all" in cond:
        binds: Json = {}
        for c in cond["all"]:
            ok, b = _cond(c, ix, profile, progress, readings, answers)
            if not ok:
                return False, {}
            binds.update(b)
        return True, binds
    if "any" in cond:
        for c in cond["any"]:
            ok, b = _cond(c, ix, profile, progress, readings, answers)
            if ok:
                return True, b
        return False, {}
    if "top_shared" in cond:
        cfg = cond["top_shared"]
        aff = profile["affinities"]
        tops = {d: _top_items(aff.get(d, {}), cfg["top"]) for d in cfg["dims"]}
        count: dict[str, int] = {}
        for d in cfg["dims"]:
            for k in tops[d]:
                count[k] = count.get(k, 0) + 1
        hits = [k for k in sorted(count) if count[k] >= cfg["min"]]
        if not hits:
            return False, {}
        best = min(hits, key=lambda k: (-count[k], -_sum(aff.get(d, {}).get(k, 0.0) for d in cfg["dims"]), k))
        return True, {cfg["bind"]: {"catalog": ix.dims[cfg["dims"][0]]["catalog"], "item": best}}
    if "top_missing" in cond:
        cfg = cond["top_missing"]
        aff = profile["affinities"]
        for k in _top_items(aff.get(cfg["source"], {}), cfg["top"]):
            if aff.get(cfg["absent_in"], {}).get(k, 0.0) <= EPS and all(
                aff.get(d, {}).get(k, 0.0) > EPS for d in cfg.get("also_in", [])
            ):
                return True, {cfg["bind"]: {"catalog": ix.dims[cfg["source"]]["catalog"], "item": k}}
        return False, {}
    if "status" in cond:
        cfg = cond["status"]
        return progress[cfg["lens"]]["status"] in cfg["any_of"], {}
    if "spread" in cond:
        cfg = cond["spread"]
        scales = profile["scales"]
        vals = [(i, d, scales[d]) for i, d in enumerate(cfg["dims"]) if d in scales]
        if len(vals) < 2:
            return False, {}
        hi = min(vals, key=lambda x: (-x[2], x[0]))
        lo = min(vals, key=lambda x: (x[2], x[0]))
        gap = hi[2] - lo[2]
        ok = gap >= cfg["gte"] - EPS if "gte" in cfg else gap <= cfg["lte"] + EPS
        if not ok:
            return False, {}
        binds: Json = {}
        if cfg.get("bind_high"):
            binds[cfg["bind_high"]] = {"dim": hi[1]}
        if cfg.get("bind_low"):
            binds[cfg["bind_low"]] = {"dim": lo[1]}
        return True, binds
    if "has" in cond:
        cfg = cond["has"]
        items, ref = _reading_field(ix, readings, cfg["field"])
        item = cfg.get("item")
        if not items or (item is not None and item not in items):
            return False, {}
        return True, ({cfg["bind"]: _var(ref, item if item is not None else items[0])} if cfg.get("bind") else {})
    if "answer" in cond:
        # La respuesta a una pregunta concreta (D89): su valor o alguna de sus opciones.
        cfg = cond["answer"]
        a = (answers or {}).get(cfg.get("q"))
        if a is None:
            return False, {}
        if "any" in cfg:
            return any(o in cfg["any"] for o in a.get("options", [])), {}
        v = a.get("value")
        if v is None:
            return False, {}
        if "lte" in cfg:
            return v <= cfg["lte"] + EPS, {}
        if "lt" in cfg:
            return v < cfg["lt"] - EPS, {}
        if "gte" in cfg:
            return v >= cfg["gte"] - EPS, {}
        return v > cfg["gt"] + EPS, {}
    if "agree" in cond:
        cfg = cond["agree"]
        a, ref = _reading_field(ix, readings, cfg["a"])
        b, _ = _reading_field(ix, readings, cfg["b"])
        common = [k for k in a if k in b]
        if not common:
            return False, {}
        return True, ({cfg["bind"]: _var(ref, common[0])} if cfg.get("bind") else {})
    s = profile["scales"].get(cond["score"])
    if s is None:
        return False, {}
    if "lte" in cond:
        return s <= cond["lte"] + EPS, {}
    if "lt" in cond:
        return s < cond["lt"] - EPS, {}
    if "gte" in cond:
        return s >= cond["gte"] - EPS, {}
    return s > cond["gt"] + EPS, {}


def evaluate_rules(
    ix: Index, profile: Json, progress: Json, readings: Json, limit: int = 3, answers: dict[str, Json] | None = None
) -> Json:
    fired = []
    for r in ix.content["rules"]:
        if not all(progress[lid]["status"] in LIT_STATUSES for lid in r["requires_lenses"]):
            continue
        ok, binds = _cond(r["when"], ix, profile, progress, readings, answers)
        if ok:
            fired.append((r, binds))
    fired.sort(key=lambda x: (-x[0]["priority"], x[0]["id"]))

    def pick(kind: str) -> list[Json]:
        return [{"id": r["id"], "vars": binds} for r, binds in fired if r["kind"] == kind][:limit]

    return {"coincidences": pick("coincidence"), "tensions": pick("tension")}


def evaluate_modifiers(
    ix: Index, profile: Json, progress: Json, readings: Json, limit: int = 2, answers: dict[str, Json] | None = None
) -> Json:
    """Reflexiones de cada mirada del mundo que se cumplen ahora (la UI decide cuáles mostrar)."""
    out: Json = {}
    for mod in ix.content.get("modifiers", []):
        fired = []
        for r in mod["reflections"]:
            if not all(progress[lid]["status"] in LIT_STATUSES for lid in r.get("requires_lenses", [])):
                continue
            ok, binds = (True, {}) if r.get("when") is None else _cond(r["when"], ix, profile, progress, readings, answers)
            if ok:
                fired.append((r, binds))
        fired.sort(key=lambda x: (-x[0]["priority"], x[0]["id"]))
        out[mod["id"]] = [{"id": r["id"], "vars": b} for r, b in fired][:limit]
    return out


def evaluate_ideas(
    ix: Index, profile: Json, progress: Json, readings: Json, answers: dict[str, Json] | None = None
) -> list[Json]:
    """Ideas para probar que se cumplen ahora, de todas las ramas, por prioridad (D67)."""
    fired = []
    for idea in ix.content.get("ideas", []):
        if not all(progress[lid]["status"] in LIT_STATUSES for lid in idea.get("requires_lenses", [])):
            continue
        ok, binds = (True, {}) if idea.get("when") is None else _cond(idea["when"], ix, profile, progress, readings, answers)
        if ok:
            fired.append((idea, binds))
    fired.sort(key=lambda x: (-x[0].get("priority", 50), x[0]["id"]))
    return [{"id": i["id"], "vars": b} for i, b in fired]


# ------------------------------------------------------------------ progresión


def steps_done(state: Json) -> int:
    """Pequeños pasos cumplidos (los que tienen fecha `done`); ignora basura."""
    steps = state.get("steps")
    if not isinstance(steps, list):
        return 0
    return sum(1 for s in steps if isinstance(s, dict) and isinstance(s.get("id"), str) and isinstance(s.get("done"), str))


def compute_themes(ix: Index, profile: Json) -> list[Json]:
    """Temas que cruzan ramas (D82): escalas de marcos distintos que miran lo mismo.

    Cada rama da una sola voz por tema (la media de sus escalas en él). Con dos voces o más
    se dice si coinciden (y a qué altura) o si chocan; con menos, el tema queda sin estado.
    """
    cfg = ix.content.get("themes") or {}
    th = cfg.get("thresholds") or {}
    scales = profile["scales"]
    out = []
    for theme in cfg.get("themes", []):
        by_lens: dict[str, list[Json]] = {}
        for d in theme["dims"]:
            lens = ix.dim_lens.get(d)
            if lens is not None and d in scales:
                by_lens.setdefault(lens, []).append({"dim": d, "score": scales[d]})
        views = []
        for lens in ix.path:
            dims = by_lens.get(lens["id"])
            if not dims:
                continue
            total = 0.0
            for x in dims:
                total += x["score"]
            views.append({"lens": lens["id"], "score": total / len(dims), "dims": dims})
        row: Json = {"id": theme["id"], "views": views, "state": None}
        if len(views) >= 2:
            total = 0.0
            top = bottom = views[0]
            for v in views:
                total += v["score"]
                if v["score"] > top["score"] + EPS:
                    top = v
                if v["score"] < bottom["score"] - EPS:
                    bottom = v
            mean = total / len(views)
            spread = top["score"] - bottom["score"]
            level = "high" if mean >= th["high"] - EPS else "low" if mean <= th["low"] + EPS else "mid"
            if spread >= th["split"] - EPS:
                state = "split"
            elif spread <= th["agree"] + EPS:
                state = "agree-" + level
            else:
                state = "mixed"
            row.update(mean=mean, spread=spread, level=level, state=state, top=top["lens"], bottom=bottom["lens"])
        out.append(row)
    return out


# ---------------------------------------------------------------- profundizar


def split_answers(ix: Index, answers: dict[str, Json]) -> tuple[dict[str, Json], dict[str, Json]]:
    """Separa las respuestas de base de las dadas a profundizaciones (D89)."""
    base = {q: a for q, a in answers.items() if not ix.questions[q].get("follow")}
    return base, {q: a for q, a in answers.items() if q not in base}


def fired_followups(
    ix: Index, base: dict[str, Json], deep: dict[str, Json], profile: Json, progress: Json, readings: Json
) -> tuple[list[Json], dict[str, Json]]:
    """Profundizaciones que te tocan y las respuestas que cuentan (las de base más las suyas).

    El perfil con el que se decide es siempre el de las respuestas de base, para que contestar
    una profundización no pueda cambiar ese perfil y, con él, encender o apagar otras. Una
    profundización sí puede colgar de otra (D90): le toca si su madre te toca, está respondida y
    se cumple su condición sobre esa respuesta. Se resuelve por niveles, hasta tres.
    Orden: prioridad; a igual prioridad, primero la que cuelga de la respuesta más alejada del
    centro de su escala; luego el id.
    """
    known = dict(base)
    out = []
    seen: set[str] = set()
    for _ in range(4):
        level = []
        for q in ix.follow:
            f = q["follow"]
            if q["id"] in seen or not all(p in known for p in f["after"]):
                continue
            ok, binds = _cond(f["when"], ix, profile, progress, readings, known)
            if not ok:
                continue
            edge = 0.0
            if len(f["after"]) == 1:
                p = ix.questions[f["after"][0]]
                v = known[p["id"]].get("value")
                if v is not None:
                    edge = abs(v - (p["min"] + p["max"]) / 2) / (p["max"] - p["min"])
            level.append((q, binds, edge))
        if not level:
            break
        for q, _, _ in level:
            seen.add(q["id"])
            if q["id"] in deep:
                known[q["id"]] = deep[q["id"]]
        out += level
    out.sort(key=lambda x: (-x[0]["follow"].get("priority", 50), -x[2], x[0]["id"]))
    return [{"id": q["id"], "vars": binds} for q, binds, _ in out], known


def describe_followups(
    ix: Index, fired: list[Json], answers: dict[str, Json], skipped: set[str], profile: Json, progress: Json, readings: Json
) -> list[Json]:
    """Estado de cada profundización que te toca y, si está respondida, qué reflejo le corresponde."""
    out = []
    for f in fired:
        q = ix.questions[f["id"]]
        reflect = None
        if f["id"] in answers:
            for i, r in enumerate(q["follow"].get("reflect", [])):
                if r.get("when") is None or _cond(r["when"], ix, profile, progress, readings, answers)[0]:
                    reflect = i
                    break
        out.append({**f, "node": q["node"], "answered": f["id"] in answers, "skipped": f["id"] in skipped, "reflect": reflect})
    return out


def _follow_depth(ix: Index, qid: str) -> int:
    """Eslabones desde el banco: 0 para una pregunta de base, 1 para la primera profundización…"""
    f = ix.questions.get(qid, {}).get("follow")
    return 0 if not f else 1 + max(_follow_depth(ix, p) for p in f["after"])


def _descends(ix: Index, qid: str, asked: set[str]) -> bool:
    """¿Cuelga esta profundización, directa o indirectamente, de alguna de las ya preguntadas?"""
    stack = list(ix.questions[qid]["follow"]["after"])
    while stack:
        p = stack.pop()
        if p in asked:
            return True
        f = ix.questions.get(p, {}).get("follow")
        if f:
            stack += f["after"]
    return False


def pending_followups(ix: Index, followups: list[Json], node_id: str, asked: list[str] | tuple[str, ...] = ()) -> list[str]:
    """Las que se preguntan al acabar un nodo: sin responder ni saltar.

    La primera tanda, hasta `max_per_node`. Después solo sigue el hilo de lo que se acaba de
    preguntar (D92): de una en una, primero la más honda, hasta `max_total` en el nodo. Así un
    hilo llega al plan antes de que se abran otros; lo demás espera en la rama.
    """
    cfg = ix.content.get("followups") or {}
    waiting = [f["id"] for f in followups if f["node"] == node_id and not f["answered"] and not f["skipped"]]
    if not asked:
        return waiting[: cfg.get("max_per_node", 2)]
    if len(asked) >= cfg.get("max_total", 3):
        return []
    mine = [q for q in waiting if _descends(ix, q, set(asked))]
    if not mine:
        return []
    deepest = max(_follow_depth(ix, q) for q in mine)
    return [next(q for q in mine if _follow_depth(ix, q) == deepest)]


def compute_gaps(ix: Index, profile: Json) -> list[Json]:
    """Importancia frente a satisfacción (D89), donde se han preguntado las dos.

    `priority`: te importa mucho y hoy lo tienes bajo. `parked`: bajo, pero te importa poco.
    No se multiplican ni se suman: la importancia solo ordena por dónde empezar.
    """
    cfg = (ix.content.get("followups") or {}).get("importance")
    if not cfg:
        return []
    scales = profile["scales"]
    out = []
    for dim, imp in cfg["pairs"].items():
        if dim not in scales or imp not in scales:
            continue
        s, i = scales[dim], scales[imp]
        low = s <= cfg["satisfied"] + EPS
        state = "priority" if low and i >= cfg["high"] - EPS else "parked" if low and i <= cfg["low"] + EPS else "open"
        conf = scales.get(cfg.get("confidence", {}).get(dim))
        out.append({"dim": dim, "score": s, "importance": i, "gap": i - s, "state": state, "confidence": conf})
    out.sort(key=lambda g: (-g["gap"], g["dim"]))
    return out


def needs_care(ix: Index, profile: Json) -> bool:
    """Red de cuidado (D90): ¿vienen bajas a la vez varias de las señales declaradas?

    No es un diagnóstico ni una nota: solo decide si se enseña un recordatorio de que
    hablarlo con alguien ayuda más que un mapa.
    """
    cfg = (ix.content.get("followups") or {}).get("care")
    if not cfg:
        return False
    low = 0
    for s in cfg["signals"]:
        if _cond(s, ix, profile, {}, {})[0]:
            low += 1
    return low >= cfg["min"]


def evaluate_prompts(ix: Index, readings: Json) -> list[Json]:
    """Preguntas pequeñas (Kaizen) que nacen de lecturas ya provisionales o completas."""
    out = []
    for p in (ix.content.get("steps") or {}).get("prompts", []):
        r = readings.get(p["source"].split(".", 1)[0])
        if r is None or r["status"] not in ("provisional", "complete"):
            continue
        items, ref = _reading_field(ix, readings, p["source"])
        if items:
            out.append({"id": p["id"], "vars": {"x": _var(ref, items[0])}})
    return out


def compute_progression(
    ix: Index, state: Json, answers: dict[str, Json], nodes: Json, progress: Json, rules: Json
) -> Json:
    p = ix.content["progression"]
    notes = sum(1 for q, t in (state.get("notes") or {}).items() if q in ix.questions and isinstance(t, str) and t.strip())
    lit = [nid for nid, s in nodes.items() if s["lit"]]
    complete = [lens["id"] for lens in ix.active if progress[lens["id"]]["status"] == "complete"]
    metrics = {
        "nodes_lit": len(lit),
        "bridge_nodes_lit": sum(1 for nid in lit if ix.nodes[nid]["bridge"]),
        "notes": notes,
        "lenses_complete": len(complete),
        "active_lenses_remaining": len(ix.active) - len(complete),
        "sources_opened": len(set(state.get("sourcesOpened") or [])),
        "coincidences": len(rules["coincidences"]),
        "snapshots": len(state.get("snapshots") or []),
        "steps_done": steps_done(state),
    }
    x = p["xp"]
    xp = (
        x["answer"] * len(answers)
        + x["nuance"] * notes
        + x["node_complete"] * len(lit)
        + x["branch_complete"] * len(complete)
        + x.get("step", 0) * metrics["steps_done"]
    )
    level = [lv for lv in p["levels"] if xp >= lv["xp"]][-1]
    following = next((lv for lv in p["levels"] if lv["xp"] > xp), None)

    def ok(cmp: Json, value: float) -> bool:
        return ("gte" not in cmp or value >= cmp["gte"]) and ("lte" not in cmp or value <= cmp["lte"])

    achievements = [a["id"] for a in p["achievements"] if all(ok(c, metrics[k]) for k, c in a["when"].items())]
    return {
        "xp": xp,
        "level": level["id"],
        "next_level": following["id"] if following else None,
        "next_level_xp": following["xp"] if following else None,
        "metrics": metrics,
        "achievements": achievements,
    }


# ------------------------------------------------------------------- todo junto


def derive(content: Json, state: Json) -> Json:
    """Todo lo que ve el jugador, calculado desde cero a partir de contenido + estado."""
    ix = Index(content)
    # Dos pasadas (D89): con las respuestas de base se decide qué profundizaciones te tocan;
    # solo las respuestas a esas cuentan después, junto con las de base.
    base, deep = split_answers(ix, normalize_answers(ix, state))
    fired: list[Json] = []
    if ix.follow:
        b_progress = compute_progress(ix, compute_evidence(ix, base))
        fired, answers = fired_followups(
            ix, base, deep, compute_profile(ix, base), b_progress, compute_readings(ix, base, b_progress)
        )
    else:
        answers = base
    skipped = normalize_skipped(ix, state, answers)
    profile = compute_profile(ix, answers)
    evidence = compute_evidence(ix, answers)
    progress = compute_progress(ix, evidence)
    nodes = node_states(ix, answers, skipped)
    readings = compute_readings(ix, answers, progress)
    rules = evaluate_rules(ix, profile, progress, readings, answers=answers)
    return {
        "profile": profile,
        "evidence": evidence,
        "progress": progress,
        "nodes": nodes,
        "readings": readings,
        "rules": rules,
        "modifiers": evaluate_modifiers(ix, profile, progress, readings, answers=answers),
        "progression": compute_progression(ix, state, answers, nodes, progress, rules),
        "prompts": evaluate_prompts(ix, readings),
        "ideas": evaluate_ideas(ix, profile, progress, readings, answers),
        "themes": compute_themes(ix, profile),
        "followups": describe_followups(ix, fired, answers, skipped, profile, progress, readings),
        "gaps": compute_gaps(ix, profile),
        "care": needs_care(ix, profile),
        "next": next_node(ix, state),
    }
