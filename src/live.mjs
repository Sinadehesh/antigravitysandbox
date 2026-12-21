// Live menu, hours, special days and announcement banner fetched at build time
// from the VenueText Telegram-Edit Cloudflare Worker (/api/site.json).
//
// Set "liveData" in site.config.json (or LIVE_DATA_URL env var in Vercel).
// After every confirmed Telegram edit, the Worker triggers a Vercel Deploy Hook
// so the static HTML rebuilds in ~45 seconds. If the Worker is not configured
// or does not respond, the build gracefully falls back to menu.json & site.config.json.

const CODES = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const TIME = /^\d{2}:\d{2}$/;

function looksRight(d) {
  if (!d || d.ok !== true || !Array.isArray(d.hours) || !Array.isArray(d.special) || !Array.isArray(d.menu?.categories)) return false;
  if (!d.hours.every((h) => Number.isInteger(h.day) && h.day >= 0 && h.day <= 6 && TIME.test(h.opens) && TIME.test(h.closes))) return false;
  const items = d.menu.categories.flatMap((c) => (Array.isArray(c.items) ? c.items : [null]));
  if (!items.length) return false;
  return items.every((i) => {
    if (!i || !i.it || !i.en) return false;
    const prices = Array.isArray(i.price) ? i.price : [i.price];
    const priced = prices.every((p) => Number.isInteger(p) && p > 0);
    const allergens = i.allergens === "ask" || (Array.isArray(i.allergens) && i.allergens.every((n) => Number.isInteger(n) && n >= 1 && n <= 14));
    return priced && allergens;
  });
}

/** Fetches the live venue payload, or returns null (never throws). */
export async function fetchLive(url, fetchFn = fetch) {
  if (!url) return null;
  try {
    const res = await fetchFn(url, { signal: AbortSignal.timeout(8000), headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!looksRight(data)) throw new Error("the answer does not look like venue data");
    return data;
  } catch (err) {
    console.warn(`  Live data not used (${err.message}): building from menu.json and site.config.json.`);
    return null;
  }
}

/**
 * Maps live worker menu data into menu.json's shape, preserving alcohol flags
 * and propagating sold-out (`available === false`) badges cleanly.
 */
export function liveMenu(data, local) {
  const known = new Map(local.categories.flatMap((c) => c.items).map((i) => [i.it.toLowerCase(), i]));
  return {
    categories: data.menu.categories.map((c) => {
      const localCat = local.categories.find((x) => x.it.toLowerCase() === c.it.toLowerCase());
      const sectionHasAlcohol = Boolean(localCat?.items.some((i) => i.alcohol)) || /birr|vin|drink|spritz|amar|whisk|cocktail|alcol/i.test(c.it);
      return {
        it: c.it,
        en: c.en,
        items: c.items.map((i) => {
          const before = known.get(i.it.toLowerCase());
          const alcohol = typeof i.alcohol === "boolean" ? i.alcohol : before ? Boolean(before.alcohol) : sectionHasAlcohol;
          return {
            it: i.it,
            en: i.en,
            price: i.price,
            allergens: i.allergens,
            ...(alcohol ? { alcohol: true } : {}),
            ...(Array.isArray(before?.askAbout) && Array.isArray(i.allergens) ? { askAbout: before.askAbout.filter((n) => !i.allergens.includes(n)) } : {}),
            ...(i.available === false ? { soldOut: true } : {}),
          };
        }),
      };
    }),
  };
}

/** Weekly hours in site.config.json's shape: [{ days, opens, closes }]. */
export function liveHours(data) {
  return data.hours.map((h) => ({ days: [CODES[h.day]], opens: h.opens, closes: h.closes }));
}

/** Optional live top announcement banner controlled via Telegram. */
export function liveNotice(data) {
  if (data.notice === null) return null;
  if (!data.notice || typeof data.notice !== "object") return undefined;
  const { target = "menu", it, en } = data.notice;
  if (!it?.text && !en?.text) return null;
  return {
    target,
    it: it?.text ? { text: String(it.text), link: String(it.link || "Scopri") } : null,
    en: en?.text ? { text: String(en.text), link: String(en.link || "See more") } : null,
  };
}

/** Special days from today onwards, formatted for the Info panel & menu page. */
export function liveSpecialDays(data, today, fmt) {
  const byDate = new Map();
  for (const s of data.special) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date) || s.date < today) continue;
    if (!byDate.has(s.date)) byDate.set(s.date, []);
    byDate.get(s.date).push(s);
  }
  return [...byDate.entries()].map(([date, rows]) => {
    const day = (lang) => new Intl.DateTimeFormat(lang === "it" ? "it-IT" : "en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
    const text = (lang) => {
      const closed = rows.every((r) => !r.opens);
      const when = closed
        ? lang === "it" ? "chiuso" : "closed"
        : rows.map((r) => (lang === "it" ? `${fmt(r.opens, lang)} - ${fmt(r.closes, lang)}` : `${fmt(r.opens, lang)} to ${fmt(r.closes, lang)}`)).join(", ");
      const note = lang === "it" ? rows[0].noteIt : rows[0].noteEn || rows[0].noteIt;
      const d = day(lang);
      return `${d[0].toUpperCase()}${d.slice(1)}: ${when}${note ? ` (${note})` : ""}`;
    };
    return { date, it: text("it"), en: text("en") };
  });
}
