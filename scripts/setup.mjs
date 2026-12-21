#!/usr/bin/env node
// VenueText Kit — 60-Second Agency Client Setup Wizard
// Usage:
//   npm run setup                             (interactive prompts)
//   npm run setup -- --preset=demo            (apply Botanica Bar demo preset)
//   npm run setup -- --preset=cafe            (apply Caffè Cortile espresso bistro preset)
//   npm run setup -- --preset=restaurant      (apply Osteria Solare restaurant preset)
//   npm run setup -- --preset=bakery          (apply Forno Verde bakery preset)
//   npm run setup -- --theme=espresso-bistro  (switch theme preset quickly)

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { THEMES } from "../src/themes.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cfgPath = join(root, "site.config.json");
const wranglerPath = join(root, "worker/wrangler.toml");

const VENUE_TYPES = {
  "1": {
    schemaType: "BarOrPub",
    label: "BarOrPub (bar, cocktail bar, pub)",
    venueKindIt: "bar",
    venueKindEn: "bar",
    servesCuisineIt: ["Caffetteria", "Aperitivo", "Cocktail"],
    servesCuisineEn: ["Coffee", "Aperitivo", "Cocktails"],
  },
  "2": {
    schemaType: "CafeOrCoffeeShop",
    label: "CafeOrCoffeeShop (café, roastery, bakery café)",
    venueKindIt: "caffetteria",
    venueKindEn: "café",
    servesCuisineIt: ["Caffetteria", "Colazione", "Pasticceria"],
    servesCuisineEn: ["Coffee", "Breakfast", "Pastries"],
  },
  "3": {
    schemaType: "Restaurant",
    label: "Restaurant (bistro, trattoria, restaurant)",
    venueKindIt: "ristorante",
    venueKindEn: "restaurant",
    servesCuisineIt: ["Cucina Italiana", "Vini", "Aperitivo"],
    servesCuisineEn: ["Italian", "Wine", "Aperitivo"],
  },
  "4": {
    schemaType: "Bakery",
    label: "Bakery (pasticceria, bakery)",
    venueKindIt: "pasticceria",
    venueKindEn: "bakery",
    servesCuisineIt: ["Pasticceria", "Caffetteria", "Colazione"],
    servesCuisineEn: ["Pastries", "Bakery", "Coffee"],
  },
};

const PRESETS = {
  demo: {
    name: "Botanica Bar",
    hostName: "Marco",
    theme: "night-garden",
    typeKey: "1",
    siteUrl: "https://botanica-demo.vercel.app",
    timeZone: "Europe/Rome",
    phoneDisplay: "02 5550 1928",
    phoneIntl: "+39 02 5550 1928",
    legalName: "Botanica Hospitality S.r.l.",
    address: {
      street: "Via Brera, 24",
      postalCode: "20121",
      city: "Milano",
      cityEn: "Milan",
      region: "MI",
      country: "IT",
      areaIt: "Tra Brera e Porta Garibaldi",
      areaEn: "Between Brera and Porta Garibaldi",
      landmark: "Parco Sempione",
    },
  },
  cafe: {
    name: "Caffè Cortile",
    hostName: "Elena",
    theme: "espresso-bistro",
    typeKey: "2",
    siteUrl: "https://caffe-cortile-demo.vercel.app",
    timeZone: "Europe/Rome",
    phoneDisplay: "011 5550 4812",
    phoneIntl: "+39 011 5550 4812",
    legalName: "Cortile Caffetteria S.r.l.",
    address: {
      street: "Via Po, 18",
      postalCode: "10123",
      city: "Torino",
      cityEn: "Turin",
      region: "TO",
      country: "IT",
      areaIt: "Nel cuore del centro storico",
      areaEn: "In the heart of the historic centre",
      landmark: "Piazza Vittorio",
    },
  },
  restaurant: {
    name: "Osteria Solare",
    hostName: "Matteo",
    theme: "coastal-aperitivo",
    typeKey: "3",
    siteUrl: "https://osteria-solare-demo.vercel.app",
    timeZone: "Europe/Rome",
    phoneDisplay: "055 5550 3390",
    phoneIntl: "+39 055 5550 3390",
    legalName: "Solare Ristorazione S.r.l.",
    address: {
      street: "Via Santo Spirito, 12",
      postalCode: "50125",
      city: "Firenze",
      cityEn: "Florence",
      region: "FI",
      country: "IT",
      areaIt: "Nell'Oltrarno, a due passi dal ponte",
      areaEn: "In Oltrarno, steps from the river",
      landmark: "Piazza Santo Spirito",
    },
  },
  bakery: {
    name: "Forno Verde",
    hostName: "Chiara",
    theme: "espresso-bistro",
    typeKey: "4",
    siteUrl: "https://forno-verde-demo.vercel.app",
    timeZone: "Europe/Rome",
    phoneDisplay: "051 5550 7721",
    phoneIntl: "+39 051 5550 7721",
    legalName: "Forno Verde S.a.s.",
    address: {
      street: "Via Santo Stefano, 41",
      postalCode: "40125",
      city: "Bologna",
      cityEn: "Bologna",
      region: "BO",
      country: "IT",
      areaIt: "Sotto i portici del centro",
      areaEn: "Under the central porticoes",
      landmark: "Giardini Margherita",
    },
  },
};

