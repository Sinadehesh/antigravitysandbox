#!/usr/bin/env node
/**
 * Zero-API-Key Torino Lead Finder (OpenStreetMap Overpass API)
 *
 * Queries OpenStreetMap for privately-owned, high-LTV / high-cash-flow businesses
 * in Torino (or Città Metropolitana di Torino) that have:
 *   - NO website tag (!website, !contact:website, !url)
 *   - A published public email (email or contact:email) on a consumer domain
 *     (gmail.com, libero.it, virgilio.it, etc. — strong signal of no custom website)
 *
 * Usage:
 *   node scripts/osm_torino_finder.mjs --scope=city    (Comune di Torino only)
 *   node scripts/osm_torino_finder.mjs --scope=metro   (Città Metropolitana di Torino)
 */

import fs from "node:fs";
import path from "node:path";

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const TORINO_CENTER = { lat: 45.0703, lon: 7.6869 };

const GENERIC_DOMAINS = new Set([
  "gmail.com", "libero.it", "virgilio.it", "tiscali.it", "yahoo.it", "yahoo.com",
  "hotmail.it", "hotmail.com", "outlook.it", "outlook.com", "live.it", "live.com",
  "icloud.com", "alice.it", "tin.it", "fastwebnet.it", "email.it", "me.com",
  "msn.com", "iol.it", "inwind.it", "katamail.com", "teletu.it",
]);

const VERTICAL_MAP = {
  "shop=beauty": { vertical: "Beauty, Aesthetics & Laser", ltv: "2,000 - 8,000+", baseScore: 95 },
  "shop=cosmetics": { vertical: "Beauty, Aesthetics & Laser", ltv: "1,500 - 5,000+", baseScore: 88 },
  "shop=perfumery": { vertical: "Beauty, Aesthetics & Laser", ltv: "1,500 - 5,000+", baseScore: 86 },
  "shop=tattoo": { vertical: "Beauty, Aesthetics & Laser", ltv: "1,500 - 5,000+", baseScore: 88 },
  "amenity=spa": { vertical: "Beauty, Aesthetics & Laser", ltv: "2,000 - 8,000+", baseScore: 95 },
  "shop=hairdresser": { vertical: "Hair Salons & Premium Barbers", ltv: "1,200 - 4,500+", baseScore: 92 },
  "shop=barber": { vertical: "Hair Salons & Premium Barbers", ltv: "1,200 - 4,000+", baseScore: 92 },
  "amenity=dentist": { vertical: "Dental, Physio, Osteopathy & Veterinary", ltv: "3,000 - 15,000+", baseScore: 96 },
  "healthcare=dentist": { vertical: "Dental, Physio, Osteopathy & Veterinary", ltv: "3,000 - 15,000+", baseScore: 96 },
  "amenity=doctors": { vertical: "Dental, Physio, Osteopathy & Veterinary", ltv: "2,000 - 10,000+", baseScore: 93 },
  "healthcare=physiotherapist": { vertical: "Dental, Physio, Osteopathy & Veterinary", ltv: "2,000 - 8,000+", baseScore: 94 },
  "healthcare=osteopath": { vertical: "Dental, Physio, Osteopathy & Veterinary", ltv: "2,000 - 8,000+", baseScore: 94 },
  "healthcare=alternative": { vertical: "Dental, Physio, Osteopathy & Veterinary", ltv: "1,500 - 5,000+", baseScore: 88 },
  "amenity=veterinary": { vertical: "Dental, Physio, Osteopathy & Veterinary", ltv: "2,500 - 10,000+", baseScore: 95 },
  "amenity=pharmacy": { vertical: "Pharmacy & Health Retail", ltv: "1,500 - 6,000+", baseScore: 89 },
  "shop=herbalist": { vertical: "Pharmacy & Health Retail", ltv: "1,000 - 3,500+", baseScore: 84 },
  "leisure=fitness_centre": { vertical: "Boutique Pilates, Yoga & Fitness", ltv: "1,500 - 5,000+", baseScore: 94 },
  "leisure=dance": { vertical: "Boutique Pilates, Yoga & Fitness", ltv: "1,500 - 4,500+", baseScore: 91 },
  "amenity=restaurant": { vertical: "Independent Hospitality & Artisan Food", ltv: "1,000 - 4,000+", baseScore: 89 },
  "amenity=cafe": { vertical: "Independent Hospitality & Artisan Food", ltv: "800 - 3,000+", baseScore: 86 },
  "amenity=bar": { vertical: "Independent Hospitality & Artisan Food", ltv: "1,000 - 3,500+", baseScore: 88 },
  "amenity=pub": { vertical: "Independent Hospitality & Artisan Food", ltv: "1,000 - 3,500+", baseScore: 87 },
  "amenity=ice_cream": { vertical: "Independent Hospitality & Artisan Food", ltv: "600 - 2,500+", baseScore: 86 },
  "amenity=fast_food": { vertical: "Independent Hospitality & Artisan Food", ltv: "600 - 2,000+", baseScore: 82 },
  "shop=pastry": { vertical: "Independent Hospitality & Artisan Food", ltv: "1,000 - 3,500+", baseScore: 90 },
  "shop=bakery": { vertical: "Independent Hospitality & Artisan Food", ltv: "1,000 - 3,000+", baseScore: 87 },
  "shop=wine": { vertical: "Independent Hospitality & Artisan Food", ltv: "1,500 - 5,000+", baseScore: 91 },
  "shop=deli": { vertical: "Independent Hospitality & Artisan Food", ltv: "1,000 - 3,500+", baseScore: 86 },
  "shop=tea": { vertical: "Independent Hospitality & Artisan Food", ltv: "800 - 2,500+", baseScore: 85 },
  "shop=car_repair": { vertical: "Auto Detailing, Repair & Tires", ltv: "1,500 - 8,000+", baseScore: 88 },
  "shop=tyres": { vertical: "Auto Detailing, Repair & Tires", ltv: "1,200 - 5,000+", baseScore: 87 },
  "shop=optician": { vertical: "Opticians, Jewelers & Specialty Retail", ltv: "1,500 - 6,000+", baseScore: 91 },
  "shop=jewelry": { vertical: "Opticians, Jewelers & Specialty Retail", ltv: "2,000 - 10,000+", baseScore: 92 },
  "shop=florist": { vertical: "Opticians, Jewelers & Specialty Retail", ltv: "800 - 3,000+", baseScore: 83 },
  "tourism=hotel": { vertical: "Boutique Hospitality & B&B", ltv: "1,000 - 5,000+", baseScore: 85 },
  "tourism=guest_house": { vertical: "Boutique Hospitality & B&B", ltv: "800 - 3,500+", baseScore: 82 },
};

