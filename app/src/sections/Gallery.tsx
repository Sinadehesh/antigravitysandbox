// Photos: real photos of the bar as Polaroids, a filter by kind and a
// lightbox with arrows, swipe and keyboard.
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useApp } from "../context";
import { cx, fill, useChristmas, useEscape, useScrollLock } from "../lib";
import { Eyebrow, Picture, useFocusTrap } from "../ui";
import type { Photo } from "../types";

const TILT = [-3, 2, -1.5, 3, -2, 1.5, -2.5, 2.5];
type Tag = Photo["tag"] | "all";

function Lightbox({ list, index, setIndex, onClose }: { list: Photo[]; index: number; setIndex: (i: number) => void; onClose: () => void }) {
  const { t } = useApp();
  const ui = t.ui.photosUi;
  useScrollLock(true);
  useEscape(true, onClose);
  const trap = useFocusTrap(true);
  const touch = useRef<number | null>(null);
  const n = list.length;
  const go = (d: number) => setIndex((index + d + n) % n);
  const p = list[index];
  return (
    <div
      ref={trap}
      role="dialog"
      aria-modal="true"
      aria-label={p.alt}
      className="anim-fade fixed inset-0 z-[75] flex flex-col bg-black/92 text-cream"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      <div className="flex items-center justify-between px-4 py-3">
        <p className="text-sm font-semibold text-cream/80" aria-live="polite">
          {fill(ui.count, { i: index + 1, n })}
        </p>
        <button type="button" data-autofocus onClick={onClose} aria-label={ui.close} className="grid size-12 place-items-center rounded-full hover:bg-white/10">
          <X aria-hidden className="size-7" />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
        <Picture key={p.file} photo={p} sizes="100vw" className="anim-fade max-h-[78vh] w-auto max-w-full rounded-lg object-contain" />
        {n > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label={ui.prev} className="absolute left-2 grid size-12 place-items-center rounded-full bg-black/50 hover:bg-black/80 sm:left-4">
              <ChevronLeft aria-hidden className="size-7" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label={ui.next} className="absolute right-2 grid size-12 place-items-center rounded-full bg-black/50 hover:bg-black/80 sm:right-4">
              <ChevronRight aria-hidden className="size-7" />
            </button>
          </>
        )}
      </div>
      <p className="px-4 pt-3 pb-6 text-center font-hand text-2xl">{p.note}</p>
    </div>
  );
}

export function Gallery() {
  const { t, photos, christmas: builtInChristmas } = useApp();
  const christmas = useChristmas(builtInChristmas);
  const ui = t.ui.photosUi;
  const all = photos.all.filter((p) => p.gallery !== false && (!p.season || christmas));
  const [tag, setTag] = useState<Tag>("all");
  const [open, setOpen] = useState<number | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const closeBox = () => {
    setOpen(null);
    window.setTimeout(() => opener.current?.focus(), 0);
  };
  if (all.length < 2) return null;
  const tags = (Object.keys(ui.filters) as Tag[]).filter((k) => k === "all" || all.some((p) => p.tag === k));
  const list = tag === "all" ? all : all.filter((p) => p.tag === tag);

  return (
    <section id={t.ids.photos} aria-labelledby="photos-title" className="on-cream bg-cream py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <Eyebrow>{ui.eyebrow}</Eyebrow>
            <h2 id="photos-title" className="font-display text-4xl leading-tight font-semibold text-ink sm:text-5xl">
              {t.gallery.title}
            </h2>
          </div>
          <div role="group" aria-label={ui.eyebrow} className="flex flex-wrap gap-2">
            {tags.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={tag === k}
                onClick={() => setTag(k)}
                className={cx(
                  "min-h-11 rounded-full border-2 px-4 text-sm font-bold transition-colors",
                  tag === k ? "border-ink bg-ink text-cream" : "border-ink/20 text-ink hover:border-ink"
                )}
              >
                {ui.filters[k]}
              </button>
            ))}
          </div>
        </div>
        <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-8 lg:grid-cols-4">
          {list.map((p, k) => (
            <li key={p.file} className="polaroid bg-white p-2.5 pb-3 shadow-xl sm:p-3" style={{ rotate: `${TILT[k % TILT.length]}deg` }}>
              <button type="button" onClick={(e) => {
                  opener.current = e.currentTarget;
                  setOpen(k);
                }} aria-label={fill(ui.open, { alt: p.alt })} className="block w-full text-left">
                <span className="block aspect-square overflow-hidden bg-cream-2">
                  <Picture photo={p} sizes="(max-width: 1024px) 46vw, 300px" className="size-full object-cover" />
                </span>
                <span className="mt-2 block px-1 font-hand text-xl leading-tight text-ink sm:text-2xl">{p.note}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open !== null && list[open] && <Lightbox list={list} index={open} setIndex={setOpen} onClose={closeBox} />}
    </section>
  );
}
