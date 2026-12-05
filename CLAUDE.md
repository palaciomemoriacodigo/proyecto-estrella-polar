# Estrella Polar

Web gamificada y estática (GitHub Pages) que convierte marcos de propósito en un
mapa de viaje ilustrado (estilo indie): del campamento, arriba, a la cumbre, abajo (D41). Hay 12 ramas
jugables (las 6 del MVP: Rueda del equilibrio, Ikigai, El Foco, Los cinco pilares, SDT y Círculo
Dorado, más Flow, Las cuatro zonas, Tres vidas posibles, Las tres vías del sentido, La dicotomía del control y La vida buena) y el objetivo es llegar a 28. Definición completa: `docs/definicion.md`. Decisiones
y su porqué: `docs/decisiones.md`.

## Restricciones que no se negocian
- Coste 0 €: sin backend, sin APIs de pago, sin analítica. Los datos del jugador solo viven en localStorage.
- Vista cenital con reglas fijas declaradas en `content/rules.yaml`. Sin LLM.
- **Español primero (D16):** casi todos los jugadores usarán español. Todo texto visible vive en `content/*.yaml`; `es` es obligatorio y `en` opcional (si falta, se muestra el español; el build solo avisa). No dediques esfuerzo a pulir el inglés salvo que se pida. En el frontend se usa `t('clave')` con la clave literal; el build falla si falta en `content/ui.yaml`.
- Cada rama tiene `credits` con autor, obra y al menos un enlace. El crédito nunca se bloquea.
- **Marcas (D32):** si el nombre de un marco es una marca registrada o solicitada (compruébalo antes de abrir la rama), la rama lleva un nombre propio y el original solo aparece en el crédito, con su aviso en `notice` y en `NOTICE.md`. Los ids internos (`erizo`, `perma`, `genio`, `odisea`…) no se cambian para no romper partidas.
- Preguntas y diagramas propios: no copiar ítems de cuestionarios publicados ni figuras de libros.
- Lenguaje de espejo, nunca de diagnóstico. Nada de salud mental, diagnósticos ni ingresos exactos.
- Escalable a 28 ramas: un marco nuevo es YAML. Solo un *tipo* de lectura nuevo requiere código (ver D1 en `docs/decisiones.md`).

## Arquitectura
- `content/`: YAML. `tools/` (Python 3.12, uv, pydantic v2) lo valida y lo compila a `web/public/content.json`. Ese fichero está en `.gitignore`: se genera.
- `tools/estrella/engine.py` es el **motor de referencia**. `web/src/engine/engine.ts` es su espejo y los dos deben dar resultados idénticos. `fixtures/` contiene estado → resultado esperado, lo genera Python y lo comprueba Vitest.
- El motor son funciones puras (contenido, estado) → resultado. El estado guarda solo respuestas, saltos, notas, fuentes abiertas, logros vistos, ajustes, instantáneas y pequeños pasos; todo lo demás se deriva.
- Estado en formato 3 (`web/src/state/storage.ts`; el 3 añadió los pequeños pasos, `steps`): si cambias su forma, sube `SCHEMA_VERSION`, añade una función en `MIGRATIONS` y un test de migración. Un ajuste nuevo *opcional* que las versiones antiguas ignoran (como `settings.focus`, `settings.sound`, `settings.gear`, `settings.motion`, `settings.adapt`, `settings.hints` o `settings.deep`) no sube la versión (D28). Nunca rompas partidas guardadas.
- `web/sw-plugin.ts` genera el service worker en el build (sin dependencias). Si añades ficheros a `public/` que deban funcionar sin conexión, añádelos a `PUBLIC`.
- `web/`: Svelte 5 (runes) + TypeScript + Vite. `src/state/game.svelte.ts` es el estado reactivo, `src/screens/` las pantallas y `src/ui/` los componentes SVG (mapa del mundo `WorldMap` + `worldLayout.ts`, viñetas de región `SceneStrip`, piezas ilustradas en `ui/scene/`, el guía, radar…).
- Paridad numérica: en Python las sumas se hacen con un bucle (no con `sum()`, que en 3.12+ compensa errores), las claves se ordenan igual y el desempate usa mulberry32.

