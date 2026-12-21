// The "thank you" page (/recensione/ and /en/review/): the page behind the
// table QR codes and NFC cards. Two buttons only: write a Google review, or
// open the menu. Everyone sees the same ask (no rating filter first: Google
// forbids "review gating"). No JavaScript: the motion is all CSS.

import { esc } from "./shell.mjs";
import { fontCss, fontPreload, DISPLAY, SANS } from "./pageKit.mjs";

const CSS = `
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;min-height:100svh;background:#161816;color:#f7f3eb;font:17px/1.55 ${SANS};overflow-x:hidden}
a{color:inherit}
:focus-visible{outline:3px solid #ffc266;outline-offset:3px}
.sky{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none}
.blob{position:absolute;border-radius:50%;filter:blur(60px);opacity:.55;animation:drift 18s ease-in-out infinite alternate}
.b1{width:70vmax;height:70vmax;left:-25vmax;top:-30vmax;background:radial-gradient(circle,#233829 0,transparent 65%)}
.b2{width:60vmax;height:60vmax;right:-25vmax;top:10vh;background:radial-gradient(circle,rgba(242,169,59,.45) 0,transparent 60%);animation-duration:22s}
@keyframes drift{to{transform:translate(6vmax,4vmax) scale(1.12)}}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;max-width:34rem;margin:0 auto;padding:10px 18px 0}
.brand{font:700 1.1rem/1 ${DISPLAY};color:#ffc266;text-decoration:none;letter-spacing:.01em}
.lang{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border:1px solid rgba(247,243,235,.3);border-radius:999px;font-weight:700;font-size:.9rem;text-decoration:none;transition:border-color .2s,background .2s}
.lang:hover{border-color:#ffc266;background:rgba(255,194,102,.08)}
main{max-width:34rem;margin:0 auto;padding:0 18px 24px;text-align:center}
h1{margin:18px 0 0;font:600 clamp(2rem,9vw,2.9rem)/1.06 ${DISPLAY};letter-spacing:-.01em;text-wrap:balance}
.lead{margin:10px auto 0;max-width:28rem;color:rgba(247,243,235,.85);text-wrap:pretty}
.ctas{display:grid;gap:12px;margin:20px 0 0}
.cta{position:relative;display:flex;align-items:center;gap:14px;min-height:80px;padding:12px 14px 12px 12px;border-radius:24px;text-align:left;text-decoration:none;overflow:hidden;transition:transform .25s cubic-bezier(.3,1.4,.5,1),box-shadow .25s,border-color .25s,background .25s;-webkit-tap-highlight-color:transparent}
.cta:hover{transform:translateY(-3px)}
.cta:active{transform:scale(.97)}
.cta .ic{flex:none;display:grid;place-items:center;width:54px;height:54px;border-radius:17px}
.cta .ic svg{width:28px;height:28px}
.cta .tx{flex:1;min-width:0}
.cta b{display:block;font:700 1.2rem/1.2 ${SANS}}
.cta small{display:block;margin-top:3px;font-size:.88rem;opacity:.78}
.cta .go{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;transition:transform .25s}
.cta .go svg{width:20px;height:20px}
.cta:hover .go{transform:translateX(4px)}
.review{background:linear-gradient(135deg,#ffd27f 0%,#f2a93b 55%,#e8902a 100%);color:#161816;box-shadow:0 14px 40px -10px rgba(242,169,59,.7);animation:glow 2.8s ease-in-out infinite}
.review::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.65) 50%,transparent 65%);transform:translateX(-120%);animation:shine 3.6s ease-in-out 1.6s infinite}
.review .ic{background:#161816;color:#ffc266}
.review .go{background:rgba(22,24,22,.12)}
.review small{opacity:.8}
@keyframes glow{50%{box-shadow:0 14px 56px -6px rgba(242,169,59,.95),0 0 0 6px rgba(242,169,59,.12)}}
@keyframes shine{60%,100%{transform:translateX(120%)}}
.menu{background:rgba(247,243,235,.06);border:1.5px solid rgba(247,243,235,.2);color:#f7f3eb;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.menu:hover{border-color:#ffc266;background:rgba(255,194,102,.08)}
.menu .ic{background:#233829;color:#ffc266}
.menu .go{background:rgba(247,243,235,.08)}
.fair{margin:18px auto 0;max-width:26rem;font-size:.9rem;color:rgba(247,243,235,.68)}
.in{opacity:0;animation:up .7s cubic-bezier(.2,.8,.2,1) forwards}
.d1{animation-delay:0s}.d2{animation-delay:.08s}.d3{animation-delay:.16s}.d4{animation-delay:.24s}.d5{animation-delay:.7s}.d6{animation-delay:.85s}
@keyframes up{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
footer{max-width:34rem;margin:0 auto;padding:16px 18px 36px;text-align:center;font-size:.85rem;color:rgba(247,243,235,.6)}
footer p{margin:4px 0}
footer a{display:inline-block;padding:8px 4px;font-weight:600;color:rgba(247,243,235,.85)}
@media (max-width:380px){.cta{gap:10px;min-height:68px}.cta .ic{width:42px;height:42px;border-radius:13px}.cta .ic svg{width:22px;height:22px}.cta .go{display:none}.cta b{font-size:1.05rem}.cta small{font-size:.82rem}}
@media (max-height:620px){.top{padding-top:6px}h1{margin-top:8px;font-size:1.8rem}.lead{font-size:.95rem;margin-top:6px}.ctas{margin-top:14px;gap:10px}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}.in{opacity:1}}
`;

