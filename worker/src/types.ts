// Shared types matching ../src/live.mjs and ../app/src/sections/Reviews.tsx.

export interface VenueMenuItem {
  it: string;
  en: string;
  /** Integer cents (e.g. 500 = €5.00), or [low, high] range. */
  price: number | [number, number];
  /** EU allergen numbers 1..14, [] for none, or "ask". */
  allergens: number[] | "ask";
  alcohol?: boolean;
  /** false shows "Sold out" / "Esaurito" badge on the website. */
  available?: boolean;
}

export interface VenueMenuCategory {
  it: string;
  en: string;
  items: VenueMenuItem[];
}

export interface VenueHourRow {
  /** 0 = Monday .. 6 = Sunday */
  day: number;
  opens: string;  // HH:MM
  closes: string; // HH:MM
}

export interface VenueSpecialDay {
  date: string; // YYYY-MM-DD
  opens: string | null;
  closes: string | null;
  noteIt?: string;
  noteEn?: string;
}

export interface VenueNotice {
  target: string;
  it: { text: string; link: string } | null;
  en: { text: string; link: string } | null;
}

export interface VenueData {
  ok: true;
  updatedAt: string;
  hours: VenueHourRow[];
  special: VenueSpecialDay[];
  notice: VenueNotice | null;
  menu: {
    categories: VenueMenuCategory[];
  };
}

export type EditOperation =
  | { type: "set_price"; item: string; price: number | [number, number] }
  | { type: "set_available"; item: string; available: boolean }
  | { type: "add_item"; category: string; it: string; en: string; price: number | [number, number]; allergens: number[] | "ask"; alcohol?: boolean }
  | { type: "remove_item"; item: string }
  | { type: "set_hours"; days: number[]; opens: string | null; closes: string | null }
  | { type: "add_special"; date: string; opens: string | null; closes: string | null; noteIt?: string; noteEn?: string }
  | { type: "clear_special"; date?: string }
  | { type: "set_notice"; textIt: string; textEn: string; linkIt?: string; linkEn?: string; target?: string }
  | { type: "clear_notice" };

export interface PendingProposal {
  id: string;
  chatId: string;
  createdAt: string;
  rawMessage: string;
  ops: EditOperation[];
  summary: string[];
  nextData: VenueData;
}

export interface Env {
  VENUE_KV: KVNamespace;
  VENUE_NAME?: string;
  TIMEZONE?: string;
  AI_PROVIDER?: string;
  AI_MODEL?: string;
  AI_API_KEY?: string;
  TELEGRAM_BOT_TOKEN: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
  ALLOWED_CHAT_IDS: string;
  ADMIN_TOKEN?: string;
  VERCEL_DEPLOY_HOOK?: string;
  GOOGLE_PLACES_API_KEY?: string;
  GOOGLE_PLACE_ID?: string;
}
