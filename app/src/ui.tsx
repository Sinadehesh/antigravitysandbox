// Building blocks used by several sections: photo, coaster button, dialog,
// drawer and toast.
import { useEffect, useRef, type ReactNode, type ButtonHTMLAttributes, type MouseEvent } from "react";
import { X } from "lucide-react";
import { useApp } from "./context";
import { cx, useEscape, useScrollLock } from "./lib";
import type { Photo } from "./types";

/** A photo with AVIF sizes and a JPEG fallback; lazy unless `priority`. */
export function Picture({
  photo,
  sizes,
  className,
  priority = false,
  alt,
}: {
  photo: Photo;
  sizes: string;
  className?: string;
  priority?: boolean;
  alt?: string;
}) {
  return (
    <picture>
      {photo.avif.length > 0 && (
        <source type="image/avif" srcSet={photo.avif.map((v) => `/foto/${v.file} ${v.w}w`).join(", ")} sizes={sizes} />
      )}
      <img
        src={`/foto/${photo.file}${photo.v ? `?v=${photo.v}` : ""}`}
        alt={alt ?? photo.alt}
        width={photo.w}
        height={photo.h}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        {...(priority ? { fetchPriority: "high" as const } : {})}
        className={className}
        style={photo.pos ? { objectPosition: photo.pos } : undefined}
      />
    </picture>
  );
}

/**
 * Tactile "coaster" button: pressed down 2px on click and, on desktop, pulled
 * a few pixels towards the pointer (off when motion is reduced).
 */
export function Coaster({
  variant = "amber",
  magnetic = false,
  className,
  children,
  href,
  ...rest
}: {
  variant?: "amber" | "terra" | "outline" | "outline-dark";
  magnetic?: boolean;
  href?: string;
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const { reduceMotion } = useApp();
  const ref = useRef<HTMLElement | null>(null);
  const styles = {
    amber: "bg-amber text-canopy hover:bg-amber-hi",
    terra: "bg-terra text-white hover:bg-terra-dark",
    outline: "border-2 border-cream/80 text-cream hover:bg-cream/10 shadow-none",
    "outline-dark": "border-2 border-ink text-ink hover:bg-ink/5 shadow-none",
  }[variant];
  const cls = cx(
    "coaster inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 text-[0.95rem] font-bold tracking-wide select-none",
    styles,
    className
  );
  const onMove = (e: MouseEvent) => {
    if (!magnetic || reduceMotion || !ref.current || window.matchMedia("(hover: none)").matches) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) * 0.18;
    const y = (e.clientY - (r.top + r.height / 2)) * 0.25;
    ref.current.style.transform = `translate(${x}px, ${y}px)`;
  };
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  if (href) {
    return (
      <a ref={(el) => {
          ref.current = el;
        }} href={href} className={cls} onMouseMove={onMove} onMouseLeave={onLeave} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noopener" : undefined}>
        {children}
      </a>
    );
  }
  return (
    <button ref={(el) => {
          ref.current = el;
        }} type="button" className={cls} onMouseMove={onMove} onMouseLeave={onLeave} {...rest}>
      {children}
    </button>
  );
}

/** Keeps Tab inside an open dialog and focuses its first control. */
export function useFocusTrap(active: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active || !ref.current) return;
    const root = ref.current;
    const focusables = () =>
      [...root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
        (el) => el.offsetParent !== null
      );
    (root.querySelector<HTMLElement>("[data-autofocus]") || focusables()[0])?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const list = focusables();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    root.addEventListener("keydown", onKey);
    return () => root.removeEventListener("keydown", onKey);
  }, [active]);
  return ref;
}

/** A centred dialog (modal) or a slide-over drawer from the right. */
export function Overlay({
  open,
  onClose,
  title,
  kind = "modal",
  tone = "cream",
  wide = false,
  children,
  closeLabel,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  kind?: "modal" | "drawer";
  tone?: "cream" | "dark";
  wide?: boolean;
  children: ReactNode;
  closeLabel: string;
}) {
  useScrollLock(open);
  useEscape(open, onClose);
  const trap = useFocusTrap(open);
  if (!open) return null;
  const panel =
    kind === "drawer"
      ? cx("anim-slide ml-auto flex h-full w-full flex-col overflow-y-auto shadow-2xl", wide ? "max-w-xl" : "max-w-md")
      : cx("anim-rise m-auto flex max-h-[92vh] w-[calc(100%-2rem)] flex-col overflow-y-auto rounded-3xl shadow-2xl", wide ? "max-w-3xl" : "max-w-xl");
  const colours = tone === "dark" ? "bg-canopy text-cream" : "on-cream bg-cream text-ink";
  return (
    <div className="anim-fade fixed inset-0 z-[70] flex bg-black/60 backdrop-blur-[2px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={trap} role="dialog" aria-modal="true" aria-label={title} className={cx(panel, colours)}>
        <div className={cx("sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4", tone === "dark" ? "bg-canopy" : "bg-cream")}>
          <h2 className="font-display text-2xl font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={closeLabel} className="grid size-12 shrink-0 place-items-center rounded-full hover:bg-black/10">
            <X aria-hidden className="size-6" />
          </button>
        </div>
        <div className="px-6 pb-8">{children}</div>
      </div>
    </div>
  );
}

/** The one toast at the bottom of the screen. */
export function Toast() {
  const { toast } = useApp();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex justify-center px-4">
      {toast && (
        <p className="anim-rise neon-box max-w-md rounded-2xl bg-canopy px-5 py-4 text-center text-[0.95rem] text-cream shadow-2xl">{toast}</p>
      )}
    </div>
  );
}

/** Section eyebrow in small capitals. */
export function Eyebrow({ children, tone = "terra" }: { children: ReactNode; tone?: "terra" | "amber" }) {
  return (
    <p className={cx("mb-3 text-xs font-bold tracking-[0.2em] uppercase", tone === "terra" ? "text-terra" : "text-amber")}>{children}</p>
  );
}
