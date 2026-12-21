// Optional live Google Reviews proxy using Google Places API (New) v1
// with 6-hour KV caching. Matches the exact JSON shape expected by Reviews.tsx.

import type { Env } from "./types";

interface GooglePlacesResponse {
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: {
    rating?: number;
    relativePublishTimeDescription?: string;
    text?: { text?: string; languageCode?: string };
    originalText?: { text?: string; languageCode?: string };
    authorAttribution?: { displayName?: string; uri?: string };
  }[];
}

export async function getLiveReviews(env: Env, lang: string): Promise<Record<string, unknown>> {
  const safeLang = lang === "en" ? "en" : "it";
  if (!env.GOOGLE_PLACES_API_KEY || !env.GOOGLE_PLACE_ID) {
    return { ok: false, reason: "google_places_not_configured", reviews: [] };
  }

  const cacheKey = `reviews_cache:${safeLang}`;
  const cached = await env.VENUE_KV.get(cacheKey, "json");
  if (cached) return cached as Record<string, unknown>;

  const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(env.GOOGLE_PLACE_ID)}?languageCode=${safeLang}`;
  const res = await fetch(url, {
    headers: {
      "X-Goog-Api-Key": env.GOOGLE_PLACES_API_KEY,
      "X-Goog-FieldMask": "rating,userRatingCount,googleMapsUri,reviews",
    },
  });

  if (!res.ok) {
    return { ok: false, reason: `places_http_${res.status}`, reviews: [] };
  }

  const data = (await res.json()) as GooglePlacesResponse;
  const payload = {
    ok: true,
    rating: typeof data.rating === "number" ? data.rating : null,
    count: typeof data.userRatingCount === "number" ? data.userRatingCount : null,
    mapsUrl: data.googleMapsUri || null,
    reviews: (data.reviews || [])
      .filter((r) => (r.text?.text || r.originalText?.text || "").trim().length > 0)
      .map((r) => ({
        author: r.authorAttribution?.displayName || "Google",
        authorUrl: r.authorAttribution?.uri || null,
        rating: r.rating || 5,
        text: r.text?.text || r.originalText?.text || "",
        lang: r.text?.languageCode || r.originalText?.languageCode || safeLang,
        when: r.relativePublishTimeDescription || "",
      })),
  };

  await env.VENUE_KV.put(cacheKey, JSON.stringify(payload), { expirationTtl: 60 * 60 * 6 });
  return payload;
}
