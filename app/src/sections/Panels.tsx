// The three panels: Info (hours, address, quick answers), Plan a visit
// (walk in, or a group message) and Accessibility settings.
import { useState } from "react";
import { Copy, Check, MapPin, Phone, Navigation, Footprints, Users } from "lucide-react";
import { useApp, type TextSize } from "../context";
import { cx } from "../lib";
import { Coaster, Overlay } from "../ui";
import { StatusPill } from "./Hero";
import { HoursTable } from "./Visit";
import { FaqList } from "./Faq";
import { GroupForm } from "./Groups";

// Quick answers in the Info panel: hours, outdoor tables, cards, parking, Wi-Fi.
const QUICK = [1, 2, 3, 4, 7];

export function InfoModal() {
  const { t, facts, urls, special, overlay, close } = useApp();
  const i = t.ui.info;
  const [copied, setCopied] = useState(false);
  const address = `${facts.name}, ${facts.street}, ${facts.postalCode} ${facts.city}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the address is on screen to copy by hand */
    }
  };
  return (
    <Overlay open={overlay === "info"} onClose={close} title={i.title} wide closeLabel={i.close}>
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <h3 className="text-lg font-bold">{t.visit.hoursTitle}</h3>
          <div className="mt-3">
            <StatusPill tone="light" />
          </div>
          <div className="mt-3">
            <HoursTable tone="light" />
          </div>
          {special.length > 0 && (
            <>
              <h3 className="mt-6 text-lg font-bold">{i.special}</h3>
              <ul className="mt-2 space-y-1 text-ink-soft">
                {special.map((s) => (
                  <li key={s.date}>
                    <span className="font-semibold text-ink">{s.date}</span>: {s.text}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div>
          <h3 className="text-lg font-bold">{t.visit.addressTitle}</h3>
          <p className="mt-3 flex items-start gap-2 text-lg">
            <MapPin aria-hidden className="mt-1 size-5 shrink-0 text-terra" />
            <span>
              {facts.street}, {facts.postalCode} {facts.city}
              <span className="block text-base text-ink-soft">{t.visit.area}</span>
            </span>
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={copy} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink/15 bg-white px-4 font-semibold hover:border-ink/50">
              {copied ? <Check aria-hidden className="size-4 text-[#1f8a4c]" /> : <Copy aria-hidden className="size-4" />}
              <span aria-live="polite">{copied ? i.copied : i.copy}</span>
            </button>
            <a href={urls.directions} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-terra px-4 font-semibold text-white hover:bg-terra-dark">
              <Navigation aria-hidden className="size-4" />
              Google Maps
            </a>
            <a href={urls.apple} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink/15 bg-white px-4 font-semibold hover:border-ink/50">
              Apple Maps
            </a>
          </div>
          <p className="mt-4 text-ink-soft">{t.visit.parking}</p>
          <a href={`tel:${facts.phoneHref}`} className="mt-4 inline-flex min-h-11 items-center gap-2 font-bold underline decoration-terra decoration-2 underline-offset-4">
            <Phone aria-hidden className="size-4" />
            {facts.phoneIntl}
          </a>
        </div>
      </div>
      <h3 className="mt-8 mb-3 text-lg font-bold">{i.faqTitle}</h3>
      <FaqList items={QUICK.map((k) => t.faq.items[k]).filter(Boolean)} />
    </Overlay>
  );
}

export function VisitDrawer() {
  const { t, lang, facts, urls, overlay, close } = useApp();
  const v = t.ui.visitUi;
  const [mode, setMode] = useState<"walk" | "group">("walk");
  return (
    <Overlay open={overlay === "visit"} onClose={close} title={v.title} kind="drawer" wide closeLabel={v.close}>
      <div role="group" aria-label={v.modesLabel} className="grid grid-cols-2 gap-2 rounded-2xl bg-cream-2 p-1.5">
        {(["walk", "group"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={cx("flex min-h-12 items-center justify-center gap-2 rounded-xl px-2 text-sm font-bold sm:text-base", mode === m ? "bg-ink text-cream" : "text-ink hover:bg-ink/5")}
          >
            {m === "walk" ? <Footprints aria-hidden className="size-4" /> : <Users aria-hidden className="size-4" />}
            {m === "walk" ? v.walk : v.group}
          </button>
        ))}
      </div>
      {mode === "walk" ? (
        <div className="mt-6">
          <h3 className="font-display text-2xl font-semibold">{v.walkTitle}</h3>
          <p className="mt-2 text-lg text-ink-soft">{v.walkText}</p>
          <div className="mt-4">
            <StatusPill tone="light" />
          </div>
          <p className="mt-4 text-ink">
            {facts.street}, {facts.postalCode} {facts.city}
            <span className="block text-ink-soft">{t.visit.parking}</span>
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Coaster variant="terra" href={urls.directions} className="w-full">
              <Navigation aria-hidden className="size-4" />
              {t.visit.directions}
            </Coaster>
            <Coaster variant="outline-dark" href={`tel:${facts.phoneHref}`} className="w-full">
              <Phone aria-hidden className="size-4" />
              {t.call} {lang === "en" ? facts.phoneIntl : facts.phoneDisplay}
            </Coaster>
          </div>
        </div>
      ) : (
        <div className="mt-6">
          <p className="mb-5 text-ink-soft">{t.groups.text}</p>
          <GroupForm idPrefix="v" />
        </div>
      )}
    </Overlay>
  );
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-14 w-full items-center justify-between gap-4 rounded-2xl bg-white px-5 text-left text-lg font-semibold ring-1 ring-ink/10"
    >
      {label}
      <span className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors", checked ? "bg-[#1f8a4c]" : "bg-ink/25")}>
        <span className={cx("absolute top-1 size-5 rounded-full bg-white shadow transition-all", checked ? "left-6" : "left-1")} />
      </span>
    </button>
  );
}

export function A11yPanel() {
  const { t, overlay, close, reduceMotion, highContrast, textSize, setTextSize, setA11y } = useApp();
  const a = t.ui.a11y;
  return (
    <Overlay open={overlay === "a11y"} onClose={close} title={a.title} closeLabel={a.close}>
      <fieldset>
        <legend className="mb-3 text-lg font-bold">{a.size}</legend>
        <div className="grid grid-cols-3 gap-2">
          {a.sizes.map((label: string, i: number) => (
            <button
              key={label}
              type="button"
              aria-pressed={textSize === i}
              onClick={() => setTextSize(i as TextSize)}
              className={cx(
                "flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-3 font-bold ring-2 transition-colors",
                textSize === i ? "bg-canopy text-amber-hi ring-canopy" : "bg-white text-ink ring-ink/20 hover:ring-ink/50"
              )}
            >
              <span aria-hidden className="font-display leading-none" style={{ fontSize: `${1.4 + i * 0.55}rem` }}>
                A
              </span>
              <span className="text-sm leading-tight">{label}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <div className="mt-5 space-y-3">
        <Switch label={a.contrast} checked={highContrast} onChange={(v) => setA11y("highContrast", v)} />
        <Switch label={a.motion} checked={reduceMotion} onChange={(v) => setA11y("reduceMotion", v)} />
      </div>
      <p className="mt-4 text-sm text-ink-soft">{a.saved}</p>
    </Overlay>
  );
}
