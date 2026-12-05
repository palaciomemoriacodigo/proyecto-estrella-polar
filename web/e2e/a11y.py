"""Auditoría de accesibilidad (WCAG 2.1 A/AA + buenas prácticas) con axe-core.

Recorre todas las pantallas con partidas de los fixtures y falla si axe
encuentra alguna violación. Requiere la web servida (npm run preview) y Chrome.

Uso: python e2e/a11y.py [URL_BASE] [RUTA_CHROME]
"""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173/proyecto-estrella-polar/"
CHROME = sys.argv[2] if len(sys.argv) > 2 else "/usr/bin/google-chrome"
AXE = ROOT / "web" / "node_modules" / "axe-core" / "axe.min.js"
TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]


def fixture_state(name: str) -> dict:
    state = json.loads((ROOT / "fixtures" / f"{name}.json").read_text(encoding="utf-8"))["state"]
    state["seenAchievements"] = ["primera-luz", "puente", "rama-completa", "constelacion", "cartografo", "erudito", "primer-paso"]
    state["settings"]["modifiers"] = ["lagom", "oubaitori", "wabisabi", "ubuntu"]
    return state


FULL = fixture_state("rules-cover-1")
HALF = fixture_state("all-lenses-half")
# A la Rueda le falta su último nodo: al contestarlo, la recompensa enseña la lectura completa (D80).
RUEDA_LAST = ("q.rueda.familia", "q.rueda.pareja", "q.rueda.amistad", "q.rueda.ocio")
ALMOST = {**FULL, "answers": {k: v for k, v in FULL["answers"].items() if k not in RUEDA_LAST}}
# Quien matiza casi todo: al encender un nodo, el búho ofrece dejar el cuadro abierto (D88).
NOTES = {**ALMOST, "notes": {**ALMOST.get("notes", {}), **{k: "Depende de la semana." for k in ALMOST["answers"]}}}
# Con pasos cumplidos y cómo fueron: «Ajustes» enseña lo que el juego ha notado (D88).
TRIED = {**FULL, "steps": [
    {"id": "s1", "text": "Una semana de prueba", "prompt": "i.erizo.foco", "created": "2026-01-02T00:00:00Z", "done": "2026-01-09T00:00:00Z"},
    {"id": "s2", "text": "Otra semana", "prompt": "i.vida.habito", "created": "2026-01-10T00:00:00Z", "done": "2026-01-17T00:00:00Z"},
], "notes": {**FULL.get("notes", {}), "paso:s1": "bien", "paso:s2": "no"}}
# Profundizaciones (D89): con la salud baja toca una pregunta a medida; con dos áreas bajas y la
# última pregunta del nodo por contestar, el viaje las añade y la recompensa devuelve lo entendido.
_low = lambda **v: {f"q.rueda.{k}": {"value": x, "at": "2026-01-01T00:00:00Z"} for k, x in v.items()}  # noqa: E731
DEEP = {**fixture_state("empty"), "answers": _low(salud=2, dinero=7, carrera=3, crecimiento=8)}
DEEP_FLOW = {**fixture_state("empty"), "answers": _low(salud=2, dinero=7, carrera=3)}
# Encadenadas (D90): con la importancia alta ya respondida, toca la de confianza.
DEEP_CHAIN = {**DEEP, "answers": {**DEEP["answers"], "f.importa.salud": {"value": 9, "at": "2026-01-01T00:00:01Z"}}}
# Red de cuidado (D90): varias escalas muy bajas a la vez.
_n0 = lambda *qs: {q: {"options": ["n0"], "at": "2026-01-01T00:00:00Z"} for q in qs}  # noqa: E731
_v0 = lambda *qs: {q: {"value": 0, "at": "2026-01-01T00:00:00Z"} for q in qs}  # noqa: E731
CARE = {**fixture_state("empty"), "answers": {
    **_n0("q.perma.p.momentos", "q.perma.p.risa", "q.perma.r.tal-cual", "q.perma.m.mayor", "q.perma.m.rumbo", "q.perma.a.orgullo", "q.sdt.vinc.grupo", "q.sdt.vinc.cuidar", "q.vinculo.importante"),
    **_v0("q.perma.p.ganas", "q.perma.r.apoyo", "q.perma.m.sentido", "q.perma.a.metas", "q.sdt.vinc.entienden", "q.rueda.salud"),
}}
# Tercera vuelta (D91): con la confianza baja ya respondida, desde la rama se abre el freno y el
# hilo sigue hasta el plan; y quien ha saltado dos preguntas a su medida recibe la oferta de dejarlas.
PLAN_OPEN = {**DEEP_CHAIN, "answers": {**DEEP_CHAIN["answers"], "f.confia.salud": {"value": 2, "at": "2026-01-01T00:00:02Z"}}}
SKIPS = {**DEEP_FLOW, "skipped": ["f.importa.salud", "f.importa.carrera"]}
# El plan guardado como paso, cumplido y valorado (D92): «no encajó» ofrece elegir otro, y «me
# sirvió» se recuerda cuando llega otro plan.
_plan_step = lambda how: {  # noqa: E731
    **fixture_state("with-chain"),
    "steps": [{"id": "p1", "text": "Salud: si aparece esto, atarlo a algo que ya hago", "prompt": "f:f.plan.salud:anclar", "created": "2026-01-02T00:00:00Z", "done": "2026-01-05T00:00:00Z"}],
    "notes": {"paso:p1": how},
}
PLAN_NO = _plan_step("no")
PLAN_OK = _plan_step("bien")
ROUTES = [
    ("portada", None, ""),
    ("portada: rumbo y estilo", None, "click:.primary.big"),
    ("árbol", FULL, "#/"),
    ("árbol a medias", HALF, "#/"),
    ("árbol con otra región desplegada", HALF, "#/ click:.fold[aria-expanded=false]"),
    # Con rumbo en una región más abajo: el atajo «Ir a…» (D76).
    ("árbol con rumbo", fixture_state("with-focus"), "#/"),
    ("presentación con rumbo", fixture_state("with-focus"), "#/prologo"),
    ("árbol con un paso de hace días", {**HALF, "steps": [{"id": "s1", "text": "Apunta en qué se va el dinero", "created": "2020-01-01T00:00:00Z", "prompt": "i.rueda.dinero"}]}, "#/"),
    ("presentación del viaje", HALF, "#/prologo"),
    ("viaje", HALF, "#/viaje expect:.dock"),
    # Se responde hasta encender el nodo: la pantalla de recompensa con su idea y sus logros.
    ("recompensa", {**fixture_state("first-node-lit"), "seenAchievements": []}, "answer:#/viaje"),
    ("recompensa con la lectura de la rama", ALMOST, "answer:#/rama/rueda/subir expect:.reveal"),
    ("recompensa: el búho ha notado que matizas", NOTES, "answer:#/rama/rueda/subir expect:.noticed button"),
    *[(f"rama {x}", FULL, f"#/rama/{x}") for x in ["rueda", "ikigai", "erizo", "circulo", "perma", "sdt", "flow", "genio", "odisea", "sentido", "estoico", "eudaimonia"]],
    ("rama con las respuestas de un nodo abiertas", FULL, "#/rama/perma click:.answers summary"),
    ("ajustes con lo que el juego ha notado", TRIED, "#/ajustes expect:.seen li"),
    ("plan adaptado a lo que te sirvió", TRIED, "#/plan"),
    ("pregunta a tu medida", DEEP, "#/pregunta/f.importa.salud expect:.deep"),
    ("rama con preguntas a tu medida pendientes", DEEP, "#/rama/rueda expect:.waiting"),
    ("recompensa con lo entendido", DEEP_FLOW, "answer:#/rama/rueda/subir expect:.understood"),
    ("pregunta encadenada: confianza", DEEP_CHAIN, "#/pregunta/f.confia.salud expect:.deep"),
    ("cenital con la red de cuidado", CARE, "#/cenital expect:.care"),
    ("plan con la red de cuidado", CARE, "#/plan expect:.care"),
    ("hilo desde la rama hasta el plan", PLAN_OPEN, "answer:#/pregunta/f.freno.salud expect:.closing .keep"),
    ("recompensa que ofrece dejarlas en la rama", SKIPS, "answer:#/rama/rueda/subir expect:.noticed button"),
    ("pregunta de coherencia", fixture_state("with-chain"), "#/pregunta/f.coherencia.valores expect:.deep"),
    ("rama con el hilo hasta el plan", fixture_state("with-chain"), "#/rama/rueda expect:.thread"),
    ("cenital con el hilo hasta el plan", fixture_state("with-chain"), "#/cenital expect:.thread"),
    ("pasos: el plan no encajó", PLAN_NO, "#/pasos expect:.outcome a.change"),
    ("tu plan: el plan funcionó", PLAN_OK, "#/plan expect:.outcome"),
    ("plan con lo que otras veces sirvió", PLAN_OK, "#/pregunta/f.plan.salud expect:.deep-worked"),
    ("ajustes con el plan que sirvió", PLAN_OK, "#/ajustes expect:.seen li"),
    ("rama con lo que pide paso", fixture_state("with-followups"), "#/rama/rueda expect:.asking"),
    ("cenital con lo que pide paso", fixture_state("with-followups"), "#/cenital expect:.asking"),
    ("cenital", FULL, "#/cenital"),
    ("cenital con un tema abierto rama a rama", FULL, "#/cenital click:.themes .by-lens summary"),
    ("cenital vacía", {**FULL, "answers": {}}, "#/cenital"),
    ("evolución vacía", FULL, "#/evolucion"),
    ("evolución con instantánea", fixture_state("with-snapshot"), "#/evolucion"),
    ("evolución con pasos", {**fixture_state("with-steps"), "snapshots": [{"id": "s0", "at": "2026-01-01T00:00:00Z", "answers": {}}]}, "#/evolucion"),
    ("pequeños pasos", fixture_state("with-steps"), "#/pasos"),
    ("pequeños pasos vacíos", HALF, "#/pasos"),
    ("pequeños pasos con recordatorio", fixture_state("with-steps"), "#/pasos click:details.remind summary"),
    ("grimorio kaizen", FULL, "#/grimorio/kaizen"),
    ("grimorio", FULL, "#/grimorio"),
    ("grimorio ikigai", FULL, "#/grimorio/ikigai"),
    ("grimorio oubaitori", FULL, "#/grimorio/oubaitori"),
    ("grimorio ubuntu", FULL, "#/grimorio/ubuntu"),
    ("diario", FULL, "#/diario"),
    ("tu plan", HALF, "#/plan"),
    ("tu plan con pasos", {**FULL, "steps": [{"id": "s1", "text": "Un plan con día y hora", "created": "2026-01-01T00:00:00Z", "prompt": "i.rueda.amistad"}]}, "#/plan"),
    ("tu plan vacío", {**FULL, "answers": {}}, "#/plan"),
    ("tu plan con lo probado", {**FULL, "settings": {**FULL["settings"], "focus": "espejo"}, "notes": {"paso:s2": "no"}, "steps": [
        {"id": "s1", "text": "Caminar diez minutos", "created": "2026-01-01T00:00:00Z", "prompt": "i.rueda.salud", "done": "2026-01-08T00:00:00Z"},
        {"id": "s2", "text": "Escribir a una persona", "created": "2026-01-02T00:00:00Z", "prompt": "r:t.vinculo-aislado", "done": "2026-01-05T00:00:00Z"}]}, "#/plan"),
    ("pequeños pasos con idea cumplida", {**FULL, "steps": [
        {"id": "s1", "text": "Caminar diez minutos", "created": "2026-01-01T00:00:00Z", "prompt": "i.rueda.salud", "done": "2026-01-08T00:00:00Z"}]}, "#/pasos"),
    ("ejercicio", {**FULL, "notes": {"ej:e.rueda:area": "Amistad"}}, "#/ejercicio/e.rueda"),
    ("ajustes", FULL, "#/ajustes"),
    ("pregunta chips", FULL, "#/pregunta/q.pasion.flow"),
    ("pregunta ordenar", FULL, "#/pregunta/q.valores.top"),
    ("pregunta slider", FULL, "#/pregunta/q.rueda.salud"),
    ("pregunta odisea", FULL, "#/pregunta/q.odisea.a.recursos"),
]

