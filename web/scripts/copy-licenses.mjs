// La OFL pide que la licencia acompañe a las fuentes redistribuidas:
// se copian al sitio publicado en /licenses/.
import { copyFileSync, mkdirSync } from 'node:fs';

const fonts = {
  'grenze': '@fontsource/grenze',
  'inter': '@fontsource-variable/inter',
};
mkdirSync('public/licenses', { recursive: true });
for (const [name, pkg] of Object.entries(fonts)) {
  copyFileSync(`node_modules/${pkg}/LICENSE`, `public/licenses/${name}-OFL-1.1.txt`);
}
console.log('licencias de fuentes copiadas a public/licenses/');
