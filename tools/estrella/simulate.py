"""Simulación de jugadores para calibrar el banco de preguntas.

Jugadores que responden al azar (de forma reproducible) recorren el árbol en
modo Viaje. Como responden sin preferencias, cualquier sesgo que aparezca en
las lecturas viene de la estructura del banco (cuántas opciones apuntan a cada
dominio, pesos, `need`…) y no de las personas. Eso es justo lo que se busca.
"""

from __future__ import annotations

import random
import statistics
from collections import Counter, defaultdict

from .engine import Index, derive, next_node, normalize_answers, pending_followups


def _answer(rng: random.Random, q: dict) -> dict:
    if q["format"] == "slider":
        return {"value": rng.randint(q["min"], q["max"])}
    ids = [o["id"] for o in q["options"]]
    if q["format"] == "dilemma":
        k = 1
    elif q.get("exact"):
        k = q["pick"]
    else:
        k = rng.randint(1, q.get("pick") or len(ids))
    return {"options": rng.sample(ids, k=k)}


def play(content: dict, seed: int, skip_rate: float = 0.05) -> dict:
    """Un jugador en modo Viaje hasta que no queda nada. Devuelve hitos y el estado final."""
    rng = random.Random(seed)
    ix = Index(content)
    state = {"seed": seed, "answers": {}, "skipped": [], "notes": {}}
    milestones: dict[str, int] = {}
    asked: list[str] = []
    nodes_played = 0
    clock = 0
    while True:
        nid = next_node(ix, state)
        if nid is None:
            break
        nodes_played += 1
        answers = normalize_answers(ix, state)
        for qid in ix.nodes[nid]["questions"]:
            if qid in answers:
                continue
            clock += 1
            if qid not in state["skipped"] and rng.random() < skip_rate:
                state["skipped"].append(qid)
            else:
                state["answers"][qid] = {**_answer(rng, ix.questions[qid]), "at": f"{clock:06d}"}
                if qid in state["skipped"]:
                    state["skipped"].remove(qid)
        # Al acabar el nodo, las profundizaciones que le tocan (D89), con su mismo tope.
        here: list[str] = []
        while True:
            more = pending_followups(ix, derive(content, state)["followups"], nid, here)
            if not more:
                break
            for fid in more:
                clock += 1
                here.append(fid)
                asked.append(fid)
                state["answers"][fid] = {**_answer(rng, ix.questions[fid]), "at": f"{clock:06d}"}
        progress = derive(content, state)["progress"]
        for lens in ix.active:
            st = progress[lens["id"]]["status"]
            if st in ("provisional", "complete"):
                milestones.setdefault(f"{lens['id']}:provisional", nodes_played)
            if st == "complete":
                milestones.setdefault(f"{lens['id']}:complete", nodes_played)
        if all(progress[lens["id"]]["status"] in ("provisional", "complete") for lens in ix.active):
            milestones.setdefault("all:provisional", nodes_played)
        if nodes_played > 500:  # salvaguarda contra bucles
            break
    return {"milestones": milestones, "nodes": nodes_played, "state": state, "asked": asked}


def exposure(content: dict) -> dict[str, Counter]:
    """Cuántas opciones del banco apuntan a cada elemento, por dimensión de catálogo."""
    out: dict[str, Counter] = defaultdict(Counter)
    for q in content["questions"]:
        if q.get("follow"):  # las profundizaciones no son parte del banco de base (D89)
            continue
        for o in q["options"]:
            for e in o["effects"]:
                if "item" in e:
                    out[e["dim"]][e["item"]] += 1
    return out


