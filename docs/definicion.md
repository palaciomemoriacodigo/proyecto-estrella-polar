# Estrella Polar — Documento de definición

1 de diciembre de 2026, actualizado el 5 de diciembre · Alberto Ortiz Becerril

> Versión del repositorio. Integra las decisiones de `docs/decisiones.md` (D1–D92) y refleja lo que hay construido.

> **Nombres en el juego (D32).** Este documento usa a menudo el nombre original de cada marco. Cuando ese nombre figura como marca, la rama lleva otro nombre en el juego y el original solo aparece en el crédito: Rueda de la vida → **Rueda del equilibrio**; Erizo (Hedgehog Concept) → **El Foco**; PERMA → **Los cinco pilares**; Zona de Genio → **Las cuatro zonas** (su zona alta, **Donde brillas**); Planes Odisea → **Tres vidas posibles**. Los ids internos no cambian.

## Visión

Estrella Polar es una web gratuita en GitHub Pages que convierte los marcos de propósito (Ikigai, Erizo, PERMA…) en un juego de fantasía oscura. Cada respuesta enciende nodos de un árbol de habilidades y, al final, el jugador obtiene una **vista cenital** de su vida: qué dice cada enfoque, dónde coinciden y dónde chocan.

- **Para quién:** cualquier persona que quiera pensar en qué trabajar, cómo es y qué le mueve, sin registrarse ni pagar.
- **Qué se lleva:** un retrato comparado desde varias herramientas, con el crédito a sus autores y caminos para profundizar (libros, papers, charlas).
- **Para qué sirve:** es un videojuego, pero su fin es práctico: ayudar a tomar decisiones y a ver aspectos de la propia vida.
- **Fricción mínima:** sin cuenta, la primera pregunta en segundos y todo guardado en el navegador.
- **Alcance:** el MVP tiene 6 marcos y el objetivo son **28**. La arquitectura se diseña desde ya para 28 (D1).
- **Origen:** nace del documento [Telos: proyecto GitHub de marcos de propósito](https://claude.ai/artifact/J3M1J6v7vrK8aKtbE3WPSH). Hereda su idea de un perfil común de dimensiones, pero cambia el motor Python/Django por una web estática.
- **Repositorio:** `palaciomemoriacodigo/proyecto-estrella-polar` (público).

## Ambientación y estética

La premisa: existe una estrella que nos guía a todos, pero cada persona la ve desde su propio cielo y tiene que descubrir cómo. El jugador es un viajero que enciende las ramas de un árbol de habilidades para que su estrella brille más.

- **Estética:** fantasía oscura. Fondos profundos, luz cálida y escasa sobre lo que el jugador ya ha descubierto, y tipografía con aire de grimorio.
- **Medios:** solo SVG y CSS, sin ilustraciones de pago. La luz (nodos que se encienden, la estrella que crece) es el principal recurso visual.
- **Metáfora central:** el árbol de habilidades. La estrella polar está en lo alto, las **constelaciones** agrupan ramas, cada herramienta es una rama y cada nodo es un pequeño bloque de preguntas.
- **Tono de los textos:** evocador en la ambientación, claro y directo en las preguntas y los resultados.

### El árbol

De arriba abajo: **estrella → constelaciones → ramas → nodos**.

- **Estrella:** crece y gana rayos con el progreso medio de las ramas abiertas.
- **Constelaciones** (`content/groups.yaml`): *La Brújula* (qué hacer y por qué: Ikigai, Erizo, Círculo Dorado), *El Espejo* (cómo estás hoy: Rueda, PERMA, SDT) *El Crisol* (dónde fluyes y brillas: Flow, Zona de Genio) *La Encrucijada* (cerrar el bucle, de lo que ves a lo que decides: Planes Odisea) y *El Santuario* (lo que da sentido: las tres vías de Frankl, la dicotomía del control de Epicteto y la vida buena de Aristóteles). Los 28 marcos se repartirán en 4 o 5 constelaciones.
- **Ramas:** un rombo con la inicial de la rama y su porcentaje. Las ramas **selladas** (aún sin preguntas) se dibujan con borde discontinuo y llevan a su página del Grimorio.
- **Nodos:** círculos bajo cada rama. Están apagados, a medias (con un arco que muestra cuánto falta) o encendidos (ámbar, con brillo y un ✓). Los **nodos puente** llevan un segundo anillo discontinuo y el nodo que el juego propone a continuación late.
- **Escala:** la disposición se calcula con un algoritmo, nada se coloca a mano. Con 8 ramas o menos se despliega todo. Con más, las constelaciones forman su propia fila a todo lo ancho, cada una con su inicial (o un signo propio, `glyph`, como la X de La Encrucijada) y el nombre alternando de altura para no pisarse; solo la elegida despliega sus ramas debajo, y al entrar se abre la que contiene el siguiente nodo (D25).
- **Alternativa accesible:** bajo el árbol, la misma información en una lista de tarjetas por constelación.

## Modos de juego

Los dos modos recorren el mismo árbol y escriben en el mismo perfil. Se puede saltar de uno a otro en cualquier momento sin perder progreso.

| Modo | Cómo se juega | Qué consigue el jugador |
| --- | --- | --- |
| Viaje | El búho sigue el camino del mapa, del campamento a la cumbre, nodo a nodo (D76). | Un recorrido que se entiende de un vistazo; cualquier rama se puede jugar fuera de orden desde el mapa. |
| Especialización | El jugador elige una rama y la sube entera, nodo a nodo, con la interfaz propia de esa herramienta. | El resultado completo de esa herramienta, más el progreso que regala a otras. |

## Mecánica central: un banco de preguntas compartido

Ninguna pregunta pertenece a una sola herramienta: cada una alimenta una o varias **dimensiones**, y cada herramienta declara qué dimensiones necesita y cuánta evidencia (`need`) pide de cada una.

- **Nodos:** cada rama tiene varios nodos de 3 a 5 preguntas. Un nodo se **enciende** cuando todas sus preguntas están respondidas o saltadas y al menos una está respondida.
- **Nodos puente:** nodos cuyas preguntas tocan dimensiones de dos o más ramas. El compilador los detecta solo; no se marcan a mano.
- **Evidencia:** cada pregunta tiene un peso `evidence` (1 por defecto) y suma esa cantidad a cada dimensión que toca, se elijan las opciones que se elijan (D6).
- **Umbrales:** a partir del 60 % la herramienta muestra un resultado provisional y al 100 %, el completo.
- **Tamaño del MVP:** entre 60 y 80 preguntas para las 6 herramientas.

## Dimensiones canónicas

El perfil combina tres tipos de señal (`content/dimensions.yaml`):

1. **Escalas (0–100):** cuánto de algo hay en tu vida. Las usan la Rueda, PERMA y la SDT.
2. **Afinidades:** a qué elementos de un catálogo apunta cada respuesta. Las usan el Ikigai, el Erizo y el Círculo Dorado, que necesitan saber *qué* (por ejemplo, «enseñar»), no solo *cuánto*.
3. **Selecciones:** elementos de un catálogo elegidos, ordenados si la pregunta es de ordenar. Las usa el Círculo Dorado.

| Id | Tipo | Catálogo | Qué mide | Ramas |
| --- | --- | --- | --- | --- |
| `pasion` | Afinidad | dominios | Lo que amas hacer | Ikigai, Erizo, Círculo Dorado |
| `talento` | Afinidad | dominios | Lo que se te da bien, o podrías hacer mejor que casi nadie | Ikigai, Erizo |
| `necesidad` | Afinidad | dominios | Lo que crees que el mundo necesita | Ikigai, Círculo Dorado |
| `sustento` | Afinidad | dominios | Por lo que te pagarían | Ikigai, Erizo |
| `area.salud` … `area.ocio` (8) | Escala | — | Satisfacción en cada área de vida | Rueda |
| `perma.p`, `.e`, `.r`, `.m`, `.a` | Escala | — | Emoción positiva, compromiso, relaciones, sentido, logro | PERMA |
| `sdt.autonomia`, `.competencia`, `.vinculo` | Escala | — | Necesidades psicológicas básicas | SDT |
| `valores` | Selección | valores | Valores elegidos y ordenados | Círculo Dorado |
| `estilo` | Selección | estilos | Cómo haces las cosas cuando te salen bien | Círculo Dorado (y marcos futuros) |

**Catálogos** (`content/catalogs/`), reutilizables por cualquier marco:

- **Dominios (16):** enseñar · crear y diseñar · escribir y comunicar · analizar e investigar · ciencia · tecnología y programación · construir y reparar · cuidar y sanar · organizar y gestionar · liderar · emprender y vender · servir a la comunidad · naturaleza y medio ambiente · explorar y viajar · cuerpo y deporte · filosofía y espiritualidad.
- **Valores (20):** libertad · seguridad · familia · aprendizaje · creatividad · justicia · honestidad · aventura · reconocimiento · servicio · belleza · excelencia · comunidad · tradición · independencia · salud · alegría · influencia · paz · curiosidad.
- **Estilos (12):** rigor · imaginación · cercanía · calma · energía · autonomía · en equipo · curiosidad · método · humor · valentía · sencillez. Cada uno lleva una frase («con rigor») para las plantillas (D3).

**Conexiones entre ramas.** Solo las declaradas (D5): los temas que cruzan ramas (`content/themes.yaml`, D82), que solo comparan escalas ya calculadas, y dos que mueven el juego: las preguntas puente (por ejemplo, una sobre `sdt.vinculo` que también suma en `perma.r` y `area.amistad`) y las reglas de la vista cenital. No hay conexiones implícitas.

## Algoritmos: puntuación, progreso y siguiente pregunta

Principio rector: **todo lo que ve el jugador es una función pura de sus respuestas y del contenido**. Solo se guardan las respuestas; el perfil, los porcentajes y los resultados se recalculan siempre desde cero. Así, cambiar una respuesta o actualizar el contenido nunca deja estados incoherentes. Hay dos implementaciones idénticas, Python (referencia) y TypeScript (navegador), verificadas con fixtures compartidos.

**Efectos de una opción** (en el YAML):

- en escalas: `{dim: area.salud, value: 0.8, weight: 1}` (en los sliders, el valor lo pone la respuesta);
- en afinidades y selecciones: `{dim: pasion, item: ensenar, weight: 1}` (D10).

**Puntuación de una escala.** Media ponderada en 0–100:

```latex
S_d = 100 \cdot \frac{\sum_i w_i v_i}{\sum_i w_i}
```

Un slider de min a max se traduce a v = (valor − min) / (max − min).

**Afinidad.** Suma de pesos por elemento dentro de una dimensión, normalizada por el máximo de esa dimensión (0–1).

**Ordenar (`rank`).** Para k elementos ordenados, la posición i (desde 0) multiplica su peso por (k − i) / k. El orden cuenta dentro de la rama que lo pregunta; el perfil global suma pesos sin imponer un orden común (D4).

**Alcance de una lectura.** `scope: global` usa todo el perfil, para aprovechar los puentes; `scope: lens` usa solo las respuestas de los nodos de esa rama, para conservar su orden y su coherencia.

**Progreso de una herramienta.**

```latex
P_L = \frac{1}{|D_L|} \sum_{d \in D_L} \min\left(1, \frac{E_d}{need_{L,d}}\right)
```

E_d es la suma de la `evidence` de las preguntas respondidas que tocan d. El tope evita que responder mucho sobre una sola dimensión complete la herramienta.

**Estados de una rama:** `sealed` (sin preguntas aún), `open`, `provisional` (P ≥ 0,6 y ninguna dimensión por debajo de 0,3) y `complete` (P = 1). Los umbrales viven en el YAML de cada rama.

**Siguiente nodo en el modo Viaje (D76).** El búho sigue el camino del mapa, del campamento a la cumbre: regiones por su `order` en `groups.yaml`, ramas por su `order` dentro de la región y nodos en el orden de la rama. El siguiente nodo es el primero de ese camino con preguntas sin contestar ni saltar. Jugar por tu cuenta una rama más adelante no mueve el viaje: el búho sigue esperando donde iba.

- **Rumbo** (`settings.focus`): no cambia el orden del viaje. Tu plan da prioridad a esa constelación (D68) y el árbol ofrece el atajo «Ir a…», que lleva a su primera rama pendiente, mientras le quede algo y el búho no esté ya en ella.
- **Ramas secuenciales** (`sequential: true`, como los Planes Odisea): con el camino en orden ya se cumple que la Vida A va antes que la B y la C.

Si solo quedan preguntas saltadas, se vuelven a ofrecer. En el modo Especialización se sigue el orden de los nodos de la rama; si están hechos y a la rama aún le falta una dimensión que se pregunta en otra, se pasa al primer nodo del camino que la alimenta, y la rama lo explica con el botón «Ir a…» (D77).

**Saltar.** Cada pregunta tiene «Saltar». Una pregunta saltada no puntúa, cuenta para encender su nodo y el juego puede volver a ofrecerla.

## Formatos de respuesta y estilos de juego

La regla es elegir antes que escribir: mucha gente no querrá desarrollar sus respuestas, pero quien quiera debe poder hacerlo.

**Formatos** (todos se responden en menos de 10 segundos): `chips` (elegir hasta `pick`), `dilemma` (una entre varias), `slider` (por ejemplo, de 0 a 10) y `rank` (ordenar un top). Con el teclado se eligen opciones con números, se continúa con Intro y se vuelve con Esc.

Cada opción lleva sus efectos, así que todo se puntúa con reglas fijas. En cada pregunta hay un botón opcional **«Matizar»** que abre un campo de texto. Ese texto no puntúa: se guarda en el diario.

**Estilos de juego.** Cambian la interfaz, no la puntuación. Se eligen al empezar y se pueden cambiar en Ajustes:

| Estilo | Interfaz |
| --- | --- |
| Explorador | Solo toques: los sliders se muestran como botones del 0 al 10 |
| Equilibrado | Toques y deslizadores |
| Cronista | Todo lo anterior, con «Matizar» siempre abierto |

## Banco de preguntas: reglas y muestra

El banco del MVP tendrá entre 60 y 80 preguntas propias, inspiradas en cada marco pero sin copiar ítems de cuestionarios publicados.

**Reglas de redacción**

- Una idea por pregunta, en segunda persona y en presente: «¿Qué te hace perder la noción del tiempo?».
- Formas neutras en cuanto a género («¿Qué satisfacción sientes…?» en lugar de «¿Cómo de satisfecho estás…?»).
- Opciones concretas y reconocibles, de 6 a 12 por pregunta de chips, más «Otra» (que abre «Matizar»).
- Nunca juicios de valor en las opciones: todas deben poder elegirse sin vergüenza.
- Ninguna pregunta sobre salud mental, diagnósticos, ingresos exactos u otros datos sensibles. Las áreas como «dinero» o «salud» se preguntan como satisfacción subjetiva.
- Cada pregunta existe en `es` y `en` desde el primer commit e indica su nodo y sus efectos.

**Muestra** (orientativa para la v0.2; los pesos se calibrarán):

| Id | Pregunta (es) | Formato | Dimensiones | Ramas |
| --- | --- | --- | --- | --- |
| q.flow.01 | ¿Qué actividades te hacen perder la noción del tiempo? | Chips, hasta 3 | `pasion` | Ikigai, Erizo, Círculo |
| q.talento.01 | ¿En qué te suelen pedir ayuda los demás? | Chips, hasta 3 | `talento` | Ikigai, Erizo (puente) |
| q.talento.02 | ¿En qué podrías llegar a ser de los mejores si le dedicaras 5 años? | Chips, hasta 2 | `talento` (peso alto) | Erizo, Ikigai |
| q.mundo.01 | Si pudieras arreglar un problema del mundo, ¿cuál sería? | Chips, hasta 2 | `necesidad` | Ikigai, Círculo Dorado |
| q.sustento.01 | ¿Por cuál de estas cosas ya te han pagado o te pagarían? | Chips, varias | `sustento` | Ikigai, Erizo |
| q.perma.e.01 | En una semana normal, ¿cuántas veces estás tan absorto que se te olvida el reloj? | Dilema de 4 niveles | `perma.e` | PERMA |
| q.sdt.aut.01 | ¿Hasta qué punto eliges tú cómo pasas tus días? | Slider 0–10 | `sdt.autonomia` | SDT |
| q.vinculo.01 | ¿Con cuántas personas podrías hablar de algo importante esta semana? | Dilema de 4 niveles | `sdt.vinculo`, `perma.r`, `area.amistad` | SDT, PERMA, Rueda (puente) |
| q.valores.01 | Ordena los 3 valores sin los que no serías tú | Rank, 3 | `valores` | Círculo Dorado |
| q.estilo.01 | Cuando algo te sale bien, ¿cómo lo has hecho? | Chips, hasta 2 | `estilo` | Círculo Dorado |
| q.porque.01 | ¿Qué te gustaría que la gente dijera que cambiaste en su vida? | Chips, hasta 2 | `necesidad`, `valores` | Círculo Dorado, Ikigai (puente) |

Ejemplo en YAML:

```yaml
- id: q.talento.01
  node: ikigai.talento.1
  format: chips
  pick: 3
  text:
    es: ¿En qué te suelen pedir ayuda los demás?
    en: What do people usually ask you for help with?
  options:
    - id: explicar
      text: { es: Explicar cosas difíciles, en: Explaining hard things }
      effects:
        - { dim: talento, item: ensenar, weight: 1 }
    - id: datos
      text: { es: Ordenar datos o números, en: Making sense of data }
      effects:
        - { dim: talento, item: analizar, weight: 1 }
```

**Banco actual (borrador):**

| Rama | Nodos | Preguntas | Formato principal |
| --- | --- | --- | --- |
| Rueda | Los cimientos, Los lazos | 8 | Sliders |
| Ikigai | La llama, El don, El clamor, El oficio | 14 | Chips de dominios; se completa con sus cuatro nodos (D77) |
| El Foco | El motor | 3 | Chips de dominios; la pasión y el talento llegan del Ikigai (La llama y El don, con el «de los mejores» pesando el doble) (D77) |
| Círculo Dorado | El porqué, El cómo | 6 | Ordenar valores (pesa el doble), chips de valores y estilos |
| PERMA | La chispa, Las raíces, La cima | 14 | Dilemas de 4 niveles y sliders |
| SDT | El timón, La forja, El lazo | 9 | Sliders y dilemas |
| Flow | El cauce, La corriente | 9 | Dilemas (uno no monótono: aburrimiento y agobio puntúan igual de bajo) y sliders |
| Zona de Genio | Las cuatro zonas | 3 | Chips de dominios que suman en talento, pasión o ambos |
| Planes Odisea | La senda conocida, La senda cerrada, La senda libre | 12 | Sliders: cada vida con recursos, agrado, confianza y coherencia |
| Tres vías del sentido | La obra, El encuentro, La postura | 9 | Sliders y dilemas; dos puentes ligeros con PERMA (sentido y relaciones) |
| Dicotomía del control | Lo que pesa, Lo que está en tu mano | 6 | Chips sobre un catálogo propio de 12 asuntos (salud, dinero, el futuro, lo que piensan los demás…) |
| La vida buena | El carácter, La obra, Los amigos | 11 | Sliders y dilemas sobre cinco facetas de la Ética a Nicómaco |

Total: **104 preguntas en 29 nodos**, dentro del objetivo de 60–80.

Preguntas puente explícitas: `q.vinculo.importante` (SDT, PERMA, Rueda), `q.competencia.bien` (SDT, PERMA), `q.sdt.aut.coherencia` (SDT, PERMA), `q.sdt.comp.mejora` (SDT, Rueda), `q.sdt.vinc.grupo` (SDT, PERMA), `q.porque.cambio` (Círculo, Ikigai) y `q.sustento.repetir` (Erizo, pasión). Además, todo lo que alimenta pasión, talento y sustento suma a la vez en Ikigai y Erizo.

## Herramientas del MVP y créditos: el Grimorio

El MVP tiene 6 ramas con sus nombres reales, y cada una da crédito a quien la creó. Reconocer a sus autores es un principio del proyecto, no un extra.

- Bajo el nombre de cada rama aparece siempre su autoría (`byline`), por ejemplo «Erizo · Jim Collins».
- La página del Grimorio muestra autoría, obra y año, la idea central, el origen (si es complejo), los avisos de marca y la sección **«Para profundizar»** con enlaces.
- El crédito nunca está bloqueado, ni siquiera en las ramas selladas.
- El build falla si una rama no tiene autoría, obra o al menos un enlace.

| Herramienta | Autor u origen | Obra de referencia | Para profundizar |
| --- | --- | --- | --- |
| Ikigai (4 círculos) | Concepto japonés tradicional. El diagrama es el «Propósito» de Andrés Zuzunaga (2011), publicado en *¿Qué harías si no tuvieras miedo?* de Borja Vilaseca (2012). Marc Winn (2014) cambió «propósito» por «ikigai» | *Ikigai*, de Héctor García y Francesc Miralles (2016) | [Ikigai Tribe](https://ikigaitribe.com/ikigai/ikigai-misunderstood/) · [Sloww](https://www.sloww.co/ikigai/) |
| Erizo | Jim Collins | *Good to Great* (2001), cap. 5 | [jimcollins.com](https://jimcollins.com/concepts/the-hedgehog-concept.html) |
| Rueda de la vida | Paul J. Meyer, Success Motivation Institute (1960) | Herramienta de coaching sin obra única | [PositivePsychology.com](https://www.positivepsychology.com/es/wheel-of-life-coaching/) · [Mindtools](https://www.mindtools.com/ak6jd6w/thewheeloflife/) |
| PERMA | Martin Seligman | *Flourish* (2011) | [Penn](https://ppc.sas.upenn.edu/node/708) · [PERMA-Profiler](https://internationaljournalofwellbeing.org/index.php/ijow/article/view/526) |
| Autodeterminación | Edward L. Deci y Richard M. Ryan | *Intrinsic Motivation and Self-Determination in Human Behavior* (1985) | [PubMed](https://pubmed.ncbi.nlm.nih.gov/11392867/) · [APA](https://apa.org/research-practice/conduct-research/self-determination-theory) |
| Círculo Dorado | Simon Sinek | TEDxPuget Sound (2009); *Start With Why* | [TED](https://www.ted.com/talks/simon_sinek_how_great_leaders_inspire_action) |

El Grimorio del Ikigai explica que en Japón *ikigai* es lo que hace que la vida valga la pena, sin exigir que te paguen por ello, y que el diagrama de 4 círculos es de Zuzunaga y no japonés. Su parecido con los tres círculos del Erizo de Collins da lore para un nodo puente entre ambas ramas.

## Especificación por herramienta

Cada rama elige un **tipo de lectura** de un catálogo cerrado (D1). Un marco nuevo reutiliza un tipo; un tipo nuevo sirve después a todos los marcos.

| Tipo | Qué calcula | Ramas del MVP | Marcos posteriores que podrían usarlo |
| --- | --- | --- | --- |
| `radar` | Escalas en ejes, zonas de luz y de sombra, índice de equilibrio | Rueda, SDT, Flow, La vida buena | Cualquier conjunto de facetas puntuables |
| `pillars` | Escalas como columnas, la más fuerte y la más débil | PERMA, Tres vías del sentido (Frankl) | Eudaimonía |
| `venn` | Afinidades que se cruzan entre N círculos e intersecciones con nombre | Ikigai (4), Erizo (3) | Zona de Genio, Raison d'être, Vocación |
| `sentence` | Frase plantilla con el top de selecciones y afinidades | Círculo Dorado | Misión personal, Dharma |
| `quadrant` | Cada elemento en un plano de dos afinidades, repartido en cuatro zonas | Zona de Genio (talento × pasión), Dicotomía del control (en tu mano × te pesa) | Cualquier matriz 2×2 sobre un catálogo |
| `scoreboard` | Tabla opciones × criterios: cada celda es una escala; media por opción, orden y quién lidera cada criterio | Planes Odisea (3 vidas × 4 indicadores) | Plan de vida, comparar ofertas o cualquier decisión entre opciones |

### Flow · `radar` de 5 condiciones (constelación El Crisol)

- **Dimensiones:** `flow.reto`, `flow.metas`, `flow.feedback`, `flow.foco` y `flow.control`, con `need` = 2, salvo `flow.foco`, con 1 (su pregunta propia; el reloj de Los cinco pilares suma, D78). Son cinco condiciones que favorecen el flujo según Csikszentmihalyi (1990).
- **Puentes:** el reloj de PERMA suma en `flow.foco`, estirar las tareas suma en `perma.e` y reconducir una tarea suma en `sdt.competencia`.
- **Lectura:** las cinco condiciones, la mejor y la que más falta, con una explicación llana de la que más falta.

### Zona de Genio · `quadrant` (constelación El Crisol)

- **Dimensiones:** `talento` y `pasion` (`need` 6, D85), compartidas con Ikigai y Erizo, más tres preguntas propias: lo que harías horas y te sale como a nadie, lo que te sale bien pero te deja vacío y lo que te encanta aunque aún lo hagas con torpeza.
- **Evidencia (D85):** necesita 6 de talento y 6 de pasión. El Ikigai trae 4 y 4, así que la rama llega con lectura provisional y solo se completa al pasar por su propio nodo.
- **Lectura:** cada dominio en un plano talento × pasión. Las cuatro zonas son genio, excelencia, «por cultivar» (nuestra) y competencia. Las marcas agrupan los dominios que coinciden; cada una lleva al lado su nombre corto si cabe sin pisar nada (D81), y los nombres completos se leen en las tarjetas de cada zona.
- **Crédito honesto:** Hendricks describe las zonas por destreza y disfrute; el plano y la zona «por cultivar» son nuestra forma de dibujarlas, y así lo dice el Grimorio.

### Las tres vías del sentido · `pillars` (constelación El Santuario)

- **Marco** (Viktor E. Frankl, *El hombre en busca de sentido*, 1946): el sentido se encuentra creando una obra o haciendo algo, viviendo algo o encontrándose con alguien, y en la actitud ante lo que no se puede cambiar.
- **Dimensiones:** `sentido.crear`, `sentido.vivir` y `sentido.actitud` (`need` 3), tres preguntas por nodo. Ayudar con lo que sabes suma también en `perma.m` y estar presente con los tuyos, en `perma.r`.
- **Lectura:** el templo de tres pilares (tipo existente, sin código nuevo), la vía más abierta, la menos transitada y una pregunta de reflexión para esta última.
- **Cuidado:** Frankl fundó la logoterapia, que es una psicoterapia; esta rama no lo es y así lo dice el Grimorio. Las preguntas no hablan de sufrimiento: la tercera vía se lee como la actitud ante lo que no depende de ti.

### La vida buena · `radar` (constelación El Santuario)

- **Marco** (Aristóteles, *Ética a Nicómaco*): vivir bien (eudaimonía) es encajar los bienes de la vida en un todo y practicar las virtudes, que se adquieren con el hábito, suelen estar en el término medio y piden buen juicio.
- **Dimensiones:** cinco facetas elegidas por nosotros, `vida.habito`, `vida.medida`, `vida.juicio`, `vida.oficio` y `vida.amistad` (`need` 2), en tres nodos: El carácter, La obra y Los amigos.
- **Lectura:** radar de cinco ejes, la virtud más asentada y la virtud por cultivar, con una explicación llana de esta última. Alimenta una pregunta pequeña: «¿Qué gesto pequeño, repetido cada día de esta semana, te acercaría a…?».
- **Nombre:** «La vida buena» es una expresión genérica; el original es de dominio público.

### La dicotomía del control · `quadrant` (constelación El Santuario)

- **Marco** (Epicteto, *Enquiridión*, recogido por Arriano): separar lo que depende de nosotros de lo que no, y preguntarse ante cada inquietud de qué lado está.
- **Catálogo propio** `inquietudes` (12 asuntos) y dos afinidades: `estoico.pesa` (lo que te ronda la cabeza, de qué hablas, qué querrías distinto) y `estoico.mano` (dónde algo depende de ti, dónde podrías mover algo esta semana, dónde ya hiciste algo), `need` 3 cada una.
- **Lectura:** el plano en tu mano × te pesa con cuatro zonas: *Tu campo de acción*, *Lo que puedes soltar*, *En tu mano y en calma* y *Fuera de foco*. El campo de acción alimenta una pregunta pequeña en los pasos.
- **Crédito honesto:** para Epicteto solo dependen de nosotros juicios, impulsos, deseos y rechazos; preguntar «qué parte de este asunto está en tu mano» es una lectura moderna y más amplia, y el Grimorio lo dice.

### Planes Odisea · `scoreboard` (constelación La Encrucijada)

- **Método** (Burnett y Evans, *Designing Your Life*, 2016): imaginar tres vidas a cinco años —la que ya llevas o la idea que rumias, la que harías si esa desapareciera y la que harías si el dinero y la imagen no importaran— y mirarlas con los mismos cuatro indicadores: recursos, agrado, confianza y coherencia.
- **Dimensiones:** 12 escalas `odisea.<vida>.<indicador>` con `need` 1, una pregunta slider cada una. Con dos vidas puntuadas la lectura es provisional; con las tres, completa. Son de la rama (`scope: lens`), así que no se mezclan con el resto del perfil.
- **Título propio:** cada vida admite un título de unas seis palabras, como en el método, guardado en el diario como `titulo:odisea.<vida>`. No da XP ni entra en el motor; solo se muestra.
- **Lectura:** una tabla HTML real (legible con lector de pantalla) con barras, la media de cada vida, ✦ en quien lidera cada indicador y, como espejo, las vidas que lideran algún indicador sin liderar la media. Cierra recordando que no es una votación: el método propone contarlas, hablar con quien ya vive algo parecido y probar una versión pequeña.
- **Crédito honesto:** las hojas de trabajo originales son de Burnett, Evans y Stanford; las preguntas y el diseño son propios.

### Rueda de la vida · `radar` (v0.1, jugable)

- **Dimensiones:** las 8 `area.*`, con `need` = 1 por área.
- **Lectura:** el radar dibujado; las 2 áreas más bajas como «zonas en sombra» y las 2 más altas como «zonas de luz»; un índice de equilibrio (desviación típica entre áreas) presentado como texto en tres bandas, nunca como nota.
- **Pendiente:** arrastrar los radios directamente sobre el radar y una segunda pasada «¿dónde te gustaría estar en un año?» para mostrar la brecha.

### Ikigai · `venn`

- **Nodos:** La llama (lo que amas), El don (lo que sabes hacer bien), El clamor (lo que el mundo necesita) y El oficio (por lo que te pagarían). Con los cuatro, la rama queda completa sin depender de otras (D77).
- **Dimensiones:** `pasion` y `talento` con `need` = 4; `necesidad` y `sustento` con `need` = 3.
- **Lectura:** dominios que aparecen en el top de las 4 dimensiones (centro) y las 4 intersecciones del diagrama de Zuzunaga: pasión, misión, vocación y profesión. Si un dominio está en 3 de 4, se dice qué círculo falta.
- **Dibujo (D77, D81):** los círculos van en corro (amas, necesita, pagarían, sabes) para que cada intersección con nombre sea entre vecinos. Es un mapa de las respuestas: cada dominio que está arriba en algún círculo aparece, con su nombre corto (`short` en el catálogo), en la zona que le toca: su lóbulo si solo está en un círculo, el cruce (Pasión, Misión, Vocación, Profesión) si está en dos vecinos, la cuña pegada al centro si está en tres, y el centro si está en los cuatro.
- **Elemento a elemento (D81):** bajo el dibujo, cada dominio con cuatro puntos del color de sus círculos, lo que significa ese lugar («Misión», «Casi en el centro: le falta que te paguen por ello») y una frase hecha con `circle_phrases` («Lo amas y se te da bien.»). Los que están en un solo círculo quedan plegados.
- **Nota del Grimorio:** se presenta como el diagrama occidental, no como «tu ikigai» en sentido japonés.

### Erizo · `venn`

- **Nodos:** solo El motor (sustento). La pasión y el talento llegan por puentes desde el Ikigai (La llama y El don, donde «podrías ser de los mejores» pesa el doble), justo antes en el camino (D77).
- **Dimensiones:** `pasion`, `talento` y `sustento`, con `need` = 4.
- **Lectura:** el dominio con mayor afinidad mínima en los 3 círculos, presentado como tu foco y dibujado en el centro del mapa (el mismo mapa y la misma lista que el Ikigai, D81). Si ninguno pasa el corte, qué círculo está más vacío.

### PERMA · `pillars`

- **Dimensiones:** los 5 pilares, con `need` = 3 por pilar, salvo el logro (`perma.a`), con 2: las preguntas que tiene la rama (D78).
- **Lectura:** las 5 puntuaciones, el pilar más fuerte y el más débil, y una sugerencia de reflexión por pilar.

### Autodeterminación · `radar` de 3 ejes (triángulo)

- **Dimensiones:** `sdt.autonomia`, `sdt.competencia`, `sdt.vinculo`, con `need` = 3.
- **Lectura:** las 3 puntuaciones y la necesidad menos satisfecha, explicada en lenguaje llano.

### Círculo Dorado · `sentence`

- **Dimensiones:** `valores` (por qué, `need` 3), `estilo` (cómo, `need` 2), `necesidad` y `pasion` (qué, `need` 2).
- **Lectura:** «Hago [qué] [cómo] porque [por qué]», por ejemplo «Hago enseñar con rigor y cercanía porque la libertad y el aprendizaje importan». El «porqué» usa `scope: lens` para respetar el orden propio de esta rama (D4). El jugador puede editar la frase y guardarla en el diario.

## Derechos, marcas y licencias

Dar crédito no da permiso para copiar: Estrella Polar se inspira en los marcos, pero dibuja sus propios diagramas y escribe sus propias preguntas y textos.

| Elemento | Situación | Qué hacemos |
| --- | --- | --- |
| Wheel of Life | Marca de Meyer Resource Group | «Rueda de la vida» en español y «Life Balance Wheel» en inglés, con crédito a Meyer y aviso (D9) |
| PERMA | Penn lo presenta como PERMA™ | Nombre con crédito a Seligman y aviso de marca |
| Figura del Erizo | Copyright de Jim Collins | Círculos propios; paráfrasis, sin textos del libro |
| PERMA-Profiler | Instrumento con ítems propios | No reutilizar sus ítems; solo enlazarlo |
| Diagrama de Zuzunaga | Obra de Andrés Zuzunaga | Dibujo propio y crédito explícito |
| Portadas, fotos y citas | Material con derechos | Sin portadas ni fotos; citas muy breves o paráfrasis; solo enlaces |
| Fuentes | Grenze, Inter (OFL 1.1) | Servidas desde el propio sitio, con su licencia en `/licenses/` |

**Licencias (D8):** el código va bajo MIT y el contenido propio bajo CC BY 4.0; los terceros se listan en `NOTICE.md`. Son licencias permisivas e irrevocables, así que nadie tendrá que retirar nada en el futuro. Las contribuciones entran bajo las mismas licencias. Esto no es asesoramiento legal; si el proyecto se monetiza, conviene revisarlo con un profesional.

## Vista cenital

Se calcula solo con reglas fijas, sin LLM: es gratis, reproducible y funciona sin conexión.

- **Estado:** cuántas ramas tienen lectura y la estrella, que crece con el progreso total. Si hay menos de dos ramas con lectura, se dice qué falta y se invita a seguir.
- **Coincidencias** y **tensiones:** las reglas que han saltado, con sus variables ya traducidas («Tres caminos apuntan a construir y reparar»). Las tensiones se presentan como lugares donde dos miradas tiran en direcciones distintas, no como fallos.
- **Temas que cruzan ramas (D82):** seis temas declarados en `content/themes.yaml` (Vínculos, Sentido, Trabajo y logro, Rumbo propio, Disfrute y entrega, Cuerpo, dinero y hábitos) reúnen escalas de marcos distintos que miran lo mismo. Cada rama da una sola voz por tema (la media de sus escalas en él) y pone un punto en una regla de 0 a 10; el motor dice si las ramas coinciden (alto, a media altura o bajo), si hay matices o si chocan (umbrales en el mismo YAML, calibrados con `estrella simulate`). Lo que destaca va en tarjetas con su frase y su «Rama a rama»; lo que coincide a media altura, en una línea por tema. Las escalas de «Tres vidas posibles» no entran: comparan vidas imaginadas.
- **Una tarjeta por rama:** su lectura resumida en una línea, marcada como provisional o completa.
- **Perfil común:** los dominios que más se repiten entre las afinidades (con los círculos donde están arriba), los valores y estilos principales, y las escalas de cada rama en barras, sin repetir las que comparten los puentes.
- **Diario:** los últimos matices, junto a la pregunta que los originó.
- **Imprimir o guardar en PDF**, con una hoja de estilo clara para papel.

## Miradas del mundo (modificadores culturales)

Las tradiciones culturales del plan de 28 marcos no son ramas con preguntas: son **miradas** que el jugador activa en la vista cenital y que comentan su perfil desde otra cultura (D17). Cada una es un YAML en `content/modifiers/` con crédito verificado (página en el Grimorio) y unas **reflexiones** escritas con el mismo lenguaje que las reglas (`when` opcional), de las que se muestran como mucho dos.

| Mirada | Origen (verificado) | Qué comenta |
| --- | --- | --- |
| Lagom | Palabra sueca, «la cantidad justa»; refrán «lagom är bäst» | El desequilibrio entre áreas de la Rueda y entre pilares de PERMA (condición `spread`), o lo cerca de lo justo que está la Rueda |
| Oubaitori | 桜梅桃李; aparece en el Ongi Kuden, atribuido a Nichiren (s. XIII); la lectura «no compararse» es moderna | Que nada te compara con nadie y que las ramas sin encender van a su tiempo |
| Wabi-sabi | Estética japonesa; Sen no Rikyū (s. XVI); Leonard Koren (1994) | Las zonas en sombra y el pilar más bajo como parte de la historia, no como defecto (condición `has`) |
| Ubuntu | Filosofía de los pueblos bantúes del sur de África («umuntu ngumuntu ngabantu»); difundida por Desmond Tutu y Nelson Mandela | Mira la vista cenital desde los vínculos: red fuerte (vínculo y relaciones altos), red floja (ambos bajos) y a quién sostienes y quién te sostiene (D31) |

Pendientes del plan: Sisu, Ubuntu, Hygge, Sumak kawsay y Pura vida, cada una con su crédito verificado antes de añadirla.

## Ideas para tu vida y Tu plan (D67)

Además de reflejar, el juego **propone**: cada rama tiene ideas concretas para probar en la vida y un ejercicio guiado, en `content/ideas/<rama>.yaml`. Son invitaciones («Podrías probar…»), nunca diagnósticos ni recetas, y el jugador decide cuáles se propone.

- **Idea:** título, texto, esfuerzo (`minutos`, `rato` o `semana`), prioridad y, opcionalmente, el nodo al que pertenece, las ramas que necesita con lectura y una condición con el mismo lenguaje que las reglas. Puede usar variables (`{x}`) ligadas por la condición. Las de escala saltan en cuanto se responde la pregunta (p. ej. «Amistad» con 5 o menos); las de lectura, cuando la rama tiene lectura (p. ej. el centro del Ikigai); y cada nodo tiene una genérica que solo se muestra si no hay otra mejor.
- **Ejercicio guiado:** pasos en orden con espacio para escribir; lo escrito se guarda en las notas de la partida (`ej:<ejercicio>:<paso>`), sin cambiar el formato del estado.
- **Dónde aparecen:** en la recompensa al encender un nodo («Una idea para tu vida»), en la página de cada rama («Ideas para probar» y su ejercicio) y en **Tu plan** (`#/plan`), que las reúne por región con la frase `propose` de cada región, los ejercicios empezados y las lecturas para profundizar (los enlaces del crédito de cada rama).
- **Me lo propongo:** convierte la idea en un pequeño paso en marcha (Kaizen, máximo 3), con la idea como origen.
- **Hallazgos que proponen (D68):** cada regla puede llevar `propose`, una invitación a partir de esa coincidencia o tensión, visible en la vista cenital y en «Tu plan».
- **Por dónde empezar (D68):** «Tu plan» abre con como mucho tres propuestas con su porqué (una tensión, tu rumbo y algo de unos minutos).
- **Fuentes (D69):** las ideas y ejercicios que se apoyan en una práctica publicada la enlazan («Para saber más»), verificada antes de añadirla.
- **¿Cómo te fue? (D68):** al cumplir un paso nacido de una idea, «Me sirvió / A medias / No encajó» lleva a repetirlo más grande, más pequeño o a otra idea de la misma rama.

## Preguntas de profundización (D89–D92)

Las 104 preguntas del banco son iguales para todos; las **profundizaciones** solo las recibe quien ha respondido algo que las justifica. Base, tipos, referencias y límites: `docs/profundizacion.md`.

- **Contenido:** `content/followups.yaml`, 73 preguntas de dieciséis tipos (importancia, confianza, freno, plan, apoyo, cuidar, palanca, excepción, escalera, motivo, contraste, prueba, discrepancia, coherencia, práctica y huella). Cada una cuelga de una o varias preguntas del banco, o de otra profundización (`after`), lleva su condición (`when`, con la condición nueva `answer` sobre una respuesta concreta), dice por qué se hace (`why`) y devuelve un reflejo (`reflect`) con las palabras de quien responde. Con `each`, una definición se copia por cada pregunta madre.
- **Motor (por niveles):** con las respuestas de base se decide qué profundizaciones tocan; solo las respuestas a esas cuentan después. Una profundización puede colgar de otra, hasta cuatro seguidas (importancia → confianza → freno → plan): le toca si su madre te toca, está respondida y cumple su condición. No aportan evidencia, no encienden nodos ni mueven el progreso. Salen en `derive(...)["followups"]` (estado y reflejo) y `["gaps"]` (importancia frente a satisfacción: `priority`, `parked` u `open`, con la confianza si se preguntó) y `["care"]` (la red de cuidado).
- **En el viaje:** al acabar las preguntas de un nodo se añaden como mucho dos (`max_per_node`) y después solo sigue el hilo de lo ya preguntado, de una en una y lo más hondo antes, hasta cinco en total (`max_total`, D92), con el distintivo «A tu medida», la respuesta de la que nacen y su porqué. La recompensa enseña «Lo que he entendido».
- **Después:** la rama enseña «Lo que pide paso», «Lo que has contado a fondo» y las que quedaron sin hacer; la vista cenital, «Lo que pide paso» y, en el perfil, en qué te apoyas, qué lo movería, qué se interpone y qué te mantiene, y en «Matices» todo lo que has contado a fondo; «Tu plan» empieza por la idea del área que dijiste que te importa mucho y tienes baja.
- **La importancia ordena, no pondera:** ninguna nota cambia por lo que digas que te importa.
- **También lo que va bien (D90):** un 9 o un 10 en un área de la Rueda trae «¿qué haces tú para que siga así?», que suma en los mismos apoyos.
- **Red de cuidado (D90):** si coinciden cuatro o más de siete señales muy bajas (`care` en `content/followups.yaml`), la vista cenital y «Tu plan» enseñan una nota tranquila: esto es un juego, y hablarlo con alguien de confianza o con un profesional suele ayudar más. No calcula ninguna nota, no nombra ningún problema y no guarda nada.
- **Del obstáculo al plan (D91):** el plan «si aparece…, entonces…» se puede guardar como pequeño paso; «Lo que pide paso» enseña bajo cada área lo más hondo de su hilo; abierta desde la rama, una pregunta a medida sigue con las que cuelgan de ella y devuelve lo entendido.
- **El plan se revisa (D92):** el paso guarda de qué plan salió; al cumplirlo se pregunta cómo fue y, si no encajó, se vuelve a elegir otro. Lo que sirvió se enseña en el siguiente plan y en Ajustes.
- **A tu ritmo (D91):** quien salta dos recibe una vez la oferta de dejarlas en la rama; ajuste «Durante el viaje / Solo en la rama» (`settings.deep`, opcional).
- **Carga:** una mediana de 10 preguntas de más con un perfil moderado y de 17 con respuestas al azar (sección 8 de `docs/calibracion.md`).

## El juego se adapta a ti (D88)

Además de lo que ya sale de las respuestas (lecturas, reglas, temas, ideas), el juego mira **cómo se usa** y cambia con ello lo que dice y lo que propone. Son funciones puras sobre lo que la partida ya guarda (`web/src/lib/adapt.ts`, con tests): las fechas de las respuestas, los matices, los pasos propuestos y cumplidos con su «¿cómo te fue?» y las fuentes abiertas. Sin red, sin IA y sin guardar perfiles.

| Señal | Qué cambia |
| --- | --- |
| Matizas a menudo (4 de cada 10 de tus últimas respuestas) sin el cuadro siempre abierto | En la recompensa, el búho ofrece el estilo Cronista. A la inversa, con el cuadro abierto y 12 respuestas sin usarlo, ofrece Equilibrado. Solo ofrece; un «no» se recuerda |
| Lo que eliges se repite (un mismo elemento en 3 preguntas distintas o más) | El búho lo devuelve al encender el nodo: «Vuelve a salir «enseñar»…» |
| Un nodo hace que un tema ya se pueda cruzar entre ramas (D82) | El búho lo avisa y enlaza la vista cenital |
| El tamaño de lo que te propones (minutos, rato, semana; cumplido cuenta doble) | Tu plan sube las ideas de ese tamaño y lo usa en «Por dónde empezar» |
| Cómo te fue con las ideas de cada rama («Me sirvió», «No encajó») | Suben o bajan las ideas de esa rama; «Por dónde empezar» dice «Porque lo de … te sirvió» |
| Cinco nodos o más de una sentada (respuestas con menos de 30 minutos entre sí) | El búho recuerda, cada cinco, que el mapa no se va |
| Tres días o más sin jugar | El árbol saluda con los días y el último nodo encendido |
| Por dónde vas en el viaje | «Tu plan» abre esa región (si no hay rumbo) |
| Sueles abrir las fuentes del Grimorio | «Para profundizar» espera abierto en tu plan |

- **Como mucho una cosa por recompensa**, en un panel aparte («El búho ha notado»), por este orden: oferta de estilo, tema cruzado, eco, ritmo.
- **A la vista y apagable:** en Ajustes, «El juego se adapta a ti» lista lo que ha notado y qué cambia con ello, y permite dejarlo «igual para todos» (`settings.adapt: false`). Las ofertas rechazadas se guardan en `settings.hints`. Los dos son ajustes opcionales: no cambian el formato del estado (D28).
- **Lo que no hace:** no cambia el orden del viaje (D76), ni las puntuaciones, ni las lecturas, y no saca conclusiones sobre la persona: solo ordena y elige entre lo que ya existe.

## Catálogo de reglas

Cada regla es una condición declarativa sobre el perfil y las lecturas, más un texto con huecos. Solo se evalúa si todas sus ramas tienen al menos resultado provisional, y se muestran como mucho 3 coincidencias y 3 tensiones, por prioridad. Los textos describen, nunca prescriben.

**Condiciones** (D15), combinables con `all` y `any`:

| Condición | Qué comprueba | Ejemplo |
| --- | --- | --- |
| `score` | Una escala frente a un umbral (`lte`, `lt`, `gte`, `gt`) | `area.salud` ≤ 30 |
| `top_shared` | Un elemento está en el top de al menos *min* afinidades; liga una variable | un dominio en el top 2 de 3 de las 4 afinidades |
| `top_missing` | El top de una afinidad no aparece en otra (y, con `also_in`, sí en otras); liga una variable | lo que amas y se te da bien no está en lo que te pagarían |
| `status` | Estado de una rama | Círculo Dorado completo |
| `agree` | Dos lecturas comparten elemento («rama.campo»); puede ligar una variable | `erizo.best` está en `ikigai.center` |
| `spread` | Distancia entre la escala más alta y la más baja de una lista; puede ligar ambas | áreas de la Rueda separadas 50 puntos o más |
| `has` | Una lectura tiene algún elemento; liga el primero | `perma.weakest` |

Las variables ligadas se usan en el texto («Tres caminos apuntan a {dominio}»). El build comprueba que cada variable del texto la liga alguna condición, que las afinidades existen y que cada «rama.campo» existe para ese tipo de lectura.

**Catálogo actual** (borrador v0.3, 14 reglas). La frecuencia es la de 300 jugadores que responden al azar: mide el ruido de fondo, no la frecuencia con personas reales.

| Id | Tipo | Condición | Texto (es) | Al azar |
| --- | --- | --- | --- | --- |
| c.erizo-ikigai | Coincidencia | `erizo.best` en `ikigai.center` | «El Erizo y el Ikigai señalan el mismo lugar: {dominio}.» | 5 % |
| c.dominio-triple | Coincidencia | Un dominio en el top 1 de 3 de las 4 afinidades | «Tres caminos apuntan a {dominio}.» | 2 % |
| c.sentido-proposito | Coincidencia | `perma.m` ≥ 70 y Círculo Dorado completo | «Tu porqué no es solo una frase: lo vives.» | 14 % |
| c.porque-mundo | Coincidencia | El «qué» del Círculo está en el centro del Ikigai | «Lo que quieres aportar ({dominio}) está también en el centro de tu Ikigai.» | 2 % |
| c.talento-valorado | Coincidencia | El top 1 de `talento` y de `sustento` coinciden | «Lo que se te da bien ({dominio}) ya tiene quien lo valore.» | 12 % |
| c.timon-y-fuego | Coincidencia | `sdt.autonomia` ≥ 70 y `perma.e` ≥ 70 | «Eliges tu rumbo y te entregas a él.» | 2 % |
| c.lazos-fuertes | Coincidencia | `area.familia` ≥ 70 y `area.amistad` ≥ 70 | «Tus lazos brillan; tienes gente cerca.» | 8 % |
| t.salud-ambicion | Tensión | `area.salud` ≤ 30 y `perma.a` ≥ 70 | «Logras mucho, pero tu salud paga la factura.» | 6 % |
| t.pasion-sin-sustento | Tensión | El top de `pasion` sin afinidad en `sustento` y con afinidad en `talento` | «Te encanta «{dominio}» y se te da bien, pero aún no ves cómo te sostendría.» | 24 % |
| t.autonomia-carrera | Tensión | `sdt.autonomia` ≤ 30 y `area.carrera` ≤ 40 | «Sientes que tus días los deciden otros.» | 7 % |
| t.talento-oculto | Tensión | El top de `talento` sin afinidad en `pasion` y con afinidad en `sustento` | «Se te da bien «{dominio}» y hasta te pagarían por ello, pero no te enciende.» | 16 % |
| t.vinculo-aislado | Tensión | `sdt.vinculo` ≤ 30 y `perma.r` ≤ 30 | «Tu camino parece solitario ahora mismo.» | 6 % |
| t.sentido-sin-rumbo | Tensión | `perma.m` ≤ 35 y Círculo Dorado completo | «Sabes por qué te mueves, pero lo que haces hoy aún no lo refleja.» | 18 % |
| t.crecer-sin-tiempo | Tensión | `sdt.competencia` ≥ 65 y `area.ocio` ≤ 25 | «Te sientes capaz, pero apenas te queda tiempo para ti.» | 3 % |
| c.flujo-vivo | Coincidencia | `flow.foco` ≥ 70 y `perma.e` ≥ 70 | «Entras en flujo y se nota en tu día a día.» | 6 % |
| t.reto-desajustado | Tensión | `flow.reto` ≤ 25 | «Tu reto diario no encaja con tu capacidad: o te sobra o te desborda.» | 16 % |

Las frecuencias actualizadas de todas las reglas están en `docs/calibracion.md`. Se descartaron dos candidatas por ruido o redundancia: «tu concepto erizo cae en tu zona de genio» (69 % al azar, casi tautológica) y «brillas en X, pero no te enciende» (76 %, repetía `t.talento-oculto`).

## Progresión: XP, niveles y logros

La progresión premia explorar y reflexionar, nunca la velocidad.

- **XP:** 10 por respuesta, 5 por cada matiz, 30 por nodo encendido, 150 por rama completa y 20 por cada pequeño paso cumplido.
- **Niveles:** Errante (0) → Buscador (300) → Navegante (900) → Guardián de la Estrella (2000).
- **Logros:** Primera luz, Puente entre mundos, Erudito (abrir una fuente del Grimorio), Cronista (10 matices), Rama encendida, Cartógrafo (primera coincidencia en la vista cenital), Bitácora (primera instantánea), Primer paso y Kaizen (1 y 7 pequeños pasos cumplidos) y Constelación (todas las ramas abiertas completas). Se definen con métricas en `content/progression.yaml`.

## Experiencia de usuario: pantallas y flujo

Un jugador nuevo debe estar respondiendo su primera pregunta en menos de 30 segundos.

**Primera visita**

1. Portada: la estrella, la premisa, «esto es un espejo, no un test», «tus respuestas no salen de tu navegador». Un solo botón.
2. «¿Qué te trae aquí?»: un rumbo por constelación con su invitación (`invite` en `groups.yaml`: «Quiero saber hacia dónde ir», «Quiero ver cómo estoy», «Quiero saber en qué brillo», «Tengo que decidir algo», «Busco sentido») o «Un poco de todo». Después, el estilo de juego (Explorador, Equilibrado, Cronista). El idioma es siempre español; debajo del botón de la portada hay un enlace discreto «Read in English».
3. Primera pregunta directamente en modo Viaje. Al encender el primer nodo aparecen la recompensa y el logro «Primera luz».

| Pantalla | Ruta | Qué muestra |
| --- | --- | --- |
| Árbol | `#/` | Mapa del mundo con el búho, botón «Continuar el viaje» con su destino (D86), resumen del viaje y cuaderno de ruta con las regiones plegables (lista accesible de ramas) |
| Viaje | `#/viaje` | Preguntas del nodo propuesto y, al terminar, la recompensa. En el móvil, mientras hay pregunta, la barra de responder (Continuar con el contador de elegidas, Matizar, Saltar) ocupa el sitio de las pestañas (D84) |
| Rama | `#/rama/<id>` | Progreso, lectura, ideas y nodos; las respuestas de un nodo encendido van plegadas («Ver tus respuestas», D83), con «Cambiar» en cada una |
| Especialización | `#/rama/<id>/subir` | Preguntas de la rama, nodo a nodo |
| Cambiar respuesta | `#/pregunta/<id>` | Una pregunta con su respuesta actual |
| Grimorio | `#/grimorio(/<id>)` | Una página por rama: autoría, obra, idea, enlaces |
| Diario | `#/diario` | Ficha del viajero, lo que has escrito (frases propias y los últimos matices, D87), vitrina de logros y álbum de cartas por región |
| Tu evolución | `#/evolucion` | Guardar instantáneas con nombre y comparar el presente con una de ellas: escalas que más se movieron, pequeños pasos cumplidos desde entonces, coincidencias y tensiones que aparecen o se van, lecturas que cambiaron |
| Pequeños pasos | `#/pasos` | Preguntas pequeñas nacidas de tus lecturas, hasta 3 pasos en marcha («Hecho» o «Dejarlo», sin culpa) y bitácora de pasos cumplidos (D26) |
| Tu plan | `#/plan` | Ideas para probar por región, pasos en marcha que salen de ellas, ejercicios guiados y lecturas para profundizar (D67) |
| Ejercicio guiado | `#/ejercicio/<id>` | Pasos numerados con espacio para escribir, guardados en la partida; imprimible (D67) |
| Ajustes | `#/ajustes` | Rumbo, estilo, «El juego se adapta a ti» (qué ha notado y apagarlo, D88), exportar, importar, idioma y borrar todo (con confirmación) |
| Vista cenital | `#/cenital` | Ramas con lectura, coincidencias, tensiones, temas que cruzan ramas (D82), miradas del mundo, una línea por rama, perfil común y últimos matices; tarjeta resumen descargable (PNG) e imprimir o guardar en PDF |

La recompensa de nodo muestra el nodo encendido y su lore, la XP ganada, las ramas que avanzaron (antes → después), el nivel nuevo y los logros desbloqueados. Si el nodo deja terminada una rama (completa y con todos sus nodos encendidos), enseña ahí mismo su lectura: el dibujo hecho con las respuestas, una línea de resumen y el enlace para verla con detalle (D80).

## Diseño visual: indie ilustrado

Un mapa de aventura dibujado con tinta: fondo oscuro, trazo grueso de hueso, un color vivo por región y sombras duras de cómic, en la línea de juegos indie como Hades, Hollow Knight o Slay the Spire. Sin dorados, sin estrellas y sin adornos de tarot (D35).

| Token | Valor | Uso |
| --- | --- | --- |
| `--abismo` | #120D18 | Fondo |
| `--niebla` | #1C1524 | Cartas y paneles |
| `--piedra` | #271D32 | Botones y fichas |
| `--tinta` | #0A070D | Contornos y sombras duras |
| `--pergamino` | #EFE6D8 | Trazo de hueso y texto |
| `--ceniza` | #B9ADC2 | Texto secundario |
| `--estrella` | #3EE6CF | Luz: encendido, progreso, opción elegida |
| `--carmin` | #FF4D6D | Acción principal y nivel |
| `--ambar` | #FFB23F | Experiencia y recompensa |
| `--brasa` | #FF6B57 | Tensiones y lo más bajo |
| `--escarcha` | #8FB8FF | Enlaces y nodos puente |

Cada constelación tiene su color de región (`color` en `groups.yaml`): La Brújula turquesa, El Espejo violeta, El Crisol naranja, La Encrucijada magenta y El Santuario verde.

Y su paisaje (`biome`): La Brújula, bosque; El Espejo, lagos; El Crisol, cristales; La Encrucijada, señales y mojones; El Santuario, flores (D36).

**Tipografía** (OFL, servida localmente): Grenze para títulos, preguntas y lore; Inter para la interfaz, las opciones y los números.

**Piezas.**

- **Fondo** (`ui/Backdrop.svelte`): manchas de color y siluetas de montañas y pinos al pie, con grano.
- **Cartas** (`.panel`): tinta con contorno grueso y sombra dura.
- **Botones**: gordos, con sombra dura que se hunde al pulsar; el principal, carmín.
- **Fichas** (`.chip`): la elegida se vuelve turquesa.
- **HUD**: retrato del búho con el número de nivel, nombre del nivel, barra de experiencia ámbar e iconos propios. En el móvil (hasta 640 px), la navegación es una barra de pestañas al pie, con el mapa como primera pestaña (D79); mientras se responde una pregunta, esa barra es la de responder (D84).
- **Mapa del mundo** (`ui/WorldMap.svelte`, `ui/worldLayout.ts`): se lee de arriba abajo (D41). Arriba, el campamento; el camino baja por las regiones (cada una, una franja con su color, su horizonte y un estandarte a la entrada) y al final sube por la ladera de la montaña hasta la cumbre. Los nodos están en el camino y cada rama es un hito con icono, nombre y porcentaje; en los recodos, ilustraciones de su paisaje, y el búho junto al siguiente nodo.
- **Viñetas de región** (`ui/SceneStrip.svelte`, `ui/scene/`): la pregunta ocurre en un lugar de su región, con el búho de pie y el bocadillo debajo; cada rama abre con su viñeta como portada.
- **Guía** (`ui/Guide.svelte`, `ui/Say.svelte`): un búho de tinta con bufanda carmín que formula las preguntas en un bocadillo de pergamino, saluda en la portada, celebra la recompensa y acompaña los estados vacíos.
- **Recompensa**: estallido de tinta del color de la región, el icono de la rama, el rótulo «Nodo encendido» que entra de golpe, el búho celebrando, la experiencia que sube como contador y las barras que crecen desde donde estaban.
- **Viaje en el mapa**: al volver de jugar, el búho camina por el camino hasta el siguiente nodo, el nodo encendido estalla y, al cambiar de región, aparece el cartel «Llegas a…» (D38).
- **Logros**: blasón de nivel al subir y carta de «Región completada»; las regiones completas llevan una marca en su estandarte.
- **Sonido** (`lib/sound.ts`): efectos sintetizados, apagados por defecto; se encienden en Ajustes.
- **Voz del búho y presentación** (D39–D41): frase de cada región al llegar (`guide` en `groups.yaml`), frase del momento en la recompensa y una presentación del viaje al empezar (`#/prologo`) que va del campamento a la cumbre, región por región, y acaba en tu primer nodo; se puede saltar.
- **Orientación en el mapa** (D40): rótulos «Campamento» y «Cumbre» y botón «Volver al búho» cuando te alejas de él.
- **Pantalla de título** (D42): escena ilustrada con el rótulo, la montaña, el camino entre las cinco regiones, el campamento y el búho.
- **Respuestas** (D42): losetas con sello de número y color de región, medallas para ordenar, líneas de diálogo para los dilemas y medallón con pista de color para el deslizador.
- **Lugares** (`ui/PlaceStrip.svelte`, D42): mirador (Cenital), biblioteca (Grimorio), bitácora (Diario), piedras del arroyo (Pequeños pasos), campamento (Ajustes) y reloj de arena (Tu evolución).
- **Medallas** (`ui/Medal.svelte`, D43): vitrina de logros en el Diario, en color o en silueta, y medalla que entra girando en la recompensa.
- **Iris** (D43): cada pantalla entra con un círculo que se abre.
- **Lecturas** (D44): sobre un tablero con remaches y el color de su región; timón (radar), templo de piedra (pilares), luces que se suman (Venn), anillos, tablero de cuatro casillas y tabla de vidas. En la vista cenital, hallazgos con sello (puente o balanza) y emblema por rama.
- **Edificios de las ramas** (`ui/scene/Landmark.svelte`, D45): molino, fuente, faro, pozo, templo, castillo, cascada, fragua, puerta de tres arcos, brasero, pórtico con balanza y cabaña con huerto, sobre una explanada del color de su región; se encienden con el progreso.
- **Clima** (D46): luciérnagas, lluvia fina, brasas, viento con hojas y pétalos según la región.
- **Niebla** (D49): cubre las regiones sin explorar y se disipa con su avance; el suelo de cada región gana color al avanzar.
- **Día y noche** (D50): la luz del fondo, el astro y el tinte del mapa siguen la hora local (amanecer, día, atardecer, noche).
- **Carga** (D51): el búho camina con su farol mientras llega el contenido.
- **Accesorios del búho** (D47): farol (Buscador), gorro de explorador (Navegante) y capa de viaje (Guardián de la Estrella); se eligen en Ajustes.
- **Cartas de nodo** (`ui/NodeCard.svelte`, D48): se revelan girando al encender un nodo y se coleccionan en el álbum del Diario.
- **Iconos** (`ui/icons.ts`): trazos propios en rejilla de 24 px, uno por rama (`icon` en su YAML), la cumbre y las secciones.

## Arquitectura técnica y coste: 0 €

1. **Contenido en YAML** (`content/`), con todos los textos en `es` y `en`.
2. **Validación y build en Python** (`tools/`, uv, pydantic v2): modelos estrictos, validaciones cruzadas y compilación a `web/public/content.json` con datos precalculados (dimensiones por pregunta, evidencia por nodo y nodos puente).
3. **Motor de referencia en Python** y **motor del navegador en TypeScript**, con fixtures compartidos.
4. **Frontend:** Svelte 5 + TypeScript + Vite (D7).
5. **GitHub Actions:** CI en cada push y PR; despliegue a Pages en cada push a `main`. Si algo falla, no se publica.

**Datos del jugador:** solo `localStorage`, con exportar e importar en JSON. Ningún dato sale del dispositivo.

**Idioma (D16):** la web se escribe en español y casi todos los jugadores la usarán en español. Siempre arranca en español, sin detectar el idioma del navegador. El inglés es una opción secundaria: un enlace discreto en la portada y un selector al final de Ajustes. En el contenido, `es` es obligatorio y `en` opcional; un texto sin traducir se muestra en español.

## Modelo de datos

| Fichero | Contiene |
| --- | --- |
| `content/meta.yaml` | Versión del contenido e idiomas |
| `content/catalogs/*.yaml` | Catálogos: dominios, valores, estilos (y los que vengan) |
| `content/dimensions.yaml` | Dimensiones, tipo y catálogo |
| `content/groups.yaml` | Constelaciones |
| `content/lenses/<id>.yaml` | Una rama: estado, constelación, dimensiones con `need`, umbrales, nodos, lectura, créditos |
| `content/questions/<rama>.yaml` | Preguntas agrupadas por rama de origen |
| `content/rules.yaml` | Coincidencias y tensiones |
| `content/followups.yaml` | Preguntas de profundización: condición, porqué y reflejo (D89) |
| `content/themes.yaml` | Temas que cruzan ramas y sus umbrales (D82) |
| `content/progression.yaml` | XP, niveles y logros |
| `content/ui.yaml` | Textos de interfaz |

**Regla (ejemplo)**

```yaml
- id: c.dominio-triple
  kind: coincidence
  priority: 90
  requires_lenses: [ikigai]
  when:
    top_shared: { dims: [pasion, talento, necesidad, sustento], min: 3, top: 2, bind: dominio }
  text:
    es: "Tres caminos apuntan a {dominio}."
    en: "Three paths point to {dominio}."
```

**Rama (ejemplo abreviado)**

```yaml
id: erizo
status: sealed            # active | sealed
group: brujula
order: 2
name: { es: Erizo, en: Hedgehog Concept }
byline: { es: Jim Collins, en: Jim Collins }
planned_reading: venn     # en activas: reading: { kind: venn, ... }
dimensions:
  pasion: { need: 4 }
  talento: { need: 4 }
  sustento: { need: 4 }
thresholds: { provisional: 0.6, min_dim: 0.3, complete: 1.0 }
credits:
  authors: [Jim Collins]
  work: { es: Good to Great (cap. 5), en: Good to Great (ch. 5) }
  year: 2001
  summary: { es: …, en: … }
  links:
    - { label: The Hedgehog Concept, url: "https://jimcollins.com/concepts/the-hedgehog-concept.html" }
```

**Validaciones del build** (si alguna falla, no se publica):

- Todo texto tiene `es` y `en`, y los campos desconocidos son un error.
- Todo id es único y toda referencia existe: dimensión, catálogo, elemento, nodo, rama o constelación.
- Los efectos son coherentes con el tipo de dimensión: escalas con valor, afinidades y selecciones con `item`.
- Cada rama activa alcanza su `need` con el banco, tiene lectura y nodos no vacíos; toda pregunta tiene un nodo de una rama activa.
- Toda rama tiene crédito con al menos un enlace.
- Toda regla referencia ramas y escalas existentes.
- Toda clave `t('…')` usada en `web/src` existe en `content/ui.yaml`.
- Los fixtures están al día con el motor y el contenido.

## Estado del jugador y versiones del contenido

Vive en `localStorage` bajo la clave `estrella-polar:v1` (la clave no cambia; la versión va dentro, en `schemaVersion`). El formato actual es el **3**: el 2 añadió `snapshots` y `settings.modifiers` (D18) y el 3 añade `steps`, los pequeños pasos (D26). Las partidas antiguas se migran solas al cargarlas.

```json
{
  "schemaVersion": 3,
  "contentVersion": "2026.12.0",
  "createdAt": "2026-12-01T10:00:00Z",
  "settings": { "lang": "es", "style": "equilibrado" },
  "seed": 48213,
  "answers": {
    "q.rueda.salud": { "value": 6, "at": "2026-12-01T10:03:40Z" }
  },
  "skipped": [],
  "notes": { "q.rueda.salud": "Duermo poco" },
  "sourcesOpened": ["rueda:0"],
  "seenAchievements": ["primera-luz"],
  "snapshots": [
    { "id": "…", "at": "2026-12-01T10:05:00Z", "label": "Antes de cambiar de trabajo", "answers": { "…": "…" } }
  ],
  "steps": [
    { "id": "…", "text": "Caminar diez minutos", "prompt": "p.rueda", "created": "2026-12-01T10:06:00Z", "done": "2026-12-03T19:00:00Z" }
  ]
}
```

- XP, nivel, logros, progreso y resultados se derivan; `seenAchievements` solo evita repetir el aviso de un logro.
- Si el contenido cambia, las respuestas a preguntas u opciones que ya no existen se ignoran sin borrarse, y las preguntas nuevas aparecen como nodos por encender.
- `schemaVersion` permite migrar el formato con funciones probadas; los ficheros corruptos se reparan campo a campo o se rechazan.
- Exportar descarga un `.json`; importar lo valida y pide confirmación; borrar todo pide confirmación explícita.
- Sin analítica, sin cookies y sin llamadas de red con datos del jugador.

## Estructura del repo

```text
proyecto-estrella-polar/
├── CLAUDE.md · README.md · LICENSE · LICENSE-CONTENT.md · NOTICE.md · CONTRIBUTING.md
├── content/            # todo el contenido, YAML es/en
├── tools/              # Python 3.12 + uv: models, validate, compile, engine, fixtures, cli
├── fixtures/           # estado -> resultado esperado (Python y TS)
├── notebooks/          # calibración y simulación
├── web/                # Svelte 5 + TS + Vite
│   └── src/ engine/ state/ i18n/ lib/ screens/ ui/
├── docs/               # definicion.md, decisiones.md, profundizacion.md, calibracion.md, pruebas.md
└── .github/workflows/  # ci.yml, deploy.yml
```

## Calidad: tests, accesibilidad y rendimiento

- **Python:** tests del motor con contenido sintético calculado a mano, tests de propiedades (el progreso nunca baja ni supera el 100 % y el resultado es determinista) y tests de validación. Uno de ellos recorre el viaje entero y exige que cada rama esté completa al encender su último nodo (D78).
- **TypeScript:** paridad con los fixtures de Python, mulberry32, estado (importar ficheros corruptos) y disposición del árbol con 28 ramas.
- **Simulación** (`uv run estrella simulate`, informe en `docs/calibracion.md`): jugadores aleatorios para detectar ramas que no se completan, reglas o ideas que no saltan y dominios que siempre ganan.
- **Accesibilidad:** objetivo WCAG 2.1 AA, con teclado completo, alternativa en lista al árbol SVG y `prefers-reduced-motion`.
- **Accesibilidad automatizada (D20):** `web/e2e/a11y.py` pasa axe-core (WCAG 2.1 A/AA y buenas prácticas) en 71 pantallas y estados, y comprueba que ningún texto se sale por un lado a 320 px (D72); el CI falla con cualquier violación.
- **Sin conexión (D19):** `web/e2e/offline.py` carga la web, corta la red y juega la primera pregunta.
- **Rendimiento:** en la v0.1, unos 37 KB de JS comprimido (el objetivo es menos de 200 KB), fuentes WOFF2 locales y funcionamiento sin conexión una vez cargada.

## Principios y riesgos

| Riesgo | Cómo lo abordamos |
| --- | --- |
| Parecer un diagnóstico psicológico | Un espejo, no un test, avisado en la portada, en el pie y en cada lectura |
| Cuestionarios validados con condiciones de uso | Preguntas propias, con el crédito en el Grimorio |
| Alcance de 28 marcos | Arquitectura por datos y tipos de lectura reutilizables (D1); se abren por versiones |
| Privacidad | Nada sale del navegador |
| Atribuciones erróneas | Verificar cada fuente antes de abrir una rama; el CI exige crédito |
| Problemas de licencia futuros | Licencias permisivas e irrevocables y solo material propio o OFL (D8) |

## Roadmap por versiones

1. **v0.1 — Esqueleto (hecha):** repo, CI, pipeline YAML → JSON, motores Python y TS con fixtures, la Rueda jugable de punta a punta, las 5 ramas restantes selladas con su Grimorio, XP, niveles, logros, diario, ajustes y despliegue en Pages.
2. **v0.2 — Las 6 ramas (hecha, contenido en revisión):** banco de 54 preguntas en 15 nodos con puentes, lecturas `pillars`, `venn` y `sentence` en ambos motores, visuales propios (templo, círculos, anillos, triángulo) y `estrella simulate` con su informe en `docs/calibracion.md`. Pendiente para llegar a 60–80 preguntas: más variedad en PERMA y SDT y equilibrar la exposición de dominios.
3. **v0.3 — Vista cenital (hecha, reglas en revisión):** pantalla `#/cenital`, lenguaje de reglas con dominios, lecturas y estados (D15), 14 reglas calibradas con la simulación, top con empates sin sesgo alfabético (D14), versión imprimible y logro Cartógrafo.
4. **v0.4 — Juego y estética (hecha, miradas en revisión):** miradas del mundo Lagom, Oubaitori y Wabi-sabi sobre la vista cenital (D17), frase del Círculo Dorado editable y guardada en el diario, radios de la Rueda arrastrables, chispas al encender un nodo y español primero (D16). Quedan para más adelante el sonido opcional y más miradas.
5. **v1.0 — Lanzamiento (en curso):**
   - Hecho: accesibilidad AA verificada y automatizada en el CI (D20); funcionamiento sin conexión e instalable como app (D19); «Tu evolución» con instantáneas (D18); tarjeta resumen (D22); Flow y Las cuatro zonas con la lectura `quadrant` (D21); Tres vidas posibles con la lectura `scoreboard` y el árbol plegado en constelaciones (D24–D25); los pequeños pasos de Kaizen (D26); las tres vías del sentido de Frankl (D27); el rumbo al empezar con ramas secuenciales (D28); la dicotomía del control de Epicteto (D29); tensiones del Ikigai menos ruidosas y pasos en «Tu evolución» (D30); la mirada Ubuntu y la guía de pruebas, `docs/pruebas.md` (D31); nombres propios donde el original es una marca (D32), y la vida buena de Aristóteles (D33).
   - Hecho también: ideas para tu vida, ejercicios guiados y «Tu plan» en las 12 ramas (D67, contenido en borrador).
   - Falta: pruebas con personas reales (guía en `docs/pruebas.md`) y revisión de textos y créditos en español, incluidas las ideas y los ejercicios.

**Después: hasta 28 marcos**, agrupados en constelaciones. Las atribuciones de esta lista se escribieron sin consultar fuentes y se verificarán al abrir cada rama.

| Constelación (provisional) | Marcos | Origen habitual (por verificar) |
| --- | --- | --- |
| Medir de verdad (El Crisol) | ~~Flow~~ y ~~Zona de Genio~~: hechas | Mihaly Csikszentmihalyi (1990); Gay Hendricks (2009), verificados |
| Cerrar el bucle (La Encrucijada) | ~~Odyssey Plans~~ y ~~Kaizen~~ (como pequeños pasos, no como rama): hechos; Plan de vida | Bill Burnett y Dave Evans (2016) y Robert Maurer (2004), verificados |
| Propósito y valores (El Santuario) | Misión personal, ~~Logoterapia~~ (hecha como «Las tres vías del sentido»), ~~Estoicismo~~ (hecho como «La dicotomía del control»), ~~Eudaimonía~~ (hecha como «La vida buena»), Dharma, Eudaimonía, Raison d'être, Vocación, Shokunin | Stephen Covey; Viktor Frankl; estoicos; tradición india; Aristóteles; tradición francesa; varias; tradición artesana japonesa |
| Modificadores culturales | ~~Lagom~~, ~~Oubaitori~~, ~~Wabi-sabi~~, ~~Ubuntu~~ (hechas), Sisu, Hygge, Sumak kawsay, Pura vida | Tradiciones sueca, japonesa, finlandesa, del sur de África, danesa, andina y costarricense |

Los modificadores culturales no son ramas con preguntas: actúan sobre la vista cenital. Por ejemplo, Oubaitori prohíbe comparar al jugador con otros y Lagom penaliza las lecturas desequilibradas.

## Próximos pasos y decisiones pendientes

- [x] Conectar el repo, montar la v0.1 y el despliegue en Pages
- [x] Frontend (Svelte), licencias (MIT + CC BY 4.0), nombre en inglés de la Rueda, `estilo`, orden de valores, Rueda/PERMA (D2–D10)
- [x] Activar GitHub Pages con «GitHub Actions» como fuente (la web está publicada)
- [x] Banco v0.2 de las 6 ramas, lecturas y simulación (D11–D13)
- [x] Vista cenital y reglas v0.3 (D14–D15)
- [x] Miradas del mundo, frase editable, Rueda arrastrable y español primero (D16–D17)
- [x] Accesibilidad AA en el CI, modo sin conexión e instalable, «Tu evolución» (D18–D20)
- [x] Flow, Zona de Genio y lectura `quadrant`; tarjeta resumen; fixtures de reglas automáticos (D21–D23)
- [x] Planes Odisea con la lectura `scoreboard`; árbol plegado con fila de constelaciones (D24–D25)
- [x] Pequeños pasos (Kaizen) y estado en formato 3 (D26)
- [x] Las tres vías del sentido (Frankl), primera rama de El Santuario (D27)
- [x] Rumbo al empezar («¿Qué te trae aquí?») y ramas secuenciales (D28)
- [x] La dicotomía del control (Epicteto) con catálogo propio de asuntos (D29)
- [x] Tensiones menos ruidosas (`also_in`) y pasos cumplidos en «Tu evolución» (D30)
- [x] Guía de pruebas con personas (`docs/pruebas.md`) y mirada Ubuntu (D31)
- [x] Revisión de marcas: nombres propios para las ramas cuyo nombre original es una marca (D32)
- [x] La vida buena (Aristóteles), tercera rama de El Santuario (D33)
- [x] Ideas para tu vida, ejercicios guiados y «Tu plan» (D67)
- [ ] Revisar las ideas y los ejercicios (borrador) y verificar lecturas para profundizar más allá de los créditos
- [ ] Pruebas con 5–10 personas reales y ajuste de textos según lo que digan
- [ ] Revisar el banco de preguntas, los textos de las lecturas y las reglas (borrador)
- [ ] Equilibrar la exposición de dominios según `docs/calibracion.md`
- [ ] Cerrar los catálogos: 16 dominios, 20 valores y 12 estilos
- [ ] Cerrar los nombres de niveles y la lista de logros
- [ ] Verificar las atribuciones de los marcos posteriores al MVP antes de abrirlos

## Glosario

| Término | Significado |
| --- | --- |
| Estrella polar | La meta compartida; en pantalla, el indicador de progreso total |
| Constelación | Grupo de ramas en el árbol (`group`) |
| Rama | Una herramienta o marco; en código, *lens* |
| Rama sellada | Rama con crédito pero aún sin preguntas |
| Nodo | Bloque de 3 a 5 preguntas dentro de una rama |
| Nodo puente | Nodo cuyas preguntas suman en dos o más ramas |
| Dimensión | Variable del perfil común: escala, afinidad o selección |
| Catálogo | Lista de elementos (dominios, valores, estilos) para afinidades y selecciones |
| Evidencia / `need` | Lo que aporta una pregunta / lo que necesita una rama por dimensión |
| Tipo de lectura | Cálculo y visual reutilizable: radar, pillars, venn, sentence |
| Viaje / Especialización | El juego elige / el jugador sube una rama |
| Vista cenital | Resumen comparado con coincidencias y tensiones |
| Grimorio | Créditos y «Para profundizar» |
| Matizar | Texto opcional por pregunta; va al diario y no puntúa |
| Telos | Documento anterior con 28 marcos y el modelo de perfil común |

## Fuentes

Consultadas el 1 de diciembre de 2026 para el Grimorio y los derechos:

- [Ikigai Misunderstood — Ikigai Tribe](https://ikigaitribe.com/ikigai/ikigai-misunderstood/)
- [Ikigai FAQ and Facts — Ikigai Tribe](https://ikigaitribe.com/ikigai-faq/)
- [Ikigai Meaning — The Meaning Movement](https://themeaningmovement.com/ikigai-meaning/)
- [The Truth about the Ikigai Diagram — Sloww](https://www.sloww.co/ikigai/)
- [The Hedgehog Concept — Jim Collins](https://jimcollins.com/concepts/the-hedgehog-concept.html)
- [La rueda de la vida — PositivePsychology.com](https://www.positivepsychology.com/es/wheel-of-life-coaching/)
- [The Wheel of Life — Mindtools](https://www.mindtools.com/ak6jd6w/thewheeloflife/)
- [PERMA Theory of Well-Being — Penn](https://ppc.sas.upenn.edu/node/708)
- [The PERMA-Profiler — International Journal of Wellbeing](https://internationaljournalofwellbeing.org/index.php/ijow/article/view/526)
- [Ryan y Deci (2000) — PubMed](https://pubmed.ncbi.nlm.nih.gov/11392867/)
- [Self-determination theory — APA](https://apa.org/research-practice/conduct-research/self-determination-theory)
- [How great leaders inspire action — TED](https://www.ted.com/talks/simon_sinek_how_great_leaders_inspire_action)
