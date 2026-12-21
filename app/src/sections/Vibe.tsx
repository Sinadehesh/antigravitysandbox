// "The bar": who we are, the real facts as badges and a pile of real photos
// that turns by itself (pause button; still when reduced motion is on). (The small price board was removed: the full menu is the one place
// with prices, so nobody mistakes a sample for the whole list.)
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Trees, CircleParking, ShoppingBag, CreditCard, Wifi, Pause, Play } from "lucide-react";
import { useApp } from "../context";
import { cx, useChristmas } from "../lib";
import { Eyebrow, Picture } from "../ui";

const FACT_ICONS = [Trees, CircleParking, ShoppingBag, CreditCard, Wifi];
const TILTS = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2", "-rotate-1"];
// The first file is on top when the page opens. From 1 December to
// 6 January the Christmas pile shows; the rest of the year the everyday one.
const STACK_CHRISTMAS = ["natale.jpg", "natale-2.jpg", "natale-3.jpg", "natale-4.jpg"];
const STACK_EVERYDAY = ["vetrina-sera.jpg", "bottiglie.jpg", "drink-tavolino.jpg", "cocktail.jpg", "toast.jpg"];
const EVERY_MS = 2500;
const FLY_MS = 320;

/** The photos as a pile of Polaroids that turns by itself; tap or swipe for the next one. */
function PhotoStack() {
  const { t, photos, facts, reduceMotion, christmas: builtInChristmas } = useApp();
  const christmas = useChristmas(builtInChristmas, facts.timeZone);
  const ui = t.ui.stack;
  const files = christmas ? STACK_CHRISTMAS : STACK_EVERYDAY;
  const list = files.map((f) => photos.all.find((p) => p.file === f)).filter((p) => p !== undefined);
  const n = list.length;
  // order: bottom of the pile first, top last.
  const [order, setOrder] = useState(() => list.map((_, i) => i).reverse());
  const [stopped, setStopped] = useState(false);
  const [hover, setHover] = useState(false);
  const [tick, setTick] = useState(0);
  const [drag, setDrag] = useState(0); // how far the top photo follows the finger, in px
  const [fly, setFly] = useState<null | "left" | "right">(null);
  const touch = useRef<{ x: number; y: number; side: boolean | null } | null>(null);
  const flying = useRef(false);
  useEffect(() => setOrder(list.map((_, i) => i).reverse()), [christmas]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => setOrder((o) => [o[o.length - 1], ...o.slice(0, -1)]);
  const prev = () => setOrder((o) => [...o.slice(1), o[0]]);
  /** Throws the top photo off to one side, then turns the pile. */
  const turn = (dir: "left" | "right") => {
    if (flying.current) return;
    if (reduceMotion) {
      if (dir === "left") next();
      else prev();
      setDrag(0);
      return;
    }
    flying.current = true;
    setFly(dir);
    window.setTimeout(() => {
      flying.current = false;
      if (dir === "left") next();
      else prev();
      setFly(null);
      setDrag(0);
    }, FLY_MS);
  };
  useEffect(() => {
    if (n < 2 || stopped || hover || reduceMotion) return;
    const id = window.setInterval(() => {
      if (!document.hidden) turn("left");
    }, EVERY_MS);
    return () => window.clearInterval(id);
  }, [n, stopped, hover, reduceMotion, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!n) return null;
  const front = order[n - 1] ?? 0;
  const spotFor = (pos: number) =>
    pos === n - 1 ? "-rotate-1" : pos === n - 2 ? "rotate-5 translate-x-6 translate-y-1" : "-rotate-6 -translate-x-6 translate-y-4";
  const frontStyle = (): CSSProperties => {
    if (fly) {
      const s = fly === "left" ? -1 : 1;
      return { transform: `translateX(${s * 130}%) rotate(${s * 16}deg)`, opacity: 0, transition: `transform ${FLY_MS}ms ease-in, opacity ${FLY_MS}ms ease-in` };
    }
    if (drag) return { transform: `translateX(${drag}px) rotate(${drag / 18}deg)`, transition: "none" };
    return {};
  };
  return (
    <figure onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={ui.label}
        className="relative mx-auto aspect-[4/5] w-[78%] max-w-sm touch-pan-y"
        onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, side: null })}
        onTouchMove={(e) => {
          const start = touch.current;
          if (!start || fly) return;
          const dx = e.touches[0].clientX - start.x;
          const dy = e.touches[0].clientY - start.y;
          if (start.side === null && Math.abs(dx) + Math.abs(dy) > 8) start.side = Math.abs(dx) > Math.abs(dy);
          if (start.side) setDrag(dx);
        }}
        onTouchEnd={(e) => {
          const start = touch.current;
          touch.current = null;
          if (!start || !start.side) return; // a tap or a page scroll
          if (e.cancelable) e.preventDefault(); // no extra "tap" after the swipe
          const dx = e.changedTouches[0].clientX - start.x;
          if (Math.abs(dx) < 50) {
            setDrag(0); // not far enough: the photo springs back
            return;
          }
          turn(dx < 0 ? "left" : "right");
          setTick((x) => x + 1);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") turn("left");
          if (e.key === "ArrowLeft") turn("right");
        }}
      >
        {order.map((idx, pos) => {
          const p = list[idx];
          if (!p) return null;
          const isFront = idx === front;
          return (
            <button
              key={p.file}
              type="button"
              onClick={() => {
                if (isFront) turn("left");
                else setOrder((o) => [...o.filter((x) => x !== idx), idx]);
                setTick((x) => x + 1); // a full wait before the next automatic turn
              }}
              aria-label={isFront ? `${p.note}. ${ui.next}` : p.note}
              aria-current={isFront}
              tabIndex={isFront ? 0 : -1}
              className={cx("polaroid absolute inset-0 rounded-sm bg-white p-3 pb-12 shadow-2xl", !reduceMotion && "transition-transform duration-500", spotFor(pos))}
              style={{ zIndex: pos + 1, ...(isFront ? frontStyle() : {}) }}
            >
              <Picture photo={p} sizes="(max-width: 640px) 75vw, 380px" className="size-full object-cover" />
            </button>
          );
        })}
      </div>
      <figcaption className="mt-6 flex items-center justify-center gap-3 text-center font-hand text-2xl text-ink">
        <span aria-live={stopped ? "polite" : "off"}>{list[front]?.note}</span>
        {n > 1 && !reduceMotion && (
          <button
            type="button"
            onClick={() => setStopped((x) => !x)}
            aria-label={stopped ? ui.play : ui.pause}
            className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink/30 font-sans text-ink hover:border-ink"
          >
            {stopped ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
          </button>
        )}
      </figcaption>
    </figure>
  );
}

