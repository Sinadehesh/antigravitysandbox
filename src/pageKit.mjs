// Shared pieces for the two light, script-free pages (/menu/ and /recensione/):
// the site's own fonts. All motion is CSS only and switches off for people
// who ask for less motion.

/** @font-face rules for the site's two fonts (the hashed files Vite puts in /assets/). */
export function fontCss(fonts) {
  const face = (family, href) =>
    href ? `@font-face{font-family:"${family}";src:url(${href}) format("woff2");font-weight:100 900;font-style:normal;font-display:swap}` : "";
  return face("Fraunces Variable", fonts.display) + face("Plus Jakarta Sans Variable", fonts.sans);
}

export function fontPreload(fonts) {
  return [fonts.display, fonts.sans]
    .filter(Boolean)
    .map((href) => `<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin>`)
    .join("\n");
}

export const DISPLAY = `"Fraunces Variable",Georgia,"Times New Roman",serif`;
export const SANS = `"Plus Jakarta Sans Variable",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;
