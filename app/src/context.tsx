// Shared state: the page data, accessibility settings, which overlay is
// open and the toast message.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useStored } from "./lib";
import type { PageProps } from "./types";

/** 0 normal, 1 large (+25%), 2 extra large (+50%). */
export type TextSize = 0 | 1 | 2;

export type Overlay = null | "info" | "visit" | "a11y" | "nav";

interface Ctx extends PageProps {
  reduceMotion: boolean;
  highContrast: boolean;
  textSize: TextSize;
  setTextSize: (v: TextSize) => void;
  setA11y: (k: "reduceMotion" | "highContrast", v: boolean) => void;
  overlay: Overlay;
  open: (o: Overlay) => void;
  close: () => void;
  toast: string | null;
  showToast: (text: string) => void;
}

const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside provider");
  return c;
}

export function AppProvider({ props, children }: { props: PageProps; children: ReactNode }) {
  const [reduceStored, setReduce] = useStored<boolean | null>("reduceMotion", null);
  const [highContrast, setContrast] = useStored("highContrast", false);
  const [textSize, setTextSize] = useStored<TextSize>("textSize", 0);
  // Visitors who switched on the old single "larger text" keep it as "large".
  useEffect(() => {
    try {
      if (window.localStorage.getItem("textSize") === null && window.localStorage.getItem("largeText") === "true") setTextSize(1);
    } catch {
      /* private mode */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Until the visitor chooses, follow the phone or computer's own setting.
  const [systemReduce, setSystemReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setSystemReduce(mq.matches);
    const on = () => setSystemReduce(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const reduceMotion = reduceStored ?? systemReduce;

  const setA11y = useCallback(
    (k: "reduceMotion" | "highContrast", v: boolean) => {
      if (k === "reduceMotion") setReduce(v);
      if (k === "highContrast") setContrast(v);
    },
    [setReduce, setContrast]
  );

  // Overlays: one at a time. Focus goes back to what opened it.
  const [overlay, setOverlay] = useState<Overlay>(null);
  const opener = useRef<HTMLElement | null>(null);
  const open = useCallback((o: Overlay) => {
    opener.current = document.activeElement as HTMLElement | null;
    setOverlay(o);
  }, []);
  const close = useCallback(() => {
    setOverlay(null);
    window.setTimeout(() => opener.current?.focus?.(), 0);
  }, []);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number>(0);
  const showToast = useCallback((text: string) => {
    setToast(text);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4500);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      ...props,
      reduceMotion,
      highContrast,
      textSize,
      setTextSize,
      setA11y,
      overlay,
      open,
      close,
      toast,
      showToast,
    }),
    [props, reduceMotion, highContrast, textSize, setTextSize, setA11y, overlay, open, close, toast, showToast]
  );
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