const ARROW = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const PEN = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>`;
const BOOK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5c-.8 0-1.5-.7-1.5-1.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z"/><path d="M6.5 8h2.5M6.5 11h2.5M15 8h2.5M15 11h2.5"/></svg>`;

/**
 * ctx: { lang, t, to, cfg, fonts, urls: { self, it, en, other, home, menu, review }, hoursSentence }
 */
export function renderReviewPage(ctx) {
  const { t, to, cfg, theme, fonts, urls, hoursSentence } = ctx;
  const rp = t.reviewPage;
  const themedCss = CSS
    .replaceAll("#161816", theme.canopy)
    .replaceAll("#233829", theme.leaf)
    .replaceAll("#f7f3eb", theme.cream)
    .replaceAll("#f2a93b", theme.amber)
    .replaceAll("#ffc266", theme.amberHi);
  const landmark = cfg.address.landmark ? ` · ${cfg.address.landmark}` : "";
  return `<!doctype html>
<html lang="${t.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(rp.title)}</title>
<meta name="description" content="${esc(rp.description)}">
<link rel="canonical" href="${urls.self}">
<link rel="alternate" hreflang="it" href="${urls.it}">
<link rel="alternate" hreflang="en" href="${urls.en}">
<link rel="alternate" hreflang="x-default" href="${urls.it}">
<meta name="robots" content="noindex, follow">
<meta name="theme-color" content="${esc(theme.canopy)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(rp.title)}">
<meta property="og:description" content="${esc(rp.description)}">
<meta property="og:url" content="${urls.self}">
<meta property="og:image" content="${urls.ogImage}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${fontPreload(fonts)}
<style>${(fontCss(fonts) + themedCss).replace(/\n/g, "")}</style>
</head>
<body>
<div class="sky" aria-hidden="true"><i class="blob b1"></i><i class="blob b2"></i></div>
<header class="top"><a class="brand" href="${urls.home}">${esc(cfg.name)}</a><a class="lang" href="${urls.other}" hreflang="${to.htmlLang}" lang="${to.htmlLang}" title="${esc(t.langSwitch.title)}">${esc(t.langSwitch.label)}</a></header>
<main>
<h1 class="in d1">${esc(rp.h1)}</h1>
<p class="lead in d1">${esc(rp.lead)}</p>
<div class="ctas">
<a class="cta review in d2" href="${esc(urls.review)}" rel="noopener"><span class="ic">${PEN}</span><span class="tx"><b>${esc(rp.reviewCta)}</b><small>${esc(rp.reviewHint)}</small></span><span class="go">${ARROW}</span></a>
<a class="cta menu in d3" href="${urls.menu}"><span class="ic">${BOOK}</span><span class="tx"><b>${esc(rp.menuCta)}</b><small>${esc(rp.menuHint)}</small></span><span class="go">${ARROW}</span></a>
</div>
<p class="fair in d4">${esc(rp.fair)}</p>
</main>
<footer>
<p>${esc(hoursSentence)}</p>
<p>${esc(cfg.address.street)}, ${esc(cfg.address.postalCode)} ${esc(cfg.address.city)}${esc(landmark)}</p>
<p><a href="tel:${cfg.phoneHref}">${esc(cfg.phoneIntl)}</a> · <a href="${urls.home}">${esc(rp.back)}</a></p>
</footer>
</body>
</html>
`;
}
