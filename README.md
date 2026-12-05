# ✦ Estrella Polar

**Un juego gratuito para mirar tu vida desde varios marcos de propósito.**
Cada respuesta enciende un nodo de tu árbol de habilidades, y al final obtienes
una vista cenital: qué dice cada enfoque, dónde coinciden y dónde chocan.

> Esto es un espejo, no un test. Tus respuestas no salen de tu navegador.

🌐 **Jugar:** <https://palaciomemoriacodigo.github.io/proyecto-estrella-polar/>

## Estado

**v1.0 en curso.** Se juegan doce ramas: la Rueda del equilibrio (Paul J. Meyer),
Ikigai, El Foco (Jim Collins), el Círculo Dorado (Simon Sinek), Los cinco pilares
(Martin Seligman), la Autodeterminación (Deci y Ryan), Flow (Csikszentmihalyi),
Las cuatro zonas (Gay Hendricks), **Tres vidas posibles** (Burnett y Evans), que
comparan tres vidas a cinco años para ayudarte a decidir, **Las tres vías del
sentido** de Viktor Frankl, **La dicotomía del control** de Epicteto y **La vida
buena** de Aristóteles. Cuando el
nombre original de un marco es una marca, la rama lleva un nombre propio y el
original solo aparece en el crédito (ver [`NOTICE.md`](NOTICE.md)). Son 104 preguntas en 29 nodos, con
puentes entre ramas y una lectura propia en cada una. La vista cenital junta
todas las ramas, con coincidencias y tensiones detectadas por 16 reglas fijas,
y se puede mirar desde cuatro **miradas del mundo** (Lagom, Oubaitori,
Wabi-sabi y Ubuntu). Con **Crear mi tarjeta** obtienes una imagen resumen para guardar o compartir. La frase del Círculo Dorado se puede hacer tuya y la Rueda se edita
arrastrando sobre el radar. Está pensada en español; el inglés es secundario.
Funciona sin conexión y se puede instalar en el móvil como una app (en el
navegador, «Añadir a la pantalla de inicio»). Con **Tu evolución** guardas
instantáneas y comparas cómo cambia tu perfil con el tiempo. Y con los
**pequeños pasos** (kaizen) conviertes lo que ves en acciones diminutas que tú
mismo escribes, con su bitácora y, si quieres, un recordatorio en tu calendario.
Cada rama trae **ideas para probar** y un **ejercicio guiado** según lo que has
respondido, y **Tu plan** las reúne por región, con lecturas para profundizar.
Al empezar eliges un rumbo («Tengo que decidir algo», «Busco sentido»…): el
búho recorre igualmente el camino entero, del campamento a la cumbre, pero tu plan
da prioridad a esa constelación y el mapa te deja un atajo para ir allí. El contenido es un borrador en revisión; la guía para probarlo con personas está
en [`docs/pruebas.md`](docs/pruebas.md). El objetivo final son 28 marcos.

Además, cada persona recibe **preguntas a su medida**: 73 preguntas de profundización que solo
aparecen según lo que respondes (un área baja, una que va muy bien, algo que se repite, todo puesto
igual) y que pueden encadenarse (cuánto te importa, cuánto confías en moverlo, qué se interpone, qué harás cuando aparezca), dicen por qué
se hacen y devuelven lo entendido con tus propias palabras. Su base y sus referencias están en
[`docs/profundizacion.md`](docs/profundizacion.md).

## Cómo funciona

```text
content/*.yaml ──► tools/ (Python: valida y compila) ──► web/public/content.json
                                                              │
                         fixtures/ ◄── motor de referencia     ▼
                              │         (Python)          web/ (Svelte + TS)
                              └──── misma salida exigida ───► motor del navegador
```

- **Todo el contenido es YAML** legible: preguntas, ramas, créditos, reglas y textos en español e inglés.
- **Dos motores idénticos:** Python para validar y calibrar, TypeScript para jugar. Los fixtures compartidos garantizan que calculan lo mismo.
- **Coste 0 €:** web estática en GitHub Pages, sin backend, sin cookies y sin analítica.

## Desarrollo

Requisitos: [uv](https://docs.astral.sh/uv/) y Node 22 o superior.

```bash
cd tools
uv run estrella validate     # valida content/
uv run estrella build        # genera web/public/content.json
uv run pytest                # tests del motor de referencia
uv run estrella fixtures     # regenera fixtures/ si cambias motor o contenido
uv run estrella simulate --out ../docs/calibracion.md   # jugadores simulados

cd ../web
npm install
npm run dev                  # http://localhost:5173/proyecto-estrella-polar/
npm test                     # paridad TS ↔ Python
npm run build
```

## Créditos y licencias

Cada rama da crédito a sus autores en el Grimorio, con enlaces para profundizar.
Estrella Polar no está afiliado a ninguno de ellos (ver [NOTICE.md](NOTICE.md)).

- Código (`tools/`, `web/`, `.github/` y ficheros de build): [MIT](LICENSE)
- Contenido propio (preguntas, textos, reglas y documentación de `content/` y `docs/`): [CC BY 4.0](LICENSE-CONTENT.md)
- Material de terceros (fuentes Grenze e Inter, bajo SIL Open Font License 1.1, y nombres y marcas de los marcos): ver [NOTICE.md](NOTICE.md)

La licencia MIT cubre solo el código; el contenido escrito tiene su propia
licencia y el material de terceros conserva la suya.

Documentación: [definición del proyecto](docs/definicion.md) · [decisiones](docs/decisiones.md) · [qué queda por revisar](docs/revision.md) · [contribuir](CONTRIBUTING.md)