def run(content: dict, players: int = 300) -> str:
    ix = Index(content)
    runs = [play(content, seed) for seed in range(1, players + 1)]
    finals = [derive(content, r["state"]) for r in runs]
    lines: list[str] = []
    w = lines.append

    w(f"# Informe de calibración\n")
    base_q = [q for q in content["questions"] if not q.get("follow")]
    w(f"Contenido v{content['version']} · {players} jugadores al azar en modo Viaje · "
      f"{len(base_q)} preguntas · {len(ix.follow)} profundizaciones · {len(ix.node_order)} nodos.\n")
    w("Los jugadores responden al azar, así que **los sesgos que aparecen aquí vienen de la estructura del banco**, no de las personas.\n")

    # 1. Ritmo
    w("## 1. Ritmo: nodos hasta cada hito\n")
    w("| Hito | Mediana | Mín | Máx | Jugadores que lo alcanzan |")
    w("| --- | --- | --- | --- | --- |")
    keys = [f"{lens['id']}:{m}" for lens in ix.active for m in ("provisional", "complete")] + ["all:provisional"]
    for k in keys:
        vals = [r["milestones"][k] for r in runs if k in r["milestones"]]
        if vals:
            w(f"| `{k}` | {statistics.median(vals):g} | {min(vals)} | {max(vals)} | {len(vals) * 100 // players} % |")
        else:
            w(f"| `{k}` | — | — | — | 0 % |")
    total = [r["nodes"] for r in runs]
    w(f"\nPartida completa: {statistics.median(total):g} nodos de mediana.\n")

    # 2. Exposición del banco
    w("## 2. Exposición: opciones que apuntan a cada elemento\n")
    w("Un elemento con muchas más opciones que el resto ganará más a menudo sin que nadie lo prefiera.\n")
    for dim, counts in sorted(exposure(content).items()):
        cat = ix.dims[dim]["catalog"]
        catalog = [i["id"] for i in content["catalogs"][cat]["items"]]
        missing = [i for i in catalog if counts[i] == 0]
        ordered = ", ".join(f"{k} {v}" for k, v in counts.most_common())
        w(f"- **{dim}**: {ordered}" + (f" · *sin opciones*: {', '.join(missing)}" if missing else ""))
    w("")

    # 3. Lecturas
    w("## 3. Lecturas al final de la partida\n")
    for lens in ix.active:
        kind = lens["reading"]["kind"]
        reads = [f["readings"][lens["id"]] for f in finals]
        if kind == "venn":
            center_empty = sum(1 for r in reads if not r["center"]) * 100 // players
            best = Counter(r["best"]["item"] for r in reads if r["best"])
            tops = Counter(k for r in reads for c in r["circles"] for k in [x["item"] for x in c["top"]])
            w(f"- **{lens['id']}** (venn): centro vacío en el {center_empty} % · "
              f"mejor elemento más frecuente: {', '.join(f'{k} {v}' for k, v in best.most_common(4)) or '—'} · "
              f"más presentes en los tops: {', '.join(f'{k} {v}' for k, v in tops.most_common(4))}")
        elif kind == "pillars":
            strong = Counter(r["strongest"] for r in reads)
            weak = Counter(r["weakest"] for r in reads)
            w(f"- **{lens['id']}** (pillars): más fuerte {dict(strong.most_common())} · más débil {dict(weak.most_common())}")
        elif kind == "radar":
            low = Counter(d for r in reads for d in r["lowest"])
            bands = Counter(r["balance"]["band"] for r in reads if r["balance"])
            w(f"- **{lens['id']}** (radar): zonas en sombra {dict(low.most_common())}"
              + (f" · bandas de equilibrio {dict(sorted(bands.items()))}" if bands else ""))
        elif kind == "sentence":
            for part in lens["reading"]["parts"]:
                c = Counter(k for r in reads for k in r["parts"][part["id"]]["items"])
                w(f"- **{lens['id']}.{part['id']}** (sentence): {', '.join(f'{k} {v}' for k, v in c.most_common(5))}")
    w("")

    # 4. Reglas
    w("## 4. Reglas de la vista cenital\n")
    fired = Counter(x["id"] for f in finals for x in f["rules"]["coincidences"] + f["rules"]["tensions"])
    w("| Regla | Salta en |")
    w("| --- | --- |")
    for rule in content["rules"]:
        w(f"| `{rule['id']}` | {fired[rule['id']] * 100 / players:.0f} % |")
    never = [r["id"] for r in content["rules"] if fired[r["id"]] == 0]
    if never:
        w(f"\n⚠ Nunca saltan con jugadores al azar: {', '.join(never)}. Puede ser correcto (piden perfiles extremos) o un umbral demasiado estricto.")
    w("")

    # 5. Miradas del mundo
    if content.get("modifiers"):
        w("## 5. Miradas del mundo\n")
        w("| Reflexión | Aparece en |")
        w("| --- | --- |")
        shown = Counter(x["id"] for f in finals for refl in f["modifiers"].values() for x in refl)
        for mod in content["modifiers"]:
            for r in mod["reflections"]:
                w(f"| `{r['id']}` | {shown[r['id']] * 100 / players:.0f} % |")
        w("")

    # 6. Ideas para tu vida (D67): qué propuestas recibe cada jugador al terminar.
    if content.get("ideas"):
        w("## 6. Ideas para tu vida\n")
        w("Con la partida completa. Las ideas sin condición (`when`) son el respaldo de su nodo: "
          "la web solo las enseña si ninguna idea concreta de ese nodo salta.\n")
        got = Counter(x["id"] for f in finals for x in f["ideas"])
        per = sorted(len(f["ideas"]) for f in finals)
        w(f"Ideas por jugador: mediana {per[len(per) // 2]}, mínimo {per[0]}, máximo {per[-1]}.\n")
        w("| Idea | Rama | Condición | Salta en |")
        w("| --- | --- | --- | --- |")
        for idea in content["ideas"]:
            cond = "sí" if idea.get("when") else "respaldo"
            w(f"| `{idea['id']}` | {idea['lens']} | {cond} | {got[idea['id']] * 100 / players:.0f} % |")
        never = [i["id"] for i in content["ideas"] if got[i["id"]] == 0]
        if never:
            w(f"\n⚠ Nunca saltan con jugadores al azar: {', '.join(never)}. Revisa su condición.")
        w("")
    # 7. Temas que cruzan ramas (D82): en qué estado quedan con la partida completa.
    themes = (content.get("themes") or {}).get("themes", [])
    if themes:
        w("## 7. Temas que cruzan ramas\n")
        w("Con la partida completa. Con respuestas al azar lo normal es «con matices»; "
          "si «chocan» pasa mucho del ~20 %, el umbral `split` de `content/themes.yaml` es demasiado bajo.\n")
        states = ["split", "agree-high", "agree-low", "mixed", "agree-mid"]
        seen = {th["id"]: Counter() for th in themes}
        for f in finals:
            for th in f["themes"]:
                seen[th["id"]][th["state"]] += 1
        w("| Tema | Ramas | Chocan | Coinciden alto | Coinciden bajo | Con matices | Coinciden a media altura |")
        w("| --- | --- | --- | --- | --- | --- | --- |")
        dim_lens = {d: lens["id"] for lens in reversed(content["lenses"]) if lens["status"] == "active" for d in lens["dimensions"]}
        for th in themes:
            n = len({dim_lens[d] for d in th["dims"] if d in dim_lens})
            cells = " | ".join(f"{seen[th['id']][s] * 100 / players:.0f} %" for s in states)
            w(f"| `{th['id']}` | {n} | {cells} |")
        w("")
    # 8. Profundizaciones (D89): a cuántos jugadores les toca cada una y cuánta carga añaden.
    if ix.follow:
        w("## 8. Profundizaciones\n")
        w("«Le toca» es que se cumple su condición con la partida completa; «se le pregunta», que además "
          "entró en el tope por nodo durante el viaje. Con respuestas al azar las condiciones sobre extremos "
          "saltan más que con personas; lo que hay que vigilar es la carga y las que nunca saltan.\n")
        extra = sorted(len(r["asked"]) for r in runs)
        w(f"Preguntas de más por jugador: mediana {extra[len(extra) // 2]}, mínimo {extra[0]}, máximo {extra[-1]} "
          f"(sobre {len(base_q)} de base).\n")
        fires = Counter(x["id"] for f in finals for x in f["followups"])
        asks = Counter(x for r in runs for x in r["asked"])
        by_kind: dict[str, list[dict]] = defaultdict(list)
        for q in ix.follow:
            by_kind[q["follow"]["kind"]].append(q)
        w("| Tipo | Profundizaciones | Le toca al menos una | Media por jugador (le tocan) | Media por jugador (se le preguntan) |")
        w("| --- | --- | --- | --- | --- |")
        for kind in sorted(by_kind):
            ids = {q["id"] for q in by_kind[kind]}
            some = sum(1 for f in finals if any(x["id"] in ids for x in f["followups"]))
            w(f"| {kind} | {len(ids)} | {some * 100 / players:.0f} % | {sum(fires[i] for i in ids) / players:.1f} | {sum(asks[i] for i in ids) / players:.1f} |")
        care = sum(1 for f in finals if f.get("care"))
        w(f"\nRed de cuidado: se enseña al {care * 100 / players:.0f} % de los jugadores al azar.")
        never = [q["id"] for q in ix.follow if fires[q["id"]] == 0]
        if never:
            w(f"\n⚠ Nunca saltan con jugadores al azar: {', '.join(never)}. Revisa su condición.")
        w("")
    return "\n".join(lines)
