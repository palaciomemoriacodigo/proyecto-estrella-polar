# Estrella Polar

Web gamificada y estática (GitHub Pages) que convierte marcos de propósito en un
árbol de habilidades de fantasía oscura, con la estrella polar en lo alto. El MVP
tiene 6 ramas (Rueda de la vida, Ikigai, Erizo, PERMA, SDT y Círculo Dorado) y
el objetivo es llegar a 28. Definición completa: `docs/definicion.md`. Decisiones
y su porqué: `docs/decisiones.md`.

## Restricciones que no se negocian
- Coste 0 €: sin backend, sin APIs de pago, sin analítica. Los datos del jugador solo viven en localStorage.
- Vista cenital con reglas fijas declaradas en `content/rules.yaml`. Sin LLM.
- Todo texto visible vive en `content/*.yaml` con `es` y `en`, y el español va por defecto. En el frontend se usa `t('clave')` con la clave literal; el build falla si falta en `content/ui.yaml`.
- Cada rama tiene `credits` con autor, obra y al menos un enlace. El crédito nunca se bloquea.
- Preguntas y diagramas propios: no copiar ítems de cuestionarios publicados ni figuras de libros.
- Lenguaje de espejo, nunca de diagnóstico. Nada de salud mental, diagnósticos ni ingresos exactos.
- Escalable a 28 ramas: un marco nuevo es YAML. Solo un *tipo* de lectura nuevo requiere código (ver D1 en `docs/decisiones.md`).

## Arquitectura
- `content/`: YAML. `tools/` (Python 3.12, uv, pydantic v2) lo valida y lo compila a `web/public/content.json`. Ese fichero está en `.gitignore`: se genera.
- `tools/estrella/engine.py` es el **motor de referencia**. `web/src/engine/engine.ts` es su espejo y los dos deben dar resultados idénticos. `fixtures/` contiene estado → resultado esperado, lo genera Python y lo comprueba Vitest.
- El motor son funciones puras (contenido, estado) → resultado. El estado guarda solo respuestas, saltos, notas, fuentes abiertas, logros vistos y ajustes; todo lo demás se deriva.
- `web/`: Svelte 5 (runes) + TypeScript + Vite. `src/state/game.svelte.ts` es el estado reactivo, `src/screens/` las pantallas y `src/ui/` los componentes SVG (árbol, estrella, radar).
- Paridad numérica: en Python las sumas se hacen con un bucle (no con `sum()`, que en 3.12+ compensa errores), las claves se ordenan igual y el desempate usa mulberry32.

## Comandos
- `cd tools && uv run estrella validate | build | fixtures [--check] | simulate [--out ../docs/calibracion.md]` y `uv run pytest`
- `cd web && npm run dev | check | test | build` (ejecuta antes `uv run estrella build` para tener `content.json`)

## Forma de trabajar
- Sigue el roadmap de `docs/definicion.md`. v0.1 (Rueda) y v0.2 (6 ramas) están hechas; la siguiente es la v0.3 (vista cenital).
- Tras tocar preguntas o pesos, ejecuta `estrella simulate` y revisa `docs/calibracion.md` (huecos de exposición, ritmo, reglas que no saltan).
- Cualquier contenido nuevo (preguntas, textos, reglas) se propone para revisión antes de darlo por bueno.
- Si cambias el motor, cámbialo en Python **y** en TS, regenera los fixtures con `uv run estrella fixtures` y revisa el diff.
- Cambios pequeños y con tests; el CI tiene que quedar en verde.
- Un tipo de lectura nuevo se añade al modelo `Reading` (models.py), a `READINGS` (engine.py y engine.ts), a `IMPLEMENTED_READINGS` y como componente en `web/src/ui/`.