const BLOCKLIST = [
  "comune di", "parrocchia", "federazione", "comitato", "associazione", "a.p.s.", "onlus",
  "pro loco", "circolo", "caritas", "croce rossa", "croce verde", "biblioteca", "scuola",
  "istituto", "asilo", "chiesa", "speed queen", "buffetti", "poste", "coop", "conad",
  "esselunga", "lidl", "pam", "carrefour", "eurospin", "mcdonald", "burger king", "kfc",
  "starbucks", "sephora", "banca", "intesa", "unicredit", "poormanger", "salesiani", "csain",
];

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function csvEscape(val) {
  const s = String(val ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function main() {
  const scopeArg = process.argv.find((a) => a.startsWith("--scope="));
  const scope = scopeArg ? scopeArg.split("=")[1] : "city";
  const wikidata = scope === "metro" ? "Q18288162" : "Q495";

  const query = `[out:json][timeout:60];
area["wikidata"="${wikidata}"]->.a;
(
  nwr["name"]["email"][!"website"][!"contact:website"][!"url"](area.a);
  nwr["name"]["contact:email"][!"website"][!"contact:website"][!"url"](area.a);
);
out center tags;`;

  console.log(`Querying OpenStreetMap Overpass API (scope=${scope}, wikidata=${wikidata})...`);
  const res = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "TorinoAgencyLeadFinder/1.0",
      Accept: "application/json",
    },
    body: new URLSearchParams({ data: query }),
  });
  if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);
  const data = await res.json();

  const seen = new Set();
  const rows = [];

  for (const el of data.elements || []) {
    const t = el.tags || {};
    let email = (t.email || t["contact:email"] || "").trim().toLowerCase().replace(/^mailto:/, "");
    email = email.split(";")[0].trim();
    if (!email || !email.includes("@") || seen.has(email)) continue;
    const dom = email.split("@").pop();
    if (!GENERIC_DOMAINS.has(dom)) continue;

    const name = (t.name || "").trim();
    const lname = name.toLowerCase();
    if (!name || BLOCKLIST.some((w) => lname.includes(w))) continue;

    let matchedKey = null;
    for (const k of ["shop", "amenity", "healthcare", "leisure", "craft", "tourism"]) {
      if (t[k] && VERTICAL_MAP[`${k}=${t[k]}`]) {
        matchedKey = `${k}=${t[k]}`;
        break;
      }
    }
    if (!matchedKey) continue;

    const meta = VERTICAL_MAP[matchedKey];
    const lat = el.lat ?? el.center?.lat ?? null;
    const lon = el.lon ?? el.center?.lon ?? null;
    const distKm = lat && lon ? Number(haversineKm(TORINO_CENTER.lat, TORINO_CENTER.lon, lat, lon).toFixed(2)) : 999;
    const city = t["addr:city"] || (distKm <= 8 ? "Torino" : "");
    const address = [t["addr:street"], t["addr:housenumber"], t["addr:postcode"], city].filter(Boolean).join(" ");
    const phone = (t.phone || t["contact:phone"] || t.mobile || "").trim();

    seen.add(email);
    rows.push({
      score: Math.min(100, meta.baseScore + (distKm <= 8 ? 4 : 0) + (phone ? 1 : 0)),
      business_name: name,
      vertical: meta.vertical,
      osm_tag: matchedKey,
      estimated_ltv_eur: meta.ltv,
      email,
      phone,
      address,
      city,
      distance_km: distKm,
      google_maps_search_url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address || "Torino"}`)}`,
    });
  }

  rows.sort((a, b) => a.distance_km - b.distance_km || b.score - a.score);

  const outDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "leads");
  fs.mkdirSync(outDir, { recursive: true });
  const csvPath = path.join(outDir, `torino_osm_${scope}_fresh.csv`);
  const headers = Object.keys(rows[0] || {});
  const lines = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => csvEscape(r[h])).join(",")),
  ];
  fs.writeFileSync(csvPath, lines.join("\n") + "\n", "utf8");
  console.log(`Saved ${rows.length} candidate leads -> ${csvPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