const slugify = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "my-venue";

const cleanPhone = (s) => String(s).replace(/[^0-9+]/g, "");
const escapeToml = (s) => String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"');

function updateWranglerConfig(slug, venueName, timeZone) {
  if (!existsSync(wranglerPath)) return;
  let raw = readFileSync(wranglerPath, "utf8");
  raw = raw.replace(/^name\s*=\s*"[^"]*"/m, `name = "venuetext-${slug}"`);
  raw = raw.replace(/^VENUE_NAME\s*=\s*"[^"]*"/m, `VENUE_NAME = "${escapeToml(venueName)}"`);
  raw = raw.replace(/^TIMEZONE\s*=\s*"[^"]*"/m, `TIMEZONE = "${escapeToml(timeZone)}"`);
  writeFileSync(wranglerPath, raw);
}

function applyVenueType(cfg, typeKey) {
  const meta = VENUE_TYPES[typeKey] || VENUE_TYPES["1"];
  cfg.schemaType = meta.schemaType;
  cfg.venueKindIt = meta.venueKindIt;
  cfg.venueKindEn = meta.venueKindEn;
  cfg.servesCuisineIt = meta.servesCuisineIt;
  cfg.servesCuisineEn = meta.servesCuisineEn;
}

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/);
    return m ? [m[1], m[2] ?? "true"] : [a, "true"];
  })
);

const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
const themeKeys = Object.keys(THEMES);

if (args.preset) {
  const key = args.preset === "bar" ? "demo" : String(args.preset).toLowerCase();
  const preset = PRESETS[key];
  if (!preset) {
    console.error(`Unknown preset "${args.preset}". Available: ${Object.keys(PRESETS).join(", ")}`);
    process.exit(1);
  }
  cfg.name = preset.name;
  cfg.hostName = preset.hostName;
  cfg.theme = args.theme && THEMES[args.theme] ? args.theme : preset.theme;
  cfg.siteUrl = preset.siteUrl;
  cfg.timeZone = preset.timeZone;
  cfg.phoneDisplay = preset.phoneDisplay;
  cfg.phoneIntl = preset.phoneIntl;
  cfg.phoneHref = cleanPhone(preset.phoneIntl);
  cfg.whatsapp = cleanPhone(preset.phoneIntl).replace(/^\+/, "");
  cfg.legalName = preset.legalName;
  cfg.address = { ...cfg.address, ...preset.address };
  applyVenueType(cfg, preset.typeKey);

  const workerSlug = slugify(cfg.name);
  writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
  updateWranglerConfig(workerSlug, cfg.name, cfg.timeZone);
  console.log(`Applied preset "${key}" -> ${cfg.name} (${cfg.schemaType}, theme: ${cfg.theme}).`);
  console.log(`Synced worker/wrangler.toml (venuetext-${workerSlug}, ${cfg.timeZone}).`);
  console.log(`Run "npm run verify && npm run preview" to build and preview.`);
  process.exit(0);
}

if (args.theme && !args.interactive) {
  if (!THEMES[args.theme]) {
    console.error(`Unknown theme "${args.theme}". Available: ${themeKeys.join(", ")}`);
    process.exit(1);
  }
  cfg.theme = args.theme;
  writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
  console.log(`Updated theme to "${args.theme}" (${THEMES[args.theme].label}) in site.config.json.`);
  console.log(`Run "npm run verify" to rebuild and verify.`);
  process.exit(0);
}

const rl = createInterface({ input, output });
const ask = async (label, fallback = "") => {
  const suffix = fallback ? ` [${fallback}]` : "";
  const ans = (await rl.question(`  ${label}${suffix}: `)).trim();
  return ans || fallback;
};

console.log("\n=== VenueText Hospitality Kit — Client Setup Wizard ===\n");
console.log("Press Enter to keep any default shown in [brackets].\n");

