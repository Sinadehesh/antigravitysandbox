// Studying and working outdoors: real facts (Wi-Fi, sockets, shade, near
// the Politecnico) and a live card with today's hours.
import { Wifi, Trees, Coffee, BookOpen, Laptop, MapPin } from "lucide-react";
import { useApp } from "../context";
import { clock, fill, openState, romeNow, useNow } from "../lib";
import { Coaster, Eyebrow } from "../ui";

const ICONS = [Wifi, Trees, Coffee, BookOpen];

function TodayCard() {
  const { t, lang, hours, urls, facts } = useApp();
  const st = t.study;
  const now = useNow();
  const rome = now ? romeNow(now, facts.timeZone) : null;
  const state = rome ? openState(hours.week, t.status, t.days, lang, rome) : null;
  const today = rome ? hours.week[rome.day] || [] : [];
  let line = hours.sentence;
  if (state?.open && state.left != null) {
    const h = Math.floor(state.left / 60);
    const m = state.left % 60;
    line = fill(st.liveOpen, { time: `${h ? `${h} ${st.hourShort} ` : ""}${m} min` });
  } else if (state) {
    line = fill(st.liveClosed, { status: state.text });
  }
  return (
    <div className="rounded-3xl bg-cream p-6 text-ink shadow-2xl sm:p-8">
      <p className="flex items-center gap-2 text-lg font-bold">
        <Laptop aria-hidden className="size-5 text-terra" />
        {st.today}
      </p>
      {rome && (
        <div className="mt-6" aria-hidden>
          <div className="relative h-4 rounded-full bg-ink/10">
            {today.map(([o, c]) => (
              <span key={o} className="absolute inset-y-0 rounded-full bg-leaf" style={{ left: `${(o / 1440) * 100}%`, width: `${((Math.min(c, 1440) - o) / 1440) * 100}%` }} />
            ))}
            <span className="absolute -top-1.5 -bottom-1.5 w-1 -translate-x-1/2 rounded-full bg-terra" style={{ left: `${(rome.min / 1440) * 100}%` }}>
              <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-bold text-terra">{st.now}</span>
            </span>
          </div>
          <div className="mt-2 flex justify-between text-xs text-ink-soft">
            {[0, 6, 12, 18, 24].map((h) => (
              <span key={h} className={h === 6 || h === 18 ? "tick-mid" : undefined}>{h === 24 && lang !== "en" ? "24:00" : clock(h * 60, lang)}</span>
            ))}
          </div>
        </div>
      )}
      <p className="mt-6 text-lg font-semibold" aria-live="polite">
        {line}
      </p>
      <Coaster variant="terra" href={urls.directions} className="mt-6 w-full">
        <MapPin aria-hidden className="size-4" />
        {t.hero.primary}
      </Coaster>
    </div>
  );
}

export function Study() {
  const { t } = useApp();
  const st = t.study;
  return (
    <section id={t.ids.study} aria-labelledby="study-title" className="bg-leaf py-20 text-cream sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-20">
        <div>
          <Eyebrow tone="amber">{st.eyebrow}</Eyebrow>
          <h2 id="study-title" className="font-display text-4xl leading-tight font-semibold sm:text-5xl">
            {t.ui.studyTitle}
          </h2>
          <p className="mt-3 font-hand text-3xl font-bold text-amber-hi">{st.title}</p>
          <p className="soft-on-dark mt-5 text-lg leading-relaxed text-cream/85">{st.text}</p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {st.points.map((p, i) => {
              const Icon = ICONS[i] ?? Laptop;
              return (
                <li key={p} className="flex gap-3 rounded-2xl bg-canopy/30 p-4 ring-1 ring-cream/10">
                  <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-amber-hi" />
                  <span className="text-[0.98rem] leading-relaxed">{p}</span>
                </li>
              );
            })}
          </ul>
        </div>
        <TodayCard />
      </div>
    </section>
  );
}
