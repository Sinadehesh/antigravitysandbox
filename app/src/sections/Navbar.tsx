// Sticky navbar: neon sign logo, section links, Info and "Plan a visit",
// a string-light wire whose 14 bulbs light up as you scroll, and the
// full-screen menu on phones.
import { useEffect, useRef, useState } from "react";
import { Info, Menu as MenuIcon, X, Globe, Accessibility } from "lucide-react";
import { useApp } from "../context";
import { cx, scrollToId, useEscape, useScrollLock } from "../lib";

const BULBS = 14;

export function useSections() {
  const { t } = useApp();
  const n = t.ui.nav;
  return [
    { id: t.ids.about, label: n.vibe },
    { id: t.ids.menu, label: n.menu },
    { id: t.ids.study, label: n.study },
    { id: t.ids.reviews, label: n.reviews },
    { id: t.ids.photos, label: n.photos },
    { id: t.ids.groups, label: n.groups },
  ];
}

export function Logo({ onClick, size = "md" }: { onClick?: () => void; size?: "md" | "lg" }) {
  const { t } = useApp();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t.ui.nav.home}
      className={cx("neon-box group flex flex-col items-center rounded-lg border border-amber/60 bg-canopy px-3 py-1.5 leading-none", size === "lg" && "px-5 py-3")}
    >
      <span className={cx("neon font-display font-bold tracking-[0.12em] text-amber-hi", size === "lg" ? "text-2xl" : "text-[1.05rem]")}>{t.ui.logoTop}</span>
      <span className={cx("mt-1 font-sans font-semibold tracking-[0.22em] text-cream/80", size === "lg" ? "text-xs" : "text-[0.55rem]")}>{t.ui.logoBottom}</span>
    </button>
  );
}

export function Navbar() {
  const { t, lang, urls, open, close, overlay, reduceMotion, showToast } = useApp();
  const sections = useSections();
  const [progress, setProgress] = useState(0);
  const clicks = useRef<number[]>([]);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Logo: back to the top. Five taps within three seconds show a small,
  // true fact about the word "kiosk".
  const onLogo = () => {
    const now = Date.now();
    clicks.current = [...clicks.current.filter((c) => now - c < 3000), now];
    if (clicks.current.length >= 5) {
      clicks.current = [];
      showToast(t.ui.egg);
    }
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  const lit = Math.round(progress * BULBS);
  const go = (id: string) => {
    if (overlay === "nav") close();
    window.setTimeout(() => scrollToId(id, reduceMotion), overlay === "nav" ? 60 : 0);
  };

  return (
    <header className="sticky top-0 z-50 bg-canopy/95 text-cream backdrop-blur supports-[backdrop-filter]:bg-canopy/85">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[90] focus:rounded-lg focus:bg-amber focus:px-4 focus:py-3 focus:text-canopy">
        {t.skip}
      </a>
      <nav aria-label="Menu" className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo onClick={onLogo} />
        <ul className="hidden items-center gap-1 xl:flex">
          {sections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  go(s.id);
                }}
                className="rounded-full px-3 py-2 text-[0.92rem] font-semibold text-cream/85 hover:bg-cream/10 hover:text-cream"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <a
            href={urls.other}
            hrefLang={lang === "it" ? "en" : "it"}
            lang={lang === "it" ? "en" : "it"}
            className="hidden min-h-12 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-cream/85 hover:bg-cream/10 sm:inline-flex"
            title={t.langSwitch.title}
          >
            <Globe aria-hidden className="size-4" />
            {t.langSwitch.short}
          </a>
          <button
            type="button"
            onClick={() => open("a11y")}
            aria-label={t.ui.a11y.open}
            title={t.ui.a11y.open}
            className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-cream px-3.5 text-base font-extrabold text-canopy shadow-[0_0_0_3px_rgba(255,194,102,0.55)] hover:bg-amber-hi"
          >
            <Accessibility aria-hidden className="size-6" strokeWidth={2.5} />
            <span aria-hidden className="sm:hidden">Aa</span>
            <span aria-hidden className="hidden sm:inline">{t.ui.a11y.title}</span>
          </button>
          <button
            type="button"
            onClick={() => open("info")}
            className="hidden min-h-12 items-center gap-1.5 rounded-full border border-cream/30 px-4 text-sm font-bold hover:bg-cream/10 sm:inline-flex"
          >
            <Info aria-hidden className="size-4" />
            {t.ui.nav.info}
          </button>
          <button type="button" onClick={() => open("visit")} className="coaster hidden min-h-12 rounded-full bg-terra px-5 text-sm font-bold text-white hover:bg-terra-dark md:inline-flex md:items-center">
            {t.ui.nav.cta}
          </button>
          <button
            type="button"
            onClick={() => open("nav")}
            aria-label={t.nav.open}
            aria-expanded={overlay === "nav"}
            className="grid size-12 place-items-center rounded-full border border-cream/30 xl:hidden"
          >
            <MenuIcon aria-hidden className="size-6" />
          </button>
        </div>
      </nav>
      {/* The string-light wire */}
      <div aria-hidden className="relative h-4">
        <svg className="absolute inset-x-0 top-0 h-4 w-full" preserveAspectRatio="none" viewBox="0 0 100 10">
          <path d="M0 2 Q 25 9 50 2 T 100 2" fill="none" stroke="rgba(247,243,235,0.25)" strokeWidth="0.4" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="absolute inset-x-0 top-0 flex justify-between px-[3%]">
          {Array.from({ length: BULBS }, (_, i) => {
            // follow the wire's curve: two dips across the width
            const x = (i + 0.5) / BULBS;
            const y = Math.abs(Math.sin(x * Math.PI * 2)) * 5;
            return <span key={i} className={cx("bulb block size-[7px] rounded-full bg-cream/15", i < lit && "on")} style={{ marginTop: `${y}px` }} />;
          })}
        </div>
      </div>
    </header>
  );
}

