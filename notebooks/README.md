# Notebooks

Calibración de pesos, `need` y umbrales, y simulación de jugadores.

Usan el motor de referencia directamente:

```python
import json
from estrella.engine import derive

content = json.load(open("../web/public/content.json"))
derive(content, {"seed": 1, "answers": {...}})
```

Arranca con `cd tools && uv run --with jupyter jupyter lab ../notebooks`.

La simulación de jugadores al azar (ramas que nunca se completan, reglas o ideas
que nunca saltan, dominios que siempre ganan) ya vive en `uv run estrella simulate`,
que escribe `docs/calibracion.md`.
