// A small driver for headless Chrome, so the site checks need no extra packages.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function openChrome({ width, height, mobile = false, light = false }) {
  const dir = mkdtempSync(join(tmpdir(), 'iwup-chrome-'));
  const chrome = spawn('google-chrome', ['--headless=new', '--no-first-run', '--hide-scrollbars', `--user-data-dir=${dir}`, '--remote-debugging-port=0', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const stop = () => chrome.kill();
  process.on('exit', stop); // never leave a browser behind, even if a check throws
  const address = await new Promise((ok, no) => {
    let log = '';
    chrome.stderr.on('data', d => { const m = (log += d).match(/ws:\/\/([^/]+)\//); if (m) ok(m[1]); });
    chrome.on('exit', () => no(new Error('Chrome did not start')));
  });
  let page;
  for (let i = 0; i < 40 && !page; i++) { page = (await (await fetch(`http://${address}/json`)).json()).find(t => t.type === 'page'); if (!page) await sleep(50); }
  const ws = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map(), errors = [], requests = [];
  let id = 0, onChooser = null;
  await new Promise(r => { ws.onopen = r; });
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id) { waiting.get(d.id)?.(d.result ?? d); waiting.delete(d.id); }
    else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
    else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map(a => a.value ?? a.description).join(' '));
    else if (d.method === 'Network.requestWillBeSent') requests.push(d.params.request);
    else if (d.method === 'Page.fileChooserOpened') onChooser?.(d.params);
  };
  const cmd = (method, params = {}) => new Promise(r => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  for (const d of ['Page', 'Runtime', 'Network', 'DOM']) await cmd(`${d}.enable`);
  await cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: light ? 'light' : 'dark' }] });
  if (mobile) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true });

  const js = async e => { const r = await cmd('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(`${e}\n${r.exceptionDetails.exception?.description}`); return r.result?.value; };
  const until = async (e, ms = 5000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(50)) if (await js(e)) return true; return false; };
  const find = label => `[...document.querySelectorAll('button,a,[role=button],[role=link]')].filter(e=>e.getClientRects().length).find(e=>(e.getAttribute('aria-label')||e.textContent).trim().startsWith(${JSON.stringify(label)}))`;
  const tap = async label => {
    if (!await until(`!!${find(label)}`)) throw new Error(`nothing to tap called "${label}" at ${await js('location.pathname')}`);
    const [x, y] = await js(`(()=>{const e=${find(label)};e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
    for (const type of ['mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    await sleep(150);
  };
  return {
    cmd, js, until, tap, errors, requests,
    go: async (url, ms = 500) => { await cmd('Page.navigate', { url }); await until(`document.readyState==='complete'&&document.documentElement.className!=='boot'`); await sleep(ms); },
    key: async key => { for (const type of ['keyDown', 'keyUp']) await cmd('Input.dispatchKeyEvent', { type, key, code: key }); },
    type: text => cmd('Input.insertText', { text }),
    drag: async (x, y, dx) => {
      const send = (type, px) => cmd('Input.dispatchMouseEvent', { type, x: px, y, button: 'left', buttons: 1, clickCount: 1 });
      await send('mousePressed', x); for (let i = 1; i <= 8; i++) { await send('mouseMoved', x + dx * i / 8); await sleep(12); } await send('mouseReleased', x + dx);
    },
    chooseFile: async (label, file) => {
      await cmd('Page.setInterceptFileChooserDialog', { enabled: true });
      const opened = new Promise(r => { onChooser = r; });
      await tap(label);
      const { backendNodeId } = await opened;
      await cmd('DOM.setFileInputFiles', { files: [file], backendNodeId });
      await sleep(300);
    },
    shot: async file => writeFileSync(file, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64')),
    close: async () => {
      const gone = new Promise(r => chrome.on('exit', r));
      ws.send(JSON.stringify({ id: ++id, method: 'Browser.close' }));
      await gone; process.off('exit', stop);
      // Chrome's helpers can still be writing here for a moment. A leftover temp folder is harmless.
      await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
    },
  };
}
