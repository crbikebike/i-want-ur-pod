// Walks the built site in Chrome the way a visitor would. Run `npm run build` first.
//   node scripts/check-site.mjs            run the checks
//   node scripts/check-site.mjs --live     check the public site instead of the local build
//   node scripts/check-site.mjs --shots D  also save screenshots of every screen to D
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openChrome, sleep } from './chrome.mjs';

const PUBLIC = 'https://crbikebike.github.io/i-want-ur-pod';
const PORT = Number(process.env.PORT ?? 8791), LIVE = process.argv.includes('--live'), ROOT = LIVE ? PUBLIC : `http://127.0.0.1:${PORT}/i-want-ur-pod`;
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const catalog = JSON.parse(readFileSync(new URL('../data/catalog.json', import.meta.url)));
const server = LIVE ? null : spawn(process.execPath, [new URL('serve.mjs', import.meta.url).pathname, String(PORT)], { stdio: ['ignore', 'pipe', 'ignore'] });
process.on('exit', () => server?.kill());
if (server) await new Promise(r => server.stdout.once('data', r));

let failed = 0;
const PHONE = { width: 390, height: 844, mobile: true }, DESK = { width: 1440, height: 900 };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const check = (name, ok, got = '') => { if (!ok) failed++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : JSON.stringify(got)); };
async function visit(name, screen, run) {
  if (only && name !== only) return;
  const b = await openChrome(screen);
  const state = () => b.js(`JSON.parse(localStorage.getItem('iwup:1')||'{}')`);
  const at = p => b.until(`location.pathname==='/i-want-ur-pod${p}'`);
  const headings = async () => await b.until(`!!document.querySelector('[role=region] h2')`) && b.js(`[...document.querySelectorAll('[role=region] h2')].map(e=>e.textContent)`);
  const pods = async () => await b.until(`!!document.querySelector('[role=article]')`) && b.js(`[...document.querySelectorAll('[role=article] [aria-label^=About]')].map(e=>e.getAttribute('aria-label').slice(6))`);
  try { await run(b, { state, at, headings, pods }); } catch (e) { check(`${name} finished`, false, e.message); }
  check(`${name}: no page errors`, !b.errors.length, b.errors.slice(0, 2));
  await b.close();
}
const title = s => (catalog.shows[s] ?? catalog.known[s]).title;
const top = b => b.js(`document.querySelector('[role=button][tabindex="0"][aria-label^=About]')?.getAttribute('aria-label').slice(6)`);
const cardAt = b => b.js(`(()=>{const r=document.querySelector('[role=button][tabindex="0"][aria-label^=About]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);

/** Waits for a different top card, so a busy machine doesn't fail the check. */
const dealt = async (b, was) => { const ok = await b.until(`(()=>{const e=document.querySelector('[role=button][tabindex="0"][aria-label^=About]');return e&&e.getAttribute('aria-label')!==${JSON.stringify('About ' + was)}})()`, 3000); await sleep(100); return ok; };

const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const visits = [
  () => visit('Skip everything', PHONE, async (b, v) => {
    await b.go(`${ROOT}/`); await b.tap('Take the quiz'); check('the quiz tile opens the first question', await v.at('/quiz') && await b.until(`document.querySelector('h1,[role=heading]')?.textContent.startsWith('Do you already')`));
    await b.tap('Back'); check('back returns to the two choices', await v.at('/')); await b.tap('Take the quiz'); await v.at('/quiz');
    await b.tap('Skip'); await v.at('/favorites'); await b.tap('Skip'); await v.at('/topics'); await b.tap('Skip');
    check('three skips reach recommendations', await v.at('/for-you'));
    check('skipping still recommends the starters', same(await v.pods(), catalog.starters.map(title)), await v.pods());
    await b.go(`${ROOT}/`); check('a returning visitor skips the wizard', await v.at('/for-you'));
    await b.tap('Saved'); await b.tap('Answer the questions again'); check('the wizard can run again', await v.at('/quiz') && !(await v.state()).done);
  }),
  () => visit('Explore first', PHONE, async (b, v) => {
    await b.go(`${ROOT}/`); await b.tap('Explore by topic'); check('the topic tile opens Explore', await v.at('/explore') && await b.until(`document.body.innerText.includes('1 of 30')`));
    await b.tap('Back'); check('Explore goes back to the two choices before the quiz is done', await v.at('/'));
    await b.js(`localStorage.setItem('iwup:1',JSON.stringify({picks:[],topics:[],saved:[],done:true}))`); await b.go(`${ROOT}/explore`); await b.tap('Back'); check('Explore goes back to your shows after it', await v.at('/for-you'));
    const old = []; for (const p of ['explore', 'saved', 'for-you', 'theme/financial-fraud']) { await b.go(`${ROOT}/${p}`); if (await b.js(`/\\bthemes?\\b/i.test(document.title+document.body.innerText+[...document.querySelectorAll('[aria-label]')].map(e=>e.getAttribute('aria-label')).join())`)) old.push(p); }
    check('it says topic everywhere, not theme', !old.length, old);
  }),
  () => visit('Catalog favorite', PHONE, async (b, v) => {
    await b.go(`${ROOT}/quiz`); await b.tap('Spotify'); await v.at('/favorites');
    await b.tap('Serial'); await b.tap('Next'); await v.at('/topics'); await b.tap('Show my shows'); await v.at('/for-you');
    check('a catalog favorite names its shelf', same(await v.headings(), ['Because you picked Serial']), await v.headings());
    check('the favorite is not recommended back', !(await v.pods()).includes('Serial'));
    await b.tap('Save '); const saved = (await v.state()).saved; check('the plus button saves', saved.length === 1, saved);
    await b.go(`${ROOT}/saved`); check('a save survives a reload', same(await v.pods(), saved.map(title)));
  }),
  () => visit('Popular favorite', PHONE, async (b, v) => {
    await b.go(`${ROOT}/favorites`); await b.tap('Crime Junkie'); await b.tap('Next'); await v.at('/topics'); await b.tap('🎵'); await b.tap('Show my shows'); await v.at('/for-you');
    check('a popular show and a topic each get a shelf', same(await v.headings(), ['Because you picked Crime Junkie', 'Music History & the Stories Behind the Songs']), await v.headings());
    const got = await v.pods(); check('the approved matches come first', same(got.slice(0, 3), catalog.known['crime-junkie'].matches.map(title)), got);
    check('nothing is recommended twice', new Set(got).size === got.length);
  }),
  () => visit('Imported file', PHONE, async (b, v) => {
    const file = join(mkdtempSync(join(tmpdir(), 'iwup-')), 'subs.opml');
    writeFileSync(file, '<opml><body><outline text="feeds"><outline text="Serial" xmlUrl="https://private.example/f?token=SECRET"/><outline text="Acquired" xmlUrl="https://x.example/a"/><outline text="Nobody Knows This" xmlUrl="https://n.example/SECRET"/></outline></body></opml>');
    await b.go(`${ROOT}/quiz`); await b.tap('Pocket Casts'); await v.at('/import/pocket-casts'); await b.chooseFile('Choose your file', file);
    check('an import goes straight to recommendations', await v.at('/for-you'), await b.js('document.body.innerText.slice(0,300)'));
    check('it recognizes two of three shows', same((await v.state()).picks, ['serial', 'acquired']), await v.state());
    check('private addresses are not stored', !(await b.js('JSON.stringify({...localStorage,...sessionStorage})')).includes('SECRET'));
    check('nothing from the file is sent anywhere', !b.requests.some(r => r.method !== 'GET' || r.url.includes('SECRET')));
    writeFileSync(file, 'not a list'); await b.go(`${ROOT}/import/overcast`); await b.chooseFile('Choose your file', file);
    check('a wrong file explains itself', await b.until(`document.body.innerText.includes('couldn’t find any podcasts')`));
  }),
  () => visit('Unknown favorite', PHONE, async (b, v) => {
    await b.go(`${ROOT}/favorites`); await b.js(`document.querySelector('input').focus()`); await b.type('zzzz');
    check('an unknown show says so', await b.until(`document.body.innerText.includes('We don’t know that one yet')`));
    await b.tap('Next'); await v.at('/topics'); check('topics come next', await b.until(`document.querySelectorAll('[aria-pressed]').length===30`));
    await b.js('history.back()'); check('the back button steps back', await v.at('/favorites'));
  }),
  () => visit('Deck by touch', PHONE, async (b, v) => {
    await b.go(`${ROOT}/theme/financial-fraud`); const [x, y] = await cardAt(b), one = await top(b);
    await b.drag(x, y, 90); await sleep(900); check('a 90-point drag springs back', await top(b) === one && !(await v.state()).saved?.length);
    await b.drag(x, y, 130); check('a 130-point drag right saves', await dealt(b, one) && same((await v.state()).saved.map(title), [one]), await v.state());
    const two = await top(b); await b.drag(x, y, -130); check('a 130-point drag left skips', await dealt(b, two) && (await v.state()).saved.length === 1, { two, now: await top(b), ...await v.state() });
    await b.drag(x, y, 3); check('a tap opens details', await b.until(`!!document.querySelector('[role=dialog],[aria-modal]')`));
    const three = await top(b); await sleep(500);
    const out = await b.js(`(()=>{const a=[...document.querySelectorAll('a')].find(e=>e.textContent==='Listen on Apple Podcasts');return a&&[a.href,a.target,a.rel]})()`);
    check('details link out to Apple Podcasts', out && /^https:\/\/podcasts\.apple\.com\/.*id\d+$/.test(out[0]) && out[1] === '_blank' && out[2] === 'noopener', out);
    await b.tap('Save this show'); check('saving from details deals the next card', await dealt(b, three) && (await v.state()).saved.length === 2, await v.state());
    const four = await top(b); await b.tap('Skip'); await dealt(b, four); check('the buttons work too', (await b.js(`document.body.innerText.match(/(\\d+) of \\d+/)[1]`)) === '5');
    await b.go(`${ROOT}/theme/financial-fraud`); check('saved shows stay out of the deck', await top(b) === two, await top(b));
  }),
  () => visit('Keyboard', DESK, async (b, v) => {
    await b.go(`${ROOT}/explore`, 900); const now = () => b.js(`[...document.querySelectorAll('[aria-current=true]')].map(e=>e.textContent)[0]`);
    const first = await now(); await b.key('ArrowDown'); await sleep(900); check('arrow keys move one theme', (await now()) !== first && (await now()).includes(catalog.themes[1].name), await now());
    await b.tap('🛂'); await sleep(500); check('the list jumps to any theme', (await now()).includes('Immigration'), await now());
    await b.tap('See 2 shows'); await v.at('/theme/immigration'); await sleep(300);
    await b.key('ArrowRight'); await sleep(600); await b.key('ArrowLeft'); await sleep(600);
    check('arrow keys save and skip to the end', await b.until(`document.body.innerText.includes('That’s all of them')`) && (await v.state()).saved.length === 1);
    await b.tap('Back to topics'); await v.at('/explore'); await sleep(700); check('coming back keeps the place', (await now()).includes('Immigration'), await now());
  }),
  () => visit('Every page', PHONE, async b => {
    const paths = ['', 'quiz', 'favorites', 'topics', 'for-you', 'explore', 'saved', 'import/pocket-casts', 'import/overcast', ...catalog.themes.map(t => `theme/${t.slug}`)];
    const bad = [], titles = new Set();
    await Promise.all(paths.map(async p => { const r = await fetch(`${ROOT}/${p}`), t = (await r.text()).match(/<title>([^<]+)/)?.[1]; if (r.status !== 200 || !t) bad.push(p); titles.add(t); }));
    check('every page loads directly with a title', !bad.length && titles.size >= paths.length - 1, bad);
    const share = [];
    await Promise.all(paths.map(async p => {
      const html = await (await fetch(`${ROOT}/${p}`)).text(), tag = k => html.match(new RegExp(`<meta (?:property|name)="${k}" content="([^"]*)"`))?.[1];
      const here = `${PUBLIC}/${p}`;
      if (tag('og:title') !== html.match(/<title>([^<]+)/)?.[1] || !tag('og:description') || tag('og:description') !== tag('description') || tag('og:url') !== here || tag('og:image') !== `${PUBLIC}/share.jpg` || tag('twitter:card') !== 'summary_large_image' || !html.includes(`<link rel="canonical" href="${here}"`)) share.push(p);
    }));
    check('every page has share tags for its own address', !share.length, share);
    const html = await (await fetch(`${ROOT}/`)).text(), files = [...html.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)].map(m => new URL(m[1], ROOT).href);
    const got = await Promise.all([...files, `${ROOT}/share.jpg`].map(async u => { const r = await fetch(u); return [r.status, r.headers.get('content-type'), (await r.arrayBuffer()).byteLength]; }));
    check('the icons and share image load as images', files.length === 3 && got.every(([st, type, size]) => st === 200 && type.startsWith('image/') && size < 5e6), got);
    for (const p of paths.slice(0, 9)) { await b.go(`${ROOT}/${p}`, 100); const o = await b.js('document.documentElement.scrollWidth-innerWidth'); if (o > 0) bad.push(`${p} +${o}`); }
    check('no page scrolls sideways', !bad.length, bad);
    check('no file is missing', !(await b.js(`performance.getEntriesByType('resource').filter(e=>e.responseStatus>=400).map(e=>e.name)`)).length);
    check('a bad link gets a real 404 page', (await fetch(`${ROOT}/nope`)).status === 404); await b.go(`${ROOT}/nope`); check('the 404 page says so', await b.until(`document.body.innerText.includes('That page isn’t here')`));
  }),
];
// Four browsers at a time is quick and stays inside this machine's memory.
await Promise.all([0, 1, 2, 3].map(async lane => { for (let i = lane; i < visits.length; i += 4) await visits[i](); }));

