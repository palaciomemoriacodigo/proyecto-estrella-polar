"""Modelos pydantic v2 del contenido en YAML.

Son deliberadamente estrictos (extra="forbid"): un campo mal escrito en el YAML
falla en la validación en lugar de ignorarse en silencio.
"""

from __future__ import annotations

from typing import Annotated, Literal, Union

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator, model_validator

Id = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9._-]*$")]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class Text(Strict):
    """Texto visible. El español es obligatorio; el inglés es opcional (D16) y,
    si falta, la web muestra el español."""

    es: Annotated[str, Field(min_length=1)]
    en: Annotated[str, Field(min_length=1)] | None = None


# --------------------------------------------------------------------------- meta


class Meta(Strict):
    version: Annotated[str, Field(pattern=r"^\d{4}\.\d{2}\.\d+$")]
    default_lang: Literal["es", "en"]
    langs: list[Literal["es", "en"]]


# ----------------------------------------------------------------------- catálogos


class CatalogItem(Strict):
    id: Id
    name: Text
    phrase: Text | None = None
    # Nombre de una palabra, para rotular el elemento dentro de un dibujo.
    short: Text | None = None


class Catalog(Strict):
    id: Id
    name: Text
    items: list[CatalogItem]


# ---------------------------------------------------------------------- dimensiones

DimKind = Literal["scale", "affinity", "selection"]


class Dimension(Strict):
    id: Id
    kind: DimKind
    name: Text
    description: Text | None = None
    catalog: Id | None = None

    @model_validator(mode="after")
    def _catalog_matches_kind(self) -> "Dimension":
        if self.kind == "scale" and self.catalog is not None:
            raise ValueError(f"{self.id}: una escala no lleva catálogo")
        if self.kind != "scale" and self.catalog is None:
            raise ValueError(f"{self.id}: afinidades y selecciones necesitan catálogo")
        return self


class DimensionsFile(Strict):
    dimensions: list[Dimension]


class Group(Strict):
    id: Id
    order: int
    name: Text
    description: Text | None = None
    # Letra o signo de la constelación plegada en el árbol (por defecto, la inicial sin artículo).
    glyph: Annotated[str, Field(min_length=1, max_length=2)] | None = None
    # Cómo se ofrece como rumbo al empezar («Tengo que decidir algo»…).
    invite: Text | None = None
    # Color de la región en el mapa (solo interfaz).
    color: Annotated[str, Field(pattern=r"^#[0-9a-fA-F]{6}$")] | None = None
    # Paisaje de la región en el mapa: qué se dibuja entre sus caminos (solo interfaz).
    biome: Literal["bosque", "lagos", "cristales", "senales", "flores"] | None = None
    # Lo que dice el búho al llegar a la región y en la presentación del viaje (borrador).
    guide: Text | None = None
    # Síntesis de «Tu plan»: qué propone la región a quien la recorre (borrador, D67).
    propose: Text | None = None


class GroupsFile(Strict):
    groups: list[Group]


# ------------------------------------------------------------------------- ramas

ReadingKind = Literal["radar", "pillars", "venn", "sentence", "quadrant", "scoreboard"]
IMPLEMENTED_READINGS: frozenset[str] = frozenset({"radar", "pillars", "venn", "sentence", "quadrant", "scoreboard"})
Scope = Literal["global", "lens"]


class DimNeed(Strict):
    need: Annotated[float, Field(gt=0)]


class Thresholds(Strict):
    provisional: Annotated[float, Field(gt=0, le=1)] = 0.6
    min_dim: Annotated[float, Field(ge=0, le=1)] = 0.3
    complete: Annotated[float, Field(gt=0, le=1)] = 1.0


class Node(Strict):
    id: Id
    name: Text
    lore: Text | None = None


class Link(Strict):
    label: str
    url: HttpUrl


class Credits(Strict):
    authors: Annotated[list[str], Field(min_length=1)]
    origin: Text | None = None
    work: Text
    year: int | None = None  # las tradiciones no tienen un año de origen
    summary: Text
    notice: Text | None = None
    links: Annotated[list[Link], Field(min_length=1)]


class Band(Strict):
    max: float
    text: Text


class Balance(Strict):
    min_answered: int = 3
    bands: Annotated[list[Band], Field(min_length=1)]


class Highlights(Strict):
    lowest: int = 2
    highest: int = 2


