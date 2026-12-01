// Genera public/sw.js en el build con la lista exacta de ficheros a guardar.
// Sin dependencias: un service worker pequeño y legible.
//
// Estrategia:
// - Al instalar, guarda la web completa (HTML, JS, CSS, contenido, iconos y las
//   fuentes latinas) para que funcione sin conexión.
// - HTML y content.json: primero la red (para recibir contenido nuevo) y, si no
//   hay conexión, la copia guardada.
// - El resto (ficheros con hash en el nombre): primero la copia guardada.
// - Cada build tiene su propia versión de caché y borra las anteriores.
import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';

const PUBLIC = [
  './',
  'index.html',
  'content.json',
  'manifest.webmanifest',
  'icon.svg',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png',
];

// Solo las variantes de fuente que usa un texto en español o inglés.
const SKIP = /cyrillic|greek|vietnamese|\.woff$|\.map$/;

function source(version: string, files: string[]): string {
  return `// Generado en el build por sw-plugin.ts. No editar.
const CACHE = 'estrella-polar-${version}';
const FILES = ${JSON.stringify(files)};
const FRESH = /(\\/|index\\.html|content\\.json)$/;
// Los servidores (también GitHub Pages) envían Vary; sin esto, una petición con Origin no encuentra su copia.
const MATCH = { ignoreVary: true };

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('estrella-polar-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate' || FRESH.test(url.pathname)) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req.mode === 'navigate' ? './' : req, copy));
          return res;
        })
        .catch(() => caches.match(req.mode === 'navigate' ? './' : req, MATCH).then((r) => r || caches.match('./', MATCH))),
    );
    return;
  }
  e.respondWith(
    caches.match(req, MATCH).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })),
  );
});
`;
}

export function serviceWorker(): Plugin {
  return {
    name: 'estrella-polar-sw',
    apply: 'build',
    generateBundle(_options, bundle) {
      const built = Object.keys(bundle).filter((f) => !SKIP.test(f) && f !== 'index.html');
      const files = [...PUBLIC, ...built.sort()];
      const version = createHash('sha256').update(files.join('|')).digest('hex').slice(0, 10);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: source(version, files) });
    },
  };
}
