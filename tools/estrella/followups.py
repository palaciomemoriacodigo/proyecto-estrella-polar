"""Preguntas de profundización (D89): de las plantillas del YAML a preguntas concretas."""

from __future__ import annotations

from . import models as m

# Variables que la interfaz rellena sola en los textos de una profundización.
PARENT_VARS = {"tema", "valor"}  # de la pregunta madre: nombre de su escala y valor respondido
OWN_VARS = {"resp", "elegido"}  # de la propia respuesta (solo en `reflect`)


def _fill_q(cond: m.Condition, qid: str) -> m.Condition:
    """Copia de la condición con `answer.q` relleno donde falta."""
    if isinstance(cond, m.All):
        return m.All(all=[_fill_q(c, qid) for c in cond.all])
    if isinstance(cond, m.Any_):
        return m.Any_(any=[_fill_q(c, qid) for c in cond.any])
    if isinstance(cond, m.AnswerCond) and cond.answer.q is None:
        return m.AnswerCond(answer=cond.answer.model_copy(update={"q": qid}))
    return cond


def expand(file: m.FollowupsFile) -> list[m.Followup]:
    """Una profundización concreta por cada copia de `each`; las demás, tal cual.

    En cada copia: el id lleva el último tramo del id de su pregunta madre, `after` es esa
    pregunta, el efecto con `dim: each` pasa a la dimensión de la copia, y las condiciones
    `answer` sin `q` miran a la madre (en `when`) o a la propia respuesta (en `reflect`).
    """
    out: list[m.Followup] = []
    for f in file.followups:
        copies = f.each or [m.FollowEach(after=f.after[0])] if (f.each or len(f.after) == 1) else [None]
        for c in copies:
            fid = f"{f.id}.{c.after.rsplit('.', 1)[-1]}" if f.each and c else f.id
            after = [c.after] if (f.each and c) else list(f.after)
            parent = after[0] if len(after) == 1 else None
            effects = [e.model_copy(update={"dim": c.dim}) if (c and c.dim and e.dim == "each") else e for e in f.effects]
            when = _fill_q(f.when, parent) if parent else f.when
            reflect = [
                m.Reflect(when=_fill_q(r.when, fid) if r.when is not None else None, text=r.text) for r in f.reflect
            ]
            out.append(
                f.model_copy(update={"id": fid, "after": after, "each": [], "effects": effects, "when": when, "reflect": reflect})
            )
    return out
