// Small helpers shared by the sections.
import { useEffect, useState } from "react";
import type { Lang, MenuItem } from "./types";

/** Fills {placeholders}. */
export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** 150 -> "€ 1,50" (it) or "€1.50" (en). */
export function euro(cents: number, lang: Lang): string {
  const s = (cents / 100).toFixed(2);
  return lang === "en" ? `€${s}` : `€ ${s.replace(".", ",")}`;
}

/** A menu price: one or two board prices ("€ 1,20 / 1,70"). */
export function priceText(price: MenuItem["price"], lang: Lang): string {
  if (!Array.isArray(price)) return euro(price, lang);
  const high = (price[1] / 100).toFixed(2);
  return `${euro(price[0], lang)} / ${lang === "en" ? high : high.replace(".", ",")}`;
}

export const low = (p: MenuItem["price"]) => (Array.isArray(p) ? p[0] : p);
export const high = (p: MenuItem["price"]) => (Array.isArray(p) ? p[1] : p);

// ---------- Opening hours, always in the venue's local time ----------

export function romeNow(date = new Date(), timeZone = "Europe/Rome"): { day: number; min: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    day: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday")),
    min: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export function clock(min: number, lang: Lang): string {
  const m24 = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(m24 / 60);
  const m = m24 % 60;
  if (lang === "en") return `${h % 12 === 0 ? 12 : h % 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export interface OpenState {
  open: boolean;
  /** Minutes until closing (when open). */
  left?: number;
  text: string;
}

/**
 * Open or closed right now, with the sentence to show.
 * status: the four templates from content.mjs ("Aperto ora · chiude alle {t}" ...).
 */
export function openState(
  week: [number, number][][],
  status: { open: string; opensToday: string; opensTomorrow: string; opensDay: string },
  days: string[],
  lang: Lang,
  now = romeNow()
): OpenState | null {
  if (now.day < 0) return null;
  const today = week[now.day] || [];
  const yesterday = week[(now.day + 6) % 7] || [];
  for (const [o, c] of yesterday) if (c > 1440 && now.min < c - 1440) return { open: true, left: c - 1440 - now.min, text: fill(status.open, { t: clock(c, lang) }) };
  for (const [o, c] of today) if (now.min >= o && now.min < c) return { open: true, left: c - now.min, text: fill(status.open, { t: clock(c, lang) }) };
  const later = today.find(([o]) => o > now.min);
  if (later) return { open: false, text: fill(status.opensToday, { t: clock(later[0], lang) }) };
  for (let i = 1; i <= 7; i++) {
    const d = (now.day + i) % 7;
    const first = (week[d] || [])[0];
    if (first) {
      const tpl = i === 1 ? status.opensTomorrow : status.opensDay;
      return { open: false, text: fill(tpl, { t: clock(first[0], lang), day: days[d].toLowerCase() }) };
    }
  }
  return null;
}

/** Re-renders every minute; null on the server so the HTML matches. */
export function useNow(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** A value kept in localStorage (only for settings the visitor chose). */
export function useStored<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) setValue(JSON.parse(raw) as T);
    } catch {
      /* private mode: just keep the default */
    }
  }, [key]);
  const set = (v: T) => {
    setValue(v);
    try {
      window.localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* ignore */
    }
  };
  return [value, set];
}

/** Locks page scroll while an overlay is open. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [active]);
}

/** Calls fn on Escape while active. */
export function useEscape(active: boolean, fn: () => void) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") fn();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, fn]);
}

/** Smooth scroll to a section id, respecting reduced motion. */
export function scrollToId(id: string, reduce: boolean) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", `#${id}`);
}

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** 1 December to 6 January (Epiphany), venue local time. */
export function isChristmas(date = new Date(), timeZone = "Europe/Rome"): boolean {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, month: "numeric", day: "numeric" }).formatToParts(date);
  const m = Number(parts.find((p) => p.type === "month")?.value);
  const d = Number(parts.find((p) => p.type === "day")?.value);
  return m === 12 || (m === 1 && d <= 6);
}

/**
 * Whether it is the Christmas season now. Starts with the value from the
 * build (so the first paint matches the HTML) and then checks today's date,
 * so the Christmas photos go away on 7 January even if the site is not rebuilt.
 */
export function useChristmas(fromBuild: boolean, timeZone = "Europe/Rome"): boolean {
  const [on, setOn] = useState(fromBuild);
  useEffect(() => setOn(isChristmas(new Date(), timeZone)), [timeZone]);
  return on;
}
