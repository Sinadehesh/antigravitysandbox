// Builds the site into public/: `npm --prefix app run build && node build.mjs`.
// The page itself is the React app in app/ (rendered to HTML here, so every
// word and price is in the page for search engines). Edit copy in
// src/content.mjs, facts (hours, phone, photos, theme) in site.config.json and
// prices in menu.json.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync, rmSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { content } from "./src/content.mjs";
import { renderShell, render404 } from "./src/shell.mjs";
import { renderMenuPage } from "./src/menuPage.mjs";
import { renderReviewPage } from "./src/reviewPage.mjs";
import { renderHandoffPage } from "./src/handoffPage.mjs";
import { faviconSvg } from "./src/art.mjs";
import { menu, localMenu, useMenu, menuJsonLd, ALLERGENS } from "./src/menu.mjs";
import { fetchLive, liveMenu, liveHours, liveSpecialDays, liveNotice } from "./src/live.mjs";
import { resolveTheme, themeCssVars } from "./src/themes.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, "public");
const cfg = JSON.parse(readFileSync(join(root, "site.config.json"), "utf8"));
const site = cfg.siteUrl.replace(/\/+$/, "");
const timeZone = cfg.timeZone || "Europe/Rome";
const schemaType = cfg.schemaType || "BarOrPub";
const currency = cfg.currency || "EUR";
const theme = resolveTheme(cfg.theme, cfg.themeOverrides);
const themeCss = themeCssVars(theme);

// ---------- Live data from the Telegram-Edit Cloudflare Worker (src/live.mjs) ----------
const live = await fetchLive(process.env.LIVE_DATA_URL || cfg.liveData);
const localToday = new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());
if (live) {
  useMenu(liveMenu(live, localMenu));
  cfg.hours = liveHours(live);
  const nextNotice = liveNotice(live);
  if (nextNotice !== undefined) cfg.notice = nextNotice;
  console.log(`  Live data used (last change ${live.updatedAt || "none yet"}).`);
}
// check.mjs compares the pages with the menu this build really used.
mkdirSync(join(root, "app/dist-ssr"), { recursive: true });
writeFileSync(join(root, "app/dist-ssr/menu-used.json"), JSON.stringify(menu));

// ---------- The React app (built by `npm --prefix app run build`) ----------
const ssrEntry = join(root, "app/dist-ssr/entry-server.js");
if (!existsSync(ssrEntry)) {
  console.error("app/dist-ssr is missing: run `npm --prefix app ci && npm --prefix app run build` first.");
  process.exit(1);
}
const { render } = await import(pathToFileURL(ssrEntry).href);
const viteManifest = join(out, ".vite/manifest.json");
const keptManifest = join(root, "app/dist-ssr/client-manifest.json");
if (existsSync(viteManifest)) {
  copyFileSync(viteManifest, keptManifest);
  rmSync(join(out, ".vite"), { recursive: true, force: true });
}
const manifest = JSON.parse(readFileSync(keptManifest, "utf8"));
const entry = manifest["src/main.tsx"];
const appJs = `/${entry.file}`;
const css = (entry.css || []).map((f) => readFileSync(join(out, f), "utf8")).join("\n");
const fontFiles = existsSync(join(out, "assets")) ? readdirSync(join(out, "assets")) : [];
const fontPreloads = [/^fraunces-latin-wght-normal-.*\.woff2$/, /^plus-jakarta-sans-latin-wght-normal-.*\.woff2$/]
  .map((re) => fontFiles.find((f) => re.test(f)))
  .filter(Boolean)
  .map((f) => ({ as: "font", href: `/assets/${f}` }));

// ---------- Hours ----------
const CODES = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const SCHEMA_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const toMin = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const week = CODES.map(() => []);
for (const block of cfg.hours) {
  const o = toMin(block.opens);
  let c = toMin(block.closes);
  if (c <= o) c += 1440;
  for (const d of block.days) {
    const i = CODES.indexOf(d);
    if (i < 0) throw new Error(`Unknown day code "${d}" in site.config.json (use ${CODES.join(", ")})`);
    week[i].push([o, c]);
  }
}
week.forEach((slots) => slots.sort((a, b) => a[0] - b[0]));

