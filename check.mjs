// Checks the built site before every push: `node check.mjs` (after `node build.mjs`).
// Fails (exit 1) on anything that would hurt search ranking or break a house rule.
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { content } from "./src/content.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const pub = join(root, "public");
const cfg = JSON.parse(readFileSync(join(root, "site.config.json"), "utf8"));
const site = cfg.siteUrl.replace(/\/+$/, "");
const errors = [];
const notes = [];
const fail = (m) => errors.push(m);

// 1. Italian and English copy have the same shape.
function shape(a, b, path) {
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return fail(`content: ${path} has ${a.length} items in it, ${b?.length} in en`);
    a.forEach((v, i) => shape(v, b[i], `${path}[${i}]`));
  } else if (a && typeof a === "object") {
    for (const k of Object.keys(a)) {
      if (!(k in b)) fail(`content: en is missing ${path}.${k}`);
      else shape(a[k], b[k], `${path}.${k}`);
    }
    for (const k of Object.keys(b)) if (!(k in a)) fail(`content: it is missing ${path}.${k}`);
  }
}
shape(content.it, content.en, "content");

// 2. Each page.
const pages = [
  { lang: "it", file: "index.html", url: `${site}/` },
  { lang: "en", file: "en/index.html", url: `${site}/en/` },
];
const textOf = (html) =>
  html
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<svg[\s\S]*?<\/svg>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ");
const attr = (html, re) => (html.match(re) || [])[1];

for (const p of pages) {
  const path = join(pub, p.file);
  if (!existsSync(path)) {
    fail(`${p.file}: missing, run node build.mjs`);
    continue;
  }
  const html = readFileSync(path, "utf8");
  const tag = `${p.file}:`;
  if (attr(html, /<html lang="([^"]+)"/) !== p.lang) fail(`${tag} <html lang> should be ${p.lang}`);
  const title = attr(html, /<title>([^<]*)<\/title>/) || "";
  if (title.length < 30 || title.length > 70) fail(`${tag} title is ${title.length} characters (aim for 30 to 70): ${title}`);
  const desc = attr(html, /<meta name="description" content="([^"]*)"/) || "";
  if (desc.length < 70 || desc.length > 160) fail(`${tag} description is ${desc.length} characters (aim for 70 to 160)`);
  if (attr(html, /<link rel="canonical" href="([^"]+)"/) !== p.url) fail(`${tag} canonical should be ${p.url}`);
  for (const [hl, url] of [
    ["it", `${site}/`],
    ["en", `${site}/en/`],
    ["x-default", `${site}/`],
  ]) {
    if (!html.includes(`<link rel="alternate" hreflang="${hl}" href="${url}">`)) fail(`${tag} hreflang ${hl} should point to ${url}`);
  }
  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  if (h1s !== 1) fail(`${tag} has ${h1s} <h1> (needs exactly 1)`);
  const text = textOf(html);
  if (/[–—]/.test(text)) fail(`${tag} contains an em or en dash in visible text`);
  const left = text.match(/\{[a-zA-Z]+\}/);
  if (left) fail(`${tag} has an unfilled placeholder ${left[0]}`);
  const city = p.lang === "en" ? cfg.address.cityEn || cfg.address.city : cfg.address.city;
  const kind = p.lang === "en" ? cfg.venueKindEn || "bar" : cfg.venueKindIt || "bar";
  const escapedKind = kind.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const kindRe = new RegExp(`(?:^|[^\\p{L}])${escapedKind}(?:$|[^\\p{L}])`, "iu");
  if (!title.includes(city)) fail(`${tag} title should name ${city}`);
  if (!kindRe.test(title)) fail(`${tag} title should contain "${kind}"`);
  const h1 = textOf((html.match(/<h1[\s\S]*?<\/h1>/) || [""])[0]);
  if (!kindRe.test(h1) || !h1.includes(city)) fail(`${tag} <h1> should contain "${kind}" and ${city}`);

  for (const img of html.match(/<img\b[^>]*>/g) || []) if (!/\balt="/.test(img)) fail(`${tag} image without alt: ${img.slice(0, 80)}`);
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) if (!html.includes(`id="${id}"`)) fail(`${tag} link to #${id} has no target`);
  for (const [, ref] of html.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)) {
    const file = ref.endsWith("/") ? join(pub, ref, "index.html") : join(pub, ref);
    if (!ref.startsWith("/_vercel/") && !existsSync(file)) fail(`${tag} links to ${ref}, which is not in public/`);
  }
  if (!html.includes(`href="tel:${cfg.phoneHref}"`)) fail(`${tag} has no tap-to-call link`);

  const ldRaw = attr(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const expectedType = cfg.schemaType || "BarOrPub";
  try {
    const ld = JSON.parse(ldRaw);
    const bar = (ld["@graph"] || []).find((n) => n["@type"] === expectedType);
    if (!bar) fail(`${tag} JSON-LD has no ${expectedType}`);
    else {
      for (const k of ["name", "address", "telephone", "geo", "openingHoursSpecification", "url", "image"]) {
        if (!bar[k] || (Array.isArray(bar[k]) && !bar[k].length)) fail(`${tag} JSON-LD ${expectedType} is missing ${k}`);
      }
      if (bar.telephone !== cfg.phoneIntl) fail(`${tag} JSON-LD phone does not match site.config.json`);
    }
  } catch (e) {
    fail(`${tag} JSON-LD does not parse: ${e.message}`);
  }
  const kb = Math.round(Buffer.byteLength(html) / 1024);
  notes.push(`${p.file}: ${kb} KB, title ${title.length} chars, description ${desc.length} chars`);
}

