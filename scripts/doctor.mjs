#!/usr/bin/env node
// VenueText Kit — Launch-Readiness Preflight ("doctor")
// Checks local dependencies, built artifacts, placeholder values, wrangler sync,
// and (when liveData is configured) live Cloudflare Worker health + KV seed state.
// Usage:
//   npm run doctor
//   npm run doctor -- --strict     (exit 1 if any warnings remain)
//   npm run doctor -- --offline    (skip live Worker HTTP checks)

import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const flags = new Set(process.argv.slice(2));
const strict = flags.has("--strict");
const offline = flags.has("--offline");

let passes = 0;
let warns = 0;
let fails = 0;

const ok = (msg) => {
  passes++;
  console.log(`  ✔ ${msg}`);
};
const warn = (msg, hint) => {
  warns++;
  console.log(`  ⚠ ${msg}${hint ? `\n      → ${hint}` : ""}`);
};
const fail = (msg, hint) => {
  fails++;
  console.log(`  ✖ ${msg}${hint ? `\n      → ${hint}` : ""}`);
};

console.log("\n=== VenueText Hospitality Kit — Launch Doctor ===\n");

// 1. Runtime & dependencies
const nodeMajor = Number(process.versions.node.split(".")[0]);
if (nodeMajor >= 20) ok(`Node.js v${process.versions.node}`);
else warn(`Node.js v${process.versions.node} detected (20+ recommended for built-in test runner & fetch)`);

if (existsSync(join(root, "app/node_modules"))) ok("Frontend dependencies installed (app/node_modules)");
else fail("Missing app/node_modules", "Run: npm --prefix app ci");

if (existsSync(join(root, "worker/node_modules"))) ok("Worker dependencies installed (worker/node_modules)");
else warn("worker/node_modules not installed yet", "Run: npm --prefix worker install (required before deploying Worker)");

// 2. Built site artifacts
const requiredPages = [
  "public/index.html",
  "public/en/index.html",
  "public/menu/index.html",
  "public/en/menu/index.html",
  "public/recensione/index.html",
  "public/en/review/index.html",
  "public/handoff/index.html",
];
const missingPages = requiredPages.filter((p) => !existsSync(join(root, p)));
if (!missingPages.length) ok(`All ${requiredPages.length} built HTML pages present in public/`);
else fail(`Missing built pages: ${missingPages.join(", ")}`, "Run: npm run verify");

// 3. site.config.json readiness
const cfg = JSON.parse(readFileSync(join(root, "site.config.json"), "utf8"));
if (!cfg.siteUrl || /-demo\.vercel\.app/i.test(cfg.siteUrl)) {
  warn(`siteUrl is still a demo URL (${cfg.siteUrl || "empty"})`, "Run `npm run setup` to set the client's real domain.");
} else {
  ok(`Live domain configured: ${cfg.siteUrl}`);
}

if (!cfg.vatNumber || /^0+$/.test(cfg.vatNumber)) {
  warn(`vatNumber is placeholder (${cfg.vatNumber || "empty"})`, "Set the venue's real VAT / P.IVA number in site.config.json.");
} else {
  ok(`VAT / P.IVA configured (${cfg.vatNumber})`);
}

if (!cfg.googleReviewUrl || cfg.googleReviewUrl.includes("replace-with-your-review-link")) {
  warn("googleReviewUrl is still a placeholder", "Paste the client's Google Business Profile 'Ask for reviews' URL.");
} else {
  ok("Google Review link configured");
}

if (!cfg.telegramBot) {
  warn("telegramBot handle is empty in site.config.json", "Add @YourVenueBot (or run `npm run setup:worker`) so the printable Owner Handoff Sheet links directly to it.");
} else {
  ok(`Telegram bot handle configured: ${cfg.telegramBot}`);
}

// 4. wrangler.toml sync
const wranglerPath = join(root, "worker/wrangler.toml");
if (existsSync(wranglerPath)) {
  const toml = readFileSync(wranglerPath, "utf8");
  if (toml.includes("REPLACE_WITH_YOUR_KV_NAMESPACE_ID")) {
    warn("worker/wrangler.toml still has REPLACE_WITH_YOUR_KV_NAMESPACE_ID", "Run `npm run setup:worker` to create KV and patch wrangler.toml automatically.");
  } else {
    ok("Cloudflare KV namespace ID configured in worker/wrangler.toml");
  }
  const venueMatch = toml.match(/^VENUE_NAME\s*=\s*"([^"]*)"/m);
  if (venueMatch && venueMatch[1] !== cfg.name) {
    warn(`wrangler.toml VENUE_NAME ("${venueMatch[1]}") does not match site.config.json name ("${cfg.name}")`, "Re-run `npm run setup` to keep them in sync.");
  } else if (venueMatch) {
    ok(`wrangler.toml VENUE_NAME matches site.config.json ("${cfg.name}")`);
  }
  const tzMatch = toml.match(/^TIMEZONE\s*=\s*"([^"]*)"/m);
  if (tzMatch && tzMatch[1] !== (cfg.timeZone || "Europe/Rome")) {
    warn(`wrangler.toml TIMEZONE ("${tzMatch[1]}") does not match site.config.json ("${cfg.timeZone}")`, "Re-run `npm run setup` to sync timezones.");
  } else if (tzMatch) {
    ok(`wrangler.toml TIMEZONE matches site.config.json (${tzMatch[1]})`);
  }
}

// 5. Live Worker check
if (!cfg.liveData) {
  warn("site.config.json liveData is empty (static fallback menu mode)", "Run `npm run setup:worker` to connect live Telegram edits.");
} else if (offline) {
  ok(`liveData configured (${cfg.liveData}) — live HTTP check skipped (--offline)`);
} else {
  const base = cfg.liveData.replace(/\/api\/site\.json$/, "");
  try {
    const healthRes = await fetch(`${base}/health`, { signal: AbortSignal.timeout(5000) });
    if (healthRes.ok) ok(`Live Worker reachable at ${base}/health`);
    else fail(`Live Worker /health returned HTTP ${healthRes.status}`);

    const siteRes = await fetch(cfg.liveData, { signal: AbortSignal.timeout(5000) });
    if (siteRes.ok) {
      const payload = await siteRes.json();
      const count = (payload.menu?.categories || []).reduce((acc, c) => acc + (c.items?.length || 0), 0);
      ok(`Live Worker KV seeded (${count} menu items, updated ${payload.updatedAt || "unknown"})`);
    } else if (siteRes.status === 404) {
      fail("Live Worker KV is empty (404 on /api/site.json)", "Run `npm --prefix worker run seed` (or `npm run setup:worker`).");
    } else {
      fail(`Live Worker /api/site.json returned HTTP ${siteRes.status}`);
    }
  } catch (err) {
    fail(`Could not reach Live Worker at ${base} (${err.message})`, "Check that the worker is deployed and URL is correct.");
  }
}

console.log(`\nSummary: ${passes} passed, ${warns} warning(s), ${fails} failure(s).\n`);
if (fails > 0 || (strict && warns > 0)) {
  process.exit(1);
}
