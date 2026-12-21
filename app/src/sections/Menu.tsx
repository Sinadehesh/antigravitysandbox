// Menu and prices: every item from the chalkboard, with tabs, search and
// filters. The page's HTML always holds the full menu ("All"), so search
// engines and people without JavaScript see every price.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { useApp } from "../context";
import { cx, fill, low, priceText } from "../lib";
import { Eyebrow } from "../ui";
import type { MenuItem } from "../types";

type Chip = "soft" | "noAllergens" | "cheap";

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

function Allergens({ item }: { item: MenuItem }) {
  const { t, allergens } = useApp();
  if (item.allergens === "ask") return <p className="mt-1.5 text-sm text-cream/70">{t.prices.ask}</p>;
  const ask = (item.askAbout || []).map((n) => fill(t.prices.askAbout, { a: allergens[n - 1] }));
  if (!item.allergens.length && !ask.length) return null;
  return (
    <p className="mt-1.5 flex flex-wrap items-center gap-1 text-sm text-cream/70">
      <span className="sr-only">{t.prices.allergensLabel}: </span>
      {item.allergens.map((n) => (
        <abbr
          key={n}
          title={allergens[n - 1]}
          className="grid size-6 place-items-center rounded-full border border-cream/30 text-[0.75rem] font-bold no-underline"
        >
          {n}
        </abbr>
      ))}
      {ask.map((a) => (
        <span key={a} className="ml-1">
          {a}
        </span>
      ))}
    </p>
  );
}

function ItemRow({ item }: { item: MenuItem }) {
  const { t, lang } = useApp();
  const m = t.ui.menu;
  const name = lang === "it" ? item.it : item.en;
  const say = lang === "en" && item.it !== item.en && m.say ? fill(m.say, { it: item.it }) : "";
  return (
    <li data-menu-item className="group flex items-start gap-3 rounded-2xl bg-canopy-2 p-4 ring-1 ring-cream/10 transition-colors hover:ring-amber/50">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h4 className="menu-text min-w-0 text-[1.05rem] font-bold text-cream">
            {name}
            {item.soldOut && <span className="ml-2 inline-block rounded-full bg-cream/15 px-2 py-0.5 align-middle font-sans text-xs font-semibold text-cream">{m.soldOut}</span>}
          </h4>
          <span className="leader" aria-hidden />
          <p className={cx("menu-text font-display text-lg font-semibold whitespace-nowrap", item.soldOut ? "text-cream/50" : "text-amber-hi")}>{priceText(item.price, lang)}</p>
        </div>
        {say && (
          <p className="mt-0.5 text-sm text-cream/60" lang="it">
            {say}
          </p>
        )}
        <Allergens item={item} />
      </div>
    </li>
  );
}

