# Pruebas con personas (v1.0)

Guía para probar Estrella Polar con 5–10 personas antes de dar la v1.0 por cerrada. El juego no tiene analítica ni backend, así que todo lo que se aprende sale de mirar y preguntar.

## Qué queremos saber

1. **¿Se entiende?** La premisa, el árbol, qué es una rama y un nodo, y qué significa cada lectura.
2. **¿Sirve?** Si al terminar una rama, la vista cenital o los pequeños pasos le dicen algo útil a la persona sobre su vida o sobre una decisión.
3. **¿Suena bien?** Si las preguntas y los textos suenan a espejo y no a diagnóstico, y si alguna resulta incómoda, confusa o repetida.
4. **¿Engancha?** Si dan ganas de volver: XP, logros, la estrella y el rumbo.
5. **¿Las preguntas a su medida se sienten como interés o como insistencia?** Si se entiende por qué llegan, si lo que el juego devuelve se siente propio y si son demasiadas (base y límites en `docs/profundizacion.md`).

## A quién invitar

- Entre 5 y 10 personas adultas, hispanohablantes, con edades, trabajos y momentos vitales distintos. Si se puede, que al menos dos tengan una decisión real entre manos y al menos dos sean poco tecnológicas.
- Nadie que esté pasando por un momento delicado: el juego no está pensado para eso y no hace falta ponerlo a prueba ahí.
- Mejor sesiones individuales. Bastan dos o tres personas por ronda para encontrar la mayoría de los problemas gordos; se corrige y se prueba con las siguientes.

## Antes de la sesión

- Usa la web publicada en un móvil (es donde más se usará) y, si hay tiempo, también en un ordenador.
- Empieza con una partida nueva: en Ajustes, «Borrar todo», o una ventana de incógnito.
- Explica en una frase qué vas a hacer y pide permiso para tomar notas. **No pidas ver sus respuestas.** Si quieren compartir algo, que lo cuenten ellos; si quieren enviarte la partida, pueden exportarla desde Ajustes, pero nunca debe ser una condición.
- Lleva preparada esta frase: «No estoy probándote a ti, estoy probando el juego. Si algo no se entiende, es culpa del juego».

## La sesión (30–40 minutos)

Pide que piensen en voz alta. Intervén lo menos posible: si preguntan «¿y ahora qué hago?», devuelve la pregunta («¿qué harías tú?») y apunta dónde se atascaron.

| Paso | Tarea que les das | Qué observar |
| --- | --- | --- |
| 1 | «Abre esto y empieza como quieras.» | ¿Leen la portada? ¿Qué rumbo eligen y por qué? ¿Entienden los estilos de juego? |
| 2 | «Sigue hasta que el juego te dé una recompensa.» | Tiempo hasta el primer nodo encendido. ¿Entienden los sliders y las opciones? ¿Usan «Matizar» o «Saltar»? |
| 3 | «Vuelve al árbol y cuéntame qué ves.» | ¿Entienden estrella → constelaciones → ramas → nodos? ¿Encuentran cómo abrir otra constelación? |
| 4 | «Entra en una rama que ya tenga lectura y explícame qué te dice.» | ¿Entienden la lectura sin ayuda? ¿Se reconocen en ella? |
| 5 | «Sigue jugando unos minutos más.» | ¿En qué pregunta dudan, se aburren o se incomodan? Apunta el texto exacto. |
| 6 | «Busca una vista que lo junte todo.» | ¿Encuentran la vista cenital? ¿Qué coincidencia o tensión les llama la atención? |
| 7 | «Proponte un pequeño paso.» | ¿Entienden las preguntas pequeñas? ¿El paso que escriben es de verdad pequeño? |
| 8 | (Si tienen una decisión) «Juega Tres vidas posibles.» | ¿Imaginan tres vidas distintas? ¿La tabla les ayuda o les agobia? |
| 9 | (Cuando salga una pregunta con el distintivo «A tu medida») «Cuéntame qué te está preguntando y por qué crees que te lo pregunta.» | ¿Leen de qué respuesta nace y el porqué? ¿La contestan o la saltan? Cuenta cuántas reciben en la sesión. |
| 10 | (Tras ellas, en la recompensa) «Lee “Lo que he entendido”.» | ¿Se reconocen en la frase o les suena a frase hecha? Apunta la frase exacta si no encaja. |
| 11 | (Si llegan a un plan) «Guárdalo como pequeño paso.» | ¿Entienden «si aparece…, entonces…»? ¿Es algo que harían de verdad esta semana? |
| 12 | «Abre Ajustes y mira “El juego se adapta a ti”.» | ¿Lo que ha notado les parece cierto? ¿Les tranquiliza o les incomoda que el juego mire cómo juegan? |

