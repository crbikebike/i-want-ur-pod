// Serves dist/ the way GitHub Pages will: under /i-want-ur-pod, /page finds page.html,
// and anything missing gets 404.html with a 404 status.
//   node scripts/serve.mjs [port] [address]
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { createGzip } from 'node:zlib';

const [port = '8781', host = '127.0.0.1'] = process.argv.slice(2);
const BASE = '/i-want-ur-pod', DIST = resolve(import.meta.dirname, '../dist');
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const isFile = p => existsSync(p) && statSync(p).isFile();

createServer((req, res) => {
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (path === '/' || path === BASE) { res.writeHead(302, { location: `${BASE}/` }).end(); return; }
  const at = join(DIST, normalize(path.slice(BASE.length)));
  const ok = path.startsWith(`${BASE}/`) && (at === DIST || at.startsWith(`${DIST}/`));
  const file = ok && [at, `${at.replace(/\/$/, '')}.html`, join(at, 'index.html')].find(isFile);
  const send = file || join(DIST, '404.html'), type = TYPE[extname(send)] ?? 'application/octet-stream', zip = /text|json|svg/.test(type) && /gzip/.test(req.headers['accept-encoding'] ?? '');
  res.writeHead(file ? 200 : 404, { 'content-type': type, 'cache-control': 'max-age=600', ...(zip && { 'content-encoding': 'gzip' }) });
  const body = createReadStream(send);
  (zip ? body.pipe(createGzip()) : body).pipe(res);
}).listen(Number(port), host, () => console.log(`http://${host}:${port}${BASE}/`));