export function Vibe() {
  const { t } = useApp();
  return (
    <section id={t.ids.about} aria-labelledby="vibe-title" className="on-cream bg-cream py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-14 px-4 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-20">
        <div>
          <Eyebrow>{t.ui.vibe.eyebrow}</Eyebrow>
          <h2 id="vibe-title" className="font-display text-4xl leading-tight font-semibold text-ink sm:text-5xl">
            {t.ui.vibe.title}
          </h2>
          <div className="mt-6 space-y-4 text-lg leading-relaxed text-ink-soft">
            <p>{t.about.p1}</p>
            <p className="font-semibold text-ink">{t.about.host}</p>
            <p>{t.about.p3}</p>
          </div>
          <ul className="mt-8 flex flex-wrap gap-3" aria-label={t.facts.length ? t.ui.nav.vibe : undefined}>
            {t.facts.map((f, i) => {
              const Icon = FACT_ICONS[i] ?? Trees;
              return (
                <li
                  key={f}
                  className={cx(
                    "inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink/80 bg-white px-4 py-2 text-[0.95rem] font-semibold text-ink shadow-[3px_3px_0_var(--color-ink)] transition-transform duration-300 hover:rotate-0 hover:-translate-y-0.5",
                    TILTS[i]
                  )}
                >
                  <Icon aria-hidden className="size-4 text-terra" />
                  {f}
                </li>
              );
            })}
          </ul>
        </div>
        <PhotoStack />
      </div>
    </section>
  );
}
