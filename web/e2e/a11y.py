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
ROUTES = [
    ("portada", None, ""),
    ("portada: rumbo y estilo", None, "click:.primary.big"),
    ("árbol", FULL, "#/"),
    ("árbol a medias", HALF, "#/"),
    ("árbol con un paso de hace días", {**HALF, "steps": [{"id": "s1", "text": "Apunta en qué se va el dinero", "created": "2020-01-01T00:00:00Z", "prompt": "i.rueda.dinero"}]}, "#/"),
    ("presentación del viaje", HALF, "#/prologo"),
    ("viaje", HALF, "#/viaje"),
    *[(f"rama {x}", FULL, f"#/rama/{x}") for x in ["rueda", "ikigai", "erizo", "circulo", "perma", "sdt", "flow", "genio", "odisea", "sentido", "estoico", "eudaimonia"]],
    ("cenital", FULL, "#/cenital"),
    ("cenital vacía", {**FULL, "answers": {}}, "#/cenital"),
    ("evolución vacía", FULL, "#/evolucion"),
    ("evolución con instantánea", fixture_state("with-snapshot"), "#/evolucion"),
    ("evolución con pasos", {**fixture_state("with-steps"), "snapshots": [{"id": "s0", "at": "2026-01-01T00:00:00Z", "answers": {}}]}, "#/evolucion"),
    ("pequeños pasos", fixture_state("with-steps"), "#/pasos"),
    ("pequeños pasos vacíos", HALF, "#/pasos"),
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
            click = route.startswith("click:")
            await page.goto(BASE + ("" if click else route))
            await page.reload()
            await page.wait_for_timeout(600)
            if click:  # pantallas a las que se llega pulsando, no por ruta
                await page.click(route[len("click:"):])
                await page.wait_for_timeout(300)
            await page.add_script_tag(path=str(AXE))
            violations = await page.evaluate(JS, TAGS)
            status = "ok " if not violations else "MAL"
            print(f"{status} {name}")
            for v in violations:
                failures += 1
                print(f"    [{v['impact']}] {v['id']}: {v['help']} → {', '.join(v['targets'])}")
        await browser.close()
    for e in errors:
        failures += 1
        print(f"MAL error de JavaScript: {e}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
