// The whole page. Rendered to static HTML at build time (entry-server.tsx)
// and brought to life in the browser (main.tsx).
import { useEffect } from "react";
import { AppProvider, useApp } from "./context";
import { cx } from "./lib";
import { Toast } from "./ui";
import type { PageProps } from "./types";
import { MobileNav, Navbar } from "./sections/Navbar";
import { Hero } from "./sections/Hero";
import { Vibe } from "./sections/Vibe";
import { Menu } from "./sections/Menu";
import { Study } from "./sections/Study";
import { Reviews } from "./sections/Reviews";
import { Gallery } from "./sections/Gallery";
import { Groups } from "./sections/Groups";
import { Faq } from "./sections/Faq";
import { Visit } from "./sections/Visit";
import { Footer } from "./sections/Footer";
import { A11yPanel, InfoModal, VisitDrawer } from "./sections/Panels";

function Page() {
  const { reduceMotion, highContrast, textSize, overlay } = useApp();
  // Text size has to reach <html> so every rem size grows (set early by a
  // tiny script in <head> too, so the page never jumps).
  useEffect(() => {
    const h = document.documentElement.classList;
    h.toggle("lt1", textSize === 1);
    h.toggle("lt2", textSize === 2);
  }, [textSize]);
  return (
    <div className={cx(reduceMotion && "rm", highContrast && "hc")}>
      {/* While a panel is open, the page behind it cannot be reached */}
      <div {...(overlay ? { inert: true } : {})}>
      <Navbar />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <Vibe />
        <Menu />
        <Study />
        <Reviews />
        <Gallery />
        <Groups />
        <Faq />
        <Visit />
      </main>
      <Footer />
      </div>
      <MobileNav />
      <Toast />
      <InfoModal />
      <VisitDrawer />
      <A11yPanel />
    </div>
  );
}

export function App({ props }: { props: PageProps }) {
  return (
    <AppProvider props={props}>
      <Page />
    </AppProvider>
  );
}
