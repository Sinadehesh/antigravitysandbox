#!/usr/bin/env node
/**
 * Zero-dependency local preview server for both the Sales Website (/)
 * and the live StudioKit OS Product App (/product/app/index.html).
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const WEBSITE_DIR = path.join(ROOT, 'website');
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.md': 'text/markdown; charset=utf-8'
};

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  if (clean.startsWith('/product/')) {
    const target = path.resolve(ROOT, `.${clean}`);
    if (!target.startsWith(path.join(ROOT, 'product'))) return null;
    return target;
  }
  const rel = clean === '/' ? '/index.html' : clean;
  const target = path.resolve(WEBSITE_DIR, `.${rel}`);
  if (!target.startsWith(WEBSITE_DIR)) return null;
  return target;
}

const server = http.createServer((req, res) => {
  const target = resolveFile(req.url || '/');
  if (!target || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('404 Not Found');
  }
  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(target).pipe(res);
});

server.listen(PORT, () => {
  console.log(`StudioKit Preview Server running:`);
  console.log(`  Sales Website:   http://localhost:${PORT}/`);
  console.log(`  Product App:     http://localhost:${PORT}/product/app/index.html`);
  console.log(`  Free Lead Kit:   http://localhost:${PORT}/lead-magnet.html`);
});