if (shots) {
  mkdirSync(shots, { recursive: true });
  const answers = { picks: ['crime-junkie', 'serial', 'planet-money'], topics: ['charismatic-con-artist', 'music-history'], saved: ['s-town', 'dropout', 'bone-valley'], done: true };
  await Promise.all([['phone', PHONE], ['desk', DESK]].flatMap(([n, screen]) => [false, true].map(async light => {
    const b = await openChrome({ ...screen, light }), save = k => b.shot(join(shots, `${n}-${light ? 'light' : 'dark'}-${k}.png`));
    await b.go(`${ROOT}/`, 1200); await save('start'); await b.go(`${ROOT}/quiz`, 600); await save('quiz'); await b.go(`${ROOT}/import/overcast`, 600); await save('import');
    await b.js(`localStorage.setItem('iwup:1',${JSON.stringify(JSON.stringify(answers))})`);
    for (const p of ['favorites', 'topics', 'for-you', 'saved', 'explore', 'theme/financial-fraud']) { await b.go(`${ROOT}/${p}`, 1500); await save(p.replace('/', '-')); }
    await b.key('ArrowUp'); await sleep(900); await save('sheet'); await b.close();
  })));
}
console.log(failed ? `${failed} FAILED` : 'all checks passed');
process.exit(failed ? 1 : 0);
