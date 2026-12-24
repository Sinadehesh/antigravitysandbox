#!/usr/bin/env node
/**
 * Torino High-LTV / High-Cash-Flow Lead Finder (Official Google Places API - New)
 *
 * Finds privately owned businesses in Torino that:
 *   1. Have NO website listed on Google Maps (!place.websiteUri)
 *   2. Are OPERATIONAL with strong real-world cash-flow signals (rating >= 4.0, reviews >= 20)
 *   3. Operate in high-LTV, repeat-customer verticals suited for the 6-in-1 agency package:
 *      Website + WhatsApp Website-Update Bot + BLE Beacon + Apple/Google Wallet Pass
 *      + Loyalty Program + Daily Automated Posting (5 accounts)
 *
 * Zero scraping, zero CAPTCHAs — uses the official Google Places API (New) free monthly tier.
 *
 * Usage:
 *   GOOGLE_PLACES_API_KEY="AIza..." node scripts/google_places_torino.mjs
 *   GOOGLE_PLACES_API_KEY="AIza..." node scripts/google_places_torino.mjs --limit=150 --min-reviews=15
 *   node scripts/google_places_torino.mjs --plan   (prints query plan without calling the API)
 */

import fs from "node:fs";
import path from "node:path";

const API_URL = "https://places.googleapis.com/v1/places:searchText";
const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.websiteUri",
  "places.googleMapsUri",
  "places.rating",
  "places.userRatingCount",
  "places.priceLevel",
  "places.primaryType",
  "places.primaryTypeDisplayName",
  "places.businessStatus",
  "places.location",
].join(",");

// High-LTV, high-cash-flow privately owned verticals tailored to the 6-in-1 agency package
export const VERTICALS = [
  {
    id: "beauty_aesthetics",
    label: "Beauty, Aesthetics & Laser",
    ltvEstimateEur: "2,000 - 8,000+",
    ltvScore: 98,
    packageFit: "Wallet loyalty stamps, walk-by BLE promos, daily before/after social reels, WhatsApp price/promo updates",
    queries: [
      "centro estetico",
      "istituto di bellezza",
      "centro epilazione laser",
      "nail bar ricostruzione unghie",
    ],
  },
  {
    id: "hair_barber",
    label: "Hair Salons & Premium Barbers",
    ltvEstimateEur: "1,200 - 4,500+",
    ltvScore: 92,
    packageFit: "6-week repeat Wallet stamp card, BLE walk-in offers, daily hairstyle posts, WhatsApp schedule/promo updates",
    queries: [
      "parrucchiere",
      "barber shop",
      "salone di bellezza capelli",
    ],
  },
  {
    id: "dental_physio_vet",
    label: "Dental, Physio, Osteopathy & Veterinary",
    ltvEstimateEur: "2,500 - 15,000+",
    ltvScore: 96,
    packageFit: "High-trust SEO website, Wallet reminder/checkup pass, daily authority content across 5 accounts, WhatsApp hours/announcements",
    queries: [
      "studio dentistico",
      "fisioterapia osteopatia",
      "ambulatorio veterinario",
    ],
  },
  {
    id: "boutique_fitness",
    label: "Boutique Pilates, Yoga & Personal Training",
    ltvEstimateEur: "1,500 - 5,000+",
    ltvScore: 94,
    packageFit: "Apple/Google Wallet membership pass, BLE studio check-in, WhatsApp class-schedule updates, daily community posts",
    queries: [
      "studio pilates",
      "palestra personal trainer",
      "scuola di danza",
    ],
  },
  {
    id: "hospitality_artisan_food",
    label: "Independent Restaurants, Pastry, Gelateria & Wine Bars",
    ltvEstimateEur: "1,000 - 4,000+",
    ltvScore: 90,
    packageFit: "WhatsApp daily menu/sold-out updates (proven VenueText workflow), Wallet VIP loyalty card, BLE street-traffic push, daily food posting",
    queries: [
      "pasticceria artigianale",
      "trattoria osteria",
      "enoteca wine bar",
      "gelateria artigianale",
    ],
  },
  {
    id: "auto_specialty_retail",
    label: "Auto Detailing, Car Repair, Opticians & Jewelers",
    ltvEstimateEur: "1,500 - 10,000+",
    ltvScore: 88,
    packageFit: "High-ticket SEO site, Wallet service/VIP pass, seasonal tire/checkup promos via WhatsApp, BLE storefront visibility",
    queries: [
      "autocarrozzeria detailing auto",
      "gommista officina",
      "ottica indipendente",
      "gioielleria laboratorio orafo",
    ],
  },
];

