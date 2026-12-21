// Small hand-built SVG artwork: the tea glass, the menu card drawings, the icons and the favicon.

const r1 = (n) => Math.round(n * 10) / 10;

// A glass of Turkish tea on its saucer, for the "about" arch.
export function teaGlassSvg(label) {
  const glass =
    "M140 120 C142 190 168 215 168 255 C168 290 148 302 150 335 C152 366 160 382 166 388 L234 388 C240 382 248 366 250 335 C252 302 232 290 232 255 C232 215 258 190 260 120 Z";
  return `<svg class="tea-art" viewBox="0 0 400 470" role="img" aria-label="${label}" focusable="false">
<defs>
<linearGradient id="tea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2672a"/><stop offset=".55" stop-color="#b5401f"/><stop offset="1" stop-color="#7a2410"/></linearGradient>
<radialGradient id="tglow"><stop offset="0" stop-color="#ffb060" stop-opacity=".45"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>
<clipPath id="gc"><path d="${glass}"/></clipPath>
</defs>
<circle cx="200" cy="280" r="190" fill="url(#tglow)"/>
<g class="steam" fill="none" stroke="#f7efe3" stroke-width="5" stroke-linecap="round" opacity=".55">
<path d="M178 100 C164 78 192 64 178 40"/><path d="M204 94 C190 70 220 56 204 26"/><path d="M228 100 C216 80 240 68 228 46"/>
</g>
<ellipse cx="200" cy="404" rx="126" ry="24" fill="#f3e7d4"/>
<ellipse cx="200" cy="404" rx="126" ry="24" fill="none" stroke="#b5401f" stroke-width="5"/>
<ellipse cx="200" cy="402" rx="78" ry="13" fill="#e4d3b8"/>
<g clip-path="url(#gc)"><rect x="130" y="150" width="140" height="250" fill="url(#tea)"/><ellipse cx="200" cy="150" rx="62" ry="7" fill="#ee8a45"/></g>
<path d="${glass}" fill="#fff" fill-opacity=".08" stroke="#fffaf0" stroke-opacity=".8" stroke-width="3"/>
<ellipse cx="200" cy="120" rx="60" ry="8" fill="none" stroke="#fffaf0" stroke-opacity=".85" stroke-width="3"/>
<path d="M152 140 C155 190 174 220 174 252" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>
<path d="M158 318 C160 345 166 362 172 372" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="4" stroke-linecap="round"/>
<path d="M266 410 L330 396" stroke="#d9c8a8" stroke-width="5" stroke-linecap="round"/><ellipse cx="338" cy="394" rx="11" ry="6" fill="#d9c8a8" transform="rotate(-12 338 394)"/>
<rect x="76" y="382" width="28" height="26" rx="4" fill="#fffaf0" stroke="#e3d4ba" stroke-width="2"/>
<rect x="96" y="364" width="26" height="24" rx="4" fill="#fffaf0" stroke="#e3d4ba" stroke-width="2" transform="rotate(10 109 376)"/>
</svg>`;
}

// Small illustrations for the morning / afternoon / evening cards.
export const dayArt = [
  // Morning: espresso and a rising sun.
  `<svg viewBox="0 0 240 150" aria-hidden="true" focusable="false"><circle cx="170" cy="96" r="46" fill="#f7c56e" opacity=".9"/><circle cx="170" cy="96" r="66" fill="#f7c56e" opacity=".18"/><g fill="none" stroke="#7a3a1a" stroke-width="5" stroke-linecap="round" opacity=".55"><path d="M98 52 c-9 -12 9 -18 0 -32"/><path d="M118 52 c-9 -12 9 -18 0 -32"/></g><path d="M78 66 H142 L136 108 Q134 120 122 120 H98 Q86 120 84 108Z" fill="#fffaf0" stroke="#2a1a12" stroke-width="4" stroke-linejoin="round"/><path d="M142 74 Q164 76 160 94 Q156 106 138 104" fill="none" stroke="#2a1a12" stroke-width="4"/><ellipse cx="110" cy="68" rx="30" ry="5" fill="#5b2c14"/><ellipse cx="110" cy="128" rx="54" ry="9" fill="#fffaf0" stroke="#2a1a12" stroke-width="4"/></svg>`,
  // Afternoon: Turkish tea in the sun.
  `<svg viewBox="0 0 240 150" aria-hidden="true" focusable="false"><circle cx="64" cy="44" r="26" fill="#fff4dc" opacity=".9"/><circle cx="64" cy="44" r="44" fill="#fff4dc" opacity=".25"/><defs><clipPath id="ag"><path d="M98 34 C99 62 112 70 112 84 C112 97 102 101 103 113 C104 123 108 129 111 131 L141 131 C144 129 148 123 149 113 C150 101 140 97 140 84 C140 70 153 62 154 34Z"/></clipPath></defs><ellipse cx="126" cy="135" rx="58" ry="10" fill="#fffaf0" stroke="#a8402a" stroke-width="4"/><g clip-path="url(#ag)"><rect x="90" y="46" width="72" height="90" fill="#b5401f"/><rect x="90" y="46" width="72" height="5" fill="#e2783a"/></g><path d="M98 34 C99 62 112 70 112 84 C112 97 102 101 103 113 C104 123 108 129 111 131 L141 131 C144 129 148 123 149 113 C150 101 140 97 140 84 C140 70 153 62 154 34Z" fill="#fff" fill-opacity=".12" stroke="#2a1a12" stroke-width="4" stroke-linejoin="round"/><ellipse cx="126" cy="34" rx="28" ry="4" fill="none" stroke="#2a1a12" stroke-width="4"/><rect x="170" y="118" width="16" height="15" rx="3" fill="#fffaf0" stroke="#2a1a12" stroke-width="3"/></svg>`,
  // Evening: spritz under the lights.
  `<svg viewBox="0 0 240 150" aria-hidden="true" focusable="false"><path d="M0 14 Q120 58 240 14" fill="none" stroke="#050b0c" stroke-width="2"/>${[30, 75, 120, 165, 210]
    .map((x) => {
      const y = r1(14 + 44 * (1 - ((x - 120) / 120) ** 2) * 0.5);
      return `<circle cx="${x}" cy="${y + 10}" r="14" fill="#ffc56e" opacity=".28"/><circle cx="${x}" cy="${y + 10}" r="4.5" fill="#ffe2a3"/>`;
    })
    .join("")}<path d="M96 64 H156 Q156 104 126 108 Q96 104 96 64Z" fill="#f26a1b"/><path d="M96 64 H156 Q156 104 126 108 Q96 104 96 64Z M126 108 V136 M106 138 H146" fill="none" stroke="#f6ead6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="152" cy="64" r="15" fill="#f7a63b" stroke="#f6ead6" stroke-width="3"/><path d="M152 52 V76 M140 64 H164" stroke="#f6ead6" stroke-width="2" opacity=".7"/><circle cx="114" cy="86" r="2.5" fill="#ffd9a8"/><circle cx="130" cy="78" r="2" fill="#ffd9a8"/><circle cx="124" cy="94" r="2" fill="#ffd9a8"/></svg>`,
];