## Comandos
- `cd tools && uv run estrella validate | build | fixtures [--check] | simulate [--out ../docs/calibracion.md]` y `uv run pytest`
- `cd web && npm run dev | check | test | build` (ejecuta antes `uv run estrella build` para tener `content.json`)
- Con `npx vite preview` en marcha: `cd tools && uv run --with playwright python ../web/e2e/a11y.py` y `../web/e2e/offline.py` (los ejecuta el CI).

## Forma de trabajar
- Sigue el roadmap de `docs/definicion.md`. v0.1 (Rueda), v0.2 (6 ramas), v0.3 (vista cenital) y v0.4 (miradas del mundo, frase editable, Rueda arrastrable) están hechas; la v1.0 va por la mitad: hechas la accesibilidad en el CI, el modo sin conexión, «Tu evolución», las ramas Flow, Las cuatro zonas, Tres vidas posibles, Tres vías del sentido, Dicotomía del control y La vida buena, el rumbo al empezar y los pequeños pasos (Kaizen, `content/steps.yaml`); faltan pruebas con personas (guía en `docs/pruebas.md`) y la revisión de textos (lista de lo pendiente en `docs/revision.md`: si cierras algo de ahí, táchalo).
- Tras tocar preguntas, pesos o reglas, ejecuta `estrella simulate` y revisa `docs/calibracion.md`. Una regla que salta en más del ~20 % de jugadores al azar probablemente es ruido; una que nunca salta, demasiado estricta.
- Los «top» de afinidades usan `top_with_ties` (empates incluidos, perfiles planos descartados): no cortes empates por orden alfabético.
- Cualquier contenido nuevo (preguntas, textos, reglas) se propone para revisión antes de darlo por bueno.
- Si cambias el motor, cámbialo en Python **y** en TS, regenera los fixtures con `uv run estrella fixtures` y revisa el diff. Los fixtures `rules-cover-*` se eligen solos para cubrir el máximo de reglas y reflexiones (D23).
- Cambios pequeños y con tests; el CI tiene que quedar en verde.
- Una mirada del mundo nueva es un YAML en `content/modifiers/` con crédito verificado y `reflections` (mismo lenguaje que las reglas, `when` opcional).
- Los temas que cruzan ramas (D82) viven en `content/themes.yaml`: escalas de varias ramas que miran lo mismo, con sus umbrales. Una rama nueva con escalas debería repartirlas entre los temas (o abrir uno); revisa la sección 7 de `docs/calibracion.md`.
- Preguntas de profundización (D89–D92): `content/followups.yaml`, con su base en `docs/profundizacion.md`. Solo las recibe quien cumple su `when`; cuelgan de preguntas del banco o de otra profundización (`after`, hasta cuatro encadenadas), dicen por qué (`why`) y devuelven un reflejo (`reflect`, el último sin condición). No aportan evidencia ni encienden nodos. Sobre lo bajo se pregunta «qué» o «cuándo», nunca «por qué»; nada de diagnóstico. La red de cuidado (`care`) es una remisión tranquila, no un cribado: no le pongas nota ni nombre. En el viaje, tras la primera tanda solo sigue el hilo de lo ya preguntado (`pending_followups`, igual en Python y TS). Tras tocarlas, mira la sección 8 de `docs/calibracion.md` (carga por jugador).
- El juego se adapta a quien lo juega (D88): `web/src/lib/adapt.ts` son funciones puras sobre lo que la partida ya guarda (fechas, matices, pasos y cómo fueron). Una adaptación nueva va ahí con su test, se enseña en Ajustes («Lo que ha notado») y respeta `settings.adapt: false`. No toca el orden del viaje ni las lecturas.
- Cada rama tiene sus ideas para probar y su ejercicio guiado en `content/ideas/<rama>.yaml` (D67): invitaciones, nunca diagnósticos; una rama nueva debe traer las suyas. Se muestran en la recompensa, en la rama y en «Tu plan» (`#/plan`).
- Un tipo de lectura nuevo se añade al modelo `Reading` (models.py), a `READINGS` (engine.py y engine.ts), a `IMPLEMENTED_READINGS` y como componente en `web/src/ui/`.
