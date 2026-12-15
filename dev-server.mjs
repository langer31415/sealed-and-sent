// Local development server: serves /public and the same API as production,
// storing data in .dev-data.json instead of Netlify Blobs.  Run: node dev-server.mjs
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from './lib/core.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(root, 'public');
const dbFile = process.env.DEV_DATA || path.join(root, '.dev-data.json');
const PORT = Number(process.env.PORT) || 8787;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain' };

let mem = {};
try { mem = JSON.parse(await fs.readFile(dbFile, 'utf8')); } catch {}
const persist = () => fs.writeFile(dbFile, JSON.stringify(mem, null, 1));
const store = {
  get: async (k) => (k in mem ? structuredClone(mem[k]) : null),
  set: async (k, v) => { mem[k] = structuredClone(v); await persist(); },
  del: async (k) => { delete mem[k]; await persist(); },
  list: async (p) => Object.keys(mem).filter((k) => k.startsWith(p)),
};

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    let body = '';
    for await (const c of req) body += c;
    let r;
    try { r = await handle({ method: req.method, path: url.pathname.slice(5), key: req.headers['x-admin-key'], body }, store); }
    catch (e) { console.error(e); r = { status: 500, body: { error: 'Server error. Please try again.' } }; }
    res.writeHead(r.status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return res.end(JSON.stringify(r.body));
  }
  let file;
  try { file = path.normalize(path.join(pub, decodeURIComponent(url.pathname))); }
  catch { res.writeHead(400); return res.end(); }
  if (file !== pub && !file.startsWith(pub + path.sep)) { res.writeHead(403); return res.end(); }
  try {
    if ((await fs.stat(file)).isDirectory()) file = path.join(file, 'index.html');
    const data = await fs.readFile(file);
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'referrer-policy': 'no-referrer' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' }); res.end('Not found');
  }
}).listen(PORT, 'localhost', () => console.log(`Sealed & Sent dev server: http://localhost:${PORT}`));
