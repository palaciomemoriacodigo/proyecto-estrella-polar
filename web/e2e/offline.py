"""Comprueba que la web se instala en caché y se puede jugar sin conexión.

Uso: python e2e/offline.py [URL_BASE] [RUTA_CHROME]
"""

from __future__ import annotations

import asyncio
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173/proyecto-estrella-polar/"
CHROME = sys.argv[2] if len(sys.argv) > 2 else "/usr/bin/google-chrome"


async def main() -> int:
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, locale="es-ES")
        page = await ctx.new_page()
        await page.goto(BASE)
        await page.evaluate("navigator.serviceWorker.ready")
        await page.wait_for_timeout(1500)
        await ctx.set_offline(True)
        await page.reload()
        await page.get_by_role("button", name="Empezar").click(timeout=10000)
        await page.get_by_role("button", name="Encender la primera luz").click(timeout=10000)
        # La presentación del viaje (D39) también funciona sin conexión; se salta.
        await page.get_by_role("button", name="Saltar", exact=True).click(timeout=10000)
        title = await page.locator("h1.q").first.inner_text(timeout=10000)
        await browser.close()
    ok = title.strip().startswith("¿")
    print(("ok " if ok else "MAL ") + f"sin conexión: {title!r}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
