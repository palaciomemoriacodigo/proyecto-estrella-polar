// Router mínimo por hash (#/ruta), compatible con GitHub Pages sin configuración.

export type Route =
  | { name: 'tree' }
  | { name: 'travel' }
  | { name: 'lens'; id: string }
  | { name: 'climb'; id: string }
  | { name: 'question'; id: string }
  | { name: 'grimoire'; id?: string }
  | { name: 'journal' }
  | { name: 'cenital' }
  | { name: 'evolution' }
  | { name: 'steps' }
  | { name: 'settings' }
  | { name: 'prologue' }
  | { name: 'plan' }
  | { name: 'exercise'; id: string };

function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  switch (parts[0]) {
    case 'viaje': return { name: 'travel' };
    case 'rama': return parts[2] === 'subir' ? { name: 'climb', id: parts[1] } : { name: 'lens', id: parts[1] };
    case 'pregunta': return { name: 'question', id: parts[1] };
    case 'grimorio': return { name: 'grimoire', id: parts[1] };
    case 'diario': return { name: 'journal' };
    case 'cenital': return { name: 'cenital' };
    case 'evolucion': return { name: 'evolution' };
    case 'pasos': return { name: 'steps' };
    case 'ajustes': return { name: 'settings' };
    case 'prologo': return { name: 'prologue' };
    case 'plan': return { name: 'plan' };
    case 'ejercicio': return parts[1] ? { name: 'exercise', id: parts[1] } : { name: 'plan' };
    default: return { name: 'tree' };
  }
}

export function href(route: Route): string {
  switch (route.name) {
    case 'travel': return '#/viaje';
    case 'lens': return `#/rama/${route.id}`;
    case 'climb': return `#/rama/${route.id}/subir`;
    case 'question': return `#/pregunta/${route.id}`;
    case 'grimoire': return route.id ? `#/grimorio/${route.id}` : '#/grimorio';
    case 'journal': return '#/diario';
    case 'cenital': return '#/cenital';
    case 'evolution': return '#/evolucion';
    case 'steps': return '#/pasos';
    case 'settings': return '#/ajustes';
    case 'prologue': return '#/prologo';
    case 'plan': return '#/plan';
    case 'exercise': return `#/ejercicio/${route.id}`;
    default: return '#/';
  }
}

class Router {
  route = $state<Route>(parse(location.hash));
  constructor() {
    addEventListener('hashchange', () => {
      this.route = parse(location.hash);
      scrollTo({ top: 0 });
    });
  }
  go(route: Route) {
    location.hash = href(route);
  }
}

export const router = new Router();
