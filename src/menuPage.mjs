// The menu on its own page (/menu/ and /en/menu/), made for phones: one
// column, large type, dark text on a light background (easy to read
// outdoors in the sun), allergens written as words, no JavaScript at all.
// It is also the page to put behind a QR code on the tables.

import { esc } from "./shell.mjs";
import { allergenName } from "./menu.mjs";
import { fontCss, fontPreload, DISPLAY, SANS } from "./pageKit.mjs";

const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c");

/** 150 -> "€ 1,50" (it) or "€1.50" (en), as on the main page. */
function euro(cents, lang) {
  const s = (cents / 100).toFixed(2);
  return lang === "en" ? `€${s}` : `€ ${s.replace(".", ",")}`;
}
function priceText(price, lang) {
  if (!Array.isArray(price)) return euro(price, lang);
  const high = (price[1] / 100).toFixed(2);
  return `${euro(price[0], lang)} / ${lang === "en" ? high : high.replace(".", ",")}`;
}

const slug = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const CSS = `
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth;scroll-padding-top:7.5rem}
body{margin:0;background:#f7f3eb;color:#1e1d1a;font:1.0625rem/1.5 ${SANS}}
a{color:inherit}
:focus-visible{outline:3px solid #b83a29;outline-offset:2px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.skip{position:absolute;left:-999px}.skip:focus{left:12px;top:12px;z-index:9;background:#fff;padding:10px 14px}
header{position:sticky;top:0;z-index:5;background:rgba(22,24,22,.94);color:#f7f3eb;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 1px 0 rgba(247,243,235,.08)}
.bar{display:flex;align-items:center;justify-content:space-between;gap:12px;max-width:46rem;margin:0 auto;padding:10px 16px}
.brand{display:inline-flex;align-items:center;gap:8px;font:700 1.15rem/1.2 ${DISPLAY};text-decoration:none;color:#ffc266}
.lang{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border:1px solid rgba(247,243,235,.3);border-radius:999px;font-weight:700;font-size:.9rem;text-decoration:none;transition:border-color .2s,background .2s}
.lang:hover{border-color:#ffc266;background:rgba(255,194,102,.08)}
nav{max-width:46rem;margin:0 auto;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;mask-image:linear-gradient(90deg,transparent,#000 16px,#000 calc(100% - 24px),transparent)}
nav::-webkit-scrollbar{display:none}
nav ul{display:flex;gap:8px;margin:0;padding:2px 16px 12px;list-style:none;width:max-content}
nav a{display:inline-flex;align-items:center;min-height:42px;padding:0 16px;border-radius:999px;background:rgba(247,243,235,.08);border:1px solid rgba(247,243,235,.14);color:#f7f3eb;font-weight:600;font-size:.92rem;text-decoration:none;white-space:nowrap;transition:background .2s,color .2s,transform .2s,border-color .2s}
nav a:hover{background:#f2a93b;border-color:#f2a93b;color:#161816;transform:translateY(-1px)}
nav a:active{transform:scale(.95)}
.mast{position:relative;overflow:hidden;background:#161816;color:#f7f3eb;padding:22px 0 56px;border-radius:0 0 34px 34px}
.mast::before{content:"";position:absolute;inset:-40%;background:radial-gradient(circle at 80% 30%,rgba(242,169,59,.32),transparent 40%),radial-gradient(circle at 10% 90%,rgba(35,56,41,.9),transparent 45%);animation:drift 16s ease-in-out infinite alternate}
@keyframes drift{to{transform:translate(4%,3%) rotate(4deg)}}
html:has(#ts1:checked){font-size:125%}
html:has(#ts2:checked){font-size:150%}
.ts{position:relative;display:flex;align-items:center;flex-wrap:wrap;gap:8px;max-width:46rem;margin:0 auto 18px;padding:0 16px;border:0}
.ts legend{float:left;margin-right:4px;font-weight:800;font-size:1rem;color:#f7f3eb}
.ts input{position:absolute;opacity:0;width:1px;height:1px}
.ts label{display:inline-grid;place-items:center;min-width:52px;min-height:48px;padding:0 10px;border-radius:14px;background:#f7f3eb;color:#161816;font-family:${DISPLAY};font-weight:700;line-height:1;cursor:pointer;box-shadow:0 0 0 2px rgba(255,194,102,.5)}
.ts label[for=ts0]{font-size:1.05rem}.ts label[for=ts1]{font-size:1.35rem}.ts label[for=ts2]{font-size:1.7rem}
.ts input:checked+label{background:#f2a93b;box-shadow:0 0 0 3px #ffc266}
.ts input:focus-visible+label{outline:3px solid #fff;outline-offset:3px}
.mast .in{position:relative;display:flex;align-items:center;gap:16px;max-width:46rem;margin:0 auto;padding:0 16px}
.mast .tx{flex:1;min-width:0}
h1{font:600 clamp(2.3rem,9vw,3.2rem)/1.04 ${DISPLAY};margin:0;letter-spacing:-.01em}
h1 em{font-style:italic;color:#ffc266}
.place{margin:10px 0 0;color:rgba(247,243,235,.75);font-size:.95rem}
.intro{margin:10px 0 0;font-size:1rem;color:rgba(247,243,235,.9)}
main{max-width:46rem;margin:-30px auto 0;padding:0 12px 8px;position:relative}
.special{margin:0 0 14px;padding:14px 16px;border-radius:18px;background:#fff1d6;border:1px solid #f2a93b;font-size:1rem;box-shadow:0 10px 24px -18px rgba(22,24,22,.5)}
section{margin:0 0 16px;padding:20px 18px 8px;background:#fffdf8;border-radius:24px;box-shadow:0 1px 0 rgba(30,29,26,.04),0 14px 34px -24px rgba(30,29,26,.45);scroll-margin-top:7.5rem}
section:target{animation:flash 1.4s ease-out}
@keyframes flash{0%{box-shadow:0 0 0 4px #f2a93b,0 14px 34px -24px rgba(30,29,26,.45)}100%{box-shadow:0 0 0 4px rgba(242,169,59,0),0 14px 34px -24px rgba(30,29,26,.45)}}
.num{display:block;font:600 .8rem/1 ${SANS};letter-spacing:.14em;color:#b83a29}
h2{font:600 1.65rem/1.15 ${DISPLAY};margin:6px 0 4px;padding-bottom:12px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='8' viewBox='0 0 64 8'%3E%3Cpath d='M1 5c5-4 9 2 14-1s9-3 14 0 9 3 14 0 9-3 14 0 5 1 6 1' fill='none' stroke='%23f2a93b' stroke-width='2.6' stroke-linecap='round'/%3E%3C/svg%3E") left bottom no-repeat}
ul.items{list-style:none;margin:0;padding:0}
.item{position:relative;margin:0 -10px;padding:13px 10px;border-radius:14px;transition:background .2s,transform .2s}
.item+.item::before{content:"";position:absolute;left:10px;right:10px;top:0;border-top:1px dashed #e6dccb}
.item:hover{background:#fff4e0;transform:translateX(3px)}
.row{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px}
.name{min-width:0;overflow-wrap:break-word;font-weight:650;font-size:1.08rem}
.dots{flex:1;min-width:16px;border-bottom:2px dotted #cbbfa8;transform:translateY(-4px)}
.price{margin-left:auto;font-weight:800;font-size:1.05rem;white-space:nowrap;font-variant-numeric:tabular-nums;color:#161816;background:#fdecc8;padding:2px 10px;border-radius:999px}
.sub{margin:3px 0 0;color:#57524a;font-size:.92rem}
.out .name,.out .price{color:#8a8478}
.out .price{background:#eee8dc}
.tag{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;background:#1e1d1a;color:#fff;font-size:.78rem;font-weight:700;vertical-align:2px}
.note{margin:4px 0 0;padding:14px 16px;border-radius:18px;background:#efe8da;font-size:.95rem}
.rv{position:relative;overflow:hidden;display:block;margin:16px 0 0;padding:22px 20px;border-radius:24px;background:#161816;color:#f7f3eb;text-decoration:none;text-align:center;transition:transform .25s}
.rv::before{content:"";position:absolute;inset:-50%;background:radial-gradient(circle at 70% 20%,rgba(242,169,59,.35),transparent 40%);animation:drift 14s ease-in-out infinite alternate}
.rv>*{position:relative}
.rv:hover{transform:translateY(-3px)}
.rv:active{transform:scale(.98)}
.rv b{display:block;margin:0;font:600 1.5rem/1.2 ${DISPLAY}}
.rv p{margin:6px auto 0;max-width:24rem;color:rgba(247,243,235,.8);font-size:.95rem}
.rv .btn{position:relative;overflow:hidden;display:inline-flex;align-items:center;gap:8px;margin:14px 0 0;min-height:50px;padding:0 22px;border-radius:999px;background:linear-gradient(135deg,#ffd27f,#f2a93b);color:#161816;font-weight:800}
.rv .btn::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.6) 50%,transparent 65%);transform:translateX(-120%);animation:shine 3.6s ease-in-out infinite}
@keyframes shine{60%,100%{transform:translateX(120%)}}
footer{max-width:46rem;margin:0 auto;padding:8px 16px 40px}
.hours{margin:20px 0 0;font-weight:600}
.actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,6.5rem),1fr));gap:8px;margin:14px 0 0}
.actions a{display:flex;align-items:center;justify-content:center;min-height:54px;border-radius:16px;background:#161816;color:#f7f3eb;font-weight:700;font-size:1rem;text-decoration:none;text-align:center;padding:0 6px;transition:transform .2s,background .2s}
.actions a:hover{transform:translateY(-2px);background:#233829}
.actions a:active{transform:scale(.96)}
.actions a.main{background:#f2a93b;color:#161816}
.links{display:flex;flex-wrap:wrap;gap:8px 20px;margin:20px 0 0}
.links a{display:inline-flex;align-items:center;min-height:44px;font-weight:600}
.legal{margin:16px 0 0;color:#57524a;font-size:.85rem}
@supports (animation-timeline:view()){section,.rv{animation:reveal linear both;animation-timeline:view();animation-range:entry 0% entry 28%}section:target{animation:flash 1.4s ease-out}}
@keyframes reveal{from{opacity:.2;transform:translateY(26px) scale(.98)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*::before,*::after{animation:none!important;transition:none!important}}
`;