// 3. Sitemap and robots.
const sitemap = existsSync(join(pub, "sitemap.xml")) ? readFileSync(join(pub, "sitemap.xml"), "utf8") : "";
for (const p of pages) if (!sitemap.includes(`<loc>${p.url}</loc>`)) fail(`sitemap.xml is missing ${p.url}`);
const robots = existsSync(join(pub, "robots.txt")) ? readFileSync(join(pub, "robots.txt"), "utf8") : "";
if (!robots.includes(`Sitemap: ${site}/sitemap.xml`)) fail("robots.txt does not point to the sitemap");
if (/Disallow:\s*\/\s*$/m.test(robots)) fail("robots.txt blocks the whole site");
const llms = existsSync(join(pub, "llms.txt")) ? readFileSync(join(pub, "llms.txt"), "utf8") : "";
if (!llms) fail("llms.txt is missing (the fact sheet for AI assistants)");
else {
  if (/\{\w+\}/.test(llms)) fail("llms.txt has a leftover {placeholder}");
  for (const p of pages) if (!llms.includes(p.url)) fail(`llms.txt does not link ${p.url}`);
  if (!llms.includes(cfg.phoneIntl)) fail("llms.txt is missing the phone number");
}

// 4. Copy rules in the source too.
const src = readFileSync(join(root, "src/content.mjs"), "utf8");
if (/[–—]/.test(src)) fail("src/content.mjs contains an em or en dash");
for (const us of ["favorite", "neighborhood", "color ", "center "]) {
  if (src.toLowerCase().includes(us)) fail(`src/content.mjs uses American spelling "${us.trim()}" (house rule: British)`);
}

for (const n of notes) console.log(`  ${n}`);
// 5. Price list: every item has a price and an allergen answer, and both pages show them all.
{
  // The menu the build used: live from the editor's database, or menu.json.
  const used = join(root, "app/dist-ssr/menu-used.json");
  const menu = JSON.parse(readFileSync(existsSync(used) ? used : join(root, "menu.json"), "utf8"));
  const items = menu.categories.flatMap((c) => c.items);
  for (const i of items) {
    const prices = Array.isArray(i.price) ? i.price : [i.price];
    if (!prices.every((p) => Number.isInteger(p) && p > 0) || (prices[1] && prices[1] <= prices[0])) fail(`menu: bad price for ${i.it}`);
    const ok = i.allergens === "ask" || (Array.isArray(i.allergens) && i.allergens.every((n) => Number.isInteger(n) && n >= 1 && n <= 14));
    if (!ok) fail(`menu: ${i.it} has no allergen answer (use [] for none, or "ask")`);
  }
  for (const p of pages) {
    const html = readFileSync(join(pub, p.file), "utf8");
    // The page is rendered at build time with the menu on "All": every item is in the HTML.
    const rows = (html.match(/<li data-menu-item="true"/g) || []).length;
    if (rows !== items.length) fail(`${p.file}: the menu shows ${rows} items, the menu data has ${items.length}`);
    for (const i of items) if (!html.includes(p.lang === "en" ? i.en : i.it)) fail(`${p.file}: menu item ${i.it} is not in the HTML`);
    if (!/<div id="root"><[a-z]/.test(html)) fail(`${p.file}: the page was not rendered to HTML (empty #root)`);
    const app = attr(html, /<script type="module" src="([^"]+)"/);
    if (!app || !existsSync(join(pub, app))) fail(`${p.file}: the app script ${app} is missing from public/`);
    if (!html.includes('"@type":"Menu"')) fail(`${p.file}: no schema.org Menu`);
  }
}

