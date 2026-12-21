// Frequently asked questions, as native disclosure widgets: every answer is
// in the page's HTML for search engines and works without JavaScript.
import { ChevronDown } from "lucide-react";
import { useApp } from "../context";
import { Eyebrow } from "../ui";

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y-2 divide-ink/10 rounded-3xl border-2 border-ink/10 bg-white">
      {items.map((it) => (
        <details key={it.q} className="group">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-[1.05rem] font-bold text-ink [&::-webkit-details-marker]:hidden">
            <h3 className="font-bold">{it.q}</h3>
            <ChevronDown aria-hidden className="size-5 shrink-0 text-terra transition-transform group-open:rotate-180" />
          </summary>
          <p className="px-5 pb-5 leading-relaxed text-ink-soft">{it.a}</p>
        </details>
      ))}
    </div>
  );
}

export function Faq() {
  const { t } = useApp();
  return (
    <section id={t.ids.faq} aria-labelledby="faq-title" className="on-cream bg-cream py-20 sm:py-28">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Eyebrow>{t.faq.eyebrow}</Eyebrow>
        <h2 id="faq-title" className="font-display text-4xl leading-tight font-semibold text-ink sm:text-5xl">
          {t.faq.title}
        </h2>
        <div className="mt-10">
          <FaqList items={t.faq.items} />
        </div>
      </div>
    </section>
  );
}
