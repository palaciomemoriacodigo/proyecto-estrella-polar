import { mount } from 'svelte';
// Fuentes servidas desde el propio sitio (licencia OFL): no se filtran visitas a Google.
import '@fontsource/cinzel/400.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource-variable/inter';
import './styles.css';
import App from './App.svelte';

mount(App, { target: document.getElementById('app')! });

// Sin conexión: el service worker guarda la web completa (ver sw-plugin.ts).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* sin service worker la web funciona igual, solo que necesita conexión */
    });
  });
}
