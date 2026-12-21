// Footer: where we are, links to each section, settings and the legal line
// (company name and Partita IVA, required on Italian business websites).
import { ArrowUp, Accessibility, Info, Globe, Star } from "lucide-react";
import { useApp } from "../context";
import { scrollToId } from "../lib";
import { Logo, useSections } from "./Navbar";

export function Footer() {
  const { t, lang, facts, urls, hours, reviews, year, open, reduceMotion } = useApp();
  const f = t.ui.footerUi;
  const sections = useSections();
  const link = "inline-flex min-h-10 items-center gap-2 text-cream/80 hover:text-amber-hi";
  return (
    <footer className="bg-[#0f110f] text-cream">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo onClick={() => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" })} size="lg" />
          <p className="mt-5 max-w-xs text-cream/75">{t.footer.tagline}</p>
        </div>
        <div>
          <h2 className="text-sm font-bold tracking-[0.18em] text-amber uppercase">{f.find}</h2>
          <address className="mt-4 leading-relaxed not-italic text-cream/85">
            {facts.street}
            <br />
            {facts.postalCode} {facts.city} ({facts.region})
          </address>
          <p className="mt-3 text-cream/85">{hours.short}</p>
          <p className="mt-3">
            <a href={`tel:${facts.phoneHref}`} className={link}>
              {facts.phoneIntl}
            </a>
          </p>
          <p>
            <a href={`https://wa.me/${facts.whatsapp}`} target="_blank" rel="noopener" className={link}>
              {f.whatsapp}
            </a>
          </p>
        </div>
        <nav aria-label={f.explore}>
          <h2 className="text-sm font-bold tracking-[0.18em] text-amber uppercase">{f.explore}</h2>
          <ul className="mt-4">
            {[...sections, { id: t.ids.visit, label: t.nav.visit }, { id: t.ids.faq, label: t.faq.title }].map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToId(s.id, reduceMotion);
                  }}
                  className={link}
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="text-sm font-bold tracking-[0.18em] text-amber uppercase">{f.more}</h2>
          <ul className="mt-4">
            <li>
              <button type="button" onClick={() => open("info")} className={link}>
                <Info aria-hidden className="size-4" />
                {t.ui.info.title}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => open("a11y")} className={link}>
                <Accessibility aria-hidden className="size-4" />
                {t.ui.a11y.title}
              </button>
            </li>
            <li>
              <a href={urls.other} hrefLang={lang === "it" ? "en" : "it"} lang={lang === "it" ? "en" : "it"} className={link}>
                <Globe aria-hidden className="size-4" />
                {t.footer.langLine}
              </a>
            </li>
            {reviews && (
              <li>
                <a href={reviews.url} target="_blank" rel="noopener" className={link}>
                  <Star aria-hidden className="size-4" />
                  {t.reviews.more}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-sm text-cream/60 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {year} {facts.legalName} · {t.footer.vat} {facts.vatNumber}
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" })}
            className="inline-flex min-h-11 items-center gap-2 self-start font-semibold text-cream/80 hover:text-amber-hi sm:self-auto"
          >
            <ArrowUp aria-hidden className="size-4" />
            {f.top}
          </button>
        </div>
      </div>
    </footer>
  );
}
