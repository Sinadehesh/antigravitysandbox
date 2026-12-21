#!/usr/bin/env node
// Seeds the Cloudflare Worker's KV store from ../menu.json and ../site.config.json.
// Usage:
//   WORKER_URL=https://venuetext-yourbar.workers.dev ADMIN_TOKEN=xxx npm --prefix worker run seed

import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const cfg = JSON.parse(readFileSync(join(root, "site.config.json"), "utf8"));
const menu = JSON.parse(readFileSync(join(root, "menu.json"), "utf8"));

const workerUrl = (process.env.WORKER_URL || (cfg.liveData ? cfg.liveData.replace(/\/api\/site\.json$/, "") : "")).replace(/\/+$/, "");
const adminToken = process.env.ADMIN_TOKEN;

if (!workerUrl || !adminToken) {
  console.error("Missing WORKER_URL or ADMIN_TOKEN.");
  console.error("Example: WORKER_URL=https://venuetext-bar.workers.dev ADMIN_TOKEN=secret npm --prefix worker run seed");
  process.exit(1);
}

const CODES = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const hours = [];
for (const block of cfg.hours || []) {
  for (const d of block.days || []) {
    const idx = CODES.indexOf(d);
    if (idx >= 0) hours.push({ day: idx, opens: block.opens, closes: block.closes });
  }
}

const payload = {
  ok: true,
  updatedAt: new Date().toISOString(),
  hours,
  special: cfg.specialDays || [],
  notice: cfg.notice || null,
  menu: {
    categories: menu.categories.map((c) => ({
      it: c.it,
      en: c.en,
      items: c.items.map((i) => ({
        it: i.it,
        en: i.en,
        price: i.price,
        allergens: i.allergens,
        ...(typeof i.alcohol === "boolean" ? { alcohol: i.alcohol } : {}),
        available: i.soldOut ? false : true,
      })),
    })),
  },
};

const res = await fetch(`${workerUrl}/admin/seed`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${adminToken}`,
  },
  body: JSON.stringify(payload),
});

const text = await res.text();
if (!res.ok) {
  console.error(`Seed failed (${res.status}): ${text}`);
  process.exit(1);
}
console.log(`Seeded ${workerUrl}/api/site.json successfully:`, text);
