// The data ../build.mjs hands to the app for one page (Italian or English).
// Everything here is real: it comes from site.config.json, menu.json and
// src/content.mjs, with placeholders already filled in.

export type Lang = "it" | "en";

/** All copy for one language (src/content.mjs, placeholders filled). */
export type Copy = (typeof import("../../src/content.mjs"))["content"]["it"];

export interface Photo {
  file: string;
  alt: string;
  note: string;
  tag: "evening" | "drinks" | "food" | "tables";
  w: number;
  h: number;
  pos?: string;
  /** false: only in the photo pile, not in the gallery */
  gallery?: boolean;
  /** only shown in this season (1 December to 6 January) */
  season?: "christmas";
  avif: { file: string; w: number }[];
  /** Fingerprint of the file, added as ?v= so photos can be cached for a year. */
  v?: string;
}

export interface MenuItem {
  it: string;
  en: string;
  price: number | [number, number];
  allergens: number[] | "ask";
  /** Allergens not confirmed yet for this item: shown as "Milk: ask the staff". */
  askAbout?: number[];
  alcohol?: boolean;
  soldOut?: boolean;
}

export interface MenuCategory {
  it: string;
  en: string;
  items: MenuItem[];
}

export interface Review {
  name: string;
  text: string;
  lang: string;
  label: "" | "translated" | "original";
  /** Live reviews only: the author's Google profile, stars and "a week ago". */
  authorUrl?: string | null;
  stars?: number;
  when?: string;
}

export interface PageProps {
  lang: Lang;
  t: Copy;
  facts: {
    name: string;
    host: string;
    phoneDisplay: string;
    phoneIntl: string;
    phoneHref: string;
    whatsapp: string;
    legalName: string;
    vatNumber: string;
    street: string;
    postalCode: string;
    city: string;
    cityEn: string;
    region: string;
    timeZone: string;
  };
  urls: { self: string; it: string; en: string; other: string; menu: string; maps: string; directions: string; apple: string };
  /** week[0] is Monday; each day is a list of [opensMinute, closesMinute]. */
  hours: { week: [number, number][][]; rows: { day: string; text: string }[]; sentence: string; short: string };
  special: { date: string; text: string }[];
  photos: { hero: Photo; heroDay: Photo | null; all: Photo[] };
  menu: MenuCategory[];
  allergens: string[];
  reviews: { rating: string; count: string; asOf: string; url: string; items: Review[]; liveUrl: string | null } | null;
  notice: { text: string; link: string; target: string } | null;
  year: number;
  /** true when the page was built in the Christmas season; the browser checks again */
  christmas: boolean;
}