class RadarLabels(Strict):
    lowest: Text
    highest: Text
    balance: Text | None = None


class RadarReading(Strict):
    """Escalas en ejes (Rueda de 8, triángulo de la SDT…)."""

    kind: Literal["radar"]
    scope: Scope = "global"
    axes: Annotated[list[Id], Field(min_length=3)]
    highlights: Highlights = Highlights()
    labels: RadarLabels
    balance: Balance | None = None
    explanations: dict[Id, Text] = {}  # texto llano para el eje más bajo (solo UI)


class PillarsLabels(Strict):
    strongest: Text
    weakest: Text


class PillarsReading(Strict):
    """Escalas como columnas: la más fuerte y la más débil (PERMA, Logoterapia…)."""

    kind: Literal["pillars"]
    scope: Scope = "global"
    pillars: Annotated[list[Id], Field(min_length=2)]
    labels: PillarsLabels
    reflections: dict[Id, Text] = {}  # sugerencia de reflexión por pilar (solo UI)


class Intersection(Strict):
    id: Id
    dims: Annotated[list[Id], Field(min_length=2)]
    name: Text
    description: Text | None = None


class VennLabels(Strict):
    center: Text | None = None
    intersections: Text | None = None
    near: Text | None = None  # admite {circle}
    best: Text | None = None
    emptiest: Text


class CirclePhrase(Strict):
    has: Text
    lacks: Text


class VennReading(Strict):
    """Afinidades que se cruzan entre N círculos (Ikigai, Erizo, Zona de Genio…)."""

    kind: Literal["venn"]
    scope: Scope = "global"
    circles: Annotated[list[Id], Field(min_length=2, max_length=5)]
    top: Annotated[int, Field(ge=1)] = 3
    intersections: list[Intersection] = []
    # Nombre de cada círculo en el dibujo, si no basta el de su dimensión (Ikigai: «Lo que amas»).
    circle_names: dict[Id, Text] = {}
    # Cómo se dice, en una frase, que algo está en un círculo («lo amas») o que le falta
    # («amarlo»): con ellas se cuenta cada elemento («Lo amas y se te da bien. Falta que…»).
    circle_phrases: dict[Id, "CirclePhrase"] = {}
    labels: VennLabels


class SentencePart(Strict):
    id: Id
    dims: Annotated[list[Id], Field(min_length=1)]
    take: Annotated[int, Field(ge=1)] = 2
    scope: Scope = "global"
    name: Text


class SentenceReading(Strict):
    """Frase plantilla rellenada con el top de afinidades y selecciones (Círculo Dorado…)."""

    kind: Literal["sentence"]
    parts: Annotated[list[SentencePart], Field(min_length=1)]
    template: Text  # usa {<id de parte>}


class Quadrant(Strict):
    id: Id
    x: Literal["high", "low"]
    y: Literal["high", "low"]
    name: Text
    description: Text | None = None


class QuadrantReading(Strict):
    """Cada elemento de un catálogo se coloca en un plano según dos afinidades
    (x, y) y cae en una de cuatro zonas (Zona de Genio, matrices 2×2…)."""

    kind: Literal["quadrant"]
    scope: Scope = "global"
    x: Id
    y: Id
    threshold: Annotated[float, Field(gt=0, lt=1)] = 0.5
    quadrants: Annotated[list[Quadrant], Field(min_length=4, max_length=4)]
    axis_labels: dict[Literal["x", "y"], Text] = {}

    @model_validator(mode="after")
    def _four_corners(self) -> "QuadrantReading":
        corners = {(q.x, q.y) for q in self.quadrants}
        if len(corners) != 4:
            raise ValueError("quadrant: las cuatro zonas deben cubrir las cuatro esquinas")
        return self


class ScoreOption(Strict):
    id: Id
    name: Text
    description: Text | None = None


class ScoreCriterion(Strict):
    id: Id
    name: Text
    description: Text | None = None


class ScoreboardReading(Strict):
    """Opciones × criterios (Odyssey Plans, comparar decisiones…). Cada celda es una
    escala cuyo id sale de `pattern`, p. ej. "odisea.{option}.{criterion}"."""

    kind: Literal["scoreboard"]
    scope: Scope = "lens"
    pattern: Annotated[str, Field(pattern=r"\{option\}.*\{criterion\}|\{criterion\}.*\{option\}")]
    options: Annotated[list[ScoreOption], Field(min_length=2)]
    criteria: Annotated[list[ScoreCriterion], Field(min_length=1)]
    labels: dict[Literal["best", "total", "next"], Text] = {}

    def cell(self, option: str, criterion: str) -> str:
        return self.pattern.replace("{option}", option).replace("{criterion}", criterion)