function fmt(min, lang) {
  min %= 1440;
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (lang === "en") {
    const hh = h % 12 === 0 ? 12 : h % 12;
    return `${hh}${m ? ":" + String(m).padStart(2, "0") : ""}${h < 12 ? "am" : "pm"}`;
  }
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
const specialDays = live ? liveSpecialDays(live, localToday, (hhmm, lang) => fmt(toMin(hhmm), lang)) : cfg.specialDays || [];

const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? `{${k}}` : vars[k]));

function hoursFor(lang) {
  const t = content[lang];
  const key = (slots) => slots.map((s) => s.join("-")).join(",");
  const rowText = (slots) =>
    slots.length
      ? slots
          .map(([o, c]) => (lang === "en" ? `${fmt(o, lang)} to ${fmt(c, lang)}` : `${fmt(o, lang)} - ${fmt(c, lang)}`))
          .join(", ")
      : t.visit.closed;
  const rows = week.map((slots, i) => ({ day: t.days[i], text: rowText(slots) }));
  const allSame = week.every((s) => key(s) === key(week[0])) && week[0].length === 1;
  let sentence;
  let short;
  if (allSame) {
    const [o, c] = week[0][0];
    sentence = fill(t.hoursText.everyDay, { opens: fmt(o, lang), closes: fmt(c, lang) });
    short = fill(t.hoursText.everyDayShort, { opens: fmt(o, lang), closes: fmt(c, lang) });
  } else {
    const groups = new Map();
    week.forEach((slots, i) => {
      if (!slots.length) return;
      const k = key(slots);
      if (!groups.has(k)) groups.set(k, { slots, days: [] });
      groups.get(k).days.push(t.days[i]);
    });
    const parts = [...groups.values()].map((g) =>
      fill(t.hoursText.list, {
        days: g.days.join(", "),
        opens: fmt(g.slots[0][0], lang),
        closes: fmt(g.slots[g.slots.length - 1][1], lang),
      })
    );
    const closed = week.map((s, i) => (s.length ? null : t.days[i])).filter(Boolean);
    if (closed.length) parts.push(fill(t.hoursText.closedDays, { days: closed.join(", ") }));
    sentence = parts.join(" ");
    short = rows.map((r) => `${r.day.slice(0, 3)} ${r.text}`).join(" · ");
  }
  return { week, rows, sentence, short, everyDay: week.every((s) => s.length > 0) };
}

const openingHoursSpecification = (() => {
  const groups = new Map();
  week.forEach((slots, i) =>
    slots.forEach(([o, c]) => {
      const k = `${o}-${c}`;
      if (!groups.has(k)) groups.set(k, { o, c, days: [] });
      groups.get(k).days.push(`https://schema.org/${SCHEMA_DAYS[i]}`);
    })
  );
  return [...groups.values()].map((g) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: g.days,
    opens: fmt(g.o, "it"),
    closes: fmt(g.c, "it"),
  }));
})();

// ---------- Photos: only the ones that exist in public/foto ----------
function imageSize(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
  }
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const chunk = buf.toString("ascii", 12, 16);
    if (chunk === "VP8X") return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
    if (chunk === "VP8 ") return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
    if (chunk === "VP8L") {
      const b = buf.readUInt32LE(21);
      return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 };
    }
  }
  return null;
}

function isChristmas(date) {
  const [m, d] = new Intl.DateTimeFormat("en-GB", { timeZone, month: "numeric", day: "numeric" })
    .formatToParts(date)
    .reduce((a, p) => (p.type === "month" ? [Number(p.value), a[1]] : p.type === "day" ? [a[0], Number(p.value)] : a), [0, 0]);
  return m === 12 || (m === 1 && d <= 6);
}

const short = (path) => createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 10);

