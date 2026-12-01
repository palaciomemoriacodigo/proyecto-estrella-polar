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
    """Siguiente nodo. Con `lens_id` (modo Especialización) se recorre esa rama en orden."""
    answers = normalize_answers(ix, state)
    skipped = normalize_skipped(ix, state, answers)

    def gather(skip_aware: bool) -> list[tuple[Json, list[str]]]:
        found = []
        for lens in ix.active:
            if lens_id is not None and lens["id"] != lens_id:
                continue
            for n in lens["nodes"]:
                pending = [q for q in n["questions"] if q not in answers and (not skip_aware or q not in skipped)]
                if pending:
                    found.append((n, pending))
        return found

    candidates = gather(True) or gather(False)
    if not candidates:
        return None
    if lens_id is not None:
        return candidates[0][0]["id"]

    evidence = compute_evidence(ix, answers)
    base = compute_progress(ix, evidence)
    states = node_states(ix, answers, skipped)
    lit = sorted((s["lit_at"], nid) for nid, s in states.items() if s["lit"])
    recent = [ix.nodes[nid]["lens"] for _, nid in lit[-2:]]
    tired_lens = recent[0] if len(recent) == 2 and recent[0] == recent[1] else None

    scored: list[tuple[float, str]] = []
    for node, pending in candidates:
        ev = dict(evidence)
        for qid in pending:
            q = ix.questions[qid]
            for d in q["dims"]:
                ev[d] = ev.get(d, 0.0) + q["evidence"]
        score = 0.0
        for lens in ix.active:
            before, after = base[lens["id"]], lens_progress(lens, ev)
            score += after["progress"] - before["progress"]
            if before["status"] not in LIT_STATUSES and after["status"] in LIT_STATUSES:
                score += 0.5
            if before["status"] != "complete" and after["status"] == "complete":
                score += 1.0
        if node["lens"] == tired_lens:
            score *= 0.5
        scored.append((score, node["id"]))

    best = max(s for s, _ in scored)
    tied = [nid for s, nid in scored if abs(s - best) <= EPS]
    if len(tied) == 1:
        return tied[0]
    pick = math.floor(mulberry32(int(state.get("seed", 0)) + len(answers)) * len(tied))
    return tied[pick]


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
        ranked = sorted(((v, k) for k, v in aff.get(c, {}).items() if v > 0), key=lambda x: (-x[0], x[1]))
        top = ranked[: cfg["top"]]
        tops[c] = [k for _, k in top]
        total = _sum(aff.get(c, {}).get(k, 0.0) for k in sorted(aff.get(c, {})))
        out_circles.append({"dim": c, "top": [{"item": k, "affinity": v} for v, k in top], "total": total})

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
    for k in candidates:
        score = min(aff.get(c, {}).get(k, 0.0) for c in circles)
        if score > EPS and (best is None or score > best["score"] + EPS):
            best = {"item": k, "score": score}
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


READINGS = {"radar": reading_radar, "pillars": reading_pillars, "venn": reading_venn, "sentence": reading_sentence}


def compute_readings(ix: Index, answers: dict[str, Json], progress: Json) -> Json:
    out: Json = {}
    for lens in ix.active:
        kind = lens["reading"]["kind"]
        out[lens["id"]] = READINGS[kind](ix, lens, answers, progress[lens["id"]]["status"])
    return out


# ---------------------------------------------------------------------- reglas


def _holds(cond: Json, scales: dict[str, float]) -> bool:
    if "all" in cond:
        return all(_holds(c, scales) for c in cond["all"])
    if "any" in cond:
        return any(_holds(c, scales) for c in cond["any"])
    s = scales.get(cond["score"])
    if s is None:
        return False
    if "lte" in cond:
        return s <= cond["lte"] + EPS
    if "lt" in cond:
        return s < cond["lt"] - EPS
    if "gte" in cond:
        return s >= cond["gte"] - EPS
    return s > cond["gt"] + EPS


def evaluate_rules(ix: Index, profile: Json, progress: Json, limit: int = 3) -> Json:
    fired = [
        r
        for r in ix.content["rules"]
        if all(progress[lid]["status"] in LIT_STATUSES for lid in r["requires_lenses"])
        and _holds(r["when"], profile["scales"])
    ]
    fired.sort(key=lambda r: (-r["priority"], r["id"]))
    return {
        "coincidences": [r["id"] for r in fired if r["kind"] == "coincidence"][:limit],
        "tensions": [r["id"] for r in fired if r["kind"] == "tension"][:limit],
    }


# ------------------------------------------------------------------ progresión


def compute_progression(ix: Index, state: Json, answers: dict[str, Json], nodes: Json, progress: Json) -> Json:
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
    }
    x = p["xp"]
    xp = (
        x["answer"] * len(answers)
        + x["nuance"] * notes
        + x["node_complete"] * len(lit)
        + x["branch_complete"] * len(complete)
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
    answers = normalize_answers(ix, state)
    skipped = normalize_skipped(ix, state, answers)
    profile = compute_profile(ix, answers)
    evidence = compute_evidence(ix, answers)
    progress = compute_progress(ix, evidence)
    nodes = node_states(ix, answers, skipped)
    return {
        "profile": profile,
        "evidence": evidence,
        "progress": progress,
        "nodes": nodes,
        "readings": compute_readings(ix, answers, progress),
        "rules": evaluate_rules(ix, profile, progress),
        "progression": compute_progression(ix, state, answers, nodes, progress),
        "next": next_node(ix, state),
    }