Reading = Annotated[
    Union[RadarReading, PillarsReading, VennReading, SentenceReading, QuadrantReading, ScoreboardReading],
    Field(discriminator="kind"),
]


class Lens(Strict):
    id: Id
    status: Literal["active", "sealed"]
    group: Id
    order: int
    name: Text
    byline: Text
    tagline: Text
    dimensions: dict[Id, DimNeed]
    thresholds: Thresholds = Thresholds()
    nodes: list[Node] = []
    reading: Reading | None = None
    planned_reading: ReadingKind | None = None
    # Nodos en orden: el viaje solo propone el primero pendiente (p. ej. Vida A antes que B).
    sequential: bool = False
    # Icono propio del árbol (web/src/ui/icons.ts); si no existe, se dibuja la inicial.
    icon: Id | None = None
    credits: Credits

    @model_validator(mode="after")
    def _active_is_playable(self) -> "Lens":
        if not self.dimensions:
            raise ValueError(f"{self.id}: la rama no declara dimensiones")
        if self.status == "active":
            if not self.nodes:
                raise ValueError(f"{self.id}: una rama activa necesita nodos")
            if self.reading is None:
                raise ValueError(f"{self.id}: una rama activa necesita `reading`")
        return self


# ---------------------------------------------------------------------- preguntas

Format = Literal["slider", "chips", "dilemma", "rank"]


class ScaleEffect(Strict):
    """Efecto en una escala. En opciones lleva `value` (0–1); en sliders lo pone la respuesta."""

    dim: Id
    value: Annotated[float, Field(ge=0, le=1)] | None = None
    weight: Annotated[float, Field(gt=0)] = 1.0


class CatalogEffect(Strict):
    """Efecto en una afinidad (`domain`) o una selección (`item`)."""

    dim: Id
    item: Id
    weight: Annotated[float, Field(gt=0)] = 1.0


Effect = Union[CatalogEffect, ScaleEffect]


class Option(Strict):
    id: Id
    text: Text
    effects: list[Effect] = []


class SliderLabels(Strict):
    min: Text
    max: Text


class Question(Strict):
    id: Id
    node: Id
    format: Format
    text: Text
    evidence: Annotated[float, Field(gt=0)] = 1.0
    # slider
    min: int = 0
    max: int = 10
    labels: SliderLabels | None = None
    effects: list[ScaleEffect] = []
    # chips / dilemma / rank
    pick: int | None = None  # chips: máximo de opciones; rank: cuántas se ordenan
    exact: bool = False
    options: list[Option] = []

    @model_validator(mode="after")
    def _shape(self) -> "Question":
        if self.format == "slider":
            if not self.effects or self.options:
                raise ValueError(f"{self.id}: un slider lleva `effects` y no `options`")
            if self.max <= self.min:
                raise ValueError(f"{self.id}: max debe ser mayor que min")
            for e in self.effects:
                if e.value is not None:
                    raise ValueError(f"{self.id}: en un slider el valor lo pone la respuesta")
        else:
            if self.effects or len(self.options) < 2:
                raise ValueError(f"{self.id}: {self.format} lleva al menos 2 `options` y no `effects`")
            if self.format in ("chips", "rank") and (self.pick is None or self.pick < 1):
                raise ValueError(f"{self.id}: {self.format} necesita `pick` >= 1")
            for o in self.options:
                for e in o.effects:
                    if isinstance(e, ScaleEffect) and e.value is None:
                        raise ValueError(f"{self.id}.{o.id}: un efecto de escala en una opción necesita `value`")
        return self


class QuestionsFile(Strict):
    questions: list[Question]


# -------------------------------------------------------------------------- reglas


class Leaf(Strict):
    score: Id
    lte: float | None = None
    lt: float | None = None
    gte: float | None = None
    gt: float | None = None

    @model_validator(mode="after")
    def _one_op(self) -> "Leaf":
        ops = [v for v in (self.lte, self.lt, self.gte, self.gt) if v is not None]
        if len(ops) != 1:
            raise ValueError(f"condición sobre {self.score}: exactamente un operador")
        return self


