# Contribuir

Gracias por querer ayudar a que la estrella brille.

- **Licencias:** al contribuir aceptas que tu código se publique bajo MIT y tu
  contenido escrito bajo CC BY 4.0, las mismas licencias del proyecto. Así nadie
  tendrá que retirar ni relicenciar aportaciones en el futuro.
- **Solo material propio:** no copies ítems de cuestionarios publicados, figuras
  de libros ni textos con derechos. Inspírate, cita y enlaza.
- **Contenido:** todo texto visible va en `content/*.yaml`; `es` es obligatorio y `en`, opcional (si falta, se muestra el español).
- **Calidad:** `uv run estrella validate`, `uv run pytest` y `npm test` deben
  pasar. Si cambias el motor, cámbialo en Python y en TypeScript y regenera los
  fixtures con `uv run estrella fixtures`.
- **Tono:** lenguaje de espejo, nunca de diagnóstico.
