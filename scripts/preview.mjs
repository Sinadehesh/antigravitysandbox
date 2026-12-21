#!/usr/bin/env node
// VenueText Kit — Zero-dependency local preview server for public/
// Usage:
//   npm run preview
//   npm run preview -- --port=8080

import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pub = resolve(root, "public");

const portArg = process.argv.slice(2).find((a) => a.startsWith("--port="));
const port = Number(portArg ? portArg.split("=")[1] : process.env.PORT || 4173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

if (!existsSync(join(pub, "index.html"))) {
  console.error('public/index.html is missing. Run "npm run verify" first.');
  process.exit(1);
}

const server = createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  const rel = urlPath.replace(/^\/+/, "");
  let target = resolve(pub, rel);

  if (!target.startsWith(pub)) {
    res.writeHead(403, { "Content-Type": "text/plain" });
    res.end("Forbidden");
    return;
  }

  if (existsSync(target) && statSync(target).isDirectory()) {
    target = join(target, "index.html");
  } else if (!existsSync(target) && !extname(target) && existsSync(join(target, "index.html"))) {
    target = join(target, "index.html");
  }

  if (!existsSync(target) || statSync(target).isDirectory()) {
    const notFound = join(pub, "404.html");
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end(existsSync(notFound) ? readFileSync(notFound) : "Not found");
    return;
  }

  const ext = extname(target).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  res.end(readFileSync(target));
});

server.listen(port, "127.0.0.1", () => {
  const base = `http://localhost:${port}`;
  console.log(`\nVenueText Kit preview running at ${base}\n`);
  console.log(`  Italian home:      ${base}/`);
  console.log(`  English home:      ${base}/en/`);
  console.log(`  QR menu (IT/EN):   ${base}/menu/   |   ${base}/en/menu/`);
  console.log(`  NFC review card:   ${base}/recensione/   |   ${base}/en/review/`);
  if (existsSync(join(pub, "handoff", "index.html"))) {
    console.log(`  Owner handoff PDF: ${base}/handoff/`);
  }
  console.log("\nPress Ctrl+C to stop.\n");
});