const icon = (paths) =>
  `<svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;

export const icons = {
  tree: icon('<path d="M12 21v-5"/><path d="M8 16h8a4 4 0 0 0 1.2-7.8A5 5 0 0 0 7.6 7.4 4.3 4.3 0 0 0 8 16z"/>'),
  parking: icon('<rect x="4" y="3" width="16" height="18" rx="3.5"/><path d="M10 16.5V7.5h3.2a2.7 2.7 0 0 1 0 5.4H10"/>'),
  cup: icon('<path d="M6.5 8.5h11l-1.3 11.6a1 1 0 0 1-1 .9H8.8a1 1 0 0 1-1-.9z"/><path d="M5.5 8.5h13"/><path d="M7.4 5h9.2l.9 3.5h-11z"/>'),
  card: icon('<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 14.5h3"/>'),
  wifi: icon('<path d="M2.5 9a14 14 0 0 1 19 0"/><path d="M5.5 12.4a9.5 9.5 0 0 1 13 0"/><path d="M8.7 15.7a5 5 0 0 1 6.6 0"/><circle cx="12" cy="19" r=".8" fill="currentColor"/>'),
  phone: icon('<path d="M6.6 3.5h2.3l1.4 4-2 1.4a12 12 0 0 0 6.8 6.8l1.4-2 4 1.4v2.3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/>'),
  pin: icon('<path d="M12 21s-7-6.1-7-11.4a7 7 0 0 1 14 0C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.6" r="2.5"/>'),
  clock: icon('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  nav: icon('<path d="M3.5 11 20 4l-7 16.5-1.8-7.6z"/>'),
  chat: icon('<path d="M4 20l1.2-3.6A8.3 8.3 0 1 1 8 19z"/><path d="M9.2 9.3c.3 2.3 2.2 4.3 4.6 4.8l1-1.1 1.6.7-.3 1.4c-3.6.2-7.5-3.4-7.6-7l1.4-.4.7 1.6z" stroke-width="1.2"/>'),
  laptop: icon('<rect x="4.5" y="5" width="15" height="10" rx="1.5"/><path d="M2.5 18.5h19"/>'),
  book: icon('<path d="M4 5.5c2.6-1.2 5.3-1.2 8 0v14c-2.7-1.2-5.4-1.2-8 0zM12 5.5c2.6-1.2 5.3-1.2 8 0v14c-2.7-1.2-5.4-1.2-8 0z"/>'),
  star: icon('<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>'),
  map: icon('<path d="M9 4.5 3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/>'),
  menu: icon('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  close: icon('<path d="M6 6l12 12M18 6 6 18"/>'),
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  globe: icon('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.2-3.6-8.5S9.6 5.9 12 3.5z"/>'),
};

export const factIcons = [icons.tree, icons.parking, icons.cup, icons.card, icons.wifi];

export function faviconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0c1a1f"/><defs><clipPath id="c"><path d="M20 12 C20.5 25 27 29 27 35 C27 41 22 43 22.5 48 C23 52 25 54 26 55 L38 55 C39 54 41 52 41.5 48 C42 43 37 41 37 35 C37 29 43.5 25 44 12Z"/></clipPath></defs><g clip-path="url(#c)"><rect x="18" y="19" width="28" height="40" fill="#c4481f"/><rect x="18" y="19" width="28" height="3" fill="#f08a45"/></g><path d="M20 12 C20.5 25 27 29 27 35 C27 41 22 43 22.5 48 C23 52 25 54 26 55 L38 55 C39 54 41 52 41.5 48 C42 43 37 41 37 35 C37 29 43.5 25 44 12Z" fill="none" stroke="#f6e7cf" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="32" cy="12" rx="12" ry="2" fill="none" stroke="#f6e7cf" stroke-width="2.6"/><path d="M14 57.5 H50" stroke="#f4a63b" stroke-width="3" stroke-linecap="round"/></svg>`;
}