/** The full-screen menu on phones (rendered outside the page so the page can be made inert). */
export function MobileNav() {
  const { t, lang, urls, overlay, close, open, reduceMotion } = useApp();
  const go = (id: string) => {
    close();
    window.setTimeout(() => scrollToId(id, reduceMotion), 60);
  };
  const sections = useSections();
  const active = overlay === "nav";
  useScrollLock(active);
  useEscape(active, close);
  const firstRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (active) firstRef.current?.focus();
  }, [active]);
  if (!active) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={t.ui.nav.cta} className="anim-slide fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-canopy px-6 pb-10 text-cream">
      <div className="flex h-[4.5rem] items-center justify-between">
        <Logo onClick={close} />
        <button ref={firstRef} type="button" onClick={close} aria-label={t.nav.close} className="grid size-12 place-items-center rounded-full border border-cream/30">
          <X aria-hidden className="size-6" />
        </button>
      </div>
      <ul className="mt-6 flex flex-col">
        {sections.map((s, i) => (
          <li key={s.id} className="anim-rise" style={{ animationDelay: `${60 + i * 45}ms` }}>
            <a
              href={`#${s.id}`}
              onClick={(e) => {
                e.preventDefault();
                go(s.id);
              }}
              className="flex min-h-14 items-center border-b border-cream/10 font-display text-3xl font-semibold"
            >
              {s.label}
            </a>
          </li>
        ))}
      </ul>
      <div className="anim-rise mt-8 flex flex-col gap-3" style={{ animationDelay: "380ms" }}>
        <button type="button" onClick={() => open("visit")} className="coaster min-h-14 rounded-full bg-terra text-lg font-bold text-white">
          {t.ui.nav.cta}
        </button>
        <button type="button" onClick={() => open("info")} className="min-h-14 rounded-full border-2 border-cream/60 text-lg font-bold">
          {t.ui.nav.info}
        </button>
        <a href={urls.other} hrefLang={lang === "it" ? "en" : "it"} className="flex min-h-12 items-center justify-center text-base font-semibold text-cream/80 underline">
          {t.langSwitch.label}
        </a>
      </div>
    </div>
  );
}
