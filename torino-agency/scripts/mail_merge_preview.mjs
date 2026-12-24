#!/usr/bin/env node
/**
 * Personalized Italian B2B Cold-Email & WhatsApp Draft Generator
 *
 * Reads leads/torino_100_high_ltv_leads.json and outputs personalized 1-to-1
 * Italian email & WhatsApp outreach drafts tailored to each business's vertical,
 * Torino neighborhood, and estimated customer LTV.
 *
 * Usage:
 *   node scripts/mail_merge_preview.mjs --limit=10 --sender="Il Tuo Nome" --phone="+39 333 0000000"
 *   node scripts/mail_merge_preview.mjs --export=outreach/generated_drafts.json
 */

import fs from "node:fs";
import path from "node:path";

const HOOKS = {
  "Beauty, Aesthetics & Laser":
    "Nel settore estetica ogni cliente abituale vale migliaia di euro all'anno: con la tessera Apple/Google Wallet + BLE beacon in salone e post automatici su 5 social ogni giorno, trasformiamo le clienti occasionali in clienti fisse — e per cambiare una promo sul sito basta un messaggio WhatsApp.",
  "Hair Salons & Premium Barbers":
    "Con una tessera fedeltà salvata direttamente in Apple/Google Wallet (zero carte perse) + BLE beacon in salone, i clienti tornano ogni 4 settimane invece che ogni 8, mentre i vostri 5 canali social pubblicano automaticamente ogni giorno.",
  "Dental, Physio, Osteopathy & Veterinary":
    "Su Google Maps molti pazienti e proprietari di animali a Torino confrontano subito il sito prima di chiamare. Un sito professionale che aggiorni con un messaggio WhatsApp + 5 social attivi ogni giorno + tessera promemoria controlli in Apple/Google Wallet si ripaga già con 2-3 nuovi clienti.",
  "Boutique Pilates, Yoga & Fitness":
    "Invece di aggiornare orari e corsi a mano su 5 piattaforme, aggiorni il sito con un messaggio WhatsApp, dai agli iscritti la tessera abbonamento in Apple/Google Wallet con check-in BLE beacon e pubblichi automaticamente ogni giorno sui social.",
  "Independent Hospitality & Artisan Food":
    "So bene che tra cucina e sala nessuno ha tempo per WordPress: con il nostro bot mandi un messaggio WhatsApp (es. 'piatto del giorno esaurito' o 'nuovi orari') e il sito + menu QR si aggiornano in 10 secondi. In più, tessera fedeltà in Apple/Google Wallet + BLE beacon in vetrina + 5 social automatici riportano i clienti di zona ogni settimana.",
  "Auto Detailing, Repair & Tires":
    "Chi cerca un'officina o gommista di fiducia su Google Maps sceglie chi ispira più solidità online. Con un sito SEO locale aggiornabile via WhatsApp, tessera Wallet per promemoria tagliando/cambio gomme e pubblicazione automatica su 5 social, resti la prima scelta in zona tutto l'anno.",
  "Opticians, Jewelers & Specialty Retail":
    "Nel commercio indipendente ad alto valore ogni cliente fidelizzato porta passaparola e acquisti ripetuti negli anni: con sito SEO locale aggiornabile via WhatsApp, BLE beacon in vetrina, tessera VIP in Apple/Google Wallet e 5 social automatici ogni giorno, presidi il quartiere senza perdere tempo al PC.",
};

const DEFAULT_HOOK =
  "Abbiamo creato un sistema chiavi in mano per attività indipendenti a Torino: sito web veloce che aggiorni mandando un semplice messaggio WhatsApp, BLE beacon in negozio, tessera fedeltà su Apple/Google Wallet e pubblicazione automatica ogni giorno su 5 canali social.";

function parseArgs(argv) {
  const opts = { limit: 10, sender: "[Il Tuo Nome]", phone: "[Tuo Numero WhatsApp]", exportPath: "" };
  for (const a of argv) {
    if (a.startsWith("--limit=")) opts.limit = Number(a.split("=")[1]) || 10;
    else if (a.startsWith("--sender=")) opts.sender = a.slice("--sender=".length);
    else if (a.startsWith("--phone=")) opts.phone = a.slice("--phone=".length);
    else if (a.startsWith("--export=")) opts.exportPath = a.slice("--export=".length);
  }
  return opts;
}

function buildDraft(lead, sender, phone) {
  const hook = HOOKS[lead.vertical] || DEFAULT_HOOK;
  const zoneLabel = lead.city && lead.city.toLowerCase() !== "torino" ? `${lead.city} (TO)` : "Torino";

  const subject = `Ho cercato ${lead.business_name} su Google Maps (idea per ${zoneLabel})`;
  const emailBody = `Ciao team di ${lead.business_name},

cercando ${lead.business_name} su Google Maps qui a ${zoneLabel} ho notato che siete molto apprezzati in zona, ma al momento non risulta un sito web ufficiale collegato.

${hook}

Ho già realizzato questo sistema per attività locali a Torino (es. Turkish Bar Torino). Se vi fa piacere, preparo in 24 ore una bozza gratuita del sito + tessera Apple/Google Wallet con il nome di ${lead.business_name}, così la vedete dal vivo sul telefono senza alcun impegno.

Posso inviarvi il link di anteprima?

Un saluto,
${sender}
Torino — ${phone}
(Se non vi interessa, rispondetemi pure "no" e non vi disturberò più.)`;

  const whatsappBody = `Ciao! Sono ${sender}, lavoro qui a Torino con attività locali. Ho visto ${lead.business_name} su Google Maps — siete forti in zona ma non avete ancora un sito web collegato. Abbiamo un sistema chiavi in mano (sito web aggiornabile mandando un messaggio WhatsApp + BLE beacon + tessera fedeltà su Apple/Google Wallet + 5 canali social automatici ogni giorno). Posso mandarti un video di 30 secondi qui per fartelo vedere dal vivo?`;

  return {
    rank: lead.rank,
    business_name: lead.business_name,
    to_email: lead.email,
    phone: lead.phone,
    vertical: lead.vertical,
    subject,
    email_body: emailBody,
    whatsapp_body: whatsappBody,
  };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const baseDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
  const leadsPath = path.join(baseDir, "leads", "torino_100_high_ltv_leads.json");

  if (!fs.existsSync(leadsPath)) {
    console.error(`Leads file not found: ${leadsPath}`);
    process.exit(1);
  }

  const leads = JSON.parse(fs.readFileSync(leadsPath, "utf8"));
  const drafts = leads.map((l) => buildDraft(l, opts.sender, opts.phone));

  if (opts.exportPath) {
    const absOut = path.resolve(baseDir, opts.exportPath);
    fs.mkdirSync(path.dirname(absOut), { recursive: true });
    fs.writeFileSync(absOut, JSON.stringify(drafts, null, 2), "utf8");
    console.log(`Exported ${drafts.length} personalized Italian email & WhatsApp drafts -> ${absOut}`);
    return;
  }

  for (const d of drafts.slice(0, opts.limit)) {
    console.log("=".repeat(72));
    console.log(`#${d.rank} | ${d.business_name} <${d.to_email}> | ${d.vertical}`);
    console.log(`SUBJECT: ${d.subject}\n`);
    console.log(d.email_body);
    console.log("\n[WHATSAPP]:", d.whatsapp_body);
  }
}

main();
