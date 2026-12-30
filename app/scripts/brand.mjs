// Turns design/kit/brand/ into the favicon files and the share image in public/.
//   node scripts/brand.mjs     run after changing either file, then commit public/
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openChrome } from './chrome.mjs';

const kit = new URL('../../design/kit/brand/', import.meta.url), out = new URL('../public/', import.meta.url).pathname;
const { shows } = JSON.parse(readFileSync(new URL('../data/catalog.json', import.meta.url)));
const tmp = mkdtempSync(join(tmpdir(), 'iwup-brand-')), svg = readFileSync(new URL('icon.svg', kit), 'utf8');
copyFileSync(new URL('icon.svg', kit), join(out, 'favicon.svg'));

const b = await openChrome({ width: 1200, height: 630 });
await b.go(new URL('share-image.html', kit).href);
const art = Object.fromEntries((await b.js(`[...document.querySelectorAll('[data-show]')].map(e=>e.dataset.show)`)).map(s => [s, shows[s].art.replace('3000x3000', '600x600')]));
const loaded = await b.js(`Promise.all([document.fonts.load('700 96px "IBM Plex Mono"').then(f=>f.length>0),...[...document.querySelectorAll('[data-show]')].map(e=>new Promise(r=>{e.onload=()=>r(true);e.onerror=()=>r(false);e.src=${JSON.stringify(art)}[e.dataset.show]}))])`);
if (loaded.includes(false)) throw new Error('A font or cover did not load');
await b.shot(join(tmp, 'share.png'));
// Each size is drawn from the vector. Apple rounds the corners itself, so that one is square.
for (const [name, size, art] of [['16', 16, svg], ['32', 32, svg], ['48', 48, svg], ['apple', 180, svg.replace('rx="14"', '')]]) {
  await b.cmd('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false });
  await b.cmd('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const page = join(tmp, `${name}.html`); writeFileSync(page, `<style>body{margin:0}svg{display:block;width:${size}px}</style>${art}`);
  await b.go(`file://${page}`, 100); await b.shot(join(tmp, `${name}.png`));
}
await b.close();
execFileSync('python3', ['-c', `
import sys
from PIL import Image
tmp, out = sys.argv[1:]
Image.open(tmp+'/share.png').convert('RGB').save(out+'share.jpg', quality=90, optimize=True)
Image.open(tmp+'/apple.png').convert('RGB').save(out+'apple-touch-icon.png', optimize=True)
a, b, c = (Image.open(f'{tmp}/{n}.png').convert('RGBA') for n in (16, 32, 48))
c.save(out+'favicon.ico', sizes=[(16,16),(32,32),(48,48)], append_images=[a, b])
`, tmp, out]);
console.log(`Wrote favicon.svg, favicon.ico, apple-touch-icon.png and share.jpg. Pieces are in ${tmp}`);
