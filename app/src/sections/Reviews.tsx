// Reviews: the real Google excerpts, word for word, in a carousel that moves
// on every 6 seconds (it stops on hover, on focus and when motion is reduced).
// When the venue's Worker answers (reviews.liveUrl), the latest reviews come
// straight from Google on each visit, with the authors' names linked as
// Google asks. Nothing is stored; if Google does not answer, the excerpts
// built into the page stay.
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Star, Quote, ExternalLink } from "lucide-react";
import { useApp } from "../context";
import { cx, fill } from "../lib";
import { Eyebrow } from "../ui";
import type { Review } from "../types";

interface Live {
  stars: number;
  rating: string;
  count: string;
  url: string | null;
  items: Review[];
}

/** Asks the Worker for the latest Google reviews; null if there are none. */
function useLiveReviews(url: string | null | undefined, lang: string): Live | null {
  const [live, setLive] = useState<Live | null>(null);
  useEffect(() => {
    if (!url) return;
    const stop = new AbortController();
    fetch(`${url}?lang=${lang}`, { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || d.ok !== true || !Array.isArray(d.reviews) || !d.reviews.length) return;
        const num = (n: number, digits: number) =>
          n.toLocaleString(lang === "it" ? "it-IT" : "en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits });
        setLive({
          stars: typeof d.rating === "number" ? Math.round(d.rating) : 5,
          rating: typeof d.rating === "number" ? num(d.rating, 1) : "",
          count: Number.isInteger(d.count) ? num(d.count, 0) : "",
          url: typeof d.mapsUrl === "string" ? d.mapsUrl : null,
          items: d.reviews.map((r: { author: string; authorUrl: string | null; rating: number; text: string; lang: string | null; when: string }) => ({
            name: String(r.author || "Google"),
            text: String(r.text || ""),
            lang: r.lang || lang,
            label: "",
            authorUrl: r.authorUrl,
            stars: r.rating,
            when: r.when,
          })),
        });
      })
      .catch(() => {});
    return () => stop.abort();
  }, [url, lang]);
  return live;
}

export function Reviews() {
  const { t, lang, reviews, reduceMotion } = useApp();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [userMoved, setUserMoved] = useState(false);
  const touch = useRef<number | null>(null);
  const live = useLiveReviews(reviews?.liveUrl, lang);
  const items = live?.items ?? reviews?.items ?? [];
  const n = items.length;
  useEffect(() => {
    if (n < 2 || paused || reduceMotion || userMoved) return;
    const id = window.setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => window.clearInterval(id);
  }, [n, paused, reduceMotion, userMoved]);
  if (!reviews || !n) return null;
  const go = (to: number) => {
    setUserMoved(true);
    setI(((to % n) + n) % n);
  };
  const ui = t.ui.reviewsUi;

  return (
    <section id={t.ids.reviews} aria-labelledby="reviews-title" className="on-cream bg-cream-2 py-20 sm:py-28">
      <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
        <Eyebrow>{t.reviews.eyebrow}</Eyebrow>
        <h2 id="reviews-title" className="font-display text-4xl leading-tight font-semibold text-ink sm:text-5xl">
          {t.reviews.title}
        </h2>
        <p className="mt-4 inline-flex flex-wrap items-center justify-center gap-2 text-ink-soft">
          <span className="flex text-amber" aria-hidden>
            {Array.from({ length: 5 }, (_, k) => (
              <Star key={k} className={cx("size-5", k < (live?.stars ?? 5) ? "fill-current" : "opacity-30")} />
            ))}
          </span>
          <span className="font-semibold">
            {live && live.rating && live.count ? fill(t.reviews.ratingLive, { liveRating: live.rating, liveCount: live.count }) : t.reviews.rating}
          </span>
        </p>

        <div
          className="relative mt-10"
          role="region"
          aria-roledescription="carousel"
          aria-label={ui.label}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current == null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
            touch.current = null;
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(i + 1);
            if (e.key === "ArrowLeft") go(i - 1);
          }}
        >
          <div className="overflow-hidden rounded-3xl">
            <ul
              className={cx("flex", !reduceMotion && "transition-transform duration-500 ease-out")}
              style={{ transform: `translateX(-${i * 100}%)` }}
              aria-live={userMoved ? "polite" : "off"}
            >
              {items.map((r, k) => (
                <li
                  key={`${k}-${r.name}`}
                  className="w-full shrink-0 px-2 pt-1 pb-3"
                  aria-roledescription="slide"
                  aria-label={`${k + 1} / ${n}`}
                  aria-hidden={k !== i}
                  {...(k !== i ? { inert: true } : {})}
                >
                  <figure className="relative rounded-3xl bg-white px-6 py-10 shadow-[6px_6px_0_var(--color-ink)] ring-2 ring-ink sm:px-14 sm:py-14">
                    <Quote aria-hidden className="absolute top-6 left-6 size-10 text-amber" />
                    <blockquote lang={r.lang !== lang ? r.lang : undefined}>
                      <p className="font-display text-2xl leading-snug text-ink sm:text-3xl">“{r.text}”</p>
                    </blockquote>
                    {r.stars ? (
                      <p className="mt-5 flex justify-center text-amber" role="img" aria-label={`${r.stars} / 5`}>
                        {Array.from({ length: 5 }, (_, s) => (
                          <Star key={s} aria-hidden className={cx("size-4", s < (r.stars ?? 0) ? "fill-current" : "opacity-30")} />
                        ))}
                      </p>
                    ) : null}
                    <figcaption className="mt-6 font-hand text-2xl font-bold text-terra">
                      {r.authorUrl ? (
                        <a href={r.authorUrl} target="_blank" rel="noopener nofollow" className="underline decoration-2 underline-offset-4 hover:text-ink">
                          {r.name}
                        </a>
                      ) : (
                        r.name
                      )}
                      {r.when && <span className="mt-1 block font-sans text-sm font-medium text-ink-soft">{r.when}, Google</span>}
                      {r.label && <span className="mt-1 block font-sans text-sm font-medium text-ink-soft">{t.reviews[r.label]}</span>}
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <button type="button" onClick={() => go(i - 1)} aria-label={ui.prev} className="grid size-12 place-items-center rounded-full border-2 border-ink text-ink hover:bg-ink hover:text-cream">
              <ChevronLeft aria-hidden className="size-6" />
            </button>
            <div className="flex flex-wrap items-center justify-center gap-1">
              {items.map((r, k) => (
                <button
                  key={`${k}-${r.name}`}
                  type="button"
                  onClick={() => go(k)}
                  aria-label={fill(ui.pick, { name: r.name })}
                  aria-current={k === i}
                  className="grid size-8 place-items-center"
                >
                  <span className={cx("block h-2.5 rounded-full transition-all", k === i ? "w-7 bg-terra" : "w-2.5 bg-ink/25")} />
                </button>
              ))}
            </div>
            <button type="button" onClick={() => go(i + 1)} aria-label={ui.next} className="grid size-12 place-items-center rounded-full border-2 border-ink text-ink hover:bg-ink hover:text-cream">
              <ChevronRight aria-hidden className="size-6" />
            </button>
          </div>
        </div>

        <a
          href={live?.url || reviews.url}
          target="_blank"
          rel="noopener"
          className="coaster mt-10 inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-6 font-bold text-cream hover:bg-canopy"
        >
          <Star aria-hidden className="size-4" />
          {t.reviews.more}
          <ExternalLink aria-hidden className="size-4" />
        </a>
        <p className="mx-auto mt-5 max-w-2xl text-sm text-ink-soft">{live ? t.reviews.noteLive : t.reviews.note}</p>
      </div>
    </section>
  );
}
