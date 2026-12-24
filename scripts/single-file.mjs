// Packs dist/ into one HTML file that opens with a double-click, without internet.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../dist/${path}`, import.meta.url), 'utf8');
let js = '';
const html = read('index.html')
  .replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, f) => `<style>${read(f)}</style>`)
  .replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_, f) => {
    js += read(f).replaceAll('</script', '<\\/script');
    return '';
  })
  .replace('</body>', () => `<script type="module">${js}</script>\n</body>`);
if (!js || /(?:src|href)="\.\//.test(html)) throw new Error('Some files were not inlined');
mkdirSync(new URL('../dist-single/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist-single/GearMynd.html', import.meta.url), html);
console.log(`dist-single/GearMynd.html (${Math.round(html.length / 1024)} KB)`);
