// Región cuya escena se pinta de fondo (al jugar o abrir una rama). Solo decoración.
// Cada pantalla reclama la escena con un dueño propio, para que al cambiar de
// pantalla la que se va no borre la escena de la que llega.

export const scene = $state<{ group?: string; owner?: symbol }>({});

/** Úsalo dentro de un $effect: pinta la escena de `group` mientras la pantalla viva. */
export function claimScene(group: string | undefined): () => void {
  const owner = Symbol('scene');
  scene.group = group;
  scene.owner = owner;
  return () => {
    if (scene.owner === owner) {
      scene.group = undefined;
      scene.owner = undefined;
    }
  };
}
