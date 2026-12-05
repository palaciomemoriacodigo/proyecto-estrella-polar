# Qué queda por revisar

5 de diciembre de 2026 · Alberto Ortiz Becerril

> Todo lo construido está publicado y pasa el CI. Lo que sigue no se puede cerrar con código: son decisiones y revisiones que necesitan a una persona. El porqué de cada punto está en `docs/decisiones.md`, en la decisión que se cita.

## Decisiones

| # | Qué hay que decidir | Cómo está ahora | Si se cambia |
| --- | --- | --- | --- |
| 1 | **La red de cuidado** (D90). Cuando coinciden cuatro o más de siete señales muy bajas, una nota recuerda que hablarlo con alguien ayuda más que el juego. Roza la regla «nada de salud mental» | Activa. No pone nota, no nombra nada y no guarda nada | Para quitarla, borrar `care` de `content/followups.yaml`. Si se queda, revisar su texto (`care.*`) y decidir si enlaza algún recurso |
| 2 | **Cuántas preguntas a medida son demasiadas** (D89–D92) | Mediana de 10 de más con un perfil moderado y de 17 con respuestas al azar, sobre 104 | Lo primero que recortar son las discrepancias (subir su umbral o quitarlas); la cadena hasta el plan es lo que más aporta |
| 3 | **La pregunta de coherencia** (D91) le llega a todo el que ordena sus valores | Sin condición | Se puede limitar a quien tenga bajo el sentido o el rumbo |
| 4 | **Temas sin pregunta propia**: «Rumbo propio» y «Disfrute y entrega» (D82) | No se han añadido, a propósito: más carga sin saber aún si pesa | Decidir tras las pruebas con personas |

## Textos en borrador

Todo el contenido nuevo se propuso como borrador. Lo anterior a D82 (preguntas del banco, lecturas, reglas, miradas, ideas y ejercicios) sigue en la lista de «Próximos pasos» de `docs/definicion.md`.

| Fichero | Qué revisar | Decisión |
| --- | --- | --- |
| `content/followups.yaml` | Las 73 preguntas a medida: texto, porqué, opciones y reflejos | D89–D91 |
| `content/catalogs/apoyos.yaml`, `palancas.yaml`, `motivos.yaml`, `frenos.yaml`, `planes.yaml` | Los nombres de cada elemento | D89–D91 |
| `content/themes.yaml` | Nombres, descripciones y reparto de escalas entre temas | D82 |
| `content/ui.yaml` | `theme.*` y `cenital.themes*` (D82) · `chips.hint`, `rank.hint` (D84) · `adapt.*`, `tree.back*`, `plan.why.worked`, `plan.why.usual` (D88) · `follow.*`, `gaps.*`, `plan.why.gap` (D89) · `care.*`, `gaps.row.conf` (D90) · `follow.step.*`, `follow.closing`, `adapt.deep*` (D91) · `outcome.plan.*`, `follow.worked`, `adapt.seen.plan` (D92) | Las citadas |

## Umbrales por calibrar

Están puestos con la simulación (`docs/calibracion.md`, secciones 7 y 8), que mide ruido de fondo, no personas.

| Qué | Valor | Dónde |
| --- | --- | --- |
| Temas: alto, bajo, coinciden, chocan | 65, 40, 25 y 55 puntos | `content/themes.yaml` |
| Área baja que trae la pregunta de importancia | 4 o menos | `content/followups.yaml` |
| «Te importa mucho» y «te importa poco» | 70 y 30 | `importance` |
| Se pregunta la confianza · el obstáculo | Importa 7 o más · confías 4 o menos | `f.confia`, `f.freno` |
| Lo que va bien | 9 o 10 | `f.cuidar` |
| Apoyo · palanca | De 4 a 6 · 3 o menos | `f.apoyo`, `f.palanca` |
| Discrepancia | 50 puntos (la gente), 55 (trabajo, sentido) | `f.discrepancia.*` |
| Coherencia y práctica · huella | 4 o menos · 7 o más | `f.coherencia.*`, `f.practica.*`, `f.huella.*` |
| Tope por lugar | 2 de entrada, 5 en total | `max_per_node`, `max_total` |
| Red de cuidado | 4 de 7 señales | `care` |
| Adaptación | 40 % de matices, 12 respuestas, 3 repeticiones, 5 nodos, 3 días, 2 saltos | `web/src/lib/adapt.ts` |

## Con otras personas

- **Alguien con formación en psicología** que lea `docs/profundizacion.md` y `content/followups.yaml`. Los estudios citados son sobre técnicas usadas en conversación; aquí se adaptan a un juego a solas, y eso conviene que lo mire quien sabe.
- **Pruebas con 5–10 personas**, con la guía de `docs/pruebas.md`, que ya incluye las preguntas a medida, el plan y la adaptación.

## Fuera del código

- La ficha del repositorio en GitHub («About»): descripción, enlace a la web y temas.
- **Al cerrar el proyecto**, si se retira lo relacionado con Claude: el fichero `CLAUDE.md`; sus menciones en `docs/definicion.md` (el enlace de «Origen» y el árbol del repo), en `docs/pruebas.md` y en este documento; y las líneas de autoría al pie de los mensajes de commit, que solo desaparecen resubiendo el proyecto sin su historial. No se ha tocado nada de esto.
