# Registro de decisiones

Decisiones tomadas el 1 de diciembre de 2026 al arrancar la v0.1. Cada una dice
qué se decidió, por qué y qué consecuencias tiene. Si una decisión cambia, se
añade una nueva entrada que la sustituye; no se borra la anterior.

---

## D1 · Escalar a 28 marcos sin cambiar la lógica

**Decisión.** El MVP tiene 6 ramas, pero todo está diseñado para 28:

1. **Una rama = un fichero YAML.** Añadir un marco es escribir `content/lenses/<id>.yaml` y sus preguntas. No hace falta tocar código salvo que necesite un tipo de lectura nuevo.
2. **Catálogo cerrado de tipos de lectura.** Las lecturas no se programan por marco, sino por tipo: `radar` (escalas: Rueda, SDT y futuras), `pillars` (PERMA, Logoterapia…), `venn` (afinidades que se cruzan: Ikigai, Erizo, Raison d'être…) y `sentence` (frase plantilla: Círculo Dorado, Misión personal…). Un marco nuevo elige un tipo y lo configura en YAML. Un tipo nuevo es una función en el motor (Python y TS) y un componente de Svelte, y desde ese momento sirve para todos los marcos.
3. **Dimensiones con espacio de nombres** (`area.*`, `perma.*`, `sdt.*`…) para que 28 marcos convivan sin colisiones, y **catálogos genéricos** (`content/catalogs/`: dominios, valores, estilos) que cualquier marco puede reutilizar o ampliar.
4. **Constelaciones.** Las ramas se agrupan en `content/groups.yaml`. El árbol se dibuja con un algoritmo; desde D37 es un mapa del mundo (`web/src/ui/worldLayout.ts`) que se alarga con cada rama. Está probado con 4 × 7 = 28 ramas.
5. **Ramas selladas.** Una rama puede existir con su crédito y sus dimensiones pero sin preguntas (`status: sealed`). Aparece en el árbol y en el Grimorio, y se abre cuando tenga banco. Las 5 ramas del MVP que aún no tienen preguntas están así.
6. **Nodos puente automáticos.** No se marcan a mano: el compilador detecta qué nodos tocan dimensiones de dos o más ramas.
7. **Coste de cálculo lineal.** El compilador precalcula la evidencia de cada nodo. Elegir el siguiente nodo cuesta nodos × ramas (unos 110 × 28 con todo el contenido), que es instantáneo en el navegador.
8. **Modificadores culturales** (Lagom, Oubaitori…): quedan reservados como un tipo de rama distinto que actúa sobre la vista cenital, sin preguntas. Se diseñarán cuando llegue la v0.3.

## D2 · Orden de arranque

**Decisión.** La v0.1 se cierra con la Rueda de la vida de punta a punta (8 preguntas, contenido → motor → web → Pages). El banco de 60–80 preguntas de las otras 5 ramas se diseña en paralelo, como propuesta para revisión.

**Por qué.** La Rueda solo usa sliders, lo que permite validar la tubería completa sin depender del banco grande.

## D3 · «Estilo» como dimensión

**Decisión.** Se define `estilo` como dimensión de **selección** sobre un catálogo nuevo de 12 estilos (`content/catalogs/styles.yaml`: rigor, imaginación, cercanía, calma…). Cada estilo lleva una `phrase` («con rigor») para las frases plantilla.

**Por qué.** El «cómo» de Sinek es una manera de hacer, no un dominio: «Hago X de forma analizar» no se lee bien, y «Hago X con rigor» sí. Además, el catálogo servirá a marcos posteriores como Shokunin, Zona de Genio o Kaizen.

## D4 · Valores ordenados dentro de cada rama, no entre ramas

**Decisión.**

- Las preguntas de formato `rank` guardan el orden y dan pesos decrecientes: para k elegidos, la posición i (desde 0) pesa (k − i) / k.
- El **perfil global** suma los pesos que llegan de todas las preguntas, sin imponer un orden común entre ramas.
- Cada lectura declara su `scope`: `global` (usa todo el perfil, para aprovechar los nodos puente) o `lens` (solo las respuestas de sus propios nodos, para conservar su orden y su coherencia). El Círculo Dorado usará `scope: lens` para su «porqué».

**Por qué.** Es lo que se pidió: dentro de una herramienta el orden importa; entre herramientas, lo que completas en una no tiene por qué ordenar las demás.

## D5 · La Rueda y PERMA no se conectan de forma implícita

**Decisión.** PERMA no consume las `area.*`. Dos ramas solo se conectan de dos maneras explícitas: una **pregunta puente** cuyos efectos tocan dimensiones de ambas (por ejemplo, «¿con cuántas personas podrías hablar de algo importante?» → `sdt.vinculo`, `perma.r`, `area.amistad`) o una **regla** de la vista cenital.

**Por qué.** «Indirectamente» no se puede validar ni explicar al jugador. Una conexión declarada sí.

## D6 · Evidencia por pregunta, no por opción

**Decisión.** Cada pregunta tiene `evidence` (1 por defecto) y suma esa cantidad a cada dimensión que toca, se elijan las opciones que se elijan. `need` se mide, por tanto, en «preguntas respondidas».

**Por qué.** Si contaran las opciones, elegir 3 chips completaría una rama 3 veces más rápido que elegir 1, y el progreso dependería de cómo responde cada persona.

## D7 · Frontend: Svelte 5 + TypeScript + Vite

**Decisión.** Svelte 5 (runes) con TypeScript y Vite.

**Por qué.** Es lo que se ve más profesional en un juego basado en pantallas con mucho estado: transiciones y animaciones integradas, reactividad fina para la XP, el árbol y las recompensas, y un bundle pequeño (unos 37 KB comprimidos en la v0.1). Un motor de juego como Phaser o Pixi rinde peor en accesibilidad y texto, que aquí es el núcleo. TypeScript puro obligaría a reescribir a mano lo que Svelte ya resuelve.

## D8 · Licencias: MIT para el código y CC BY 4.0 para el contenido

**Decisión.** El código va bajo MIT (`LICENSE`), el contenido propio bajo CC BY 4.0 (`LICENSE-CONTENT.md`) y el material de terceros se lista en `NOTICE.md`.

**Por qué.**

- Son licencias permisivas, irrevocables y estándar: cualquiera puede usar, adaptar y redistribuir, también con fines comerciales, solo citando. No hay que quitar nada ni relicenciar en el futuro.
- Se evitan cláusulas que luego atan, como ShareAlike o NoCommercial.
- **El riesgo legal real no está en la licencia, sino en lo que se incluye.** Por eso las preguntas, los diagramas y los textos son propios, solo se citan y enlazan las obras originales, no se usan portadas ni fotos, y las fuentes son OFL (su licencia se publica en `/licenses/`).
- Como titular de los derechos, Alberto puede publicar versiones futuras bajo otra licencia si lo necesita. Lo ya publicado sigue siendo MIT o CC BY.
- `CONTRIBUTING.md` fija que las contribuciones entran bajo las mismas licencias.

Esto no es asesoramiento legal; si el proyecto se monetiza, conviene revisarlo con un profesional.

## D9 · Nombre en inglés de la Rueda de la vida

**Decisión.** «Life Balance Wheel», con crédito a Paul J. Meyer y aviso de que «Wheel of Life» figura como marca de Meyer Resource Group.

**Por qué.** Es la opción sin riesgo de marca y se entiende igual.

## D10 · Efectos sobre catálogos con `item`

**Decisión.** Los efectos sobre afinidades y selecciones usan `item` (antes `domain`): `{dim: talento, item: ensenar}`.

**Por qué.** El mismo campo sirve para dominios, valores, estilos y cualquier catálogo futuro.

---

## D11 · El orden de los valores pesa el doble en el Círculo Dorado

**Decisión.** Las opciones de `q.valores.top` (ordenar) pesan 2, y el «qué» de la frase toma un solo elemento.

**Por qué.** En la simulación, el valor que el jugador colocaba primero podía quedar fuera de la frase por un empate resuelto alfabéticamente con valores de otras preguntas. Con peso 2, el orden elegido manda. Con un solo «qué», la frase se sigue leyendo bien aunque los nombres de dominio lleven «y».

## D12 · Lecturas `venn`: centro, intersecciones, «casi» y mejor elemento

**Decisión.** Un mismo cálculo sirve para el Ikigai y el Erizo:

- top N por círculo;
- **centro:** elementos en el top de todos los círculos;
- **intersecciones** con nombre;
- **casi:** elementos a los que les falta un círculo;
- **mejor elemento:** el de mayor afinidad mínima entre círculos (el «concepto erizo»);
- **círculo más vacío.**

Las etiquetas del YAML deciden qué muestra cada rama: el Ikigai, centro e intersecciones; el Erizo, mejor elemento.

**Por qué.** Es el mismo cálculo con dos lecturas, y servirá igual para Zona de Genio, Raison d'être o Vocación.

## D13 · Calibración con jugadores simulados

**Decisión.** `uv run estrella simulate` hace jugar en modo Viaje a jugadores que responden al azar (de forma reproducible) y escribe `docs/calibracion.md`. El informe recoge el ritmo hasta cada hito, la exposición de cada elemento del catálogo, la distribución de las lecturas y la frecuencia de las reglas.

**Por qué.** Como responden al azar, cualquier sesgo viene de la estructura del banco y no de las personas. La primera pasada encontró dominios sin ninguna opción en `necesidad`, `talento` y `sustento`, y ya se han cubierto.

---

## D14 · Tops con empates, sin sesgo alfabético

**Decisión.** Los «top N» de afinidades (círculos de las lecturas `venn` y condiciones de reglas) incluyen todos los elementos empatados con el N-ésimo. Si así el top supera 2N, el empate no dice nada (perfil plano) y solo se queda lo que está claramente por encima. La función es `top_with_ties` en ambos motores. El «mejor elemento» del Erizo desempata por presencia total en los círculos.

**Por qué.** La simulación mostró que, al cortar los empates por orden alfabético, «analizar», «ciencia», «comunicar» y «construir» aparecían en los tops mucho más que el resto sin que ningún jugador los prefiriera. Incluir los empates lo arregla. Descartar los perfiles planos evita que «Tres caminos apuntan a…» salte con respuestas sin dirección (pasó del 89 % al 14 % con jugadores al azar).

## D15 · Lenguaje de reglas con dominios, lecturas y estados

**Decisión.** Además de `score`, las reglas aceptan `top_shared`, `top_missing`, `status` y `agree` (comparar campos de dos lecturas, por ejemplo `erizo.best` con `ikigai.center`). Las condiciones pueden ligar variables que se usan en el texto. El motor devuelve `{id, vars}` por regla y la interfaz pone los nombres en el idioma del jugador. Las reglas se evalúan después de las lecturas.

**Por qué.** Las coincidencias más valiosas («Tres caminos apuntan a enseñar») hablan de *qué*, no de *cuánto*. El lenguaje sigue siendo declarativo y se valida en el build: afinidades existentes, campos válidos por tipo de lectura y variables ligadas. Así se cumple «sin LLM» y escala a 28 marcos, porque un marco nuevo solo añade reglas en YAML.

---

## D16 · Español primero

**Decisión.** La web siempre arranca en español, sin detectar el idioma del navegador. El inglés es una opción secundaria: un enlace discreto en la portada y un selector al final de Ajustes, con un aviso de que puede tener partes sin traducir. En el contenido, `es` es obligatorio y `en` opcional: si falta, se muestra el español y el build solo da un aviso agregado. Se elimina del roadmap la revisión del inglés.

**Por qué.** Casi el 100 % de quienes la usen lo harán en español. Exigir el inglés en cada texto frenaría el crecimiento hacia 28 marcos sin beneficio real. Se mantiene la posibilidad para quien la quiera.

**Sustituye** a lo dicho en la definición original («cada pregunta existe en `es` y `en` desde el primer commit» y «idioma detectado del navegador»).

## D17 · Miradas del mundo (modificadores culturales)

**Decisión.** Las tradiciones culturales (Lagom, Oubaitori, Wabi-sabi…) se implementan como **miradas**: un YAML en `content/modifiers/` con crédito verificado y **reflexiones** escritas con el lenguaje de reglas. Pueden no tener condición (`when` opcional) ni ramas requeridas. El motor calcula siempre las reflexiones que se cumplen (paridad Python/TS). El jugador activa las miradas que quiera en la vista cenital y se guardan en `settings.modifiers`, sin cambiar ningún cálculo. Se añaden las condiciones `spread` (distancia entre escalas) y `has` (tomar un elemento de una lectura).

**Por qué.** Estas tradiciones no son cuestionarios, sino formas de mirar. Como reflexiones opcionales no imponen una lectura y no fuerzan a nadie a verlas, y añadir una nueva es solo YAML, lo que sirve para el plan de 28. Las atribuciones se verificaron con fuentes (Visit Sweden y Wikipedia para Lagom; Soka Gakkai y Wikipedia para Oubaitori, con aviso de que la autoría del Ongi Kuden es discutida; Merriam-Webster y Wikipedia para Wabi-sabi).

---

## D18 · «Tu evolución» y estado en formato 2

**Decisión.** El jugador puede guardar instantáneas con nombre (una copia de sus respuestas, como mucho 24) y comparar el presente con cualquiera de ellas. La comparación pasa las respuestas de la instantánea por el mismo motor y muestra:

- las escalas que más se han movido (medio punto o más);
- las coincidencias y tensiones que aparecen o se van;
- las lecturas que cambiaron.

Para guardarlas, el estado pasa al formato 2 (`snapshots`), con migración automática desde el 1 y tests. Hay un logro nuevo, Bitácora.

**Por qué.** El objetivo final es ayudar a tomar decisiones y ver la propia vida. Un retrato fijo sirve una vez; ver cómo cambia antes y después de una decisión es lo que hace que la herramienta vuelva a ser útil. Todo se queda en el navegador y viaja con la exportación, así que se mantienen el coste 0 € y la privacidad.

## D19 · Funciona sin conexión e instalable

**Decisión.** Hay un manifiesto de app, iconos propios (SVG y PNG generados a partir de él) y un service worker escrito a mano (`web/sw-plugin.ts`) que se genera en cada build con la lista exacta de ficheros:

- el HTML y `content.json` piden primero la red y, si no hay, usan la copia guardada;
- el resto de ficheros, que llevan un hash en el nombre, usan primero la copia guardada;
- cada build usa una caché versionada que borra las anteriores;
- la búsqueda en caché ignora la cabecera `Vary`, porque GitHub Pages la envía y sin esto las peticiones con `Origin` no encontraban su copia.

**Por qué.** Es un juego para el móvil: instalarlo y jugar en el metro sin cobertura es parte de la experiencia. Además, cuesta 0 € y no necesita dependencias.

## D20 · Accesibilidad automatizada en el CI

**Decisión.** `web/e2e/a11y.py` recorre 22 pantallas y estados con partidas de los fixtures y pasa axe-core (WCAG 2.1 A/AA y buenas prácticas). El CI y el despliegue fallan con cualquier violación. La primera pasada corrigió:

- contenido fuera de las regiones de la página;
- un SVG del árbol marcado como imagen que contenía enlaces;
- el nombre accesible de las ramas, que no coincidía con el texto visible;
- la falta de título h1 en el árbol;
- un ARIA inválido en el progreso de las preguntas.

**Por qué.** La accesibilidad AA es un requisito de la v1.0, y solo se mantiene si se comprueba en cada cambio.

---

## D21 · Flow, Zona de Genio y la lectura `quadrant`

**Decisión.** Abrimos las dos primeras ramas posteriores al MVP en una constelación nueva, El Crisol:

- **Flow** (Csikszentmihalyi, 1990): reutiliza el tipo `radar` con cinco condiciones del flujo y tiene puentes con PERMA y la SDT.
- **Zona de Genio** (Hendricks, 2009): necesita un tipo nuevo, `quadrant`, que coloca cada elemento de un catálogo en un plano de dos afinidades y lo reparte en cuatro zonas configurables. Comparte `talento` y `pasion` con Ikigai y Erizo y añade tres preguntas propias.

En el plano, los dominios que caen en el mismo punto se agrupan en una marca con su número, y los nombres se leen en las tarjetas de cada zona. Así se evita que las etiquetas se pisen, porque las afinidades toman pocos valores distintos.

**Por qué.** Demuestra la promesa de escalado (D1): un marco que encaja en un tipo existente (Flow) solo es YAML, y un tipo nuevo (`quadrant`) se escribe una vez y sirve para cualquier matriz 2×2 futura. Las atribuciones se verificaron antes de escribir los créditos, y el de la Zona de Genio aclara que el plano talento × pasión es nuestra forma de dibujar las zonas.

**Calibración.** Se descartaron dos reglas candidatas por ruido o redundancia. «Tres caminos apuntan a…» pasa a exigir el top 1, porque con más preguntas de pasión y talento había subido al 23 % con jugadores al azar.

## D22 · Tarjeta resumen descargable

**Decisión.** «Crear mi tarjeta» dibuja en Canvas una imagen de 1080×1350 con la estrella, el nivel, hasta tres coincidencias y hasta cuatro lecturas con contenido (la frase propia del Círculo, si existe). Se comparte con el menú del sistema cuando el navegador lo permite y, si no, se descarga.

**Por qué.** Compartir es la forma natural de que el juego llegue a más gente sin publicidad ni backend. Se genera en el navegador, así que no hay coste ni datos que salgan sin que el jugador lo decida, y así se dice junto al botón.

## D23 · Fixtures de reglas que se eligen solos

**Decisión.** Además de los escenarios fijos, `estrella fixtures` busca entre 300 partidas aleatorias y elige, de forma voraz, hasta cuatro que cubran el máximo de reglas y reflexiones distintas (`rules-cover-1…4`).

**Por qué.** Las semillas elegidas a mano dejaban de cubrir condiciones en cuanto cambiaba el contenido. Ahora la paridad Python/TS cubre todos los tipos de condición (21 de las 24 reglas y reflexiones; las tres restantes solo usan puntuaciones) sin mantenimiento manual.

## D24 · Planes Odisea y la lectura `scoreboard`

**Decisión.** Abrimos la constelación La Encrucijada («cerrar el bucle») con los Planes Odisea de Burnett y Evans (*Designing Your Life*, 2016). Necesitan un tipo de lectura nuevo, `scoreboard`: una tabla de opciones × criterios en la que cada celda es una escala cuyo id sale de un patrón (`odisea.{option}.{criterion}`). El motor devuelve la tabla, la media de cada opción, el orden (empates por el orden declarado) y quién lidera cada criterio (con empates).

- Cada vida puede llevar un título propio, guardado como nota `titulo:<rama>.<opción>`. No cambia el estado (sigue siendo formato 2), no da XP y el motor lo ignora.
- La interfaz es una tabla HTML de verdad, no un SVG, porque son datos tabulares y así se leen bien con lector de pantalla.
- El texto final insiste en que no es una votación y recuerda los siguientes pasos del método (contarlas, hablar con quien ya vive algo parecido, probar en pequeño).

**Por qué.** Es la primera rama que ayuda a decidir y no solo a mirarse, que es el objetivo práctico del juego. El tipo `scoreboard` sirve después para el Plan de vida o para comparar cualquier conjunto de opciones con los mismos criterios. Las preguntas y el diseño son propios; las hojas originales son de Burnett, Evans y Stanford, y así lo dice el Grimorio.

**Calibración.** En modo viaje la rama llega tarde (mediana en el nodo 18–21 de 27), lo cual encaja: primero te miras y luego decides. No añade reglas por ahora.

## D25 · Árbol plegado: fila de constelaciones

**Decisión.** Al pasar de 8 ramas, el árbol pliega las constelaciones. El primer diseño las metía en la misma fila que las ramas abiertas y, con 9 ramas, los nombres se pisaban. Ahora las constelaciones forman su propia fila a todo lo ancho, cada una con su inicial sin artículo (o un `glyph` propio en `groups.yaml`, como la X de La Encrucijada), y los nombres alternan de altura. La constelación abierta despliega sus ramas debajo, también a todo lo ancho, y al entrar se abre la que contiene el siguiente nodo.

**Por qué.** Con 28 ramas en 4–7 constelaciones, cada constelación tiene al menos W/7 de ancho y las ramas abiertas al menos 35 unidades de separación (lo comprueban los tests de `treeLayout`). La inicial queda fuera del enlace para que el nombre accesible coincida con el texto visible.

## D26 · Pequeños pasos (Kaizen) y estado en formato 3

**Decisión.** Kaizen no entra como rama con preguntas, sino como la mecánica que cierra el bucle: **Pequeños pasos** (`#/pasos`), con el crédito a Robert Maurer (*One Small Step Can Change Your Life: The Kaizen Way*, 2004) en el Grimorio.

- `content/steps.yaml` declara preguntas pequeñas que nacen de las lecturas, con la misma referencia «rama.campo» que las reglas (`rueda.lowest`, `odisea.best`, `genio.quadrant.cultivar`…). Aparecen cuando esa rama es provisional o completa, y `{x}` es el primer elemento de ese campo. El motor las calcula (`derived.prompts`) en Python y en TS, con paridad por fixtures.
- El paso lo escribe el jugador. Hay como mucho 3 en marcha; «Hecho» lo pasa a la bitácora y «Dejarlo» lo quita sin rastro, porque dejar un paso no es fallar.
- El estado pasa al formato 3 con `steps` (migración 2 → 3 y tests). Cada paso cumplido da 20 XP; hay logros Primer paso (1) y Kaizen (7).
- La lectura `scoreboard` expone `best` y `leaders.<criterio>` a reglas y pasos; una opción se nombra con su título propio si lo tiene.

**Por qué.** El objetivo práctico del juego es ayudar a decidir y a cambiar algo, y hasta ahora terminaba en la reflexión. Un paso diminuto, escrito por la persona, es la forma menos intrusiva de dar ese salto: no prescribe nada (lenguaje de espejo) y no necesita backend. Las preguntas son propias; la idea de preguntas pequeñas y pasos diminutos es de Maurer.

## D27 · Las tres vías del sentido (Frankl) y nombres que no se salen del árbol

**Decisión.** Abrimos El Santuario con las tres vías del sentido de Viktor E. Frankl (*El hombre en busca de sentido*, 1946): crear o hacer, vivir o encontrarse, y la actitud ante lo que no se puede cambiar. Reutiliza la lectura `pillars`, así que es solo YAML: 9 preguntas propias en tres nodos, dos puentes ligeros con PERMA y una pregunta pequeña nueva para los pasos (`sentido.weakest`).

Al haber cinco constelaciones, el nombre de la última se salía del lienzo en el móvil. Ahora cada nombre se centra sobre su astro, pero se desplaza lo justo para quedar dentro (`labelX`, con test).

**Por qué.** Es el marco de «propósito y valores» con la atribución más clara y encaja en un tipo existente, lo que confirma D1: la décima rama no ha necesitado tocar el motor. Frankl fundó la logoterapia, una psicoterapia; para respetar la regla de no tocar salud mental, el Grimorio lo aclara y las preguntas no hablan de sufrimiento, sino de la actitud ante lo que no depende de ti. Frankl también aclaró que la tercera vía cuenta cuando las otras no están a mano, y el crédito lo recoge.

**Calibración.** La rama llega hacia la mitad-final del viaje (mediana en el nodo 20–23). Las reglas no cambian de forma notable; siguen pendientes de revisión `t.pasion-sin-sustento` (35 %) y `t.talento-oculto` (32 %), que ya estaban por encima del 20 % con jugadores al azar.

## D28 · Rumbo al empezar y ramas secuenciales

**Decisión.** Al crear la partida, el juego pregunta «¿Qué te trae aquí?» y ofrece una invitación por constelación (`invite` en `groups.yaml`) o «Un poco de todo». La elección se guarda en `settings.focus` y el modo Viaje solo propone nodos de esa constelación mientras le quede alguno pendiente; luego sigue con el resto como siempre. Se cambia en Ajustes y el árbol lo muestra («Rumbo: La Encrucijada · cambiar»).

Además, una rama puede declararse `sequential: true` y entonces el viaje solo ofrece su primer nodo pendiente. Los Planes Odisea lo usan: antes el desempate podía proponer la Vida B antes que la A.

**Estado.** `focus` es un ajuste opcional que las versiones anteriores ignoran, así que **no** se sube `schemaVersion`: subirlo haría que una versión antigua de la web, aún en caché, rechazara la partida como «de un formato más nuevo». La regla queda así: un campo nuevo *opcional* que lo antiguo puede ignorar no cambia el formato; un cambio de forma sí.

**Por qué.** Con 10 ramas y 87 preguntas, quien llega con una necesidad concreta («tengo que decidir algo») no debería esperar a la pregunta 60 para verla. El rumbo no cambia ningún cálculo de lecturas ni reglas, solo el orden del viaje, y lo cubren dos fixtures (`with-focus`, `with-unknown-focus`) y un test en Python.

## D29 · La dicotomía del control (Epicteto) y un catálogo nuevo

**Decisión.** Segunda rama de El Santuario: la dicotomía del control del *Enquiridión*. Reutiliza la lectura `quadrant`, pero sobre un catálogo nuevo, `inquietudes` (12 asuntos: tu salud, el dinero, el trabajo, la familia, la pareja, las amistades, lo que piensan los demás, el futuro, los errores del pasado, la falta de tiempo, las noticias y el mundo, estar a la altura). Dos nodos de tres preguntas de chips: lo que te pesa y lo que está en tu mano. El campo de acción (te pesa y algo depende de ti) alimenta una pregunta pequeña nueva.

**Por qué.** Es la herramienta práctica más directa para decidir dónde poner el esfuerzo, y demuestra que un tipo de lectura sirve a catálogos distintos sin tocar el motor. Para Epicteto solo dependen de nosotros nuestros juicios, impulsos, deseos y rechazos; nuestra pregunta («¿qué parte de este asunto está en tu mano: lo que haces o cómo lo miras?») es una lectura moderna y más amplia, y el crédito lo aclara. Los asuntos no incluyen diagnósticos ni cifras.

**Calibración.** Con un solo nodo de cuatro preguntas, la rama se completaba de golpe y el viaje la proponía la primera para todo el mundo (mediana: nodo 1). Con dos nodos de tres preguntas llega hacia el nodo 13, como el resto. Las reglas no cambian de forma notable.

**Detalle de interfaz.** En las tarjetas de las zonas del cuadrante, los elementos después del primero van en minúscula («La pareja y tu salud»).

## D30 · Tensiones del Ikigai menos ruidosas y pasos en «Tu evolución»

**Decisión.** `top_missing` admite `also_in`: el elemento, además de faltar en una afinidad, tiene que estar en otras. Lo usan las dos tensiones que la simulación marcaba como ruido:

- «Te encanta «X» y se te da bien, pero aún no ves cómo te sostendría» (pasión sin sustento, y además talento): del 39 % al 24 % de jugadores al azar.
- «Se te da bien «X» y hasta te pagarían por ello, pero no te enciende» (talento sin pasión, y además sustento): del 30 % al 16 %.

Además, «Tu evolución» muestra los pequeños pasos cumplidos desde la instantánea elegida.

**Por qué.** Quedaron varias rondas pendientes de decidir con el dueño del proyecto; como el cambio es pequeño y reversible, se tomó la lectura más razonable de la guía de calibración (más del ~20 % suele ser ruido). La tensión que queda es más concreta y más útil para decidir: no basta con que algo te guste, también se te da bien. La primera sigue algo por encima del 20 %, pero con personas reales las respuestas no son al azar; conviene volver a mirarla tras las pruebas. Las frases van con el dominio entre comillas para que se lean bien cuando el nombre lleva «y» («organizar y gestionar»).

## D31 · Mirada Ubuntu y guía de pruebas con personas

**Decisión.** Cuarta mirada del mundo: **Ubuntu**, la filosofía de los pueblos bantúes del sur de África que se resume en «umuntu ngumuntu ngabantu» (una persona es persona a través de las demás). Mira la vista cenital desde los vínculos con tres reflexiones: red fuerte (vínculo de la SDT y relaciones de PERMA a 70 o más), red floja (ambos a 40 o menos) y una pregunta general sobre a quién sostienes y quién te sostiene.

Además, `docs/pruebas.md` recoge cómo probar el juego con 5–10 personas: a quién invitar, un guion de 30–40 minutos con tareas y qué observar, preguntas finales, una plantilla para apuntar hallazgos y cómo convertirlos en cambios de YAML.

**Por qué.** Las relaciones aparecen en varias ramas (SDT, PERMA, Rueda) pero ninguna mirada las ponía en el centro. El crédito aclara que Ubuntu no es una doctrina única y que aquí solo se toma su idea central. La guía existe porque las pruebas con personas son lo que falta para cerrar la v1.0 y, sin analítica, solo se aprende mirando y preguntando.

**Calibración.** Con «cualquiera de los dos bajo» la red floja saltaba en el 30 % de jugadores al azar; con «los dos a 40 o menos», en el 13 %. La red fuerte salta en el 5 %.

## D32 · Nombres propios donde el original es una marca

**Decisión.** Se revisaron los nombres de todos los marcos en registros públicos de marcas de EE. UU. Las ramas cuyo nombre original figura como marca registrada o solicitada pasan a llevar un nombre propio; el original solo aparece en el crédito, con un aviso:

| Antes | Ahora | Motivo |
| --- | --- | --- |
| Zona de Genio (zona «Zona de genio») | Las cuatro zonas (zona «Donde brillas») | «Zone of Genius» figura como marca registrada |
| Erizo («Tu concepto erizo») | El Foco («Tu foco») | «Hedgehog Concept» figura como marca solicitada por Jim Collins |
| PERMA | Los cinco pilares | PERMA ha figurado como marca registrada a nombre de Martin Seligman |
| Rueda de la vida | Rueda del equilibrio | «Wheel of Life» figura como marca (ver D9) |
| Planes Odisea | Tres vidas posibles | El método vive bajo «Designing Your Life», marca registrada; además, se reescribieron las tres frases que describen cada vida para alejarlas de las hojas de trabajo con copyright |

Se mantienen Ikigai, Círculo Dorado (no se encontró «Golden Circle» como marca de Sinek; su nombre solo figura como autoría), Flow, Autodeterminación, Frankl, Epicteto, Kaizen y las miradas (Ubuntu nombra la filosofía, no el software de Canonical). `NOTICE.md` recoge la tabla y corrige un error: PERMA no era marca de la Universidad de Pensilvania, sino de Seligman; la universidad tiene el copyright del PERMA-Profiler, que no usamos.

**Por qué.** El dueño del proyecto quiere no usar nada sin derecho, aunque el juego sea gratuito: la falta de ánimo de lucro no exime por sí sola de la ley de marcas, y el repositorio vive bajo su marca profesional. Las ideas y los métodos no tienen derechos de autor; los nombres comerciales sí pueden ser marca. Citar el nombre original en el crédito para atribuir la idea es un uso referencial; usarlo como título de una sección del juego, no. Los ids internos no cambian, así que ninguna partida guardada se rompe.

**Límite.** Solo se miraron registros de EE. UU.; antes de cualquier uso comercial conviene revisar España y la UE (TMview) y consultar a un profesional. Al abrir una rama nueva, comprobar primero si su nombre es una marca (regla añadida a `CLAUDE.md`).

## D33 · La vida buena (Aristóteles)

**Decisión.** Tercera rama de El Santuario: la eudaimonía de la *Ética a Nicómaco*, con el nombre genérico «La vida buena». Reutiliza el tipo `radar` (solo YAML): cinco facetas elegidas por nosotros (hábito, medida justa, buen juicio, hacer bien y amistad), 11 preguntas propias en tres nodos y una pregunta pequeña nueva desde la faceta más baja.

**Por qué.** Completa El Santuario con el marco clásico del florecimiento, de dominio público y sin marcas sobre el nombre que usamos (D32). Encaja con lo que el juego ya hace: la idea de que las virtudes se adquieren con la práctica conecta de forma natural con los pequeños pasos. El crédito aclara que las cinco facetas son una selección nuestra, no una escala de Aristóteles.

**Calibración.** La rama llega hacia el nodo 22 del viaje; las reglas no cambian de forma notable. Con 12 ramas, el juego tiene 104 preguntas en 29 nodos; el rumbo al empezar (D28) evita que quien busca algo concreto tenga que recorrerlas todas.

**Corrección de paso.** Al revisar la rama se vio que su radar, y también los de la SDT y Flow, se ofrecían como «arrastrables» aunque cada eje mezcla un slider con dilemas: arrastrar cambiaba solo el slider y el punto no quedaba donde se soltaba. Ahora un radar solo es editable si cada eje lo alimenta una única pregunta de la rama y es un slider; en la práctica, solo la Rueda del equilibrio.

## D34 · Identidad visual de videojuego

**Decisión.** El juego se veía como una web oscura con botones de píldora. Se rehace la piel sin tocar el motor ni el contenido:

- un cielo nocturno vivo detrás de todo (estrellas con semilla, nebulosa, viñeta);
- materiales de santuario: losas de piedra con esquinas de oro, sellos de oro batido, tablillas rúnicas y barras de esencia;
- un HUD de juego con emblema, nivel, barra de XP e iconos;
- el árbol como mapa celeste: engastes octogonales con icono por rama y anillo de progreso, gemas que se llenan de luz y un camino que fluye hacia el siguiente nodo;
- un único momento orquestado de recompensa: el estandarte «Nodo encendido».

Los iconos son trazos propios (`ui/icons.ts`); cada rama elige el suyo con `icon` en su YAML (dato opcional, no afecta al motor ni a los fixtures).

**Por qué.** La promesa es «como un videojuego, pero útil». La identidad se apoya en lo que ya es el juego (la estrella polar, el árbol, la luz como recompensa) en vez de añadir adornos genéricos: la audacia se concentra en el cielo y el árbol, y el resto se mantiene sobrio. Todo es CSS y SVG propios, sin imágenes ni fuentes nuevas, así que el coste sigue en 0 € y funciona sin conexión.

**Calidad.** Las animaciones se desactivan con «reducir movimiento»; el cielo no recibe eventos ni lo leen los lectores de pantalla; la auditoría axe pasa en las 35 pantallas (los textos de la navegación quedan para lectores de pantalla en móviles estrechos) y la impresión sigue en papel claro.

## D35 · Estilo indie ilustrado (sustituye la piel de D34)

**Decisión.** La primera piel de videojuego (cielo estrellado, oro, Cinzel y la estrella como emblema) recordaba a una web de tarot. El dueño del proyecto eligió un estilo indie ilustrado, tipo Hades, Hollow Knight o Slay the Spire, y pidió quitar el cielo de estrellas, el dorado, Cinzel y la estrella como emblema. La nueva piel:

- fondo de tinta con manchas de color y siluetas de montañas y pinos;
- trazo grueso de hueso, contornos de tinta y sombras duras de cómic; botones gordos que se hunden;
- un color vivo por región (`color` en `groups.yaml`, solo interfaz);
- el árbol como mapa de aventura: la cumbre con bandera arriba, regiones, ramas con icono, nodos que se llenan de color, caminos discontinuos con trazo a mano y el siguiente nodo dando saltitos;
- recompensa con estallido de tinta y rótulo grande;
- tipografía Grenze (OFL) para títulos y lore, e Inter para la interfaz. Se quitan Cinzel y EB Garamond.

El nombre del juego no cambia; la estrella deja de ser el emblema y su lugar lo ocupa la cumbre. La tarjeta resumen y la impresión siguen la misma línea.

**Por qué.** Un juego se reconoce por su lenguaje visual: contornos, color por zonas, mapas con caminos, botones que responden. El oro sobre azul nocturno con letra romana remite a lo esotérico, no a lo lúdico.

**Calidad.** Sin imágenes nuevas (todo CSS y SVG propios) y una sola fuente nueva con licencia OFL, copiada al sitio; reducir movimiento sigue respetado; axe en verde en las 35 pantallas, corrigiendo dos contrastes (textos secundarios sobre fichas turquesa y logros sin conseguir).

## D36 · Un guía, paisajes por región y respuesta al tocar

**Decisión.** Sobre la piel indie (D35) se añaden tres cosas que dan vida de juego sin cambiar el motor:

- **Un guía:** un búho de tinta con bufanda carmín (dibujo propio, `ui/Guide.svelte`). Formula las preguntas en un bocadillo de pergamino, como la caja de diálogo de un juego (`ui/Say.svelte`); saluda en la portada, plantea el rumbo, celebra la recompensa y acompaña los estados vacíos. Es decoración: no lleva texto propio salvo el saludo (`guide.hello`) y los lectores de pantalla no lo anuncian.
- **Paisajes por región:** cada constelación declara su `biome` en `groups.yaml` (bosque, lagos, cristales, señales o flores; solo interfaz). El mapa pinta el suelo de la región abierta y siembra su decoración entre los caminos con un hash determinista (`decorations` en `ui/treeLayout.ts`), siempre a distancia de los nodos. Tras la cumbre aparece una sierra nevada.
- **Respuesta al tocar:** la ficha elegida da un saltito, la experiencia ganada sube como un contador y la barra de cada rama crece desde donde estaba. Cada rama abre con una banda de paisaje del color de su región.

**Por qué.** Lo que más distingue un juego de una web con estilo es que algo responde y acompaña: un personaje que habla, un mapa con lugares distintos, acciones con consecuencia visible. La audacia se concentra en el guía y el mapa; el resto sigue sobrio.

**Calidad.** Todo SVG y CSS propios, sin imágenes ni fuentes nuevas. «Reducir movimiento» apaga parpadeo, saltos, contador y barras. El paisaje es el mismo en cada visita, está probado en Vitest (determinista, nunca sobre un camino) y axe sigue en verde en las 35 pantallas.

## D37 · Mapa del mundo ilustrado y viñetas de región (sustituye el árbol de D25 y D35)

**Decisión.** El dueño del proyecto señaló como lo que más sonaba a «web con piel de juego» las ilustraciones y el mapa. El árbol vertical con constelaciones plegables se sustituye por un **mapa del mundo**:

- un camino de tierra que sube serpenteando desde un campamento en el valle hasta la cumbre nevada con bandera; cada región es una franja con su color, su horizonte de colinas y un estandarte con su nombre a la entrada;
- en el camino, los nodos de cada rama y, tras ellos, la rama como hito con su icono, su nombre y su porcentaje;
- en cada recodo, del lado libre, una ilustración grande de su paisaje (dos por bioma: arboleda y pinar; lago con embarcadero y sauce; geoda y mina; cruce de caminos y dolmen; árbol en flor y jardín con farol), y en los márgenes piezas pequeñas; luciérnagas, agua que brilla, banderas al viento y brasas que suben;
- el búho espera junto al siguiente nodo (en la cumbre cuando todo está encendido) y el mapa se abre centrado en él; «Continuar el viaje» se queda fijo abajo mientras se recorre.

Al jugar, la pregunta ocurre en un lugar: una **viñeta** de la región (`SceneStrip`) con el búho de pie y el bocadillo debajo. Cada rama abre con su viñeta como portada y el emblema montado sobre su borde. El fondo solo toma el tinte y el horizonte de la región: los paisajes detallados detrás del texto restaban legibilidad.

**Por qué.** Un mapa por el que se sube hasta la cumbre cuenta el viaje sin palabras y da a cada región identidad propia, que es lo que hace un mapa de juego. Escalar a 28 ramas solo alarga el mapa; no hace falta plegar nada.

**Calidad.** `worldLayout.ts` es puro y está probado: cada nodo y rama en el camino, subiendo sin solaparse; franjas contiguas que contienen sus paradas; paisaje determinista que nunca tapa una parada y no repite seguidas las piezas grandes de una región; y 28 ramas. Solo nodos y ramas son enlaces; el paisaje no se anuncia. La lista de regiones bajo el mapa sigue siendo la alternativa textual. Todo SVG propio, sin imágenes; «reducir movimiento» lo detiene todo; axe en verde en las 35 pantallas. El campo `glyph` de las constelaciones queda sin uso en la interfaz.

## D38 · El búho viaja, los logros tienen su momento y sonido opcional

**Decisión.**

- **El búho camina.** Al volver al mapa tras jugar un nodo, el búho recorre el camino dibujado desde ese nodo hasta el siguiente, con la cámara siguiéndole. El nodo recién encendido estalla y, si el viaje cambia de región, aparece un cartel «Llegas a…» con el color y la descripción de la región. El nodo de partida vive solo en memoria (`lib/trail.ts`): al recargar, el búho simplemente está en su sitio. Si el trayecto es muy largo, o con «reducir movimiento», aparece directamente.
- **Momentos de logro.** Subir de nivel muestra un blasón carmín con el número nuevo y «¡Subes de nivel!». Completar todas las ramas de una región muestra su carta de «Región completada», y su estandarte en el mapa lleva una marca.
- **Sonido opcional.** Efectos cortos sintetizados con Web Audio (`lib/sound.ts`): elegir, responder, encender un nodo, subir de nivel, llegar a una región y los pasos del búho. Sin ficheros ni red. Están **apagados por defecto** y se encienden en Ajustes (`settings.sound`). Es un ajuste opcional que las versiones antiguas ignoran, así que no sube el formato del estado (D28); solo se guarda encendido.

**Por qué.** Un juego se siente vivo cuando las acciones tienen consecuencia visible: recorrer el mapa, entrar en una región y celebrar un nivel. El sonido refuerza esa respuesta, pero puede molestar o ser inoportuno; por eso solo suena si el jugador lo pide.

**Calidad.** Los efectos nunca lanzan errores (sin audio, el juego sigue igual). El cartel de llegada se anuncia como estado a los lectores de pantalla. Test de `parseState` para el ajuste nuevo; axe en verde en las 35 pantallas.

## D39 · El búho habla y presenta el viaje

**Decisión.**

- **Frases propias del búho.** Cada región tiene la suya (`guide` en `groups.yaml`), que el búho dice al llegar a ella (en el cartel «Llegas a…») y en la presentación. En la recompensa dice una frase sobre el momento más importante de la partida, en este orden: región completada, rama completada, subida de nivel, nodo encendido (tres variantes, elegidas por el id del nodo para que no cambien al recargar; otra distinta si ya está todo encendido) y, si no, avance. Los textos viven en `ui.yaml` (`guide.*`) y son borrador para revisión.
- **Presentación del viaje** (`#/prologo`). Al crear partida, antes de la primera pregunta, el búho recorre el mapa contigo: primero la cumbre, después región por región de arriba abajo con su frase, y por último tu primer nodo. Si elegiste rumbo, lo menciona. Se avanza a mano con «Seguir» (nada pasa solo), se puede saltar en cualquier momento y se vuelve a ver desde Ajustes.

**Por qué.** Un guía que solo aparece no acompaña; uno que comenta lo que acaba de pasar, sí. La presentación enseña el objetivo (la cumbre) y el camino antes de pedir la primera respuesta, que es como empieza un juego, y explica para qué sirve cada región sin un muro de texto.

**Calidad.** El texto de cada paso se anuncia a los lectores de pantalla (`aria-live`), con indicador «Paso n de m». La cámara usa desplazamiento suave salvo con «reducir movimiento». axe pasa en 36 pantallas (se añade la presentación) y la prueba sin conexión la salta para llegar a la primera pregunta.

## D40 · El mapa se cuenta desde el principio

**Decisión.** El dueño del proyecto notó que el mapa enseñaba primero el final y al final el inicio. El mapa sigue subiendo (campamento abajo, cumbre arriba: la meta en lo alto es el sentido del juego y la convención de los mapas que se escalan), pero ahora todo empieza por el principio:

- la presentación arranca en el campamento, sube región a región en el orden del camino, llega a la cumbre y vuelve a tu primer nodo; el primer encuadre es inmediato, sin recorrer la página desde arriba;
- el mapa rotula «Campamento» y «Cumbre» (con el progreso total);
- el árbol se abre en el búho, como antes, y si te alejas aparece un botón «Volver al búho», con una flecha que indica hacia dónde está.

**Por qué.** Lo primero que se ve marca cómo se lee todo lo demás. Dar la vuelta al mapa (empezar arriba y bajar hacia la cumbre) rompería la metáfora de la subida; basta con que la cámara y los rótulos cuenten el viaje desde su inicio.

**Calidad.** El botón tiene nombre accesible y solo aparece cuando el búho sale de pantalla (`IntersectionObserver`). Con «reducir movimiento» los desplazamientos son inmediatos. axe en verde en 36 pantallas.

## D41 · El mapa se lee de arriba abajo (sustituye el sentido de D37 y D40)

**Decisión.** El dueño del proyecto prefiere que el mapa se lea como la página, para que se entienda sin explicación: el **campamento arriba del todo** y la **cumbre abajo del todo**. El camino baja por las regiones en su orden (La Brújula, El Espejo, El Crisol, La Encrucijada, El Santuario) y, al terminar, llega al pie de la montaña y sube por su ladera en zigzag hasta la bandera. Así la cumbre sigue siendo una cima (la meta), aunque esté al final de la página.

- `worldLayout.ts`: `y = d + TOP` (antes `alto − d`). La primera región incluye el campamento; la última llega hasta la montaña. El zigzag sube por la ladera del lado por el que ya llega el camino (`summit.side`) y el rótulo «Cumbre» va al otro lado.
- La presentación recorre el mapa en el mismo sentido: campamento, regiones, cumbre y, por último, tu primer nodo. Sus textos se ajustan (ya no dicen «sube» ni «allí arriba»).
- El búho camina hacia abajo; el botón «Volver al búho» y la apertura centrada en él no cambian.

**Por qué.** Quien abre el mapa empieza a leer por arriba: si arriba está el inicio, el recorrido se entiende solo. La subida final por la montaña conserva la idea de cumbre sin obligar a leer la página al revés.

**Calidad.** Los tests del trazado comprueban el nuevo sentido (cada parada más abajo que la anterior, cumbre por debajo de todas, franjas contiguas desde el borde superior). axe en verde en 36 pantallas y prueba sin conexión correcta.

## D42 · Pantalla de título, respuestas de juego y un lugar para cada pantalla

**Decisión.**

- **Pantalla de título.** La portada pasa a ser una escena ilustrada a pantalla completa: el rótulo «Estrella Polar» entra de golpe sobre el cielo; debajo, la montaña con la bandera, el camino que se estrecha hacia ella flanqueado por las cinco regiones (flores, señales, cristales, lago y bosque) y, en primer plano, el campamento con la hoguera y el búho saludando. El texto de bienvenida y «Empezar» van en una carta al pie.
- **Respuestas con aspecto de juego** (mismos botones accesibles, otro aspecto), con el color de la región que se juega:
  - fichas: losetas con su número como sello; las elegidas se llenan de color, llevan una marca y hay un contador de rombos;
  - ordenar: medallas 1, 2 y 3;
  - dilemas: líneas de diálogo de juego de rol con flecha «▸»;
  - deslizador: medallón con el valor y pista gruesa que se llena del color de la región.
- **Un lugar para cada pantalla** (`ui/PlaceStrip.svelte`): Cenital es un mirador con catalejo; Grimorio, una biblioteca con libros de los colores de las regiones y un libro abierto; Diario, una bitácora con vela y pluma; Pequeños pasos, piedras para cruzar un arroyo; Ajustes, el campamento; Tu evolución, un reloj de arena entre el antes y el ahora.

**Por qué.** El mapa ya parecía un juego, pero la portada, las respuestas y las pantallas secundarias seguían pareciendo una web. Son lo primero que se ve y lo que más se usa.

**Calidad.** Todo SVG y CSS propios. Las ilustraciones no se anuncian a los lectores de pantalla; la viñeta del Cenital no se imprime. «Reducir movimiento» detiene las animaciones. axe en verde en 36 pantallas y prueba sin conexión correcta.

## D43 · Medallas, iris entre pantallas y el nivel entero

**Decisión.**

- **Medallas coleccionables.** Los logros del Diario pasan a ser una vitrina de medallas (`ui/Medal.svelte`): cinta con dos colas, disco dentado y un icono propio por logro (`icon` en `progression.yaml`, solo interfaz). Las conseguidas van en color (uno de los colores de región, por su orden) con un destello; las que faltan, en silueta apagada, para que se vea qué queda. Encima, «n de 10 medallas». En la recompensa, la medalla ganada entra girando como una moneda. Iconos nuevos: farol, puente, reloj, paso y escalera.
- **Iris entre pantallas.** Cada pantalla entra con un círculo que se abre, como el cambio de escena de un juego. Se mide en píxeles y se centra en lo que se ve, porque el mapa es muy alto y se desplaza hasta el búho al montarse. Sin animación con «reducir movimiento».
- **El nombre del nivel no se corta.** En la barra superior pasa a dos líneas si no cabe («Guardián de la Estrella»).

**Por qué.** Coleccionar y ver lo que falta es un motor de juego clásico, y las medallas en silueta invitan sin presionar: sus textos dicen cómo conseguirlas. El iris da sensación de pasar de un lugar a otro en vez de cargar una página.

**Calidad.** Cada medalla lleva su nombre, descripción y estado («conseguido»/«por conseguir») en texto para lectores de pantalla. axe en verde en 36 pantallas; prueba sin conexión correcta.

## D44 · Las lecturas como objetos del mundo

**Decisión.** Las lecturas, que son la recompensa de cada rama, dejan de ser diagramas técnicos en un único turquesa. Cada una se dibuja sobre un **tablero** (`ui/Board.svelte`: madera oscura con remaches y la luz del color de la región) y con el **color de la región de su rama** (`--rc`):

- **Radar** (Rueda, SDT, Flow, La vida buena): un timón de madera; cada eje acaba en una cabilla y el área toma el color de la región con contorno de tinta.
- **Pilares** (Los cinco pilares, Las tres vías del sentido): un templo de piedra con frontón, friso de color, capiteles, basas y estrías; cada columna se llena desde abajo.
- **Venn** (Ikigai, El Foco): cada círculo es una luz de un color (carmín, ámbar, turquesa, verde, violeta) y donde se cruzan las luces se suman. El centro brilla cuando hay coincidencia.
- **Anillos** (Círculo Dorado): anillos de tinta que se llenan del color de la región de dentro afuera.
- **Cuadrante** (Las cuatro zonas, La dicotomía del control): tablero de cuatro casillas con la zona principal en el color de la región y fichas con contorno.
- **Tabla de vidas** (Tres vidas posibles): celdas con contorno de tinta y la líder en el color de la región.

En la vista cenital, cada coincidencia y cada tensión es una carta con su sello (un puente para lo que coincide, una balanza para lo que tira hacia lados distintos) y cada rama lleva su emblema.

**Por qué.** La lectura es el momento en que el juego devuelve algo al jugador. Si se ve como un informe, el juego se apaga justo ahí. Como objeto ilustrado del mundo, con el color de su región, se siente como un premio sin dejar de leerse con claridad.

**Calidad.** Mismos datos y mismos textos accesibles (cada gráfico conserva su `aria-label`; los detalles siguen en las cartas de texto). Los textos dentro de los dibujos llevan halo de tinta. axe en verde en 36 pantallas; prueba sin conexión correcta.

## D45 · Cada rama es un edificio del mapa

**Decisión.** En el mapa, cada rama deja de ser un círculo con icono y pasa a ser un edificio propio (`ui/scene/Landmark.svelte`), elegido por el `icon` de la rama: molino (Rueda, con aspas que giran), fuente (Ikigai), faro con haz de luz (El Foco), pozo (Círculo Dorado), templo (Los cinco pilares), castillo de tres torres (Autodeterminación), cascada (Flow), fragua con humo (Las cuatro zonas), puerta de tres arcos (Tres vidas posibles), brasero (Las tres vías del sentido), pórtico con balanza (La dicotomía del control) y cabaña con huerto (La vida buena). Una rama futura sin edificio propio es una torre.

Cada edificio se alza sobre una explanada del color de su región y cuenta su estado: sin empezar, apagado; en marcha, con las ventanas encendidas del color de la región y su animación (aspas, agua, humo, llama, haz); completa, con aura y banderín; sellada, en gris. Para dar sitio a los edificios, el camino deja algo más de aire antes y después de cada rama.

**Por qué.** En un mapa de juego los destinos son lugares, no marcas. Un edificio por rama hace que cada una se reconozca de un vistazo y que completarla se vea en el mundo.

**Calidad.** El enlace de cada rama tiene un área de toque amplia e invisible con foco de teclado visible, y conserva su nombre accesible (nombre y porcentaje). Tests del trazado en verde con el nuevo espaciado; axe en verde en 36 pantallas.

## D46 · Clima y vida en cada región

**Decisión.** Cada región del mapa tiene su ambiente animado: luciérnagas en La Brújula, lluvia fina en El Espejo, brasas que suben en El Crisol, ráfagas de viento con hojas en La Encrucijada y pétalos que caen girando en El Santuario. Las partículas salen de `worldLayout.ts` (`weather`): su número depende del alto de cada región, y su posición, retraso y duración son deterministas, así que el mapa es el mismo en cada visita. Cada partícula repite su movimiento con CSS.

**Por qué.** Un mapa quieto parece una lámina; con un poco de clima, cada región se siente un lugar distinto y vivo, sin añadir texto ni distraer del camino.

**Calidad.** Unas cien partículas en todo el mapa, animadas solo con `transform` y opacidad. Sin eventos y sin anunciarse a lectores de pantalla. Con «reducir movimiento» se quedan quietas. Test: deterministas, dentro de su región y sin bioma no hay clima.

## D47 · El búho gana accesorios al subir de nivel

**Decisión.** Cada nivel puede traer un accesorio para el búho (`gear` en los niveles de `progression.yaml`, solo interfaz): Buscador, un farol con su luz; Navegante, un gorro de explorador; Guardián de la Estrella, una capa de viaje con broche. Por defecto el búho lleva todos los que ha ganado, en todas partes (mapa, preguntas, portadas, recompensa). En Ajustes, «Tu búho» muestra una vista previa y deja elegir cuáles lleva; los que faltan aparecen con el nivel que los trae. Al subir de nivel, la recompensa anuncia «Nuevo accesorio para el búho».

La elección se guarda en `settings.gear` (lista de accesorios), un ajuste opcional que las versiones antiguas ignoran: no sube el formato del estado (D28). Si falta, el búho lleva todo lo ganado.

**Por qué.** Un premio que se ve en el compañero del viaje hace visible el progreso en cada pantalla, no solo en un número.

**Calidad.** Test de `parseState` para el ajuste nuevo (solo listas de textos). Los accesorios son decoración: el búho sigue sin anunciarse a lectores de pantalla; los botones de Ajustes son conmutadores con estado. axe en verde en 36 pantallas.

## D48 · Cartas de nodo y álbum

**Decisión.** Cada nodo tiene su carta (`ui/NodeCard.svelte`): una viñeta de su región compuesta a partir del id del nodo (siempre la misma), la rama con su icono, el nombre del nodo y su frase, con el borde del color de la región. Por detrás, un dorso de rayas con un sello de interrogación.

- **Recompensa:** al encender un nodo, bajo el rótulo «Nodo encendido», su carta aparece por el dorso y se revela girando. Sustituye al estallido de tinta, que se queda para los avances sin nodo encendido.
- **Álbum** en el Diario: todas las cartas por región, en el orden del camino, con «n de 29 cartas». Las no encendidas se ven por el dorso (con «Carta por descubrir» para lectores de pantalla).

**Por qué.** Encender un nodo merece algo que se guarde y se pueda volver a mirar. Una colección con huecos invita a completarla sin presionar, y repasa lo jugado con las frases de cada nodo.

**Calidad.** Sin datos nuevos en la partida: las cartas salen de los nodos encendidos. El giro usa `backface-visibility`; con «reducir movimiento» la carta aparece ya del derecho. axe en verde en 36 pantallas; prueba sin conexión correcta.

## D49 · Niebla de lo inexplorado

**Decisión.** Cada región del mapa está cubierta por una niebla que se disipa con su avance (media del progreso de sus ramas activas): espesa sin empezar, ya ida a partir de algo menos de la mitad. Donde espera el búho, la niebla nunca es espesa, como si su farol abriera camino. Los nodos, los edificios y los estandartes quedan siempre por encima, así que el camino se lee igual. Además, el suelo de cada región gana color con el avance.

**Por qué.** Ver cómo el mundo se aclara y se colorea a medida que juegas es la recompensa más directa que puede dar un mapa: lo hecho se nota sin leer ni un número.

**Calidad.** Solo se deriva del progreso que ya existe: sin datos nuevos en la partida. Bancos de niebla deterministas que derivan despacio; con «reducir movimiento» se quedan quietos. axe en verde en 36 pantallas.

## D50 · El juego sigue la hora del jugador

**Decisión.** La luz del juego cambia con la hora local del jugador (`lib/daytime.svelte.ts`): de 6 a 9 amanece, de 9 a 18 es de día, de 18 a 21 atardece y el resto es de noche. Se comprueba cada cinco minutos y se marca en `<html data-momento>`.

- **Fondo:** el tono del cielo y el color de sus luces (rosado al amanecer, azulado de día, anaranjado al atardecer, violeta de noche). Siempre oscuro, para que el texto mande.
- **Astro** (`ui/Sky.svelte`), en la portada y en las viñetas: luna con cráteres de noche, sol de día y un sol grande y bajo, medio escondido tras las colinas, al amanecer y al atardecer.
- **Mapa:** una luz sobre todo el paisaje (azul de noche, rosa al amanecer, naranja al atardecer, algo más clara de día). Nodos y edificios quedan por encima, así que de noche sus ventanas destacan más.

Para probar un momento concreto: `?momento=amanecer|dia|atardecer|noche` en la dirección.

**Por qué.** Volver al juego a otra hora y encontrar otra luz hace que el mundo parezca vivo, sin cambiar nada de lo que se puede hacer.

**Calidad.** Solo cambia la apariencia, nunca el contenido ni las reglas. Sin datos nuevos y sin red. Test de `phaseAt` (las 24 horas). axe en verde en 36 pantallas.

## D51 · Pantalla de carga con el búho

**Decisión.** Mientras llega el contenido, en lugar de unos puntos suspensivos, el búho camina con su farol sobre un camino que avanza (`ui/Loading.svelte`). Si la carga falla, el búho se queda quieto y pensativo junto al mensaje de error. No lleva texto visible porque los textos aún no se han cargado; para lectores de pantalla se anuncia «Cargando el viaje… / Loading the journey…», en los dos idiomas, igual que el mensaje de error, que ya era bilingüe por la misma razón.

**Por qué.** El primer instante de una visita también es parte del juego; una pantalla vacía parece un fallo.

**Calidad.** Con «reducir movimiento» el búho no se mueve. axe en verde en 36 pantallas.

## D52 · El icono es el búho

**Decisión.** El icono de la aplicación (pestaña del navegador, pantalla de inicio al instalarla y su versión adaptable) era todavía la estrella dorada del principio, justo lo que se decidió quitar en D35. Ahora es la cabeza del búho guía (penachos, ojos turquesa, pico ámbar) sobre el fondo del juego con una luz turquesa detrás. Se lee incluso a 32 px. La versión adaptable deja el margen de seguridad. El color de la barra del sistema y el fondo del manifiesto pasan al del juego (`#120d18`).

**Por qué.** El icono es lo primero que se ve fuera de la página y debe hablar el mismo idioma que el juego.

**Calidad.** SVG propio; los PNG (192, 512, adaptable 512 y Apple 180) se generan desde él. Sigue en la lista del modo sin conexión.

## D53 · Vista previa al compartir el enlace

**Decisión.** Al pegar el enlace del juego en un chat o una red social sale una tarjeta con imagen, título y descripción (metaetiquetas Open Graph y Twitter en `index.html`). La imagen (`public/og.png`, 1200×630) es la escena de portada al atardecer: la montaña con la bandera, el camino entre las regiones, el campamento y el búho, con el rótulo «Estrella Polar» y la frase «Un juego para mirar tu vida desde varios marcos de propósito».

**Por qué.** La mayoría de la gente llegará por un enlace compartido; sin vista previa, el enlace parece sospechoso o vacío.

**Calidad.** Imagen estática generada desde la propia portada; las direcciones son absolutas, como piden estos formatos. No hace falta sin conexión, así que no entra en la caché.

## D54 · La tarjeta compartible habla el idioma del juego

**Decisión.** La tarjeta que se descarga o comparte desde la vista cenital (`ui/card.ts`, Canvas en el navegador) se rehace con las mismas formas del juego: arriba, una escena ilustrada al atardecer (la montaña con nieve y bandera, el camino, pinos, cristales, la hoguera y el búho con los accesorios que lleve el jugador) con el rótulo «Estrella Polar» y el nivel y la fecha. Debajo, una fila de logros (nivel, medallas, cartas y porcentaje de cumbre), las coincidencias con su sello de puente y hasta tres lecturas, cada una con el color de su región.

**Por qué.** Lo que el jugador comparte es lo que otros verán del juego; tenía que parecerse a lo que encontrarán al abrirlo.

**Calidad.** Todo se dibuja en el dispositivo y nada sale de él salvo que el jugador decida compartir el PNG. Textos nuevos (etiquetas de la fila de logros) en `ui.yaml`.

## D55 · El jugador elige el movimiento

**Contexto.** En el ordenador del dueño del proyecto no se veía el clima ni ninguna animación, y en el móvil sí. La causa: el ajuste del sistema «reducir movimiento» (en Windows, desactivar «Efectos de animación», el modo de mejor rendimiento o una política de empresa). El juego lo respetaba sin dar opción.

**Decisión.** En Ajustes, «Movimiento» ofrece tres opciones: «Como el sistema» (por defecto), «Con animaciones» y «Sin animaciones». Si el sistema pide reducir el movimiento y no se ha elegido nada, Ajustes lo avisa y dice cómo activarlas. La elección se guarda en `settings.motion` ('on' u 'off'), un ajuste opcional que no sube el formato del estado (D28), y se refleja en `<html data-motion>`. La regla global de CSS y las animaciones hechas en código (iris, caminata del búho, contador de XP, desplazamientos de la presentación y el fondo) consultan `lib/motion.ts`, que da prioridad a la elección del jugador y, sin ella, sigue al sistema.

**Por qué.** Respetar el ajuste del sistema es lo correcto por defecto, porque a algunas personas el movimiento les marea, pero quien quiere ver las animaciones no debería tener que tocar su sistema.

**Calidad.** Tests de `calmFor` y de `parseState` para el ajuste nuevo. Comprobado en escritorio con «reducir movimiento»: «Con animaciones» anima las 102 partículas del clima; «Sin animaciones» las para todas.


## D56 · El Grimorio es una estantería

**Decisión.** La portada del Grimorio deja de ser una lista de tarjetas y pasa a ser una estantería: un estante por región, en el orden del viaje, con un libro por rama. El lomo lleva el color de la región, el icono de la rama y su nombre en vertical; la altura y el grosor salen de un hash del id (siempre el mismo estante) y del largo del título. Un sello marca las ramas completas y una cinta roja de marcapáginas los libros de los que el jugador ya abrió alguna fuente (se deriva de `sourcesOpened`, sin datos nuevos). Cada estante acaba con un adorno de su bioma (pino en maceta, pecera, cristales, vela, flores) y dos libros tumbados; Pequeños pasos y las miradas del mundo tienen su propio estante (escalera y globo). La página de cada obra abre con una cubierta del mismo color, con el emblema y la cinta si procede.

**Por qué.** Era la pantalla con menos aspecto de juego. Una biblioteca que se va marcando a medida que lees convierte el crédito a los autores en algo que apetece recorrer.

**Calidad.** Cada libro es un enlace con nombre accesible (título, autoría, estado y cinta); la madera y los adornos son decorativos. El texto del lomo mantiene contraste con el color mezclado al 40 %. Textos nuevos en `ui.yaml` (`grimoire.legend`, `grimoire.marked`), pendientes de revisión.

## D57 · El HUD lleva el retrato del búho

**Decisión.** El círculo con el número de nivel del HUD pasa a ser un retrato: la cabeza del búho, con el gorro y demás accesorios que lleve, dentro de un marco redondo, y el nivel en una pastilla carmín en la esquina. La barra de experiencia tiene marcas cada cuarto y el texto dice cuánto falta para el siguiente nivel (`10 / 300 XP`); en el nivel máximo solo muestra la experiencia total.

**Por qué.** El HUD está en todas las pantallas. Ver al propio búho, con lo que ha ganado, recuerda que es tu personaje; y la cifra del siguiente nivel da una meta concreta.

**Calidad.** El enlace conserva su nombre accesible («Nivel n · Árbol»); retrato, número y barra son decorativos. Dentro del retrato el búho no se balancea, para que el HUD no se mueva constantemente.

## D58 · «Tu evolución» se ve como un viaje

**Decisión.** Las instantáneas se muestran como una línea del tiempo: arriba, «Hoy» con el búho; debajo, cada instantánea como una piedra del camino, de la más reciente a la más antigua (ordenadas por fecha, no por orden de guardado). La seleccionada se ilumina. La comparación empieza con «El mapa entonces y hoy»: por región, cuántos nodos había encendidos entonces (parte rayada) y cuántos hay hoy (parte lisa, del color de la región). En «Lo que más se ha movido», un tramo de color une el punto de entonces con el de ahora. Los mensajes vacíos («aún no tienes instantáneas», «nada se ha movido») los dice el búho.

**Por qué.** La pantalla era una lista de datos. Con la línea del tiempo y el mapa por regiones se entiende de un vistazo cuánto has recorrido desde la última vez, que es justo lo que se viene a ver.

**Calidad.** Todo sale de `derive` con las respuestas de la instantánea, como antes; no hay datos nuevos. Las barras son decorativas y el texto da las cifras («3 → 7 de 7»). Textos nuevos en `ui.yaml` (`evolution.today`, `evolution.map`, `evolution.lit`, `evolution.map.help`), pendientes de revisión.

## D59 · Pequeños pasos: notas clavadas y una escalera

**Decisión.** Los pasos en marcha son notas de papel clavadas con una chincheta, cada una un poco torcida (siempre igual para el mismo paso, sale de un hash de su id). Al marcar «Hecho» o «Dejarlo», la nota sale volando hacia arriba (sin movimiento si el jugador lo ha desactivado, D55). La bitácora de pasos cumplidos es una escalera vista de lado: el paso más reciente arriba, en el peldaño más corto, con el búho contento encima; los anteriores bajan en peldaños cada vez más largos. La bitácora se ordena por la fecha en que se cumplió cada paso, no por el orden en que se escribió.

**Por qué.** Kaizen es subir de peldaño en peldaño; la pantalla ahora lo dibuja. Las notas en papel distinguen lo que está pendiente de todo lo demás, que son paneles oscuros.

**Calidad.** Texto de tinta sobre pergamino (contraste alto) y botones adaptados al fondo claro. Peldaños y búho son decorativos; cada entrada de la bitácora conserva su texto y su fecha.

## D60 · El mapa con su cuaderno de ruta

**Contexto.** En el ordenador, el mapa era una columna de 460 px en medio de la pantalla, con más de la mitad vacía, y la lista de ramas quedaba debajo, a mucho desplazamiento.

**Decisión.** La pantalla del mapa tiene un «cuaderno de ruta»:
- **Tu viaje:** una montaña que se llena con el porcentaje hacia la cumbre y los nodos encendidos.
- **Estás aquí:** el búho dice en qué región y rama está el siguiente nodo, con la frase de la región, y el botón «Continuar el viaje».
- **Regiones:** cada una con sus nodos encendidos, un botón para verla en el mapa (desplaza hasta su puerta) y sus ramas; la rama del siguiente nodo va marcada.

A partir de 980 px de ancho, la pantalla del mapa usa hasta 1120 px: el mapa crece a 540 px a la izquierda y el cuaderno queda fijo a la derecha, con su propio desplazamiento; el botón «Volver al búho» se queda sobre el mapa. En el móvil, el cuaderno va debajo del mapa y el botón de continuar sigue flotando abajo durante toda la pantalla (antes se quedaba arriba al pasar el mapa).

**Por qué.** El dueño del proyecto juega también en el ordenador. Un juego de escritorio usa el ancho con paneles laterales, no deja márgenes vacíos.

**Calidad.** El cuaderno es un `aside` con nombre accesible; el botón de cada región tiene su etiqueta («Ver La Brújula en el mapa»). Textos nuevos en `ui.yaml` (`tree.journey`, `tree.lit`, `tree.here`, `tree.locate`), pendientes de revisión.

## D61 · Los nodos son braseros

**Decisión.** En el mapa, cada nodo deja de ser un círculo y pasa a ser un brasero de piedra. Apagado, la boca está oscura; a medida que respondes sus preguntas aparecen brasas del color de la región, más grandes cuanto más avanzas; al encenderlo arde una llama de ese color, con un halo. El siguiente nodo tiene la boca bordeada en claro y conserva el pulso. El área táctil es un círculo invisible algo mayor que el dibujo.

**Por qué.** El juego habla de «encender» nodos y el mapa lo dibujaba con círculos y una marca de verificación. Una llama se entiende sin leer nada, y el camino lleno de fuegos de colores enseña de un vistazo lo recorrido.

**Calidad.** El estado no depende solo del color: apagado, con brasas y con llama tienen formas distintas, y el enlace de cada nodo sigue diciendo su nombre y su avance. La llama oscila con la regla de movimiento (D55). Además, en la pregunta, la miga ya no repite el nombre cuando la rama y el nodo se llaman igual («Las cuatro zonas · Las cuatro zonas»).

## D62 · La vista cenital, por capítulos

**Contexto.** La vista cenital había crecido hasta ocupar más de siete pantallas de móvil seguidas: hallazgos, pasos, miradas, ramas, perfil y matices uno tras otro.

**Decisión.** Debajo de la cabecera y el avance, cinco pestañas al estilo de un menú de juego: «Hallazgos» (coincidencias, tensiones y el próximo pequeño paso), «Ramas», «Perfil», «Miradas» y «Matices». Cada pestaña lleva su icono y, si procede, una cifra (hallazgos, ramas con lectura, miradas activas, matices). En el móvil, icono encima y nombre debajo, las cinco a la vista; desde 560 px, en una línea. Las acciones (tu evolución, tarjeta, PDF, exportar) siguen abajo, fuera de las pestañas. Al imprimir salen todos los capítulos.

**Por qué.** Lo primero que se quiere ver son los hallazgos; el resto se consulta. Por capítulos se llega a cada parte sin desplazarse por todo.

**Calidad.** Patrón ARIA de pestañas: `tablist`, `tab` con `aria-selected` y `aria-controls`, `tabpanel` con `aria-labelledby`, tabulación a la pestaña activa y flechas, Inicio y Fin para moverse. Textos nuevos en `ui.yaml` (`cenital.tab.*`), pendientes de revisión.

## D63 · El brasero prende al encender un nodo

**Decisión.** En la recompensa de «Nodo encendido», encima del rótulo, un brasero del color de la región prende: la llama crece con un pequeño rebote, el halo se abre y suben unas chispas. Es el mismo motivo que los nodos del mapa (D61), en un componente propio (`ui/Brazier.svelte`), para que lo que pasa en la pregunta y lo que se ve luego en el mapa se reconozcan como lo mismo.

**Calidad.** Decorativo (`aria-hidden`). Sin animaciones (D55), la llama aparece ya encendida y las chispas no se muestran. Además, al imprimir la vista cenital, todos los capítulos (D62) usan la misma maquetación que el visible.

## D64 · Los nodos de cada rama, también braseros

**Decisión.** En la página de cada rama, la cabecera de cada nodo lleva su brasero: apagado si no has respondido nada, con brasas del color de la región según lo respondido, o con su llama si está encendido (y entonces el panel se bordea con ese color). `ui/Brazier.svelte` gana el estado (`off`, `embers`, `lit`) y la fracción de brasas.

**Por qué.** El nodo debe verse igual en el mapa (D61), en la recompensa (D63) y en la rama: un mismo objeto que se va encendiendo.

**Calidad.** Decorativo; la etiqueta de cada nodo sigue diciendo «Encendido» o lo respondido («2/5»).

Con esta entrega, dos arreglos de pantalla ancha: en la pantalla de título, la escena se funde con el fondo por los lados en vez de cortarse en seco; y el bosque en silueta del fondo llega hasta el borde derecho (se acababa al 78 % del ancho y en el ordenador se veía el corte).

## D65 · El brasero junta brasas mientras respondes

**Decisión.** En la pregunta, junto a los puntos de avance del nodo, está su brasero: a cada respuesta junta más brasas del color de la región, y al completar el nodo la recompensa lo enciende (D63). Los puntos respondidos y el actual también toman el color de la región.

**Por qué.** Cierra el ciclo del motivo: brasas mientras juegas, llama al terminar, fuego en el mapa.

## D66 · El Diario abre con la ficha del viajero

**Decisión.** El panel de nivel del Diario pasa a ser una ficha de personaje: el retrato del búho con sus accesorios y el número de nivel, el nombre del nivel, la experiencia con la barra por cuartos y lo que falta para el siguiente. Si el siguiente nivel trae un accesorio, un recuadro discontinuo enseña al búho con él puesto y dice qué gana («Al llegar a Buscador, tu búho gana: Farol»). Debajo, cuatro cifras: medallas, cartas, ramas completas y pasos cumplidos.

**Por qué.** El Diario es donde se mira lo conseguido; una ficha lo resume de un vistazo y deja a la vista la próxima recompensa, que es lo que anima a seguir.

**Calidad.** El retrato y la vista previa son decorativos; el texto da nivel, experiencia y recompensa. Las cifras son una lista de definiciones (`dl`). Textos nuevos en `ui.yaml` (`journal.reward.next`, `journal.stat.branches`, `journal.stat.steps`), pendientes de revisión.

## D67 · Ideas para tu vida, ejercicios guiados y «Tu plan»

**Contexto.** El dueño del proyecto pidió que, además de la gamificación, el juego ayude de verdad a la gente con su vida a medida que responde: proponer qué hacer, por región. Hasta ahora el juego describía (lenguaje de espejo) y solo invitaba a escribir un pequeño paso propio. Eligió: ideas para probar, ejercicios guiados y lecturas para profundizar; en cada rama, en una síntesis por región, en una pantalla «Tu plan» y al encender cada nodo; tono de invitación; las 12 ramas a la vez, en borrador.

**Decisión.**
- **Contenido nuevo** en `content/ideas/<rama>.yaml` (un fichero por rama, así que una rama nueva trae sus ideas sin tocar código): 81 ideas y 12 ejercicios guiados de 4–5 pasos, más una frase `propose` por región en `groups.yaml`.
- **Motor:** `evaluate_ideas` (Python y TS) devuelve las ideas que se cumplen, por prioridad, con las variables ligadas; reutiliza las condiciones de las reglas. `has` admite `item` (el campo contiene ese elemento) y `bind` pasa a ser opcional; `top_shared` acepta una sola afinidad con `min: 1` (su elemento más alto). Los fixtures incluyen ahora `ideas`.
- **Qué se enseña:** las ideas de un nodo solo cuando has respondido algo de ese nodo; la genérica de un nodo, solo si no hay otra más concreta.
- **Interfaz:** tarjeta de idea con rama, esfuerzo y «Me lo propongo» (crea un pequeño paso con la idea como origen y luego muestra «En marcha» o «Hecho»); «Una idea para tu vida» en la recompensa; «Ideas para probar» y el ejercicio en cada rama; pantalla «Tu plan» con los pasos en marcha, las regiones (frase, tres ideas y «ver más», ejercicios empezados) y lecturas para profundizar; pantalla de ejercicio guiado con pasos numerados guardados en las notas (`ej:<ejercicio>:<paso>`, sin cambiar el formato del estado) e imprimible. «Plan» entra en la barra superior y el cuaderno del mapa enlaza a «Tu plan · n ideas».

**Por qué.** Mirar ayuda, pero lo que cambia algo es probar. Las ideas convierten cada lectura en algo concreto y pequeño que hacer, con la misma regla del juego: nada se decide por el jugador, que elige qué se propone.

**Límites.** Invitaciones, nunca «deberías»; nada de salud mental, diagnósticos ni cifras de dinero; ideas cotidianas (pasear, escribir a alguien, ordenar la agenda). Las lecturas para profundizar son, por ahora, los enlaces ya verificados de cada crédito; añadir otras exige verificarlas antes.

**Calidad.** Validación: rama y nodo existentes, condiciones con el lenguaje de las reglas, variables ligadas y `item` dentro de los ejes de la lectura. Test de prioridad, de `has` con `item` y de ramas requeridas; paridad Python↔TS con los 19 fixtures; axe en 40 pantallas (Tu plan con y sin ideas, con pasos y el ejercicio). Todo el contenido nuevo (ideas, ejercicios, frases de región y textos de interfaz) es un borrador para revisar.

## D68 · Tu plan aconseja por dónde empezar y aprende de lo que pruebas

**Contexto.** Tras D67, «Tu plan» enseñaba muchas ideas a la vez, todas con el mismo peso, y no sabía qué pasaba después de probarlas. Las coincidencias y tensiones de la vista cenital, que son lo más personal del juego, no proponían nada.

**Decisión.**
- **Los hallazgos proponen.** Cada regla puede llevar `propose` (esfuerzo, título y texto, con las mismas variables): una invitación a partir de esa coincidencia o tensión. Las 16 reglas tienen la suya (borrador). Se ven en la vista cenital, bajo cada hallazgo («Qué puedes probar», plegado), y en «Tu plan» («Lo que proponen tus hallazgos»). La descripción del hallazgo sigue siendo de espejo; la propuesta va aparte. No cambia el motor.
- **Por dónde empezar.** Arriba de «Tu plan», como mucho tres propuestas con su porqué: la de una tensión de tu vista cenital; la mejor de tu rumbo (o la que más destaca si no hay rumbo); y una de unos minutos para empezar hoy. Nunca repite ni ofrece lo que ya te has propuesto.
- **¿Cómo te fue?** Al cumplir un paso nacido de una idea o de un hallazgo, el juego pregunta «Me sirvió / A medias / No encajó» (en «Pequeños pasos», justo después de cumplirlo, y en «Lo que has probado» de «Tu plan»). Según la respuesta, propone repetirlo un poco más grande, repetirlo más pequeño (la lógica del kaizen) u otra idea de la misma rama. Se guarda en las notas (`paso:<id>`), sin cambiar el formato del estado. «Tu plan» resume cuántas has probado y cuántas te sirvieron.
- **Menos ruido.** Las regiones de «Tu plan» se pliegan (abierta la de tu rumbo, o la primera) con su recuento de ideas y ejercicios; los hallazgos enseñan dos y el resto bajo «ver más»; las lecturas se pliegan. La página pasa de unas 13 pantallas a unas 7 con una partida completa.

**Por qué.** Muchas ideas sin orden paralizan; tres con su porqué invitan a empezar. Y la ayuda sirve de verdad si se ajusta a lo que le pasa a cada persona al probar: lo que funciona se amplía, lo que no se cambia.

**Calidad.** La validación comprueba que las variables de `propose` estén ligadas por la condición de la regla; tests de que cada rama activa trae ideas y ejercicio y de las variables sueltas. axe en 42 pantallas, más la vista cenital con las propuestas desplegadas. Textos nuevos (propuestas de las reglas y `plan.*`, `outcome.*`, `cenital.try`), pendientes de revisión.

## D69 · Prácticas con fuente, el búho pregunta por los pasos atascados y el plan se imprime

**Decisión.**
- **Fuentes verificadas.** Una idea o un ejercicio puede llevar `source` (etiqueta y enlace) cuando se apoya en una práctica publicada. Se añadieron nueve, comprobadas una a una antes de enlazarlas: cinco prácticas de Greater Good in Action (UC Berkeley: Three Good Things, Gratitude Letter, Use Your Strengths, Savoring Walk y Best Possible Self), el artículo de Jim Collins sobre la lista de «dejar de hacer», la web oficial de Tiny Habits (BJ Fogg), la charla TED de Csikszentmihalyi sobre el flujo y la guía «Aprendemos a planificar nuestras finanzas personales» del Banco de España. Se ven como «Para saber más» en la tarjeta de la idea y en el ejercicio, y reunidas en «Tu plan › Para profundizar › Prácticas en las que se apoyan tus ideas», junto a las obras de cada rama. Las que están en inglés lo dicen en la etiqueta. Abrirlas cuenta como fuente abierta.
- **Pasos atascados.** Si un pequeño paso lleva siete días o más en marcha, el búho lo menciona en el cuaderno del mapa («Llevas 12 días con…») e invita a hacerlo más pequeño o dejarlo sin culpa.
- **Imprimir mi plan.** «Tu plan» tiene un botón para imprimirlo o guardarlo en PDF, sin los botones de acción.

**Por qué.** Las ideas son nuestras, pero varias nacen de prácticas con autor: enlazarlas da crédito y permite profundizar a quien quiera. Y el acompañamiento no termina al proponerse algo: lo que se atasca necesita un recordatorio amable, no una alarma.

**Calidad.** Las fuentes son modelos `Link` validados (URL http/https). Enlaces dentro del bocadillo del búho en tinta sobre pergamino para que tengan contraste. axe incluye el mapa con un paso de hace días.

## D70 · Lecturas en español primero

**Contexto.** El dueño del proyecto pidió priorizar lo que está en español, que es lo que usa casi toda la gente. Tras D69, la mayoría de las fuentes de las ideas estaban en inglés.

**Decisión.** Se buscaron y verificaron, una a una, fuentes en español, y se cambiaron o añadieron:
- **Prácticas de las ideas y ejercicios:** «Tres cosas buenas» (University of Utah Health, en español); «Cuatro grandes estrategias de gratitud» (Greater Good, traducción en DailyGood); el «Inventario de fortalezas personales» del VIA Institute on Character (PDF en español); el Enquiridión de Epicteto y la Ética a Nicómaco de Aristóteles (textos.info, en español); la traducción al español del artículo de Ryan y Deci (2000) en la web de la teoría de la autodeterminación; las primeras páginas de «El hombre en busca de sentido» (Herder); las charlas TED de Csikszentmihalyi y Sinek en su página en español; y «El método Ikigai» (Debolsillo). Quedan en inglés cuatro sin alternativa fiable en español (Jim Collins, Savoring Walk, Best Possible Self y la web de Tiny Habits, cuya etiqueta indica el libro en español, «Hábitos mínimos», de Urano).
- **Créditos de las ramas:** Flow, Autodeterminación, Las tres vías del sentido, La dicotomía del control, La vida buena, Círculo Dorado e Ikigai suman al menos un enlace en español. Se añaden al final para no mover los índices de las fuentes abiertas (`rama:índice`).
- **Orden de lectura:** en el Grimorio y en «Tu plan», los enlaces en español se muestran primero (`lib/links.ts`, conserva el índice original); en «Prácticas en las que se apoyan tus ideas», las que están en inglés van al final.

**Por qué.** Una lectura que no se entiende no ayuda. Las fuentes en inglés se mantienen solo cuando no hay una alternativa en español igual de fiable, y lo dicen en su etiqueta.

**Calidad.** Cada enlace se abrió antes de añadirlo. Test de `spanishFirst`.

## D71 · Más lecturas en español: las ramas que faltaban

**Contexto.** Tras D70 quedaban cinco ramas sin ninguna obra en español en su crédito (Rueda, El Foco, Las cuatro zonas, Tres vidas posibles y Los cinco pilares) y cuatro prácticas con fuente solo en inglés.

**Decisión.**
- **Prácticas:** el paseo de «Diez minutos de paseo» enlaza a «Saborear en psicología positiva» (PositivePsychology.com, en español); los hábitos mínimos («Un hábito de un minuto» y «Una semana de equilibrio») enlazan a un artículo de El Tiempo sobre el método de BJ Fogg, con el título del libro en español («Hábitos mínimos», Urano); «Si nada pesara» enlaza a la hoja «Mi mejor yo posible» de The Wellness Society, en español. Solo queda en inglés el artículo de Jim Collins sobre la lista de lo que dejar de hacer: no hay traducción fiable.
- **Créditos:** El Foco cita la edición española, «Empresas que sobresalen» (Deusto), con la ficha del autor en Planeta de Libros; Los cinco pilares cita «La vida que florece» y suma la explicación del modelo en PositivePsychology.com en español; Tres vidas posibles suma un artículo de Forbes España sobre el método; Las cuatro zonas indica el título en español («Tu gran salto»), sin enlace porque no se encontró una ficha editorial fiable; el enlace en español de la Rueda lo dice en su etiqueta para que se ordene primero.
- Los enlaces nuevos van al final de `credits.links` (D70) para no mover los índices de las fuentes abiertas.

**Por qué.** Las doce ramas tienen ya al menos una lectura o una obra identificada en español, y todas las prácticas salvo una se pueden leer en español.

**Calidad.** Cada enlace se abrió o se comprobó en búsqueda antes de añadirlo (PositivePsychology.com no deja abrir sus páginas desde aquí; se verificaron por su contenido indexado).

## D72 · Móviles estrechos sin cortes

**Contexto.** Una revisión a 320, 360 y 375 px encontró tres fallos: la portada abría scroll lateral (la escena sangraba 32 px pero solo hacia la derecha), el título «Autodeterminación» se salía de la cabecera de su rama y, en la cabecera del juego, el nombre del nivel y la experiencia se quedaban sin sitio («Guardi…», «371…») porque los cinco iconos de navegación ocupan casi todo el ancho.

**Decisión.**
- La escena de la portada sangra lo mismo por los dos lados, y `html, body` recortan el desbordamiento lateral (`overflow-x: clip`, que no rompe `position: sticky`).
- Los `h1` escalan con el ancho (`clamp`) y parten palabras largas con guion (`hyphens: auto`, la página es `lang="es"`); la cabecera de la rama usa `minmax(0, 1fr)` para que el título pueda encoger.
- Hasta 380 px, la navegación baja a su propia fila en la cabecera.
- Los porcentajes llevan un espacio de no separación («100 %» no se parte).
- La prueba de accesibilidad del CI (`web/e2e/a11y.py`) comprueba además, en cada una de sus pantallas, que ningún texto se sale por un lado a 320 px. Como el HTML ya no deja hacer scroll lateral, el fallo se busca elemento a elemento (la decoración en SVG o `aria-hidden` puede sangrar a propósito).

**Por qué.** Muchos móviles Android miden 360 px de ancho; un texto cortado o un scroll lateral hacen que el juego parezca roto justo en la primera impresión.

## D73 · Recompensa más corta, seguir siempre a mano

**Contexto.** Al encender el primer nodo, la pantalla de recompensa medía casi dos pantallas y media en un móvil: una tarjeta por cada rama que avanzaba (el primer nodo mueve cuatro), los logros y, al final, «Siguiente nodo». El botón que sostiene el ritmo del juego quedaba muy abajo.

**Decisión.**
- Las ramas que avanzan van en un solo panel, una fila por rama (nombre, «0 % → 25 %» y su barra).
- En el móvil, «Siguiente nodo» y «Ver la rama» quedan fijos al pie de la pantalla mientras se lee la recompensa; «Árbol» sigue debajo, en su sitio.
- «Una idea para tu vida» pasa a ser un `h2`: la tarjeta de la idea usa `h3` y faltaba el nivel intermedio (lo marcaba axe).
- La prueba de accesibilidad del CI suma la pantalla de recompensa: contesta con el teclado hasta encender un nodo y falla si no llega.
- Los títulos de las preguntas ya no se parten con guion (D72 lo había aplicado a todos los `h1`); solo el nombre de la rama, y solo en palabras de 12 letras o más.
- `estrella simulate` informa también de las ideas para tu vida (D67): cuántas recibe cada jugador al terminar y en qué porcentaje salta cada una, con aviso de las que nunca saltan. Hoy saltan todas.

**Por qué.** La recompensa celebra, pero no debe frenar: quien quiere seguir jugando lo hace con un toque, y quien quiere leer la idea o los logros tiene todo a la vista.

## D74 · Recordatorio de un pequeño paso en el calendario

**Contexto.** Un paso pequeño se olvida fácil, y el juego no puede avisar: no hay servidor ni notificaciones (coste 0 €, datos solo en el navegador). La única ayuda para volver era el aviso del árbol para los pasos con más de una semana, y solo se ve si se abre el juego.

**Decisión.** Cada paso en marcha, en «Pequeños pasos», tiene un plegable «Recordármelo en el calendario» con tres botones: mañana, en 3 días o en una semana. Cada uno descarga un fichero `.ics` (RFC 5545) generado en el navegador (`lib/ics.ts`): un evento de 15 minutos a las 19:00 en hora local («flotante»), con aviso al empezar, el texto del paso como título y un enlace a `#/pasos`. Un texto bajo los botones dice qué pasa: se descarga un archivo y no se envía nada a ningún sitio.

**Por qué.** El calendario de la propia persona es el único recordatorio que funciona sin backend y sin pedir permisos. El texto del paso sale del navegador solo dentro de un fichero que descarga quien juega, igual que la exportación de la partida.

**Calidad.** Tests del escape de texto, del plegado de líneas a 75 octetos sin partir caracteres UTF-8, de las líneas CRLF y del cálculo de la fecha al cambiar de mes. El fichero descargado se comprobó con la librería `icalendar` de Python. La prueba de accesibilidad del CI abre el plegable.

## D75 · Al llegar a la cumbre, el plan pasa a primer plano

**Contexto.** Con los 29 nodos encendidos, el árbol se quedaba sin botón principal: desaparecía «Continuar el viaje» y lo que quedaba era «Tu plan · 59 ideas» como botón secundario, entre otros iguales. Justo cuando el juego tiene más que ofrecer para la vida de quien juega, no decía qué hacer.

**Decisión.**
- El búho añade: «Ya conoces el mapa entero. Ahora toca caminarlo: tu plan reúne lo que tus respuestas te proponen probar, empezando por tres».
- «Abrir tu plan» pasa a ser el botón principal, en el mismo sitio que tenía «Continuar el viaje» (fijo al pie en el móvil, en el panel lateral en escritorio).
- Si aún no hay ninguna instantánea, una línea invita a guardar cómo estás hoy en «Tu evolución» para compararlo dentro de unos meses.

**Por qué.** El final del mapa es el principio de lo que importa (D67): probar ideas, dar pasos y volver a mirarse más adelante.

## D76 · El búho va del campamento a la cumbre

**Contexto.** «Continuar el viaje» no seguía el camino del mapa: en cada paso elegía el nodo que más progreso repartía entre ramas (con bonus por cruzar umbrales y penalización por repetir rama). Era una regla de antes del mapa de arriba abajo (D41). Con el mapa, el resultado no tenía sentido: el primer nodo de una partida sin rumbo era Las cuatro zonas (el 18.º de 29, en El Crisol) y, en una partida típica, el búho retrocedía 13 veces y saltaba nodos 17 veces; en los saltos largos aparecía de golpe en otro sitio. Con 40 jugadores al azar, ese orden no ganaba casi nada frente al orden del camino: 2 hallazgos tras 8 nodos en los dos casos, y la mitad de las ramas con lectura en el nodo 13 frente al 12 (todas, en el 26 frente al 29).

**Decisión.** El viaje sigue el camino: regiones por su `order`, ramas por su `order` dentro de la región y nodos en orden (`Index.path` en Python y TS). El siguiente nodo es el primero de ese camino con preguntas sin contestar ni saltar; si solo quedan saltadas, se vuelven a ofrecer. Jugar por tu cuenta una rama más adelante (desde el mapa o desde la rama) no mueve el viaje.

El rumbo deja de reordenar el viaje: «Tu plan» le sigue dando prioridad y el árbol ofrece el atajo «Ir a {constelación}», que abre su primera rama pendiente mientras le quede algo y el búho no esté ya en ella. La presentación lo dice al final («… queda más adelante: en el árbol tienes un atajo»), y los textos de «¿Qué te trae aquí?» y de Ajustes lo explican.

**Qué desaparece.** La puntuación del siguiente nodo, la penalización por variedad y el desempate con mulberry32 en esa función (mulberry32 se sigue usando en otros desempates). Sus dos tests se sustituyen por uno que recorre el juego entero y comprueba que el búho visita los 29 nodos en el orden del camino, que el rumbo no lo cambia y que jugar una rama más adelante no mueve el viaje.

**Estado.** Ningún cambio de formato: el siguiente nodo se deriva. Las partidas guardadas siguen valiendo; el búho pasa a esperar en el primer nodo pendiente del camino.

## D77 · Un Ikigai completo con sus propias preguntas, y dibujado con ellas

**Contexto.** Al terminar los tres nodos del Ikigai, la rama se quedaba en un 63 % «En camino»: «Lo que sabes hacer bien» (talento) solo se preguntaba en El Foco, y «Lo que el mundo necesita» y «Por lo que te pagarían» tenían 3 preguntas propias para 4 de evidencia. Hacían falta seis nodos de tres ramas, y la rama no decía cuáles. Además, el diagrama era genérico: cuatro círculos con su nombre y un punto en el centro; lo contestado aparecía solo en paneles debajo. Y el orden de los círculos estaba mal para el Ikigai: en el corro, Misión y Profesión quedaban en diagonal y solo se tocaban en el centro.

**Decisión.**
- **El don** pasa al Ikigai: el nodo de talento (las cuatro preguntas que antes eran «El filo» de El Foco) es el segundo nodo del Ikigai, entre La llama y El clamor. Necesidad y sustento piden 3 de evidencia, las que tienen sus nodos. Con sus cuatro nodos, el Ikigai queda completo. Las preguntas y sus ids no cambian, así que las partidas guardadas siguen valiendo; la idea «Preguntar por tu filo» se mueve con su nodo y conserva su id (los pasos guardados la siguen encontrando).
- **El Foco** se queda con «El motor» y toma la pasión y el talento del Ikigai, justo antes en el camino: en el viaje se completa en el mismo nodo que antes (el 5.º).
- **Puentes en el modo rama.** Si los nodos de una rama están hechos pero le falta una dimensión que se pregunta en otra, «Subir esta rama» lleva al primer nodo del camino que la alimenta (`next_node` con `lens_id`, en Python y TS). La rama lo explica: «Tus nodos de esta rama están hechos. Para completarla falta pasión y talento… El siguiente paso es «La llama», de Ikigai: lo que contestes cuenta en las dos», con el botón «Ir a «La llama»».
- **El diagrama, con lo tuyo.** En cada círculo, su nombre y lo que más pesa en él; en cada cruce con nombre (Pasión, Misión, Vocación, Profesión), el nombre, marcado con ✦ cuando ese cruce tiene algo; en el centro, lo que está en los cuatro, sobre un disco de luz. Los círculos del Ikigai van en el orden del corro (amas, necesita, pagarían, sabes) para que cada cruce con nombre sea entre vecinos, y llevan nombres propios del Ikigai (`circle_names`: «Lo que amas», «Lo que sabes hacer bien»…). Cada dimensión tiene su color en todas las ramas (lo que amas, rojo; lo que sabes hacer, ámbar…).

**Calidad.** Un test comprueba que el Ikigai se completa con sus cuatro nodos y que El Foco cruza sus puentes hasta completarse. Fixtures y calibración regenerados: el Ikigai se completa en el nodo 4 del viaje (antes, el 6).

## D78 · Cada rama, completa al terminarla en el viaje

**Contexto.** Tras D77 se revisó qué pasa con cada rama al encender sus propios nodos. Dos se quedaban a medias como le pasaba al Ikigai: Los cinco pilares, en 93 % «provisional», porque el logro pedía 3 de evidencia y la rama solo tiene 2 preguntas de logro (la tercera venía de la Autodeterminación, que va después en el camino); y Flow, en 90 %, porque el foco pedía 2 y tiene una pregunta propia (la otra, el reloj de Los cinco pilares, va antes en el camino, así que en el viaje sí llegaba, pero jugándola sola no). El Foco, Círculo Dorado y Las cuatro zonas dependen a propósito de preguntas del Ikigai, que va antes en el camino, y lo explican con su botón «Ir a…» (D77).

**Decisión.** `perma.a` pide 2 y `flow.foco` pide 1: lo que preguntan sus nodos. Las preguntas puente siguen sumando. Un test nuevo recorre el viaje entero con respuestas al azar y exige que cada rama esté completa al encender su último nodo; así, una rama nueva hacia las 28 no puede repetir el problema sin que el CI lo diga.

## D79 · Barra de pestañas al pie en el móvil

**Contexto.** En el móvil, la cabecera llevaba a la vez el retrato, el nivel, la experiencia y seis iconos. A 360–414 px el nombre del nivel se cortaba («Guardián de la…») y, hasta 380 px, los iconos tenían que bajar a una segunda fila (D72). Además, arriba quedan lejos del pulgar.

**Decisión.** Hasta 640 px, la navegación es una barra de pestañas fija al pie: Árbol (el mapa, como primera pestaña), Plan, Cenital, Grimorio, Diario y Ajustes, cada una con icono y nombre. Arriba quedan el retrato, el nombre del nivel entero y la experiencia. En escritorio no cambia nada. Lo que se fija al pie (el botón principal del árbol, los botones de la recompensa, el aviso de logro y «Volver al búho») se apoya ahora encima de la barra con `--tabbar`, su alto, y la página deja ese hueco al final. La cabecera pierde el desenfoque de fondo en el móvil, porque un `backdrop-filter` haría que la barra fija se colocara respecto a la cabecera y no a la pantalla.

## D80 · Al terminar una rama, su lectura aparece en la recompensa

**Contexto.** Al encender el último nodo de una rama, la recompensa solo decía «Rama completa» en letra pequeña y el búho invitaba a «echarle un vistazo»: el resultado (el Ikigai dibujado, la Rueda, la frase del Círculo Dorado…) quedaba a un toque de distancia, y quien pulsaba «Siguiente nodo» no lo veía nunca. Es el momento de mayor recompensa del juego y no enseñaba nada.

**Decisión.**
- Cuando un nodo deja terminada una rama, la recompensa muestra un panel «Tu lectura de {rama}» con el dibujo de la lectura hecho con las respuestas (`ReadingView` con `compact`: sin paneles de detalle ni edición), una línea de resumen y el enlace «Verla con todo detalle». Vale para los seis tipos de lectura.
- **Terminada** = completa *y* con todos sus nodos encendidos. Las cuatro zonas ya está al 100 % cuando se acaba el Ikigai (comparten pasión y talento), y antes el búho la daba por completada, y a El Crisol por recorrido, sin haber pasado por ella. Ahora la rama y su región se celebran al encender su propio nodo.
- El búho dice «Has completado {rama}. Aquí tienes su lectura, hecha con lo que has contestado».
- La prueba de accesibilidad del CI suma esta pantalla: contesta el último nodo de la Rueda y falla si la lectura no aparece.

**Pendiente de decidir.** En el mapa y en la página de la rama, Las cuatro zonas sigue marcando 100 % «Completa» antes de jugar su nodo, porque el estado sale solo de la evidencia. Cambiarlo es tocar el motor (que «completa» exija los nodos propios).

## D81 · El Ikigai como mapa de tus respuestas

**Contexto.** Tras D77, el dibujo de los círculos enseñaba un nombre por círculo (lo que más pesaba) y una ✦ en los cruces que compartían algo; qué compartían, y todo lo demás, se leía en paneles debajo: uno por círculo, otro por cruce y otro por lo que estaba «casi en el centro». El dibujo no era la lectura, y además engañaba un poco: lo que más pesaba en un círculo salía en su lóbulo aunque estuviera también en otros.

**Decisión.**
- **El dibujo es un mapa.** Cada dominio que está arriba en algún círculo aparece una vez, en la zona que le corresponde por los círculos donde está: lóbulo (uno), cruce entre vecinos (dos), cuña pegada al centro (tres de cuatro) o centro (todos). Con cuatro círculos en corro, dos opuestos solo se tocan en el centro: lo que está solo en esos dos va en los dos lóbulos. Si no caben todos en una zona, el último rótulo dice cuántos faltan («+2»). La lógica vive en `ui/vennMap.ts`, con tests.
- **Nombres cortos.** Los dominios llevan `short` en su catálogo (una palabra: «Enseñar», «Tecnología»…), que es lo que cabe en un dibujo. Opcional: si falta, se usa el nombre.
- **Elemento a elemento.** Bajo el dibujo, «Lo tuyo, círculo a círculo» (`ui/VennList.svelte`) sustituye a los paneles por círculo, por cruce y de «casi en el centro»: cada dominio con un punto por círculo (relleno si está), lo que significa ese lugar y una frase natural hecha con `circle_phrases` de la rama («Lo amas, el mundo lo necesita y se te da bien» / «…le falta que te paguen por ello»). Primero los que están en más círculos; los de un solo círculo, plegados. Es también la versión en texto del dibujo para lectores de pantalla.
- **El Foco** usa el mismo mapa y la misma lista. Su foco se elige por afinidad mínima y puede no estar arriba en los tres círculos: el mapa lo da por presente en todos y lo dibuja en el centro, para no decir a la vez «Tu foco» y «le falta…».
- **Planos de cuatro zonas** (Las cuatro zonas, La dicotomía del control): cada marca lleva al lado su nombre corto si cabe sin pisar otra marca, otro rótulo ni el borde (`ui/quadLabels.ts`, con tests); si no cabe, se queda sin rótulo y el nombre se lee en las tarjetas. El catálogo de asuntos también lleva `short`.

**Por qué.** Era la petición literal: un Ikigai hecho con lo que se ha respondido y una representación interesante. Y el motor no cambia: todo sale de la lectura que ya se calculaba.

## D82 · Temas que cruzan ramas

**Contexto.** La vista cenital es el final del viaje, y con una partida completa podía quedarse en «Aún no hay coincidencias a la vista» y una tensión: las reglas (D15) solo hablan cuando se cumple una condición concreta. Mientras tanto, la pestaña «Perfil» enseñaba 40 barras, rama por rama, sin cruzarlas, cuando varias miden casi lo mismo con otras palabras: la gente cercana aparece en la Rueda (familia, pareja, amistad), en Los cinco pilares (relaciones), en Autodeterminación (vínculo), en Las tres vías del sentido y en La vida buena.

**Decisión.**
- **Seis temas declarados** en `content/themes.yaml`: Vínculos, Sentido, Trabajo y logro, Rumbo propio, Disfrute y entrega, y Cuerpo, dinero y hábitos. Cada uno lista las escalas que lo miran; una escala solo puede estar en un tema y un tema tiene que cruzar al menos dos ramas activas (lo comprueba `validate`). Las escalas de «Tres vidas posibles» quedan fuera: comparan vidas imaginadas, no la de hoy.
- **Una voz por rama.** El motor (`compute_themes` / `computeThemes`, con paridad en los fixtures) hace la media de las escalas de cada rama dentro del tema. Con dos voces o más calcula la media, la distancia entre la más alta y la más baja, y un estado: `agree-high`, `agree-mid`, `agree-low` (distancia ≤ `agree`), `split` (distancia ≥ `split`) o `mixed`. Con menos de dos voces el tema no dice nada. Sale en `derive(...)["themes"]`; no toca progreso, reglas ni estado guardado.
- **Umbrales en el YAML** (`high` 65, `low` 40, `agree` 25, `split` 55), calibrados con la sección 7 de `docs/calibracion.md`: con respuestas al azar, «chocan» salta en un 15–19 % de las partidas en los temas de tres ramas o más. Las respuestas reales están más correlacionadas, así que debería saltar menos.
- **En la pantalla** (`ui/Themes.svelte`, pestaña «Hallazgos»): cada tema es una regla de 0 a 10 con un punto por rama, del color de su región, y una banda que une el más bajo con el más alto; debajo, una frase en lenguaje de espejo y «Rama a rama» con las escalas y su nota. Primero los que chocan, luego los que coinciden en un extremo; los que coinciden a media altura se juntan en un panel con una línea por tema (`ui/themes.ts`, con tests).

**Por qué.** Es lo que promete el nombre: mirar todas las ramas a la vez. Siempre hay algo que leer al terminar, sale de respuestas que ya se dieron (ni una pregunta más) y sigue siendo contenido declarado: un tema nuevo es YAML. No es una conexión implícita (D5): solo compara escalas ya calculadas y lo dice a la vista.

**Pendiente de revisión.** Nombres, descripciones y reparto de las escalas entre temas; las cinco frases (`theme.*` en `content/ui.yaml`); los umbrales.

## D83 · Las respuestas de un nodo encendido van plegadas

**Contexto.** La página de una rama listaba todas sus preguntas con su respuesta bajo cada nodo. Con la rama completa, en un móvil eso eran más de 4.000 px («Los cinco pilares») para llegar al final, y la lectura y las ideas quedaban enterradas en una lista que casi nunca se consulta.

**Decisión.** Un nodo encendido enseña su nombre, su estado y «Ver tus respuestas (n)», que despliega la lista con «Cambiar». Un nodo sin encender sigue enseñando sus preguntas abiertas, porque ahí sí hay algo por hacer.

**Por qué.** La página pasa a leerse de un vistazo (un 30 % más corta en «Los cinco pilares») sin perder nada: las respuestas siguen a un toque.

## D84 · En el móvil, responder siempre está a mano

**Contexto.** Al recorrer el viaje como alguien nuevo en un móvil, la pantalla de pregunta fallaba justo en lo que más se repite. En las preguntas de elegir varias (31 de 104, con 9 a 12 opciones) no se decía cuántas se podían elegir hasta llegar al contador, bajo la última opción; y «Continuar» quedaba unos 400 px por debajo de la pantalla, tapado además por la barra de pestañas. Cada una de esas preguntas pedía elegir, bajar, pulsar.

**Decisión.**
- **La barra de responder ocupa el sitio de las pestañas.** Hasta 640 px, mientras hay una pregunta en pantalla, «Continuar», «Matizar» y «Saltar» van fijos al pie y las pestañas se esconden (se vuelve al mapa con «← Árbol», arriba). En la recompensa vuelven las pestañas. `Play.svelte` marca `html[data-play]` mientras dura la pregunta; la barra va fuera de la sección animada, porque una animación con `transform` la dejaría fija respecto a la sección y no a la pantalla.
- **El contador viaja en el botón.** Donde se eligen varias, «Continuar» lleva «2/3» en el móvil: se ve cuántas llevas sin subir ni bajar.
- **La instrucción va antes de las opciones:** «Elige hasta 3.» en las de elegir y «Toca tus 3 primeras, por orden.» en la de ordenar (`chips.hint`, `rank.hint`).
- **«Matizar» lleva hasta el cuadro de texto** y lo enfoca: con muchas opciones se abría fuera de la pantalla.
- La línea que explica el teclado solo se enseña donde hay ratón (`hover`).

**Por qué.** Es la pantalla que se ve 104 veces. En escritorio no cambia nada.

**Pendiente de revisión.** Los dos textos nuevos (`chips.hint`, `rank.hint`).

## D85 · Las cuatro zonas se completa al pasar por ella

**Contexto.** La rama necesitaba 4 de talento y 4 de pasión, justo lo que trae el Ikigai. Al terminar el Ikigai, «Las cuatro zonas» aparecía completa en el mapa sin haberla visitado, tres regiones antes de llegar a ella. D80 lo tapaba en la recompensa («terminada» = completa y con sus nodos encendidos), pero el mapa y la página de la rama seguían diciendo 100 %.

**Decisión.** Sube a 6 y 6 (`content/lenses/genio.yaml`): 4 llegan por el Ikigai y 2 por su propio nodo. Tras el Ikigai queda en un 67 %, con lectura provisional; se completa al encender su nodo. Si alguien empieza por ella, el modo rama la lleva después a los nodos del Ikigai que le faltan (D77). Un test recorre el camino y exige que ninguna rama de más adelante esté completa antes de pasar por ella.

**Por qué.** Es contenido, no motor: «completa» sigue significando lo mismo para todas las ramas y el mapa deja de celebrar un sitio al que no se ha ido. Las partidas guardadas no se rompen: quien ya tenía el Ikigai y no esta rama la verá en provisional, que es lo cierto.

## D86 · El árbol dice adónde vas y pliega lo que no toca

**Contexto.** Segunda parte del recorrido como jugador nuevo (D84): el árbol, que es la pantalla entre nodo y nodo.
- La tarjeta de la rama en la que estás salía descolocada (el emblema arriba a la derecha, el nombre debajo, la firma cortada): su clase `here` heredaba el punto de color pensado para la frase del búho, que entraba en la rejilla como una celda más.
- «Continuar el viaje» no decía adónde llevaba.
- Bajo el mapa, el cuaderno de ruta listaba las doce ramas de las cinco regiones: en un móvil, 2.400 px más después de un mapa que ya enseña lo mismo.
- En escritorio, con doce opciones, «Continuar» también quedaba fuera de la vista.

**Decisión.**
- La tarjeta de la rama actual se marca con `now` y recupera su forma.
- **El botón dice el destino:** «Continuar el viaje» y, debajo, la rama y el nodo («Ikigai · La llama»), tanto en el botón que viaja con el mapa como en el del cuaderno de ruta.
- **Regiones plegables.** Cada región del cuaderno de ruta es un botón que la abre o la cierra (`aria-expanded`), con su contador de nodos y su «ver en el mapa» siempre a la vista. En pantallas estrechas solo empieza abierta la región en la que estás; en anchas, todas.
- **Escritorio:** la barra de responder acompaña al bajar (`position: sticky`) y enseña también el contador de elegidas.

**Por qué.** El árbol en el móvil pasa de unos 5.900 px a unos 4.800 px sin quitar nada, y la pregunta «¿y ahora qué?» se contesta en el propio botón.

## D87 · El diario empieza por lo que has escrito

**Contexto.** Tercera parte del recorrido en el móvil (D84, D86): «Tu plan» y el Diario.
- En el Diario, lo único que escribe el jugador (sus frases y sus matices) quedaba al final, tras las diez medallas y las 29 cartas: unos 3.800 px más abajo.
- El álbum, en rejilla de tres, ocupaba él solo unos 2.500 px.
- En las cartas pequeñas, el nombre de rama «Autodeterminación» salía cortado.
- En «Tu plan», una región con un ejercicio decía «1 ejercicios», y las ideas que empiezan por un hueco salían con minúscula inicial («el dinero» te pesa…).

**Decisión.**
- **Lo escrito, primero.** Si hay frases o matices, van justo después de la ficha del viajero; los matices, del más reciente al más antiguo, tres de entrada y un botón para ver todos. Si aún no hay nada escrito, la invitación a matizar sigue al final.
- **Álbum en tiras.** Hasta 640 px, cada región es una fila que se desliza de lado, con la cuarta carta asomando y su contador («7/7»). La tira solo recibe el foco del teclado si de verdad se desliza. En pantallas anchas sigue la rejilla.
- La comprobación de desbordamiento a 320 px ignora lo que va dentro de una tira marcada con `data-scroll-x`: deslizarse de lado ahí es a propósito.
- El nombre de rama de las cartas pequeñas se parte con guion en vez de cortarse.
- `plan.region.count.one` para el singular, y `sentenceCase` (`ui/text.ts`, con tests) pone la mayúscula cuando una frase empieza por un hueco entre comillas, en ideas, reglas y preguntas pequeñas.

**Por qué.** El Diario pasa de unos 4.200 px a unos 3.300 px con todo abierto, y lo que es del jugador deja de estar escondido detrás de lo que es del juego.

## D88 · El juego se adapta a quien lo juega

**Contexto.** Lo que el juego decía ya dependía de las respuestas (lecturas, reglas, temas, ideas con condición), pero **cómo** lo decía y en qué orden era igual para todos: el mismo búho, el mismo plan ordenado por una prioridad fija y las mismas pantallas para quien escribe en cada pregunta y para quien no escribe nunca, para quien vuelve a diario y para quien vuelve al mes. La petición es explícita: tiene que adaptarse a cada persona según lo que responde y según cómo lo usa.

**Decisión.**
- **Una capa propia**, `web/src/lib/adapt.ts`: funciones puras (contenido, estado, derivado, ahora) que leen lo que la partida ya guarda y devuelven señales (`usage`) y decisiones (`styleHint`, `paceHint`, `rankIdeas`, `bestLens`, `echo`, `crossedNow`, `welcomeBack`). No vive en el motor: depende del reloj y decide presentación, como ya hacía `ui/ideas.ts`. Tiene tests con contenido sintético.
- **Señales:** matices en las últimas 12 respuestas; nodos encendidos en la sentada (respuestas con menos de 30 minutos entre sí); días desde la última respuesta o paso; tamaño de lo que te propones (un paso cumplido cuenta doble); cómo te fue con las ideas de cada rama (+2 «me sirvió», +1 cumplido o a medias, −2 «no encajó»); fuentes abiertas.
- **Qué cambia** (tabla completa en `docs/definicion.md`): el búho ofrece Cronista a quien matiza y Equilibrado a quien tiene el cuadro abierto y no lo usa; devuelve lo que se repite en lo que eliges; avisa cuando un nodo deja cruzar un tema; recuerda el ritmo en sentadas largas; saluda al volver tras tres días. «Tu plan» ordena las ideas por su prioridad más lo aprendido (+8 por tu tamaño, hasta +12 o −18 por cómo te fue con esa rama), explica el porqué en «Por dónde empezar», abre la región por la que vas y deja «Para profundizar» abierto a quien abre las fuentes.
- **Reglas de la casa.** Como mucho una cosa por recompensa y en un panel aparte, para que se distinga de lo que es el juego. Ofrece, nunca cambia solo: el estilo se cambia con un botón y un «no» no vuelve a preguntarse (`settings.hints`). Todo lo que ha notado se lee en Ajustes, con su consecuencia, y se puede apagar (`settings.adapt: false`). Son ajustes opcionales: no suben el formato del estado (D28).
- **Lo que no toca:** el orden del viaje (D76), las puntuaciones, las lecturas ni el motor. No infiere nada sobre la persona: solo ordena y elige entre lo que ya existe, con umbrales fijos.

**Por qué.** Es adaptación de verdad sin romper las tres restricciones: 0 €, sin IA y sin que nada salga del navegador. Y es explicable: cada cambio tiene una señal contable detrás que el jugador puede leer.

**Pendiente de revisión.** Todos los textos `adapt.*`, `tree.back*`, `plan.why.worked` y `plan.why.usual` de `content/ui.yaml`, y los umbrales (40 % de matices, 12 respuestas, 3 repeticiones, 5 nodos, 3 días).

## D89 · Preguntas de profundización: cada persona recibe las suyas

**Contexto.** Tras D88 el juego adaptaba lo que decía y lo que proponía, pero las preguntas seguían siendo las mismas 104 para todos. Quien ponía un 2 en su salud recibía exactamente lo mismo que quien ponía un 9. La petición: que las preguntas se adapten, que lleguen hondo y que se haga con base profesional.

**Decisión.**
- **Preguntas condicionales** en `content/followups.yaml`, no una rama nueva. Cada una cuelga de preguntas del banco (`after`), tiene una condición (`when`), un porqué visible (`why`) y uno o varios reflejos (`reflect`). Con `each`, una plantilla se copia por pregunta madre (las ocho áreas de la Rueda, las siete escalas clave).
- **Siete tipos, cada uno con su base** (`docs/profundizacion.md`, con referencias verificadas): importancia (la importancia ordena, no pondera), apoyo y excepción (preguntas de escala y de excepción), palanca (un punto, no diez), escalera (*laddering*: de la actividad al valor), motivo (autoconcordancia) y contraste (elección forzada cuando todo sale igual). La redacción es propia; no se copia ningún ítem.
- **Motor en dos pasadas**, en Python y TypeScript con paridad: las respuestas de base deciden qué profundizaciones tocan (`fired_followups`); solo las respuestas a esas cuentan después. Así ninguna puede encender o apagar otra, y si la respuesta de origen cambia, la profundización deja de contar sin borrarse. Condición nueva `answer` (valor u opciones de una respuesta concreta), disponible también para reglas e ideas.
- **No tocan el progreso:** evidencia 0, no encienden nodos y no están en la lista de preguntas del nodo. Dan la experiencia de cualquier respuesta.
- **Tope de dos por nodo**, por prioridad y, a igualdad, la que nace de la respuesta más extrema. Las demás quedan en la página de la rama.
- **Importancia frente a satisfacción** (`compute_gaps`): «pide paso» (bajo y te importa mucho), «aparcado» (bajo y te importa poco) u «open». Ninguna nota cambia; solo decide qué va primero en «Tu plan» y qué se enseña en la rama y en la vista cenital.
- **Tres selecciones nuevas** en el perfil (`apoyos`, `palancas`, `motivos`, con sus catálogos) y ocho escalas `importa.*`. No pertenecen a ninguna rama.
- **Pantallas:** distintivo «A tu medida», la respuesta de la que nace y el porqué bajo la pregunta; «Lo que he entendido» en la recompensa; «Lo que pide paso», «Lo que has contado a fondo» y las pendientes en la rama.
- **Simulación:** sección 8 de `docs/calibracion.md`, con la carga por jugador y un aviso si alguna no salta nunca.

**Reglas de redacción.** Sobre lo bajo se pregunta «qué» o «cuándo», nunca «por qué». Un reflejo tiene que contener algo que solo esa persona respondió. Nada de diagnóstico, de síntomas ni de salud mental: el juego sigue siendo un espejo.

**Por qué así.** Es la forma de llegar hondo sin dejar de ser gratis, sin IA y sin sacar nada del navegador: la profundidad está en qué se pregunta, a quién y qué se devuelve, y eso se puede escribir. Y se queda como contenido: una profundización nueva es YAML.

**Lo que hay que saber.** Los estudios en que se apoya son sobre técnicas usadas por profesionales en conversación. Aquí se adaptan a un juego a solas con opciones cerradas: es inspiración razonada, no una intervención validada.

**Pendiente de revisión.** Todo `content/followups.yaml`, los tres catálogos nuevos, los textos `follow.*`, `gaps.*` y `plan.why.gap`, los umbrales (4 o menos, 4 a 6, 3 o menos, 70 y 30 de importancia) y el tope por nodo.

## D90 · Profundizaciones encadenadas, lo que va bien y una red de cuidado

**Contexto.** D89 llegaba a un solo nivel: una respuesta baja traía una pregunta y ahí acababa. Faltaban tres cosas que cualquier profesional haría: seguir el hilo de lo que se acaba de decir, preguntar también por lo que funciona, y saber qué hacer cuando casi todo viene bajo.

**Decisión.**
- **Cadenas de hasta tres.** Una profundización puede colgar de otra. La primera: área baja → cuánto te importa → (si 7 o más) cuánta confianza tienes en moverla un poco este mes → (si 4 o menos) qué se interpone. Importancia y confianza son las dos reglas de la entrevista motivacional; la confianza es autoeficacia, y por eso el reflejo de «importa mucho, confío poco» pide un paso tan pequeño que no pueda salir mal.
- **Motor por niveles** (Python y TS, con paridad): se resuelve nivel a nivel, y una hija solo toca si su madre toca, está respondida y cumple su condición. El perfil que decide sigue saliendo solo de las respuestas de base.
- **Tope:** dos por nodo y, si aparecen encadenadas al responder, hasta tres en total (`max_total`). El resto queda en la rama.
- **Cuidar.** Un 9 o un 10 en un área de la Rueda pregunta qué haces tú para que siga así. Suma en los mismos apoyos que el tipo *apoyo*: el perfil dice en qué te sostienes, no solo qué te falta.
- **Ramas nuevas cubiertas:** Flow (el reto aburre o supera), Tres vidas posibles (qué prueba pequeña de la vida libre cabe este mes) y el tema de la gente cercana cuando dos ramas no cuadran (*discrepancia*: la explicación la da quien responde).
- **Red de cuidado.** Con cuatro o más de siete señales muy bajas a la vez, la vista cenital y «Tu plan» enseñan una nota: esto es un juego y un espejo, y hablarlo con alguien de confianza o con un profesional suele ayudar más. Una vez, sin insistir, sin nota y sin nombre.
- **Pantallas:** la confianza acompaña a «Lo que pide paso»; «Lo que se interpone» en el perfil; «Lo que has contado a fondo», todo junto, en «Matices» de la vista cenital.

**Sobre la regla «nada de salud mental».** La red de cuidado no la rompe, pero la roza, y por eso queda señalada: no evalúa, no clasifica y no guarda nada; solo evita que el juego responda con un «prueba esta idea» a quien lo ha puesto casi todo al mínimo. Si se prefiere, se apaga quitando `care` del YAML.

**Carga.** Mediana de 7 preguntas de más con un perfil moderado y de 13 con respuestas al azar. La red de cuidado no llega a salir con respuestas al azar.

**Pendiente de revisión.** Las 28 profundizaciones nuevas, el catálogo `frenos`, los textos `care.*` y `gaps.row.conf`, los umbrales (7 de importancia para preguntar la confianza, 4 de confianza para el freno, 9 para cuidar, 50 puntos de discrepancia) y las siete señales y el mínimo de la red de cuidado.

## D91 · Del obstáculo al plan, coherencia con los valores y preguntas a tu ritmo

**Contexto.** Tras D90 la cadena se quedaba en nombrar el obstáculo, cuatro ramas seguían sin preguntas propias y el juego no reaccionaba a quien las saltaba. Además, la parte más útil de la cadena casi nunca llegaba en el viaje (por el tope) y desde la rama había que abrirlas de una en una, sin recibir el reflejo.

**Decisión.**
- **Plan «si aparece…, entonces…».** Cuarto eslabón: tras nombrar qué se interpone, qué harás cuando aparezca. Las cadenas pasan de tres a cuatro (motor en Python y TS, con paridad y fixture `with-chain`). El plan se guarda con un toque como pequeño paso.
- **Coherencia** (Círculo Dorado): cuánto se pareció la última semana a los tres valores elegidos y, si poco, dónde cabría un poco más. Es la única que recibe todo el que llega ahí.
- **Práctica** (La vida buena): qué rasgo practicar y en qué momento del día. **Huella** (Las tres vías del sentido): qué dejó una dificultad, solo a quien ya dijo que le enseñó. **Discrepancia** para El Foco (te enciende y no es sustento: ¿hueco o decisión?), para trabajo y logro, y para el sentido.
- **Desde la rama, el hilo sigue.** Al abrir una pregunta a medida en la rama, llegan seguidas las que cuelgan de ella y al final se devuelve lo entendido. «Lo que pide paso» enseña bajo cada área lo más hondo de su hilo.
- **A tu ritmo.** Quien salta dos preguntas a medida recibe una vez la oferta de dejarlas en la rama; el ajuste `settings.deep: 'later'` es opcional y no sube el formato del estado (D28).
- **Variable `{antes}`** en los textos: lo elegido en la pregunta madre.

**Límites que se mantienen.** Nada de diagnóstico; sobre lo bajo, «qué» o «cuándo»; la huella no presupone que una dificultad deba dejar algo. La base y las referencias nuevas (verificadas) están en `docs/profundizacion.md`.

**Carga.** 73 profundizaciones de dieciséis tipos. Mediana de 10 preguntas de más con un perfil moderado y de 16 con respuestas al azar: ha subido con cada vuelta y hay que mirarlo en las pruebas con personas.

**Pendiente de revisión.** Las 16 profundizaciones nuevas, el catálogo `planes`, los textos `follow.step.*`, `follow.closing`, `adapt.deep*`, y los umbrales (55 puntos de discrepancia, 4 de coherencia y de práctica, 7 de huella, dos saltos para la oferta).

## D92 · El hilo llega al plan en el viaje, y el plan se revisa

**Contexto.** Con el tope de D90 (dos y luego hasta tres), tras la primera tanda se abría otro hilo en vez de seguir el que estaba abierto: en la simulación, el freno se preguntaba a 0,1 jugadores de media y el plan a ninguno. Lo más útil de la cadena esperaba en la rama. Y un plan guardado como paso no volvía a mirarse.

**Decisión.**
- **El hilo primero.** Tras la primera tanda (dos), el viaje solo sigue lo que cuelga de lo ya preguntado, de una en una y lo más hondo antes, hasta cinco por nodo (`max_total: 5`). `pending_followups` recibe la lista de lo preguntado en vez de un número (Python y TS, con el mismo test en los dos). Lo demás espera en la rama, como antes.
- **¿Cómo fue el plan?** El paso que sale de un plan guarda su origen (`f:<profundización>:<opción>`, en `prompt`, sin tocar el formato del estado). Al cumplirlo se pregunta cómo fue: si sirvió, repetirlo; si no, «no encajó el plan, no tú» y un enlace para elegir otro «entonces».
- **Lo que te ha servido.** `plansWorked` (en `adapt.ts`, con test) recuerda los planes cumplidos y valorados con «me sirvió». Se enseña bajo la siguiente pregunta de plan y en Ajustes; respeta `settings.adapt: false`.

**Efecto medido.** La carga apenas cambia (mediana de 17 al azar, antes 16; 10 con perfil moderado, igual), pero ahora el freno y el plan se preguntan en el viaje a 0,4 jugadores de media cada uno: mismas preguntas de más, hilos cerrados.

**Base.** Seguir el progreso de una meta ayuda a alcanzarla (Harkin et al., 2016, en `docs/profundizacion.md`).

**Pendiente de revisión.** Los textos `outcome.plan.*`, `follow.worked` y `adapt.seen.plan`, y el tope de cinco.
