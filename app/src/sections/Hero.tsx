// Hero: the real photos of the kiosk (evening, and daytime for the afternoon
// look), a light toggle (afternoon or evening), soft floating lights, the live open/closed pill and two buttons.
import { useEffect, useState } from "react";
import { ArrowDown, MapPin, Sun, Moon, X } from "lucide-react";
import { useApp } from "../context";
import { cx, openState, romeNow, scrollToId, useNow, useStored } from "../lib";
import { Coaster, Picture } from "../ui";

const LIGHTS = [
  { l: 8, s: 10, d: 0, t: 14 },
  { l: 18, s: 6, d: 3, t: 11 },
  { l: 30, s: 14, d: 6, t: 17 },
  { l: 44, s: 8, d: 1.5, t: 13 },
  { l: 57, s: 12, d: 8, t: 16 },
  { l: 66, s: 6, d: 4, t: 12 },
  { l: 77, s: 10, d: 2, t: 15 },
  { l: 88, s: 7, d: 7, t: 13 },
  { l: 94, s: 12, d: 5, t: 18 },
];

export function StatusPill({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const { t, lang, hours, facts } = useApp();
  const now = useNow();
  const state = now ? openState(hours.week, t.status, t.days, lang, romeNow(now, facts.timeZone)) : null;
  return (
    <p
      className={cx(
        "inline-flex min-h-10 items-center gap-2.5 rounded-full px-4 py-2 text-sm font-semibold",
        tone === "dark" ? "bg-canopy/70 text-cream ring-1 ring-cream/20 backdrop-blur" : "bg-cream-2 text-ink ring-1 ring-ink/10"
      )}
    >
      <span
        aria-hidden
        className={cx("size-2.5 rounded-full", state ? (state.open ? "pulse-dot bg-[#4ade80]" : "bg-terra") : "bg-amber")}
      />
      <span>{state ? state.text : hours.short}</span>
    </p>
  );
}

function Notice() {
  const { notice, t, reduceMotion } = useApp();
  const [closed, setClosed] = useStored<string>("noticeClosed", "");
  if (!notice || closed === notice.text) return null;
  return (
    <div className="relative z-20 bg-amber text-canopy">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-12 py-2.5 text-center text-sm font-semibold sm:text-[0.95rem]">
        <p>
          {notice.text}{" "}
          <a
            href={`#${notice.target}`}
            onClick={(e) => {
              e.preventDefault();
              scrollToId(notice.target, reduceMotion);
            }}
            className="font-bold underline decoration-2 underline-offset-4"
          >
            {notice.link}
          </a>
        </p>
        <button
          type="button"
          onClick={() => setClosed(notice.text)}
          aria-label={t.ui.notice.close}
          className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full hover:bg-canopy/10"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
    </div>
  );
}

export function Hero() {
  const { t, photos, urls, facts, reduceMotion } = useApp();
  const h = t.ui.hero;
  // Evening by default (it is an evening photo); afternoon look in the day.
  const [mood, setMood] = useState<"day" | "night">("night");
  useEffect(() => {
    const { min } = romeNow(new Date(), facts.timeZone);
    if (min >= 8 * 60 && min < 17 * 60) setMood("day");
  }, [facts.timeZone]);

  return (
    <>
      <Notice />
      <section
        aria-labelledby="hero-title"
        className="relative isolate flex flex-col overflow-hidden bg-canopy text-cream lg:min-h-[calc(100svh-5.5rem)] lg:flex-row lg:items-center"
      >
        {/* The photos, always whole at their own 4:3 shape: across the top on phones
            and tablets, on the right half beside the text on computers. */}
        <div className="absolute inset-x-0 top-0 -z-10 aspect-[4/3] lg:inset-x-auto lg:right-0 lg:top-1/2 lg:w-[56%] lg:-translate-y-1/2">
          <Picture photo={photos.hero} priority sizes="100vw" className="absolute inset-0 size-full object-cover" />
          {/* The daytime photo fades in over the evening one in the afternoon look */}
          {photos.heroDay && (
            <div aria-hidden={mood !== "day"} className={cx("absolute inset-0 transition-opacity duration-700", mood === "day" ? "opacity-100" : "opacity-0")}>
              <Picture photo={photos.heroDay} sizes="100vw" className="size-full object-cover" />
            </div>
          )}
          {/* The light: a warm afternoon wash, or the darker evening with the lights */}
          <div
            aria-hidden
            className={cx(
              "absolute inset-0 transition-opacity duration-700",
              "bg-[linear-gradient(180deg,rgba(242,169,59,0.12)_0%,rgba(22,24,22,0.1)_50%,rgba(22,24,22,0.6)_100%)]",
              mood === "day" ? "opacity-100" : "opacity-0"
            )}
          />
          <div
            aria-hidden
            className={cx(
              "absolute inset-0 transition-opacity duration-700",
              "bg-[linear-gradient(180deg,rgba(22,24,22,0.1)_0%,rgba(22,24,22,0.15)_50%,rgba(22,24,22,0.6)_100%)]",
              mood === "night" ? "opacity-100" : "opacity-0"
            )}
          />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/4 bg-[linear-gradient(180deg,transparent,var(--color-canopy))] lg:hidden" />
          <div aria-hidden className="absolute inset-y-0 left-0 hidden w-1/4 bg-[linear-gradient(90deg,var(--color-canopy),transparent)] lg:block" />
        </div>
        {!reduceMotion && mood === "night" && (
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            {LIGHTS.map((b, i) => (
              <span
                key={i}
                className="bokeh bottom-[-20px]"
                style={{ left: `${b.l}%`, width: b.s, height: b.s, animationDelay: `${b.d}s`, animationDuration: `${b.t}s` }}
              />
            ))}
          </div>
        )}

        <div className="mx-auto w-full max-w-7xl px-4 pb-14 pt-[calc(75vw-1.5rem)] sm:px-6 sm:pb-20 lg:py-24">
          <div className="max-w-3xl lg:max-w-[46%]">
            <p className="mb-4 inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-amber-hi uppercase sm:text-sm">
              <MapPin aria-hidden className="size-4" />
              {h.eyebrow}
            </p>
            <h1 id="hero-title" className="font-display text-[2.6rem] leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl">
              <span className="block font-hand text-[0.62em] font-bold text-amber-hi">{h.h1a}</span>
              {h.h1b}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-cream/90 sm:text-xl">{h.lead}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Coaster magnetic onClick={() => scrollToId(t.ids.menu, reduceMotion)}>
                {h.primary}
                <ArrowDown aria-hidden className="size-4" />
              </Coaster>
              <Coaster magnetic variant="outline" href={urls.directions}>
                <MapPin aria-hidden className="size-4" />
                {h.secondary}
              </Coaster>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <StatusPill />
              <div role="group" aria-label={h.moodLabel} className="inline-flex rounded-full bg-canopy/70 p-1 ring-1 ring-cream/20 backdrop-blur">
                {(["day", "night"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mood === m}
                    onClick={() => setMood(m)}
                    className={cx(
                      "inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors",
                      mood === m ? "bg-cream text-canopy" : "text-cream/80 hover:text-cream"
                    )}
                  >
                    {m === "day" ? <Sun aria-hidden className="size-4" /> : <Moon aria-hidden className="size-4" />}
                    {m === "day" ? h.day : h.night}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
