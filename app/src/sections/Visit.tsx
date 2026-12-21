// Hours and address: the real opening hours (today highlighted once the page
// knows the day), the address, parking and map links.
import { Clock, MapPin, Phone, CircleParking, Navigation, MessageCircle } from "lucide-react";
import { useApp } from "../context";
import { cx, romeNow, useNow } from "../lib";
import { Coaster, Eyebrow } from "../ui";
import { StatusPill } from "./Hero";

export function HoursTable({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const { t, hours, facts } = useApp();
  const now = useNow();
  const today = now ? romeNow(now, facts.timeZone).day : -1;
  return (
    <table className="hours-table w-full text-left">
      <caption className="sr-only">{t.visit.hoursTitle}</caption>
      <tbody>
        {hours.rows.map((r, i) => (
          <tr
            key={r.day}
            className={cx(
              "border-b last:border-0",
              tone === "dark" ? "border-cream/10" : "border-ink/10",
              i === today && (tone === "dark" ? "bg-amber/15" : "bg-amber/25")
            )}
          >
            <th scope="row" className="py-2.5 pr-3 pl-2 font-semibold">
              {r.day}
              {i === today && <span className="ml-2 rounded-full bg-amber px-2 py-0.5 text-xs font-bold text-canopy">{t.visit.today}</span>}
            </th>
            <td className="py-2.5 pr-2 text-right whitespace-nowrap tabular-nums">{r.text}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Visit() {
  const { t, lang, facts, urls } = useApp();
  const v = t.visit;
  const city = lang === "en" ? facts.cityEn : facts.city;
  return (
    <section id={t.ids.visit} aria-labelledby="visit-title" className="bg-canopy py-20 text-cream sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Eyebrow tone="amber">{v.eyebrow}</Eyebrow>
        <h2 id="visit-title" className="font-display text-4xl leading-tight font-semibold sm:text-5xl">
          {v.title}
        </h2>
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl bg-canopy-2 p-6 ring-1 ring-cream/10 sm:p-8">
            <h3 className="flex items-center gap-2 text-xl font-bold">
              <Clock aria-hidden className="size-5 text-amber" />
              {v.hoursTitle}
            </h3>
            <div className="mt-4">
              <StatusPill />
            </div>
            <div className="mt-4">
              <HoursTable />
            </div>
          </div>
          <div className="rounded-3xl bg-canopy-2 p-6 ring-1 ring-cream/10 sm:p-8">
            <h3 className="flex items-center gap-2 text-xl font-bold">
              <MapPin aria-hidden className="size-5 text-amber" />
              {v.addressTitle}
            </h3>
            <address className="mt-4 text-lg leading-relaxed not-italic">
              {facts.name}
              <br />
              {facts.street}
              <br />
              {facts.postalCode} {facts.city} ({facts.region})
            </address>
            <p className="soft-on-dark mt-2 text-cream/75">
              {v.area}, {city}
            </p>
            <p className="mt-4 flex items-start gap-2">
              <CircleParking aria-hidden className="mt-0.5 size-5 shrink-0 text-amber" />
              {v.parking}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Coaster href={urls.directions}>
                <Navigation aria-hidden className="size-4" />
                {v.directions}
              </Coaster>
              <Coaster variant="outline" href={urls.apple}>
                {v.apple}
              </Coaster>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 border-t border-cream/10 pt-6">
              <a href={`tel:${facts.phoneHref}`} className="inline-flex min-h-11 items-center gap-2 font-semibold hover:text-amber-hi">
                <Phone aria-hidden className="size-5 text-amber" />
                {lang === "en" ? facts.phoneIntl : facts.phoneDisplay}
              </a>
              <a href={`https://wa.me/${facts.whatsapp}`} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 font-semibold hover:text-amber-hi">
                <MessageCircle aria-hidden className="size-5 text-amber" />
                {t.ui.footerUi.whatsapp}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
