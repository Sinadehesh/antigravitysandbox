// Pure, immutable state-mutation engine with strict hospitality guardrails.
// Every Telegram edit passes through applyOperations() BEFORE previewing or publishing,
// guaranteeing valid prices, valid EU allergens (1..14), and valid HH:MM hours.

import type { EditOperation, VenueData, VenueMenuItem } from "./types";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function formatCents(price: number | [number, number]): string {
  const fmt = (n: number) => `€${(n / 100).toFixed(2)}`;
  return Array.isArray(price) ? `${fmt(price[0])} / ${fmt(price[1])}` : fmt(price);
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function validatePrice(price: number | [number, number]): number | [number, number] {
  if (Array.isArray(price)) {
    const [low, high] = price;
    if (!Number.isInteger(low) || !Number.isInteger(high) || low <= 0 || high <= low) {
      throw new Error(`Invalid price range: ${JSON.stringify(price)} (must be positive integer cents with high > low)`);
    }
    return [low, high];
  }
  if (!Number.isInteger(price) || price <= 0) {
    throw new Error(`Invalid price: ${JSON.stringify(price)} (must be positive integer cents)`);
  }
  return price;
}

function validateAllergens(allergens: number[] | "ask"): number[] | "ask" {
  if (allergens === "ask") return "ask";
  if (!Array.isArray(allergens)) throw new Error("Allergens must be an array of EU codes (1-14) or 'ask'");
  const unique = [...new Set(allergens)].sort((a, b) => a - b);
  if (!unique.every((n) => Number.isInteger(n) && n >= 1 && n <= 14)) {
    throw new Error(`Invalid EU allergen codes: ${JSON.stringify(allergens)} (allowed: 1-14)`);
  }
  return unique;
}

function findMenuItem(data: VenueData, query: string): { catIdx: number; itemIdx: number; item: VenueMenuItem } {
  const q = normalize(query);
  if (!q) throw new Error("Item name cannot be empty.");

  // 1. Exact normalized match
  for (let c = 0; c < data.menu.categories.length; c++) {
    const items = data.menu.categories[c].items;
    for (let i = 0; i < items.length; i++) {
      if (normalize(items[i].it) === q || normalize(items[i].en) === q) {
        return { catIdx: c, itemIdx: i, item: items[i] };
      }
    }
  }

  // 2. Substring match (only if unambiguous)
  const hits: { catIdx: number; itemIdx: number; item: VenueMenuItem }[] = [];
  for (let c = 0; c < data.menu.categories.length; c++) {
    const items = data.menu.categories[c].items;
    for (let i = 0; i < items.length; i++) {
      if (normalize(items[i].it).includes(q) || normalize(items[i].en).includes(q)) {
        hits.push({ catIdx: c, itemIdx: i, item: items[i] });
      }
    }
  }
  if (hits.length === 1) return hits[0];
  if (hits.length > 1) {
    const names = hits.slice(0, 5).map((h) => h.item.it).join(", ");
    throw new Error(`"${query}" matched multiple items (${names}). Please be more specific.`);
  }
  throw new Error(`Menu item "${query}" was not found.`);
}

export function applyOperations(
  current: VenueData,
  ops: EditOperation[],
  nowIso = new Date().toISOString()
): { nextData: VenueData; summary: string[] } {
  if (!Array.isArray(ops) || !ops.length) {
    throw new Error("No edit operations to apply.");
  }

  const next: VenueData = structuredClone(current);
  const summary: string[] = [];

  for (const op of ops) {
    switch (op.type) {
      case "set_price": {
        const valid = validatePrice(op.price);
        const { item } = findMenuItem(next, op.item);
        const before = formatCents(item.price);
        item.price = valid;
        summary.push(`Price: ${item.it} ${before} -> ${formatCents(valid)}`);
        break;
      }

      case "set_available": {
        const { item } = findMenuItem(next, op.item);
        item.available = op.available;
        summary.push(op.available ? `Back in stock: ${item.it}` : `Marked SOLD OUT: ${item.it}`);
        break;
      }

      case "add_item": {
        const validPrice = validatePrice(op.price);
        const validAllergens = validateAllergens(op.allergens);
        const it = op.it.trim();
        const en = (op.en || op.it).trim();
        if (!it || !en) throw new Error("New item must include a name.");

        const catQuery = normalize(op.category);
        let category = next.menu.categories.find(
          (c) => normalize(c.it) === catQuery || normalize(c.en) === catQuery || normalize(c.it).includes(catQuery) || normalize(c.en).includes(catQuery)
        );
        if (!category) {
          category = { it: op.category.trim(), en: op.category.trim(), items: [] };
          next.menu.categories.push(category);
        }
        const exists = category.items.some((x) => normalize(x.it) === normalize(it));
        if (exists) throw new Error(`"${it}" already exists in ${category.it}.`);

        category.items.push({
          it,
          en,
          price: validPrice,
          allergens: validAllergens,
          ...(typeof op.alcohol === "boolean" ? { alcohol: op.alcohol } : {}),
          available: true,
        });
        summary.push(`Added: ${it} (${category.it}) at ${formatCents(validPrice)}`);
        break;
      }

      case "remove_item": {
        const { catIdx, itemIdx, item } = findMenuItem(next, op.item);
        next.menu.categories[catIdx].items.splice(itemIdx, 1);
        summary.push(`Removed: ${item.it}`);
        break;
      }

      case "set_hours": {
        if (!Array.isArray(op.days) || !op.days.length || !op.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) {
          throw new Error("Invalid day numbers (must be 0=Mon .. 6=Sun).");
        }
        const closing = op.opens === null || op.closes === null;
        if (!closing && (!TIME_RE.test(op.opens!) || !TIME_RE.test(op.closes!))) {
          throw new Error(`Invalid opening hours "${op.opens} - ${op.closes}" (expected HH:MM).`);
        }
        const daySet = new Set(op.days);
        next.hours = next.hours.filter((h) => !daySet.has(h.day));
        if (!closing) {
          for (const day of [...daySet].sort((a, b) => a - b)) {
            next.hours.push({ day, opens: op.opens!, closes: op.closes! });
          }
        }
        next.hours.sort((a, b) => a.day - b.day);
        const dayLabel = [...daySet].sort((a, b) => a - b).map((d) => DAY_NAMES[d]).join(", ");
        summary.push(closing ? `Hours: ${dayLabel} -> Closed` : `Hours: ${dayLabel} -> ${op.opens} - ${op.closes}`);
        break;
      }

      case "add_special": {
        if (!DATE_RE.test(op.date)) throw new Error(`Invalid date "${op.date}" (expected YYYY-MM-DD).`);
        const closed = op.opens === null || op.closes === null;
        if (!closed && (!TIME_RE.test(op.opens!) || !TIME_RE.test(op.closes!))) {
          throw new Error(`Invalid special hours "${op.opens} - ${op.closes}" (expected HH:MM).`);
        }
        next.special = next.special.filter((s) => s.date !== op.date);
        next.special.push({
          date: op.date,
          opens: closed ? null : op.opens,
          closes: closed ? null : op.closes,
          ...(op.noteIt ? { noteIt: op.noteIt.trim() } : {}),
          ...(op.noteEn ? { noteEn: op.noteEn.trim() } : {}),
        });
        next.special.sort((a, b) => a.date.localeCompare(b.date));
        const when = closed ? "Closed" : `${op.opens} - ${op.closes}`;
        const note = op.noteEn || op.noteIt ? ` (${op.noteEn || op.noteIt})` : "";
        summary.push(`Special day ${op.date}: ${when}${note}`);
        break;
      }

      case "clear_special": {
        if (op.date) {
          const before = next.special.length;
          next.special = next.special.filter((s) => s.date !== op.date);
          if (next.special.length === before) throw new Error(`No special day found for ${op.date}.`);
          summary.push(`Cleared special day ${op.date}`);
        } else {
          next.special = [];
          summary.push("Cleared all special days");
        }
        break;
      }

      case "set_notice": {
        const itText = op.textIt.trim();
        const enText = (op.textEn || op.textIt).trim();
        if (!itText && !enText) throw new Error("Banner text cannot be empty.");
        next.notice = {
          target: op.target || "menu",
          it: { text: itText, link: op.linkIt || "Scopri" },
          en: { text: enText, link: op.linkEn || "See more" },
        };
        summary.push(`Banner ON: "${enText}"`);
        break;
      }

      case "clear_notice": {
        next.notice = null;
        summary.push("Banner OFF (hidden)");
        break;
      }

      default:
        throw new Error(`Unsupported operation: ${(op as { type: string }).type}`);
    }
  }

  next.ok = true;
  next.updatedAt = nowIso;
  return { nextData: next, summary };
}
