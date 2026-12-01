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