Las preguntas a medida dependen de lo que cada persona responda: no las fuerces. Si a alguien no le sale ninguna en la sesión, apúntalo también.

La nota de cuidado (la que aparece cuando casi todo sale muy bajo) no se prueba con personas: su texto se revisa en frío.

Si la persona se incomoda con algo, para, quita importancia y pasa a otra cosa. Apunta qué fue.

## Preguntas al final (5 minutos)

1. En una frase, ¿para qué crees que sirve esto?
2. ¿Qué te ha dicho el juego que no supieras o que no te hubieras dicho así?
3. ¿Hubo alguna pregunta que no entendiste, que te sobró o que te incomodó?
4. ¿Algo te sonó a test o a que te estaban juzgando?
5. ¿Volverías a abrirlo? ¿Cuándo o para qué?
6. Del 1 al 5, ¿cuánto te ha servido? ¿Qué lo subiría un punto?
7. De las preguntas «a tu medida», ¿alguna sobraba? ¿Habrías querido más, menos o las mismas?
8. Lo que el juego te devolvió con tus palabras, ¿lo sentiste tuyo?

## Cómo apuntarlo

Una fila por hallazgo, no por persona. Así se ve rápido qué se repite.

| # | Pantalla o pregunta (id si se sabe) | Qué pasó | Cuántas personas | Gravedad (bloquea / molesta / detalle) | Idea de cambio |
| --- | --- | --- | --- | --- | --- |
| 1 | `q.odisea.a.recursos` | No entendía «contactos» | 2 de 3 | molesta | «gente que te pueda ayudar» |

Los ids de las preguntas están en `content/questions/*.yaml`; también se ven en la ruta al pulsar «Cambiar» en la página de una rama (`#/pregunta/<id>`).

## De los hallazgos a los cambios

- **Texto confuso o incómodo:** se corrige en el YAML correspondiente (`content/questions/`, `content/lenses/`, `content/rules.yaml`, `content/steps.yaml`, `content/ui.yaml`). Tras tocar preguntas o reglas, `cd tools && uv run estrella simulate --out ../docs/calibracion.md`.
- **Una regla que «no me pega»:** si varias personas no se reconocen en una coincidencia o tensión, endurécela o quítala (ver la guía de calibración en `CLAUDE.md`).
- **Algo que nadie encuentra:** es un problema de interfaz, no de contenido; anótalo como tal.
- **Una lectura que no se entiende:** suele bastar con mejorar sus `labels`, `explanations` o `reflections` en el YAML de la rama.
- **Una pregunta a tu medida que sobra, no se entiende o llega a demasiada gente:** se corrige en `content/followups.yaml` (su texto, su `why`, su umbral o se quita). Después, mira la carga por jugador en la sección 8 de `docs/calibracion.md`.
- **Un reflejo que suena a frase hecha:** tiene que contener algo que solo esa persona respondió; si no, se reescribe.
- Apunta las decisiones nuevas en `docs/decisiones.md`.

## Para dar la v1.0 por cerrada

- [ ] Al menos 5 personas han hecho la sesión completa.
- [ ] Nadie se ha quedado bloqueado en los pasos 1–3.
- [ ] Ninguna pregunta ha incomodado a más de una persona sin haberse cambiado.
- [ ] La mayoría sabe decir para qué sirve el juego (pregunta final 1).
- [ ] Los textos en borrador están revisados (preguntas, lecturas, reglas, miradas, pasos y rumbos).
- [ ] La mayoría siente como propio lo que el juego le devuelve tras las preguntas a su medida (pregunta final 8).
- [ ] Nadie ha recibido más preguntas a su medida de las que quería sin poder dejarlas para después (pregunta final 7).
- [ ] Están cerradas las decisiones y revisiones de `docs/revision.md`.