class TopShared(Strict):
    """Un elemento está en el top de al menos `min` de estas afinidades. Liga la variable `bind`.
    Con una sola afinidad y `min: 1`, liga su elemento más alto (ideas, D67)."""

    dims: Annotated[list[Id], Field(min_length=1)]
    min: Annotated[int, Field(ge=1)]
    top: Annotated[int, Field(ge=1)] = 3
    bind: Id


class TopMissing(Strict):
    """El top de `source` no aparece en `absent_in`. Liga la variable `bind`."""

    source: Id
    absent_in: Id
    top: Annotated[int, Field(ge=1)] = 1
    # Además, el elemento debe estar presente (> 0) en todas estas afinidades.
    also_in: list[Id] = []
    bind: Id


class StatusIs(Strict):
    lens: Id
    any_of: Annotated[list[Literal["open", "provisional", "complete"]], Field(min_length=1)]


class Agree(Strict):
    """Dos lecturas señalan lo mismo: `a` y `b` son «rama.campo» (best, center, lowest, highest…)."""

    a: Annotated[str, Field(pattern=r"^[a-z0-9_-]+\.[a-z0-9_.-]+$")]
    b: Annotated[str, Field(pattern=r"^[a-z0-9_-]+\.[a-z0-9_.-]+$")]
    bind: Id | None = None


class Spread(Strict):
    """Distancia entre la escala más alta y la más baja de `dims` (con al menos 2 respondidas).
    Puede ligar la más alta (`bind_high`) y la más baja (`bind_low`)."""

    dims: Annotated[list[Id], Field(min_length=2)]
    gte: float | None = None
    lte: float | None = None
    bind_high: Id | None = None
    bind_low: Id | None = None

    @model_validator(mode="after")
    def _one_op(self) -> "Spread":
        if (self.gte is None) == (self.lte is None):
            raise ValueError("spread: usa exactamente uno de gte o lte")
        return self


class Has(Strict):
    """La lectura «rama.campo» tiene al menos un elemento (o contiene `item`); liga el
    primero (o `item`) si hay `bind`."""

    field: Annotated[str, Field(pattern=r"^[a-z0-9_-]+\.[a-z0-9_.-]+$")]
    item: Id | None = None
    bind: Id | None = None


class SpreadCond(Strict):
    spread: Spread


class HasCond(Strict):
    has: Has


class TopSharedCond(Strict):
    top_shared: TopShared


class TopMissingCond(Strict):
    top_missing: TopMissing


class StatusCond(Strict):
    status: StatusIs


class AgreeCond(Strict):
    agree: Agree


class AnswerIs(Strict):
    """La respuesta a una pregunta concreta: su valor (slider) o alguna de estas opciones (D89).
    En una profundización, `q` puede faltar: es la pregunta madre (o, en `reflect`, ella misma)."""

    q: Id | None = None
    lte: float | None = None
    lt: float | None = None
    gte: float | None = None
    gt: float | None = None
    any: list[Id] | None = None

    @model_validator(mode="after")
    def _one_op(self) -> "AnswerIs":
        ops = [v for v in (self.lte, self.lt, self.gte, self.gt) if v is not None]
        if len(ops) + (1 if self.any else 0) != 1:
            raise ValueError("answer: exactamente un operador (lte, lt, gte, gt) o una lista `any`")
        return self


class AnswerCond(Strict):
    answer: AnswerIs


class All(Strict):
    all: list["Condition"]


class Any_(Strict):
    any: list["Condition"]


Condition = Union[All, Any_, Leaf, TopSharedCond, TopMissingCond, StatusCond, AgreeCond, SpreadCond, HasCond, AnswerCond]

# Campos de lectura que se pueden comparar con `agree`, por tipo.
READING_FIELDS: dict[str, frozenset[str]] = {
    "radar": frozenset({"lowest", "highest"}),
    "pillars": frozenset({"strongest", "weakest"}),
    "venn": frozenset({"best", "center", "near"}),
    "sentence": frozenset(),  # parts.<id>
    "quadrant": frozenset(),  # quadrant.<id>
    "scoreboard": frozenset({"best"}),  # y leaders.<criterio>
}
All.model_rebuild()
Any_.model_rebuild()


class Proposal(Strict):
    """Lo que un hallazgo propone probar (D68): una invitación con las mismas variables."""

    effort: Literal["minutos", "rato", "semana"]
    title: Text
    text: Text


