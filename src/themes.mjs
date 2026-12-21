// Curated hospitality theme presets for VenueText Kit.
// Pick a preset in site.config.json ("theme": "night-garden" | "espresso-bistro" | "coastal-aperitivo")
// or override individual palette keys under "themeOverrides".

export const THEMES = {
  "night-garden": {
    label: "Night Garden",
    description: "Deep botanical canopy, warm paper cream, lantern amber and terracotta.",
    cream: "#f7f3eb",
    cream2: "#efe8da",
    canopy: "#161816",
    canopy2: "#1d201d",
    leaf: "#233829",
    amber: "#f2a93b",
    amberHi: "#ffc266",
    terra: "#d94b38",
    terraDark: "#b83a29",
    slate: "#222523",
    ink: "#1e1d1a",
    inkSoft: "#57524a",
  },
  "espresso-bistro": {
    label: "Espresso Bistro",
    description: "Roasted espresso charcoal, warm walnut, parchment ivory and crema gold.",
    cream: "#faf5ee",
    cream2: "#f0e7da",
    canopy: "#1a1412",
    canopy2: "#241b18",
    leaf: "#33251e",
    amber: "#e5a24c",
    amberHi: "#f7be72",
    terra: "#c65332",
    terraDark: "#a44124",
    slate: "#28201d",
    ink: "#211916",
    inkSoft: "#5f524a",
  },
  "coastal-aperitivo": {
    label: "Coastal Aperitivo",
    description: "Mediterranean night navy, pine cove, sunlit sand and citrus gold.",
    cream: "#fbf7f0",
    cream2: "#efe9dd",
    canopy: "#111c26",
    canopy2: "#182734",
    leaf: "#1d3545",
    amber: "#f4b03e",
    amberHi: "#ffca6e",
    terra: "#e05844",
    terraDark: "#bc4332",
    slate: "#1c2c3a",
    ink: "#16202a",
    inkSoft: "#4e5c68",
  },
};

export function resolveTheme(name = "night-garden", overrides = {}) {
  const base = THEMES[name] || THEMES["night-garden"];
  return { ...base, ...(overrides && typeof overrides === "object" ? overrides : {}) };
}

export function themeCssVars(theme) {
  return `:root,:host{--color-cream:${theme.cream};--color-cream-2:${theme.cream2};--color-canopy:${theme.canopy};--color-canopy-2:${theme.canopy2};--color-leaf:${theme.leaf};--color-amber:${theme.amber};--color-amber-hi:${theme.amberHi};--color-terra:${theme.terra};--color-terra-dark:${theme.terraDark};--color-slate:${theme.slate};--color-ink:${theme.ink};--color-ink-soft:${theme.inkSoft};}`;
}