// Affluent / high-footfall Torino zones
export const TORINO_ZONES = [
  "Torino Centro",
  "Torino Crocetta",
  "Torino San Salvario",
  "Torino Cit Turin",
  "Torino Gran Madre Borgo Po",
  "Torino Santa Rita",
  "Torino Vanchiglia",
  "Torino Lingotto",
  "Torino Parella",
  "Torino San Paolo",
];

// Franchises, chains, corporate brands, and public institutions to exclude
const CHAIN_BLOCKLIST = [
  "mcdonald", "burger king", "kfc", "starbucks", "old wild west", "roadhouse",
  "rossopomodoro", "alice pizza", "grom", "venchi", "eataly", "poormanger",
  "jean louis david", "aldo coppola", "toni&guy", "franck provost", "compagnia della bellezza",
  "sephora", "douglas", "kiko", "yves rocher", "lush", "wycon", "pinalli",
  "dentalpro", "vitaldent", "bludental", "centri dentistici primo", "caredent",
  "virgin active", "mcfit", "fitactive", "anytime fitness", "orange palestre",
  "salmoiraghi", "grandvision", "nau!", "visionottica", "lenti & occhiali",
  "norauto", "midas", "euromaster", "first stop", "carglass", "doctor glass",
  "stroili", "pandora", "swarovski", "bluespirit", "morellato",
  "esselunga", "carrefour", "conad", "coop", "lidl", "eurospin", "pam",
  "intesa sanpaolo", "unicredit", "poste italiane", "buffetti", "speed queen",
];

function parseArgs(argv) {
  const args = { limit: 120, minReviews: 20, minRating: 4.0, plan: false, outDir: "leads" };
  for (const a of argv) {
    if (a === "--plan") args.plan = true;
    else if (a.startsWith("--limit=")) args.limit = Number(a.split("=")[1]) || 120;
    else if (a.startsWith("--min-reviews=")) args.minReviews = Number(a.split("=")[1]) || 20;
    else if (a.startsWith("--min-rating=")) args.minRating = Number(a.split("=")[1]) || 4.0;
    else if (a.startsWith("--out-dir=")) args.outDir = a.split("=")[1] || "leads";
  }
  return args;
}

function isLikelyChain(name) {
  const n = (name || "").toLowerCase();
  return CHAIN_BLOCKLIST.some((c) => n.includes(c));
}

function scoreLead(place, vertical) {
  const reviews = Number(place.userRatingCount || 0);
  const rating = Number(place.rating || 0);
  // Cash-flow proxy: strong review volume + high rating = busy, profitable, recurring business
  const volumeScore = Math.min(40, Math.round(Math.log10(Math.max(1, reviews)) * 16));
  const ratingScore = Math.min(20, Math.round(Math.max(0, rating - 3.5) * 13.3));
  const ltvComponent = Math.round(vertical.ltvScore * 0.4);
  return Math.min(100, volumeScore + ratingScore + ltvComponent);
}

