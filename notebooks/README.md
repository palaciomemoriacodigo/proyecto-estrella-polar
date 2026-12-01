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

Previsto para la v0.2: simular miles de jugadores con respuestas aleatorias para
detectar ramas que nunca se completan, reglas que nunca saltan o dominios que
siempre ganan.
