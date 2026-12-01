// Último nodo jugado, para que el mapa haga caminar al búho desde ahí hasta el
// siguiente. Vive solo en memoria (no es parte de la partida guardada): si se
// recarga la página, el búho simplemente aparece en su sitio.
export const trail: { from?: string } = {};
