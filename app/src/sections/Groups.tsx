// Groups: three real spaces in a carousel (no made-up capacities) and a
// message builder that opens WhatsApp with the text ready. The visitor
// sends it themselves; nothing goes through this site.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, MessageCircle, Phone, Minus, Plus } from "lucide-react";
import { useApp } from "../context";
import { cx, fill } from "../lib";
import { Eyebrow, Picture } from "../ui";

const SLIDE_PHOTOS = ["te-tavolino.jpg", "dehors-sera.jpg", "aperitivo.jpg"];
const MIN = 6;
const MAX = 41; // 41 means "more than 40"

function todayIso() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
}

function Spaces() {
  const { t, photos, reduceMotion } = useApp();
  const ui = t.ui.groupsUi;
  const slides = ui.slides
    .map((s, k) => ({ ...s, photo: photos.all.find((p) => p.file === SLIDE_PHOTOS[k]) ?? (k === 1 ? photos.hero : undefined) }))
    .filter((s) => s.photo);
  const [i, setI] = useState(0);
  const [moved, setMoved] = useState(false);
  const touch = useRef<number | null>(null);
  const n = slides.length;
  if (!n) return null;
  const go = (to: number) => {
    setMoved(true);
    setI(((to % n) + n) % n);
  };
  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ui.carousel}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(i + 1);
        if (e.key === "ArrowLeft") go(i - 1);
      }}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
        touch.current = null;
      }}
    >
      <div className="relative overflow-hidden rounded-3xl bg-canopy shadow-2xl">
        <ul className={cx("flex", !reduceMotion && "transition-transform duration-500 ease-out")} style={{ transform: `translateX(-${i * 100}%)` }}>
          {slides.map((s, k) => (
            <li key={s.title} className="relative w-full shrink-0" aria-roledescription="slide" aria-label={fill(ui.slideOf, { i: k + 1, n })} aria-hidden={k !== i} {...(k !== i ? { inert: true } : {})}>
              <div className="aspect-[4/3]">
                <Picture photo={s.photo!} sizes="(max-width: 1024px) 92vw, 560px" className="size-full object-cover" />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-canopy/95 via-canopy/60 to-transparent p-6 pt-16 text-cream">
                <h3 className="font-display text-2xl font-semibold">{s.title}</h3>
                <p className="mt-1 text-cream/85">{s.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="min-w-0 text-sm font-semibold text-ink-soft" aria-live={moved ? "polite" : "off"}>
          {fill(ui.slideOf, { i: i + 1, n })}: {slides[i].title}
        </p>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {slides.map((s, k) => (
            <button key={s.title} type="button" onClick={() => go(k)} aria-label={`${fill(ui.slideOf, { i: k + 1, n })}: ${s.title}`} aria-current={k === i} className="grid size-8 place-items-center">
              <span className={cx("block h-2.5 rounded-full transition-all", k === i ? "w-6 bg-terra" : "w-2.5 bg-ink/25")} />
            </button>
          ))}
          <button type="button" onClick={() => go(i - 1)} aria-label={ui.prev} className="grid size-11 place-items-center rounded-full border-2 border-ink text-ink hover:bg-ink hover:text-cream">
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <button type="button" onClick={() => go(i + 1)} aria-label={ui.next} className="grid size-11 place-items-center rounded-full border-2 border-ink text-ink hover:bg-ink hover:text-cream">
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** The message builder; also used inside the "Plan a visit" drawer. */
export function GroupForm({ idPrefix = "g" }: { idPrefix?: string }) {
  const { t, lang, facts } = useApp();
  const g = t.groups;
  const ui = t.ui.groupsUi;
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [people, setPeople] = useState(10);
  const [occasion, setOccasion] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<{ name?: string; date?: string }>({});
  const [sentUrl, setSentUrl] = useState("");
  const [min, setMin] = useState("");
  useEffect(() => setMin(todayIso()), []);

  const peopleText = people >= MAX ? ui.peopleMax : fill(ui.peopleValue, { n: people });
  const when = date
    ? fill(g.msgDate, {
        date: new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "it-IT", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${date}T12:00:00`)),
      })
    : "";
  const lines = [fill(g.msg, { name: name.trim() || "…", people: peopleText.toLowerCase(), date: when || "…" })];
  if (occasion) lines.push(fill(ui.occasionMsg, { occasion: occasion.toLowerCase() }));
  if (notes.trim()) lines.push(fill(g.msgNotes, { notes: notes.trim() }));
  const text = lines.join("\n");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: { name?: string; date?: string } = {};
    if (!name.trim()) errs.name = ui.errName;
    if (!date || (min && date < min)) errs.date = ui.errDate;
    setErrors(errs);
    if (errs.name || errs.date) {
      document.getElementById(`${idPrefix}-${errs.name ? "name" : "date"}`)?.focus();
      return;
    }
    const url = `https://wa.me/${facts.whatsapp}?text=${encodeURIComponent(text)}`;
    setSentUrl(url);
    const win = window.open(url, "_blank", "noopener");
    if (!win) window.location.href = url;
  };

  const field = "min-h-12 w-full rounded-xl border-2 border-ink/15 bg-white px-4 text-base text-ink focus:border-terra focus:outline-none";
  return (
    <form noValidate onSubmit={submit} className="space-y-5">
      <div>
        <label htmlFor={`${idPrefix}-name`} className="mb-1.5 block font-bold">
          {g.name}
        </label>
        <input
          id={`${idPrefix}-name`}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (errors.name) setErrors((x) => ({ ...x, name: undefined }));
          }}
          autoComplete="given-name"
          maxLength={60}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? `${idPrefix}-name-err` : undefined}
          className={field}
        />
        {errors.name && (
          <p id={`${idPrefix}-name-err`} className="mt-1.5 text-sm font-semibold text-terra-dark">
            {errors.name}
          </p>
        )}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-date`} className="mb-1.5 block font-bold">
            {g.date}
          </label>
          <input
            id={`${idPrefix}-date`}
            type="date"
            value={date}
            min={min || undefined}
            onChange={(e) => {
              setDate(e.target.value);
              if (errors.date) setErrors((x) => ({ ...x, date: undefined }));
            }}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? `${idPrefix}-date-err` : undefined}
            className={field}
          />
          {errors.date && (
            <p id={`${idPrefix}-date-err`} className="mt-1.5 text-sm font-semibold text-terra-dark">
              {errors.date}
            </p>
          )}
        </div>
        <div>
          <p id={`${idPrefix}-people`} className="mb-1.5 font-bold">
            {ui.people}
          </p>
          <div role="group" aria-labelledby={`${idPrefix}-people`} className="flex items-center gap-2">
            <button type="button" onClick={() => setPeople((p) => Math.max(MIN, p - 1))} disabled={people <= MIN} aria-label={ui.fewer} className="grid size-12 place-items-center rounded-xl border-2 border-ink/15 bg-white disabled:opacity-35">
              <Minus aria-hidden className="size-4" />
            </button>
            <output className="min-w-0 flex-1 text-center font-bold" aria-live="polite">
              {peopleText}
            </output>
            <button type="button" onClick={() => setPeople((p) => Math.min(MAX, p + 1))} disabled={people >= MAX} aria-label={ui.morePeople} className="grid size-12 place-items-center rounded-xl border-2 border-ink/15 bg-white disabled:opacity-35">
              <Plus aria-hidden className="size-4" />
            </button>
          </div>
        </div>
      </div>
      <fieldset>
        <legend className="mb-2 font-bold">{ui.occasion}</legend>
        <div className="flex flex-wrap gap-2">
          {ui.occasions.map((o) => (
            <button
              key={o}
              type="button"
              aria-pressed={occasion === o}
              onClick={() => setOccasion((x) => (x === o ? "" : o))}
              className={cx("min-h-11 rounded-full border-2 px-4 text-sm font-semibold", occasion === o ? "border-terra bg-terra text-white" : "border-ink/15 bg-white text-ink hover:border-ink/50")}
            >
              {o}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor={`${idPrefix}-notes`} className="mb-1.5 block font-bold">
          {g.notes}
        </label>
        <textarea id={`${idPrefix}-notes`} value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={400} placeholder={g.notesPh} className={cx(field, "py-3")} />
      </div>
      <div className="rounded-2xl bg-cream-2 p-4">
        <p className="text-sm font-bold text-ink-soft">{ui.summary}</p>
        <p className="mt-1 whitespace-pre-line text-ink">{text}</p>
      </div>
      <button type="submit" className="coaster flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#1f8a4c] text-lg font-bold text-white hover:bg-[#18733f]">
        <MessageCircle aria-hidden className="size-5" />
        {g.submit}
      </button>
      <p className="text-center text-sm text-ink-soft">{g.help}</p>
      {sentUrl && (
        <p className="text-center text-sm font-semibold" role="status">
          {ui.ready}{" "}
          <a href={sentUrl} target="_blank" rel="noopener" className="text-terra-dark underline">
            {ui.open}
          </a>
        </p>
      )}
    </form>
  );
}

export function Groups() {
  const { t, lang, facts } = useApp();
  const g = t.groups;
  return (
    <section id={t.ids.groups} aria-labelledby="groups-title" className="on-cream bg-cream-2 py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <div>
          <Eyebrow>{g.eyebrow}</Eyebrow>
          <h2 id="groups-title" className="font-display text-4xl leading-tight font-semibold text-ink sm:text-5xl">
            {g.title}
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-ink-soft">{g.text}</p>
          <div className="mt-8">
            <Spaces />
          </div>
          <p className="mt-6 flex items-center gap-2 text-ink">
            <Phone aria-hidden className="size-5 text-terra" />
            {g.orCall}{" "}
            <a href={`tel:${facts.phoneHref}`} className="font-bold underline decoration-terra decoration-2 underline-offset-4">
              {lang === "en" ? facts.phoneIntl : facts.phoneDisplay}
            </a>
          </p>
        </div>
        <div className="rounded-3xl bg-cream p-6 shadow-xl ring-1 ring-ink/10 sm:p-8 lg:self-start">
          <GroupForm />
        </div>
      </div>
    </section>
  );
}