const warnings = [];
const present = cfg.photos
  .filter((p) => existsSync(join(out, "foto", p.file)))
  .map((p) => {
    const file = join(out, "foto", p.file);
    const bytes = statSync(file).size;
    if (bytes > 450 * 1024) warnings.push(`foto/${p.file} is ${Math.round(bytes / 1024)} KB: shrink it to under 450 KB so the page stays fast.`);
    const base = p.file.replace(/\.[a-z]+$/i, "");
    const avif = readdirSync(join(out, "foto"))
      .map((f) => f.match(new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-(\\d+)\\.avif$`)))
      .filter(Boolean)
      .map((m) => ({ file: `${m[0]}?v=${short(join(out, "foto", m[0]))}`, w: Number(m[1]) }))
      .sort((a, b) => a.w - b.w);
    return { ...p, size: imageSize(readFileSync(file)), avif, v: short(file) };
  });
const byName = (name) => present.find((p) => p.file === name) || null;
const dayFiles = cfg.dayPhotos || [];
const photos = {
  hero: byName(cfg.heroPhoto),
  heroDay: cfg.heroDayPhoto ? byName(cfg.heroDayPhoto) : null,
  about: byName(cfg.aboutPhoto),
  day: dayFiles.map((name) => (name ? byName(name) : null)),
  gallery: present.filter((p) => p.file !== cfg.heroPhoto && p.file !== cfg.heroDayPhoto && p.file !== cfg.aboutPhoto && !dayFiles.includes(p.file)),
};

const pageFonts = {
  display: fontFiles.find((f) => /^fraunces-latin-wght-normal-.*\.woff2$/.test(f)),
  sans: fontFiles.find((f) => /^plus-jakarta-sans-latin-wght-normal-.*\.woff2$/.test(f)),
};
for (const k of Object.keys(pageFonts)) pageFonts[k] = pageFonts[k] ? `/assets/${pageFonts[k]}` : null;
const reviewUrl = (lang) => (cfg.googleReviewUrl ? `${cfg.googleReviewUrl}?hl=${lang}` : cfg.googleMapsUrl);

// ---------- Shared template variables ----------
const cap = (s) => (s ? s.slice(0, 1).toUpperCase() + s.slice(1) : s);
const kindIt = (cfg.venueKindIt || "bar").trim().toLowerCase();
const kindEn = (cfg.venueKindEn || "bar").trim().toLowerCase();

const baseVars = {
  venue: cfg.name,
  venueUpper: cfg.name.toUpperCase(),
  kindIt,
  kindItCap: cap(kindIt),
  kindEn,
  kindEnCap: cap(kindEn),
  city: cfg.address.city,
  cityEn: cfg.address.cityEn || cfg.address.city,
  cityUpper: cfg.address.city.toUpperCase(),
  cityEnUpper: (cfg.address.cityEn || cfg.address.city).toUpperCase(),
  street: cfg.address.street,
  streetUpper: cfg.address.street.replace(/,\s*/g, " ").toUpperCase(),
  postalCode: cfg.address.postalCode,
  areaIt: cfg.address.areaIt || cfg.address.city,
  areaEn: cfg.address.areaEn || cfg.address.cityEn || cfg.address.city,
  landmark: cfg.address.landmark || cfg.address.city,
  host: cfg.hostName,
  phone: cfg.phoneDisplay,
  phoneIntl: cfg.phoneIntl,
};

// ---------- Pages ----------
const destinationLabel = `${cfg.name}, ${cfg.address.street}, ${cfg.address.postalCode} ${cfg.address.city}`;
const urls = {
  it: `${site}/`,
  en: `${site}/en/`,
  menuIt: `${site}/menu/`,
  menuEn: `${site}/en/menu/`,
  reviewIt: `${site}/recensione/`,
  reviewEn: `${site}/en/review/`,
  maps: cfg.googleMapsUrl,
  directions: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destinationLabel)}`,
  apple: `https://maps.apple.com/?q=${encodeURIComponent(cfg.name)}&address=${encodeURIComponent(
    `${cfg.address.street}, ${cfg.address.postalCode} ${cfg.address.city}`
  )}&ll=${cfg.geo.lat},${cfg.geo.lng}`,
  embed: `https://www.google.com/maps?q=${encodeURIComponent(destinationLabel)}&z=17&output=embed`,
  ogImage: `${site}/og-image.jpg`,
};

// ---------- Reviews ----------
const rv = cfg.reviews || null;
function reviewVars(lang) {
  if (!rv) return {};
  const asOf = new Intl.DateTimeFormat(lang === "it" ? "it-IT" : "en-GB", { month: "long", year: "numeric", timeZone }).format(
    new Date(`${rv.asOf}T12:00:00Z`)
  );
  return {
    rating: rv.rating.toLocaleString(lang === "it" ? "it-IT" : "en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    reviewCount: String(rv.count),
    reviewsAsOf: asOf,
  };
}
function reviewsFor(lang) {
  if (!rv) return null;
  const items = rv.items
    .map((r) => {
      if (r.lang === lang && r.text) return { name: r.name, text: r.text, lang: r.lang, label: "" };
      if (lang === "en" && r.en) return { name: r.name, text: r.en, lang: "en", label: "translated" };
      if (lang === "it" && r.lang === "en" && r.text) return { name: r.name, text: r.text, lang: "en", label: "original" };
      return null;
    })
    .filter(Boolean);
  return items.length ? { items, url: cfg.googleMapsUrl } : null;
}

const year = new Date().getFullYear();
const sameAs = [cfg.googleMapsUrl, cfg.social.instagram, cfg.social.facebook].filter(Boolean);

function filledCopyFor(lang) {
  const t = content[lang];
  const hours = hoursFor(lang);
  const f = (s) =>
    fill(s, {
      ...baseVars,
      hoursSentence: hours.sentence,
      everyDay: hours.everyDay ? t.meta.everyDay : "",
      ...reviewVars(lang),
    });
  const deep = (v) =>
    typeof v === "string" ? f(v) : Array.isArray(v) ? v.map(deep) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : v;
  return { t: deep(t), hours, f };
}

for (const lang of ["it", "en"]) {
  const other = lang === "it" ? "en" : "it";
  const { t, hours } = filledCopyFor(lang);
  const to = filledCopyFor(other).t;
  const self = urls[lang];
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": schemaType,
        "@id": `${site}/#bar`,
        name: cfg.name,
        alternateName: [`${cfg.name} ${cfg.address.city}`, `${cfg.name} ${cfg.address.cityEn || cfg.address.city}`].filter((v, i, a) => a.indexOf(v) === i),
        description: t.meta.description,
        url: self,
        telephone: cfg.phoneIntl,
        image: [urls.ogImage, ...present.map((p) => `${site}/foto/${p.file}`)].filter((v, i, a) => a.indexOf(v) === i),
        logo: `${site}/apple-touch-icon.png`,
        priceRange: "€",
        currenciesAccepted: currency,
        paymentAccepted: "Cash, Credit Card, Debit Card, Contactless",
        servesCuisine: lang === "it" ? cfg.servesCuisineIt || ["Caffetteria", "Aperitivo"] : cfg.servesCuisineEn || ["Coffee", "Aperitivo"],
        address: {
          "@type": "PostalAddress",
          streetAddress: cfg.address.street,
          postalCode: cfg.address.postalCode,
          addressLocality: cfg.address.city,
          addressRegion: cfg.address.region,
          addressCountry: cfg.address.country,
        },
        geo: { "@type": "GeoCoordinates", latitude: cfg.geo.lat, longitude: cfg.geo.lng },
        hasMap: cfg.googleMapsUrl,
        ...(cfg.legalName ? { legalName: cfg.legalName } : {}),
        ...(cfg.vatNumber ? { vatID: `${cfg.address.country}${cfg.vatNumber}` } : {}),
        openingHoursSpecification,
        hasMenu: menuJsonLd(lang, self),
        amenityFeature: [
          ["Outdoor seating", true],
          ["Free parking nearby", true],
          ["Takeaway", true],
          ["Wi-Fi", true],
          ["Power sockets for laptops", true],
        ].map(([name, value]) => ({ "@type": "LocationFeatureSpecification", name, value })),
        sameAs,
      },
      {
        "@type": "WebPage",
        "@id": `${self}#page`,
        url: self,
        name: t.meta.title,
        inLanguage: t.htmlLang,
        isPartOf: { "@type": "WebSite", "@id": `${site}/#site`, url: `${site}/`, name: `${cfg.name} ${cfg.address.city}` },
        about: { "@id": `${site}/#bar` },
      },
    ],
  };

  const photo = (p) => ({
    file: p.file,
    alt: p[lang],
    note: lang === "en" ? p.noteEn || p.en : p.noteIt || p.it,
    tag: p.tag || "tables",
    w: p.size ? p.size.w : 1200,
    h: p.size ? p.size.h : 900,
    ...(p.pos ? { pos: p.pos } : {}),
    ...(p.gallery === false ? { gallery: false } : {}),
    ...(p.season ? { season: p.season } : {}),
    avif: p.avif || [],
    ...(p.v ? { v: p.v } : {}),
  });
  const heroPhoto = photos.hero || present[0];
  const rvLang = reviewsFor(lang);
  const props = {
    lang,
    t,
    facts: {
      name: cfg.name,
      host: cfg.hostName,
      phoneDisplay: cfg.phoneDisplay,
      phoneIntl: cfg.phoneIntl,
      phoneHref: cfg.phoneHref,
      whatsapp: cfg.whatsapp,
      legalName: cfg.legalName,
      vatNumber: cfg.vatNumber,
      street: cfg.address.street,
      postalCode: cfg.address.postalCode,
      city: cfg.address.city,
      cityEn: cfg.address.cityEn || cfg.address.city,
      region: cfg.address.region,
      timeZone,
    },
    urls: { self, it: urls.it, en: urls.en, other: urls[other], menu: lang === "en" ? urls.menuEn : urls.menuIt, maps: urls.maps, directions: urls.directions, apple: urls.apple },
    hours: { week: hours.week, rows: hours.rows, sentence: hours.sentence, short: hours.short },
    special: specialDays.map((d) => ({ date: d.date, text: d[lang] })).filter((d) => d.text),
    photos: { hero: photo(heroPhoto), heroDay: photos.heroDay ? photo(photos.heroDay) : null, all: present.map(photo) },
    menu: menu.categories.map((c) => ({ it: c.it, en: c.en, items: c.items.filter((i) => i.allergens !== null) })),
    allergens: ALLERGENS.map((a) => a[lang === "en" ? 1 : 0]),
    reviews: rvLang ? { ...rvLang, ...reviewVars(lang), count: String(rv.count), asOf: reviewVars(lang).reviewsAsOf, liveUrl: cfg.liveReviews || null } : null,
    notice: cfg.notice && cfg.notice[lang] ? { ...cfg.notice[lang], target: cfg.notice.target } : null,
    year,
    christmas: isChristmas(new Date()),
  };
  const heroAvif = props.photos.hero.avif;
  const html = renderShell({
    t,
    to,
    cfg,
    theme,
    themeCss,
    city: lang === "en" ? cfg.address.cityEn || cfg.address.city : cfg.address.city,
    urls: { ...urls, self },
    title: t.meta.title,
    description: t.meta.description,
    jsonLd,
    appHtml: render(props),
    props,
    css,
    js: appJs,
    preload: [
      ...(heroAvif.length ? [{ as: "image", srcset: heroAvif.map((v) => `/foto/${v.file} ${v.w}w`).join(", "), sizes: "100vw" }] : []),
      ...fontPreloads,
    ],
  });
  const dir = lang === "it" ? out : join(out, "en");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
}

// ---------- The menu on its own page, for phones (and table QR codes) ----------
for (const lang of ["it", "en"]) {
  const other = lang === "it" ? "en" : "it";
  const self = lang === "en" ? urls.menuEn : urls.menuIt;
  const { t, hours } = filledCopyFor(lang);
  const to = filledCopyFor(other).t;
  const html = renderMenuPage({
    lang,
    t,
    to,
    cfg,
    theme,
    menu,
    urls: { self, it: urls.menuIt, en: urls.menuEn, other: other === "en" ? urls.menuEn : urls.menuIt, home: lang === "en" ? "/en/" : "/", directions: urls.directions, ogImage: urls.ogImage, review: reviewUrl(lang) },
    fonts: pageFonts,
    hoursSentence: hours.sentence,
    special: specialDays.map((d) => d[lang]).filter(Boolean),
  });
  const dir = lang === "it" ? join(out, "menu") : join(out, "en", "menu");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
}

// ---------- The thank-you page behind the table QR codes and NFC cards ----------
for (const lang of ["it", "en"]) {
  const other = lang === "it" ? "en" : "it";
  const { t, hours } = filledCopyFor(lang);
  const to = filledCopyFor(other).t;
  const html = renderReviewPage({
    lang,
    t,
    to,
    cfg,
    theme,
    fonts: pageFonts,
    urls: {
      self: lang === "en" ? urls.reviewEn : urls.reviewIt,
      it: urls.reviewIt,
      en: urls.reviewEn,
      other: other === "en" ? urls.reviewEn : urls.reviewIt,
      home: lang === "en" ? "/en/" : "/",
      menu: lang === "en" ? "/en/menu/" : "/menu/",
      review: reviewUrl(lang),
      ogImage: urls.ogImage,
    },
    hoursSentence: hours.sentence,
  });
  const dir = lang === "it" ? join(out, "recensione") : join(out, "en", "review");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
}

writeFileSync(join(out, "404.html"), render404({ t: { it: filledCopyFor("it").t, en: filledCopyFor("en").t }, cfg, theme }));
mkdirSync(join(out, "handoff"), { recursive: true });
writeFileSync(join(out, "handoff", "index.html"), renderHandoffPage({ cfg, urls, theme }));
writeFileSync(join(out, "favicon.svg"), faviconSvg());

const today = new Date().toISOString().slice(0, 10);
const alt = `<xhtml:link rel="alternate" hreflang="it" href="${urls.it}"/><xhtml:link rel="alternate" hreflang="en" href="${urls.en}"/><xhtml:link rel="alternate" hreflang="x-default" href="${urls.it}"/>`;
const altMenu = `<xhtml:link rel="alternate" hreflang="it" href="${urls.menuIt}"/><xhtml:link rel="alternate" hreflang="en" href="${urls.menuEn}"/><xhtml:link rel="alternate" hreflang="x-default" href="${urls.menuIt}"/>`;
writeFileSync(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
<url><loc>${urls.it}</loc><lastmod>${today}</lastmod>${alt}</url>
<url><loc>${urls.en}</loc><lastmod>${today}</lastmod>${alt}</url>
<url><loc>${urls.menuIt}</loc><lastmod>${today}</lastmod>${altMenu}</url>
<url><loc>${urls.menuEn}</loc><lastmod>${today}</lastmod>${altMenu}</url>
</urlset>
`
);
writeFileSync(join(out, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);

// ---------- llms.txt: a plain fact sheet that AI assistants can read ----------
{
  const strip = (x) => x.replace(/\s+/g, " ").trim();
  const sec = (lang) => {
    const { t } = filledCopyFor(lang);
    const r = reviewsFor(lang);
    return [
      `## ${lang === "it" ? "Italiano" : "English"}: ${urls[lang]}`,
      "",
      strip(t.meta.description),
      "",
      ...t.faq.items.map((it) => `- ${strip(it.q)} ${strip(it.a)}`),
      ...(r
        ? [
            "",
            `### ${t.reviews.eyebrow} (Google)`,
            "",
            ...r.items.map((x) => `- "${x.text}" (${x.name}${x.label ? `, ${t.reviews[x.label]}` : ""})`),
            "",
            strip(t.reviews.note),
          ]
        : []),
    ].join("\n");
  };
  const en = filledCopyFor("en");
  const llms = `# ${cfg.name} ${cfg.address.city} (${cfg.address.cityEn || cfg.address.city})

> ${strip(en.t.meta.description)}

- Address: ${cfg.address.street}, ${cfg.address.postalCode} ${cfg.address.city} (${cfg.address.region}), ${cfg.address.country}. ${en.t.visit.area}, ${cfg.address.cityEn || cfg.address.city}.
- Phone and WhatsApp: ${cfg.phoneIntl}
- Opening hours: ${en.hours.sentence}
- Host: ${cfg.hostName}
- Google Maps: ${cfg.googleMapsUrl}
- Website: ${urls.it} (Italian), ${urls.en} (English)
- Menu with prices and allergens: ${urls.menuIt} (Italian), ${urls.menuEn} (English)

${sec("en")}

${sec("it")}
`;
  writeFileSync(join(out, "llms.txt"), llms);
}

if (cfg.indexNowKey) writeFileSync(join(out, `${cfg.indexNowKey}.txt`), cfg.indexNowKey);

if (!cfg.vatNumber) warnings.push("vatNumber is empty in site.config.json: Italian law asks businesses to show their Partita IVA on their website.");
console.log(`Built ${site} (it + en, theme: ${cfg.theme || "night-garden"}). Photos found: ${present.length ? present.map((p) => p.file).join(", ") : "none, using the illustrations"}.`);
for (const w of warnings) console.warn(`Warning: ${w}`);