function csvEscape(val) {
  const s = String(val ?? "");
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

async function searchPlaces(apiKey, textQuery) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify({
      textQuery,
      languageCode: "it",
      regionCode: "IT",
      maxResultCount: 20,
      locationBias: {
        circle: {
          center: { latitude: 45.0703, longitude: 7.6869 },
          radius: 14000.0,
        },
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Places API ${res.status}: ${errText}`);
  }
  const data = await res.json();
  return data.places || [];
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.plan) {
    console.log("Torino Google Places (New) Search Plan:");
    for (const v of VERTICALS) {
      console.log(`- [${v.id}] ${v.label} (LTV €${v.ltvEstimateEur}): ${v.queries.length} base queries x ${TORINO_ZONES.length} zones`);
    }
    console.log(`\nFilters: OPERATIONAL, websiteUri === empty, rating >= ${args.minRating}, reviews >= ${args.minReviews}, non-chain.`);
    return;
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    console.error("Missing GOOGLE_PLACES_API_KEY.");
    console.error("1. Enable 'Places API (New)' in Google Cloud Console (free monthly credit covers 1,000+ text searches).");
    console.error("2. Run: GOOGLE_PLACES_API_KEY=\"YOUR_KEY\" node scripts/google_places_torino.mjs");
    process.exit(1);
  }

  const seen = new Map();
  let apiCalls = 0;

  outer: for (const zone of TORINO_ZONES) {
    for (const vertical of VERTICALS) {
      for (const q of vertical.queries) {
        if (seen.size >= args.limit) break outer;
        const textQuery = `${q} ${zone}`;
        apiCalls++;
        try {
          const places = await searchPlaces(apiKey, textQuery);
          for (const p of places) {
            if (!p.id || seen.has(p.id)) continue;
            if (p.businessStatus && p.businessStatus !== "OPERATIONAL") continue;
            if (p.websiteUri) continue; // MUST have NO website on Google Maps!
            const name = p.displayName?.text || "";
            if (!name || isLikelyChain(name)) continue;
            const reviews = Number(p.userRatingCount || 0);
            const rating = Number(p.rating || 0);
            if (reviews < args.minReviews || rating < args.minRating) continue;

            seen.set(p.id, {
              agency_fit_score: scoreLead(p, vertical),
              business_name: name,
              vertical: vertical.label,
              google_primary_type: p.primaryTypeDisplayName?.text || p.primaryType || "",
              estimated_customer_ltv_eur: vertical.ltvEstimateEur,
              rating,
              review_count: reviews,
              phone: p.internationalPhoneNumber || p.nationalPhoneNumber || "",
              email: "", // Enrich via public directory / Instagram / PagineGialle / WhatsApp first-touch
              address: p.formattedAddress || "",
              zone,
              website_on_gmaps: "NONE",
              google_maps_url: p.googleMapsUri || "",
              pitch_angle: vertical.packageFit,
            });
          }
          // Polite pacing
          await new Promise((r) => setTimeout(r, 150));
        } catch (err) {
          console.error(`Query failed (${textQuery}):`, err.message);
        }
      }
    }
  }

  const rows = Array.from(seen.values())
    .sort((a, b) => b.agency_fit_score - a.agency_fit_score || b.review_count - a.review_count)
    .slice(0, args.limit);

  const outDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", args.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  const jsonPath = path.join(outDir, "torino_gmaps_no_website.json");
  const csvPath = path.join(outDir, "torino_gmaps_no_website.csv");

  fs.writeFileSync(jsonPath, JSON.stringify(rows, null, 2), "utf8");

  const headers = [
    "rank",
    "agency_fit_score",
    "business_name",
    "vertical",
    "google_primary_type",
    "estimated_customer_ltv_eur",
    "rating",
    "review_count",
    "phone",
    "email",
    "address",
    "zone",
    "website_on_gmaps",
    "google_maps_url",
    "pitch_angle",
  ];
  const csvLines = [
    headers.join(","),
    ...rows.map((r, i) => [i + 1, ...headers.slice(1).map((h) => csvEscape(r[h]))].join(",")),
  ];
  fs.writeFileSync(csvPath, csvLines.join("\n") + "\n", "utf8");

  console.log(`Done! ${apiCalls} API calls -> ${rows.length} verified no-website Torino leads.`);
  console.log(`Saved:\n  - ${csvPath}\n  - ${jsonPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