// 6. The menu pages (/menu/ and /en/menu/): every item, readable, no dashes.
{
  const used = join(root, "app/dist-ssr/menu-used.json");
  const menu = JSON.parse(readFileSync(existsSync(used) ? used : join(root, "menu.json"), "utf8"));
  const items = menu.categories.flatMap((c) => c.items).filter((i) => i.allergens !== null);
  const menuPages = [
    { lang: "it", file: "menu/index.html", url: `${site}/menu/` },
    { lang: "en", file: "en/menu/index.html", url: `${site}/en/menu/` },
  ];
  for (const p of menuPages) {
    const path = join(pub, p.file);
    if (!existsSync(path)) {
      fail(`${p.file}: missing`);
      continue;
    }
    const html = readFileSync(path, "utf8");
    const tag = `${p.file}:`;
    if (attr(html, /<html lang="([^"]+)"/) !== p.lang) fail(`${tag} <html lang> should be ${p.lang}`);
    const title = attr(html, /<title>([^<]*)<\/title>/) || "";
    if (title.length < 30 || title.length > 70) fail(`${tag} title is ${title.length} characters (aim for 30 to 70)`);
    const desc = attr(html, /<meta name="description" content="([^"]*)"/) || "";
    if (desc.length < 70 || desc.length > 160) fail(`${tag} description is ${desc.length} characters (aim for 70 to 160)`);
    if (attr(html, /<link rel="canonical" href="([^"]+)"/) !== p.url) fail(`${tag} canonical should be ${p.url}`);
    if ((html.match(/<h1[\s>]/g) || []).length !== 1) fail(`${tag} needs exactly one <h1>`);
    const text = textOf(html);
    if (/[–—]/.test(text)) fail(`${tag} contains an em or en dash in visible text`);
    if (/\{[a-zA-Z]+\}/.test(text)) fail(`${tag} has an unfilled placeholder`);
    const rows = (html.match(/<li data-menu-item="true"/g) || []).length;
    if (rows !== items.length) fail(`${tag} shows ${rows} items, the menu data has ${items.length}`);
    for (const i of items) if (!html.includes(p.lang === "en" ? i.en : i.it)) fail(`${tag} menu item ${i.it} is missing`);
    if (!html.includes(`href="tel:${cfg.phoneHref}"`)) fail(`${tag} has no tap-to-call link`);
    if (/<script(?![^>]*application\/ld\+json)/.test(html)) fail(`${tag} should load no JavaScript`);
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) if (!html.includes(`id="${id}"`)) fail(`${tag} link to #${id} has no target`);
    for (const [, ref] of html.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)) {
      const file = ref.endsWith("/") ? join(pub, ref, "index.html") : join(pub, ref);
      if (!existsSync(file)) fail(`${tag} links to ${ref}, which is not in public/`);
    }
    if (!sitemap.includes(`<loc>${p.url}</loc>`)) fail(`sitemap.xml is missing ${p.url}`);
    if (!llms.includes(p.url)) fail(`llms.txt does not link ${p.url}`);
    notes.push(`${p.file}: ${Math.round(Buffer.byteLength(html) / 1024)} KB, ${rows} items`);
  }
  for (const p of pages) {
    const html = readFileSync(join(pub, p.file), "utf8");
    const want = p.lang === "en" ? `${site}/en/menu/` : `${site}/menu/`;
    if (!html.includes(`href="${want}"`)) fail(`${p.file}: no link to the menu page ${want}`);
  }
}

// 7. The thank-you page (/recensione/ and /en/review/): two buttons, no JavaScript, same ask for everyone.
for (const p of [
  { lang: "it", file: "recensione/index.html", url: `${site}/recensione/`, menu: "/menu/" },
  { lang: "en", file: "en/review/index.html", url: `${site}/en/review/`, menu: "/en/menu/" },
]) {
  const path = join(pub, p.file);
  if (!existsSync(path)) {
    fail(`${p.file}: missing`);
    continue;
  }
  const html = readFileSync(path, "utf8");
  const tag = `${p.file}:`;
  if (attr(html, /<html lang="([^"]+)"/) !== p.lang) fail(`${tag} <html lang> should be ${p.lang}`);
  if (attr(html, /<link rel="canonical" href="([^"]+)"/) !== p.url) fail(`${tag} canonical should be ${p.url}`);
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) fail(`${tag} needs exactly one <h1>`);
  const text = textOf(html);
  if (/[–—]/.test(text)) fail(`${tag} contains an em or en dash in visible text`);
  if (/\{[a-zA-Z]+\}/.test(text)) fail(`${tag} has an unfilled placeholder`);
  if (/<script/.test(html)) fail(`${tag} should load no JavaScript`);
  const want = cfg.googleReviewUrl ? `${cfg.googleReviewUrl}?hl=${p.lang}` : cfg.googleMapsUrl;
  if (!html.includes(`href="${want}"`)) fail(`${tag} has no link to the Google review form ${want}`);
  if (!html.includes(`href="${p.menu}"`)) fail(`${tag} has no link to the menu ${p.menu}`);
  if (!html.includes(`href="tel:${cfg.phoneHref}"`)) fail(`${tag} has no tap-to-call link`);
  for (const [, ref] of html.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)) {
    const file = ref.endsWith("/") ? join(pub, ref, "index.html") : join(pub, ref);
    if (!existsSync(file)) fail(`${tag} links to ${ref}, which is not in public/`);
  }
  notes.push(`${p.file}: ${Math.round(Buffer.byteLength(html) / 1024)} KB`);
}

if (errors.length) {
  console.error(`\n${errors.length} problem(s):`);
  for (const e of errors) console.error(`  x ${e}`);
  process.exit(1);
}
console.log("\nAll checks passed.");