/**
 * ctx: { lang, t, to, cfg, menu, urls: { self, it, en, other, home, directions }, hoursSentence, special }
 *   t: the page's copy (content[lang]); to: the other language's copy.
 */
export function renderMenuPage(ctx) {
  const { lang, t, to, cfg, menu, urls, hoursSentence, special, fonts } = ctx;
  const mp = t.menuPage;
  const k = lang === "en" ? "en" : "it";
  const cats = menu.categories
    .map((c) => ({ name: c[k], id: slug(c[k]), items: c.items.filter((i) => i.allergens !== null) }))
    .filter((c) => c.items.length);

  const allergenLine = (i) => {
    if (i.allergens === "ask") return t.prices.ask;
    const ask = (i.askAbout || []).map((n) => t.prices.askAbout.replace("{a}", allergenName(n, lang)));
    const known = i.allergens.length ? `${mp.allergens}: ${i.allergens.map((n) => allergenName(n, lang).toLowerCase()).join(", ")}` : "";
    return [known, ...ask].filter(Boolean).join(". ");
  };
  const sayLine = (i) => (lang === "en" && i.it !== i.en && t.ui.menu.say ? t.ui.menu.say.replace("{it}", i.it) : "");

  const itemHtml = (i) => {
    const lines = [sayLine(i), allergenLine(i)].filter(Boolean);
    return `<li data-menu-item="true" class="item${i.soldOut ? " out" : ""}">
<div class="row"><span class="name">${esc(i[k])}${i.soldOut ? ` <span class="tag">${esc(t.ui.menu.soldOut)}</span>` : ""}</span><span class="dots" aria-hidden="true"></span><span class="price">${esc(priceText(i.price, lang))}</span></div>
${lines.map((l, n) => `<p class="sub"${n === 0 && sayLine(i) ? ' lang="it"' : ""}>${esc(l)}</p>`).join("\n")}
</li>`;
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Menu",
    "@id": `${urls.self}#menu`,
    name: mp.h1,
    inLanguage: lang,
    url: urls.self,
    hasMenuSection: cats.map((c) => ({
      "@type": "MenuSection",
      name: c.name,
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
    provider: { "@type": cfg.schemaType || "BarOrPub", "@id": `${cfg.siteUrl.replace(/\/+$/, "")}/#bar`, name: cfg.name },
  };

  const th = ctx.theme;
  const themedCss = CSS
    .replaceAll("#161816", th.canopy)
    .replaceAll("#233829", th.leaf)
    .replaceAll("#f7f3eb", th.cream)
    .replaceAll("#efe8da", th.cream2)
    .replaceAll("#f2a93b", th.amber)
    .replaceAll("#ffc266", th.amberHi)
    .replaceAll("#d94b38", th.terra)
    .replaceAll("#b83a29", th.terraDark)
    .replaceAll("#1e1d1a", th.ink)
    .replaceAll("#57524a", th.inkSoft);

  return `<!doctype html>
<html lang="${t.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(mp.title)}</title>
<meta name="description" content="${esc(mp.description)}">
<link rel="canonical" href="${urls.self}">
<link rel="alternate" hreflang="it" href="${urls.it}">
<link rel="alternate" hreflang="en" href="${urls.en}">
<link rel="alternate" hreflang="x-default" href="${urls.it}">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="${esc(th.canopy)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(mp.title)}">
<meta property="og:description" content="${esc(mp.description)}">
<meta property="og:url" content="${urls.self}">
<meta property="og:locale" content="${t.locale}">
<meta property="og:image" content="${urls.ogImage}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${fontPreload(fonts)}
<style>${(fontCss(fonts) + themedCss).replace(/\n/g, "")}</style>
<script type="application/ld+json">${json(jsonLd)}</script>
</head>
<body id="top">
<a class="skip" href="#menu">${esc(t.skip)}</a>
<header>
<div class="bar"><a class="brand" href="${urls.home}">${esc(cfg.name)}</a><a class="lang" href="${urls.other}" hreflang="${to.htmlLang}" lang="${to.htmlLang}" title="${esc(t.langSwitch.title)}">${esc(t.langSwitch.label)}</a></div>
<nav aria-label="${esc(mp.jump)}"><ul>${cats.map((c) => `<li><a href="#${c.id}">${esc(c.name)}</a></li>`).join("")}</ul></nav>
</header>
<div class="mast"><fieldset class="ts"><legend>${esc(mp.textSize)}</legend>${mp.sizes.map((l, n) => `<input type="radio" name="ts" id="ts${n}"${n === 0 ? " checked" : ""}><label for="ts${n}" title="${esc(l)}"><span aria-hidden="true">A</span><span class="sr">${esc(l)}</span></label>`).join("")}</fieldset><div class="in"><div class="tx">
<h1>${esc(mp.h1).replace(/^(\S+)\s(.*)$/, "$1 <em>$2</em>")}</h1>
<p class="place">${esc(mp.place)}</p>
<p class="intro">${esc(t.day.intro)}</p>
</div></div></div>
<main id="menu" tabindex="-1">
${special.map((s) => `<p class="special">${esc(s)}</p>`).join("\n")}
${cats
  .map(
    (c, n) => `<section id="${c.id}" aria-labelledby="${c.id}-h"><span class="num" aria-hidden="true">${String(n + 1).padStart(2, "0")}</span><h2 id="${c.id}-h">${esc(c.name)}</h2>
<ul class="items">
${c.items.map(itemHtml).join("\n")}
</ul></section>`
  )
  .join("\n")}
<p class="note">${esc(mp.note)}</p>
<a class="rv" href="${esc(urls.review)}" rel="noopener"><b>${esc(mp.reviewTitle)}</b><p>${esc(mp.reviewText)}</p><span class="btn">${esc(mp.reviewCta)}</span></a>
</main>
<footer>
<p class="hours">${esc(hoursSentence)}</p>
<div class="actions"><a class="main" href="tel:${cfg.phoneHref}">${esc(mp.call)}</a><a href="https://wa.me/${cfg.whatsapp}">${esc(mp.whatsapp)}</a><a href="${esc(urls.directions)}">${esc(mp.directions)}</a></div>
<div class="links"><a href="#top">${esc(mp.top)}</a><a href="${urls.home}">${esc(mp.back)}</a></div>
<p class="legal">${esc(cfg.legalName)} · ${lang === "en" ? "VAT no." : "P.IVA"} ${esc(cfg.vatNumber)} · ${esc(cfg.address.street)}, ${esc(cfg.address.postalCode)} ${esc(cfg.address.city)}</p>
</footer>
</body>
</html>
`;
}
