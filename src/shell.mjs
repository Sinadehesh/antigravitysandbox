// The HTML around the React page: everything in <head> (title, description,
// canonical, hreflang, social cards, JSON-LD) plus the page itself, already
// rendered to HTML so search engines and people without JavaScript see it all.

export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// JSON inside <script>: "<" is escaped so no text can close the tag early.
const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c");

/**
 * ctx: { t, to, cfg, theme, themeCss, city, urls, title, description, jsonLd, appHtml, props, css, js, preload }
 */
export function renderShell(ctx) {
  const { t, to, cfg, theme, themeCss, city, urls, title, description, jsonLd, appHtml, props, css, js, preload } = ctx;
  const links = preload
    .map((p) =>
      p.as === "image"
        ? `<link rel="preload" as="image" type="image/avif" imagesrcset="${esc(p.srcset)}" imagesizes="${esc(p.sizes)}" fetchpriority="high">`
        : `<link rel="preload" href="${esc(p.href)}" as="font" type="font/woff2" crossorigin>`
    )
    .join("\n");
  return `<!doctype html>
<html lang="${t.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${urls.self}">
<link rel="alternate" hreflang="it" href="${urls.it}">
<link rel="alternate" hreflang="en" href="${urls.en}">
<link rel="alternate" hreflang="x-default" href="${urls.it}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="${esc(theme.canopy)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(cfg.name)} ${esc(city)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${urls.self}">
<meta property="og:locale" content="${t.locale}">
<meta property="og:locale:alternate" content="${to.locale}">
<meta property="og:image" content="${urls.ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(props.t.meta.ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${links}
<script>try{var s=JSON.parse(localStorage.getItem("textSize"));if(s===null&&localStorage.getItem("largeText")==="true")s=1;if(s===1||s===2)document.documentElement.classList.add("lt"+s)}catch(e){}</script>
<style>${css}${themeCss || ""}</style>
<script type="application/ld+json">${json(jsonLd)}</script>
</head>
<body>
<div id="root">${appHtml}</div>
<script type="application/json" id="tb-props">${json(props)}</script>
<script type="module" src="${js}"></script>
<script defer src="/_vercel/insights/script.js"></script>
</body>
</html>
`;
}

/** The "page not found" page: small and self-contained, in both languages. */
export function render404({ t, cfg, theme }) {
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.it.notFound.title)} | ${esc(cfg.name)} ${esc(cfg.address.city)}</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:${theme.canopy};color:${theme.cream};font:18px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:24px}
main{max-width:34rem}h1{font:600 2.4rem/1.1 Georgia,serif;margin:0 0 12px;color:${theme.amberHi}}
a{color:${theme.amberHi}}.btn{display:inline-block;margin-top:12px;background:${theme.amber};color:${theme.canopy};padding:12px 22px;border-radius:999px;font-weight:700;text-decoration:none}
small{display:block;margin-top:28px;color:rgba(247,243,235,.7)}
</style>
</head>
<body>
<main>
<h1>${esc(t.it.notFound.title)}</h1>
<p>${esc(t.it.notFound.text)}</p>
<p><a class="btn" href="/">${esc(t.it.notFound.cta)}</a></p>
<p lang="en">${esc(t.en.notFound.text)} <a href="/en/">${esc(t.en.notFound.cta)}</a></p>
<small>${esc(cfg.address.street)}, ${esc(cfg.address.postalCode)} ${esc(cfg.address.city)} · <a href="tel:${cfg.phoneHref}">${esc(cfg.phoneIntl)}</a></small>
</main>
</body>
</html>
`;
}