JS = """async (tags) => {
  const r = await axe.run(document, { runOnly: { type: 'tag', values: tags } });
  return r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help,
    targets: v.nodes.slice(0, 3).map(n => n.target.join(' ')) }));
}"""

# Texto que se sale por un lado en un móvil estrecho (320 px): el HTML recorta el
# desbordamiento lateral (no hay scroll), así que hay que buscarlo elemento a elemento.
# La decoración (SVG y aria-hidden) puede sangrar a propósito.
OVERFLOW = """() => {
  const W = document.documentElement.clientWidth, out = [];
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg, [aria-hidden="true"], .no-print[hidden]')) continue;
    if (e.parentElement && e.parentElement.closest('[data-scroll-x]')) continue;  // tira que se desliza a propósito
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') continue;
    if (r.right > W + 1 || r.left < -1) out.push(e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]);
  }
  return out.slice(0, 3);
}"""


async def main() -> int:
    failures = 0
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
        page = await browser.new_page(viewport={"width": 390, "height": 844}, locale="es-ES")
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        for name, state, route in ROUTES:
            await page.goto(BASE)
            if state is None:
                await page.evaluate("localStorage.clear()")
            else:
                await page.evaluate("s => localStorage.setItem('estrella-polar:v1', JSON.stringify(s))", state)
            # «#/ruta click:selector»: se abre la ruta y se pulsa algo (la ruta puede faltar).
            path, _, click = route.partition("click:")
            path, _, expect = path.partition("expect:")  # algo que debe verse al llegar
            answer = path.startswith("answer:")
            await page.goto(BASE + path.strip().removeprefix("answer:"))
            await page.reload()
            await page.wait_for_timeout(600)
            if click:  # pantallas a las que se llega pulsando, no por ruta
                await page.click(click)
                await page.wait_for_timeout(300)
            if answer:  # se contesta con el teclado hasta llegar a la recompensa
                for _ in range(15):
                    if await page.query_selector(".reward, .closing"):
                        break
                    for key in ("4", "1", "Enter"):
                        await page.keyboard.press(key)
                        await page.wait_for_timeout(80)
                    await page.wait_for_timeout(350)
                await page.wait_for_timeout(2600)
                if not await page.query_selector(".reward, .closing"):
                    failures += 1
                    print(f"MAL {name}: no se llegó a la recompensa")
            if expect and not await page.query_selector(expect.strip()):
                failures += 1
                print(f"MAL {name}: falta {expect.strip()}")
            await page.add_script_tag(path=str(AXE))
            violations = await page.evaluate(JS, TAGS)
            status = "ok " if not violations else "MAL"
            print(f"{status} {name}")
            for v in violations:
                failures += 1
                print(f"    [{v['impact']}] {v['id']}: {v['help']} → {', '.join(v['targets'])}")
            await page.set_viewport_size({"width": 320, "height": 640})
            await page.wait_for_timeout(150)
            overflow = await page.evaluate(OVERFLOW)
            await page.set_viewport_size({"width": 390, "height": 844})
            if overflow:
                failures += 1
                print(f"MAL {name}: se sale por el lado a 320 px → {', '.join(overflow)}")
        await browser.close()
    for e in errors:
        failures += 1
        print(f"MAL error de JavaScript: {e}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