class Rule(Strict):
    id: Id
    kind: Literal["coincidence", "tension"]
    priority: int
    requires_lenses: Annotated[list[Id], Field(min_length=1)]
    when: Condition
    text: Text
    # Qué puedes probar a partir de este hallazgo (solo interfaz; D68).
    propose: Proposal | None = None


class RulesFile(Strict):
    rules: list[Rule]


# ---------------------------------------------------------- miradas del mundo


class Reflection(Strict):
    """Una reflexión de una mirada: como una regla, pero puede no tener condición ni ramas."""

    id: Id
    priority: int
    requires_lenses: list[Id] = []
    when: Condition | None = None
    text: Text


class Modifier(Strict):
    """Mirada del mundo (modificador cultural): no tiene preguntas; añade una forma de
    mirar la vista cenital, con su crédito en el Grimorio."""

    id: Id
    order: int
    name: Text
    byline: Text
    tagline: Text
    credits: Credits
    reflections: Annotated[list[Reflection], Field(min_length=1)]


# ------------------------------------------------------------ pequeños pasos (Kaizen)


# ------------------------------------------------------------------ profundizar


FollowKind = Literal[
    "importancia", "confianza", "freno", "apoyo", "cuidar", "palanca", "excepcion", "escalera", "motivo", "contraste", "prueba", "discrepancia",
    "plan", "coherencia", "practica", "huella",
]


class Reflect(Strict):
    """Lo que el juego devuelve tras una profundización: la primera cuya condición se cumple."""

    when: Condition | None = None
    text: Text


class FollowEach(Strict):
    """Una copia de la plantilla: tras qué pregunta y, si hace falta, en qué dimensión puntúa."""

    after: Id
    dim: Id | None = None


class Followup(Strict):
    """Pregunta de profundización (D89): solo existe para quien cumple `when`.

    Cuelga de una o varias preguntas madre (`after`), que tienen que estar respondidas.
    Con `each`, la definición es una plantilla y se copia una vez por pregunta madre;
    el efecto con `dim: each` puntúa en la dimensión de cada copia.
    No aporta evidencia ni enciende nodos: solo afina el perfil y da pie a un reflejo.
    """

    id: Id
    kind: FollowKind
    after: list[Id] = []
    each: list[FollowEach] = []
    when: Condition
    priority: int = 50
    format: Format
    text: Text
    why: Text
    min: int = 0
    max: int = 10
    labels: SliderLabels | None = None
    effects: list[ScaleEffect] = []
    pick: int | None = None
    exact: bool = False
    options: list[Option] = []
    reflect: list[Reflect] = []

    @field_validator("after", mode="before")
    @classmethod
    def _one_or_many(cls, v: object) -> object:
        return [v] if isinstance(v, str) else v

    @model_validator(mode="after")
    def _shape(self) -> "Followup":
        if bool(self.after) == bool(self.each):
            raise ValueError(f"{self.id}: usa `after` o `each`, uno de los dos")
        if self.format == "slider":
            if self.options:
                raise ValueError(f"{self.id}: un slider no lleva `options`")
            if self.max <= self.min:
                raise ValueError(f"{self.id}: max debe ser mayor que min")
            for e in self.effects:
                if e.value is not None:
                    raise ValueError(f"{self.id}: en un slider el valor lo pone la respuesta")
        else:
            if self.effects or len(self.options) < 2:
                raise ValueError(f"{self.id}: {self.format} lleva al menos 2 `options` y no `effects`")
            if self.format in ("chips", "rank") and (self.pick is None or self.pick < 1):
                raise ValueError(f"{self.id}: {self.format} necesita `pick` >= 1")
            for o in self.options:
                for e in o.effects:
                    if isinstance(e, ScaleEffect) and e.value is None:
                        raise ValueError(f"{self.id}.{o.id}: un efecto de escala en una opción necesita `value`")
        return self


class Importance(Strict):
    """Importancia frente a satisfacción: qué escala de importancia acompaña a cada escala."""

    high: Annotated[float, Field(ge=0, le=100)]
    low: Annotated[float, Field(ge=0, le=100)]
    satisfied: Annotated[float, Field(ge=0, le=100)]
    pairs: dict[Id, Id]
    # Confianza en poder moverlo (D90): escala que acompaña a cada par, si se ha preguntado.
    confidence: dict[Id, Id] = {}