try {
  cfg.name = await ask("Venue name", cfg.name);
  cfg.hostName = await ask("Owner / Host first name", cfg.hostName);

  console.log("\n  Venue schema type:");
  for (const [k, v] of Object.entries(VENUE_TYPES)) console.log(`    ${k}) ${v.label}`);
  const currentTypeKey = Object.keys(VENUE_TYPES).find((k) => VENUE_TYPES[k].schemaType === cfg.schemaType) || "1";
  const schemaChoice = await ask("Choose 1-4", currentTypeKey);
  applyVenueType(cfg, VENUE_TYPES[schemaChoice] ? schemaChoice : currentTypeKey);

  console.log("\n  Theme preset:");
  themeKeys.forEach((k, i) => console.log(`    ${i + 1}) ${THEMES[k].label} (${k}) - ${THEMES[k].description}`));
  const themeChoice = await ask("Choose 1-3", String(Math.max(1, themeKeys.indexOf(cfg.theme) + 1)));
  cfg.theme = themeKeys[Number(themeChoice) - 1] || cfg.theme || "night-garden";

  cfg.siteUrl = (await ask("Live website URL", cfg.siteUrl)).replace(/\/+$/, "");
  cfg.timeZone = await ask("IANA Timezone (e.g. Europe/Rome, Europe/London, America/New_York)", cfg.timeZone || "Europe/Rome");

  cfg.address.street = await ask("Street address", cfg.address.street);
  cfg.address.postalCode = await ask("Postal code", cfg.address.postalCode);
  cfg.address.city = await ask("City (local language)", cfg.address.city);
  cfg.address.cityEn = await ask("City (English)", cfg.address.cityEn || cfg.address.city);
  cfg.address.region = await ask("Region / State code", cfg.address.region);
  cfg.address.country = await ask("Country code (ISO 2-letter)", cfg.address.country);
  cfg.address.landmark = await ask("Nearby landmark / park / square", cfg.address.landmark || cfg.address.city);
  cfg.address.areaIt = await ask("Neighbourhood note (IT)", cfg.address.areaIt || cfg.address.city);
  cfg.address.areaEn = await ask("Neighbourhood note (EN)", cfg.address.areaEn || cfg.address.cityEn);

  const phoneIntl = await ask("Phone (international format, e.g. +39 02 5550 1928)", cfg.phoneIntl);
  cfg.phoneIntl = phoneIntl;
  cfg.phoneDisplay = await ask("Phone (local display)", phoneIntl.replace(/^\+\d+\s*/, ""));
  cfg.phoneHref = cleanPhone(phoneIntl);
  cfg.whatsapp = cleanPhone(phoneIntl).replace(/^\+/, "");

  cfg.legalName = await ask("Legal entity / Ragione sociale", cfg.legalName);
  cfg.vatNumber = await ask("VAT / P.IVA number (digits only)", cfg.vatNumber);
  cfg.googleMapsUrl = await ask("Google Maps listing URL", cfg.googleMapsUrl);
  cfg.googleReviewUrl = await ask("Direct Google Review link (from GBP 'Ask for reviews')", cfg.googleReviewUrl);

  const botHandle = await ask("Telegram bot username (e.g. @BotanicaEditorBot, optional)", cfg.telegramBot || "");
  cfg.telegramBot = botHandle ? (botHandle.startsWith("@") ? botHandle : `@${botHandle}`) : "";

  const workerSlug = slugify(cfg.name);
  const workerBase = await ask("Cloudflare Worker base URL (leave blank to run `npm run setup:worker` next)", cfg.liveData ? cfg.liveData.replace(/\/api\/site\.json$/, "") : "");
  if (workerBase) {
    const base = workerBase.replace(/\/+$/, "");
    cfg.liveData = `${base}/api/site.json`;
    cfg.liveReviews = `${base}/api/reviews.json`;
  } else {
    cfg.liveData = "";
    cfg.liveReviews = "";
  }

  writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
  updateWranglerConfig(workerSlug, cfg.name, cfg.timeZone);

  console.log(`\nSaved site.config.json + worker/wrangler.toml for "${cfg.name}" (${cfg.schemaType}, theme: ${cfg.theme}).`);
  console.log("\nNext steps to go live:");
  console.log("  1) Drop client photos into public/foto/ and run: python3 tools/photos.py");
  console.log("  2) Build, verify & preview locally: npm run verify && npm run preview");
  console.log("  3) Deploy Telegram Worker in one guided flow: npm run setup:worker");
  console.log("  4) Run preflight check before launch: npm run doctor");
  console.log("  5) Open /handoff/ in preview to print the owner's QR + Telegram Quick-Start Card!\n");
} finally {
  rl.close();
}