export function Menu() {
  const { t, lang, menu, allergens, reduceMotion, urls } = useApp();
  const m = t.ui.menu;
  const [tab, setTab] = useState(-1); // -1: everything
  const [q, setQ] = useState("");
  const [chips, setChips] = useState<Chip[]>([]);

  // The sliding pill under the active tab.
  const tabsRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  useEffect(() => {
    const measure = () => {
      const el = tabsRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [tab, lang]);

  const toggle = (c: Chip) => setChips((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]));
  const reset = () => {
    setQ("");
    setChips([]);
    setTab(-1);
  };

  const groups = useMemo(() => {
    const needle = norm(q.trim());
    return menu
      .map((cat, ci) => ({
        cat,
        ci,
        items: cat.items.filter((i) => {
          if (tab !== -1 && tab !== ci) return false;
          if (needle && !norm(`${i.it} ${i.en}`).includes(needle)) return false;
          if (chips.includes("soft") && i.alcohol) return false;
          if (chips.includes("noAllergens") && !(Array.isArray(i.allergens) && i.allergens.length === 0)) return false;
          if (chips.includes("cheap") && low(i.price) > 300) return false;
          return true;
        }),
      }))
      .filter((g) => g.items.length);
  }, [menu, tab, q, chips]);
  const count = groups.reduce((n, g) => n + g.items.length, 0);

  const tabs = [m.all, ...menu.map((c) => (lang === "it" ? c.it : c.en))];

  return (
    <section id={t.ids.menu} aria-labelledby="menu-title" className="bg-canopy py-20 text-cream sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-3xl">
          <Eyebrow tone="amber">{m.eyebrow}</Eyebrow>
          <h2 id="menu-title" className="font-display text-4xl leading-tight font-semibold sm:text-5xl">
            {m.title}
          </h2>
          <p className="soft-on-dark mt-4 text-lg leading-relaxed text-cream/80">
            {m.sub} {t.day.intro}
          </p>
          <a href={urls.menu} className="mt-4 inline-flex min-h-11 items-center gap-2 font-bold text-amber-hi underline decoration-2 underline-offset-4 hover:text-amber">
            {m.page}
            <ArrowRight aria-hidden className="size-5" />
          </a>
        </div>

        {/* Tabs */}
        <div className="mt-10 -mx-4 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:px-0">
          <div ref={tabsRef} role="group" aria-label={m.tabsLabel} className="relative inline-flex min-w-max gap-1 rounded-full bg-canopy-2 p-1.5 ring-1 ring-cream/10">
            {pill && (
              <span
                aria-hidden
                className={cx("absolute top-1.5 bottom-1.5 rounded-full bg-amber", !reduceMotion && "transition-all duration-300 ease-out")}
                style={{ left: pill.left, width: pill.width }}
              />
            )}
            {tabs.map((label, i) => {
              const active = tab === i - 1;
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTab(i - 1)}
                  className={cx(
                    "relative z-10 min-h-11 rounded-full px-4 text-[0.95rem] font-bold whitespace-nowrap transition-colors",
                    active ? "text-canopy" : "text-cream/80 hover:text-cream",
                    active && !pill && "bg-amber"
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search and filters */}
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative lg:w-96">
            <label htmlFor="menu-search" className="sr-only">
              {m.searchLabel}
            </label>
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-cream/50" />
            <input
              id="menu-search"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={m.search}
              autoComplete="off"
              className="min-h-12 w-full rounded-full border border-cream/20 bg-canopy-2 pr-12 pl-12 text-base text-cream placeholder:text-cream/45 focus:border-amber focus:outline-none"
            />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label={m.reset} className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-full text-cream/70 hover:text-cream">
                <X aria-hidden className="size-5" />
              </button>
            )}
          </div>
          <div role="group" aria-label={m.filtersLabel} className="flex flex-wrap gap-2">
            {(Object.keys(m.chips) as Chip[]).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={chips.includes(c)}
                onClick={() => toggle(c)}
                className={cx(
                  "min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors",
                  chips.includes(c) ? "border-amber bg-amber/15 text-amber-hi" : "border-cream/25 text-cream/80 hover:border-cream/60"
                )}
              >
                {m.chips[c]}
              </button>
            ))}
          </div>
          <p className="text-sm text-cream/60 lg:ml-auto" aria-live="polite">
            {fill(m.count, { n: count })}
          </p>
        </div>

        {/* The menu */}
        <div id={t.prices.id} className="mt-10 scroll-mt-28">
          {groups.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-cream/20 p-10 text-center">
              <p className="text-lg text-cream/80">{m.empty}</p>
              <button type="button" onClick={reset} className="coaster mt-5 min-h-12 rounded-full bg-amber px-6 font-bold text-canopy">
                {m.reset}
              </button>
            </div>
          ) : (
            <div className="space-y-12">
              {groups.map((g) => (
                <div key={g.ci}>
                  <h3 className="mb-4 font-hand text-3xl font-bold text-amber-hi">{lang === "it" ? g.cat.it : g.cat.en}</h3>
                  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {g.items.map((item) => (
                      <ItemRow key={item.it} item={item} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="mt-10 font-semibold text-cream">{t.day.note}</p>
        <details className="mt-6 rounded-2xl bg-canopy-2 p-5 ring-1 ring-cream/10">
          <summary className="cursor-pointer text-[0.95rem] font-bold text-cream">{t.prices.legendTitle}</summary>
          <ol className="mt-4 grid gap-x-6 gap-y-1.5 text-sm text-cream/80 sm:grid-cols-2 lg:grid-cols-3">
            {allergens.map((a, i) => (
              <li key={a} className="flex gap-2">
                <span className="w-5 shrink-0 text-right font-bold text-amber-hi">{i + 1}</span>
                {a}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-cream/70">{t.prices.note}</p>
        </details>
      </div>
    </section>
  );
}
