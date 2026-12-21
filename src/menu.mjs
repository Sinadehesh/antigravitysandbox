// The menu data (menu.json), the allergen names and the schema.org Menu.
// The menu itself is drawn by the app (app/src/sections/Menu.tsx).
// menu.json is a copy of clients/turkishbar/menu.seed.json in the venue-kit
// repo: prices from the bar's chalkboards, allergens confirmed item by item by
// the owner (Dec 12, 2026). Change both files together.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const localMenu = JSON.parse(readFileSync(join(root, "menu.json"), "utf8"));
export let menu = localMenu;
/** Uses the live menu from the venue database (src/live.mjs) for this build. */
export function useMenu(m) {
  menu = m;
}

// EU Regulation 1169/2011, Annex II, in its official order.
export const ALLERGENS = [
  ["Cereali contenenti glutine", "Cereals containing gluten"],
  ["Crostacei", "Crustaceans"],
  ["Uova", "Eggs"],
  ["Pesce", "Fish"],
  ["Arachidi", "Peanuts"],
  ["Soia", "Soya"],
  ["Latte", "Milk"],
  ["Frutta a guscio", "Tree nuts"],
  ["Sedano", "Celery"],
  ["Senape", "Mustard"],
  ["Semi di sesamo", "Sesame seeds"],
  ["Anidride solforosa e solfiti", "Sulphur dioxide and sulphites"],
  ["Lupini", "Lupin"],
  ["Molluschi", "Molluscs"],
];
export const allergenName = (n, lang) => ALLERGENS[n - 1][lang === "en" ? 1 : 0];

/** schema.org Menu for the JSON-LD graph. */
export function menuJsonLd(lang, url) {
  const k = lang === "en" ? "en" : "it";
  return {
    "@type": "Menu",
    "@id": `${url}#${lang === "en" ? "prices" : "listino"}`,
    name: lang === "en" ? "Price list" : "Listino prezzi",
    inLanguage: lang,
    hasMenuSection: menu.categories.map((c) => ({
      "@type": "MenuSection",
      name: c[k],
      hasMenuItem: c.items.map((i) => {
        const [low, high] = Array.isArray(i.price) ? i.price : [i.price];
        return {
          "@type": "MenuItem",
          name: i[k],
          offers: high
            ? { "@type": "AggregateOffer", lowPrice: (low / 100).toFixed(2), highPrice: (high / 100).toFixed(2), priceCurrency: "EUR" }
            : { "@type": "Offer", price: (low / 100).toFixed(2), priceCurrency: "EUR" },
        };
      }),
    })),
  };
}