class Care(Strict):
    """Red de cuidado (D90): si se cumplen a la vez `min` de estas señales, el juego recuerda,
    sin diagnosticar, que hablarlo con alguien ayuda más que un mapa."""

    min: Annotated[int, Field(ge=1)]
    signals: Annotated[list[Leaf], Field(min_length=1)]


class FollowupsFile(Strict):
    max_per_node: Annotated[int, Field(ge=1, le=4)] = 2
    # Tope total por nodo contando las encadenadas (las que nacen de otra profundización).
    max_total: Annotated[int, Field(ge=1, le=6)] = 3
    importance: Importance | None = None
    care: Care | None = None
    followups: list[Followup] = []


class ThemeThresholds(Strict):
    high: Annotated[float, Field(ge=0, le=100)]
    low: Annotated[float, Field(ge=0, le=100)]
    agree: Annotated[float, Field(ge=0, le=100)]
    split: Annotated[float, Field(ge=0, le=100)]


class Theme(Strict):
    """Escalas de varias ramas que miran lo mismo desde marcos distintos (D82)."""

    id: Id
    name: Text
    description: Text | None = None
    dims: Annotated[list[Id], Field(min_length=2)]


class ThemesFile(Strict):
    thresholds: ThemeThresholds
    themes: list[Theme]


class StepPrompt(Strict):
    """Pregunta pequeña que nace de una lectura: «rama.campo» rellena {x}."""

    id: Id
    source: Annotated[str, Field(pattern=r"^[a-z0-9_]+\.[a-z0-9_.]+$")]
    text: Text


class Steps(Strict):
    """Pequeños pasos: no es una rama; convierte lo que ves en acciones diminutas."""

    id: Id
    name: Text
    byline: Text
    tagline: Text
    credits: Credits
    max_active: Annotated[int, Field(ge=1, le=10)] = 3
    prompts: list[StepPrompt]


# ------------------------------------------------------------ ideas y ejercicios (D67)

Effort = Literal["minutos", "rato", "semana"]


class Idea(Strict):
    """Una invitación concreta para probar en tu vida. Como una reflexión de mirada: se
    muestra si se cumple su condición (o siempre, si no tiene). `node` la liga al nodo
    que, al encenderse, la ofrece en la recompensa."""

    id: Id
    priority: int = 50
    node: Id | None = None
    requires_lenses: list[Id] = []
    when: Condition | None = None
    effort: Effort
    title: Text
    text: Text
    # Práctica o lectura verificada en la que se apoya la idea (D69): crédito y «saber más».
    source: Link | None = None


class ExerciseStep(Strict):
    id: Id
    prompt: Text
    hint: Text | None = None


class Exercise(Strict):
    """Ejercicio guiado de una rama: pasos con espacio para escribir (se guarda en notas)."""

    id: Id
    effort: Effort
    title: Text
    intro: Text
    steps: Annotated[list[ExerciseStep], Field(min_length=2)]
    outro: Text | None = None
    source: Link | None = None


class IdeasFile(Strict):
    """content/ideas/<rama>.yaml: las ideas y el ejercicio guiado de una rama."""

    lens: Id
    ideas: Annotated[list[Idea], Field(min_length=1)]
    exercise: Exercise | None = None


# ---------------------------------------------------------------------- progresión

Metric = Literal[
    "nodes_lit", "bridge_nodes_lit", "notes", "lenses_complete", "active_lenses_remaining", "sources_opened",
    "coincidences", "snapshots", "steps_done",
]


class Compare(Strict):
    gte: float | None = None
    lte: float | None = None


class XP(Strict):
    answer: int
    nuance: int
    node_complete: int
    branch_complete: int
    step: int = 0  # por cada pequeño paso cumplido


class Level(Strict):
    id: Id
    xp: int
    name: Text
    # Accesorio del búho que se gana al llegar a este nivel (solo interfaz).
    gear: Id | None = None


class Achievement(Strict):
    id: Id
    when: dict[Metric, Compare]
    name: Text
    description: Text
    # Icono de su medalla (web/src/ui/icons.ts; solo interfaz).
    icon: Id | None = None


class Progression(Strict):
    xp: XP
    levels: Annotated[list[Level], Field(min_length=1)]
    achievements: list[Achievement]


# ----------------------------------------------------------------------------- ui


class UiFile(Strict):
    """Textos de interfaz: un diccionario plano clave -> {es, en}."""

    strings: dict[str, Text]
