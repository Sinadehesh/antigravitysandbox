# Torino Local Growth System — 6-in-1 Agency Offer & Pricing Blueprint

Designed specifically for **privately owned, high-cash-flow, high-LTV businesses in Torino** that currently have **no website** (or rely only on Google Maps / Instagram).

---

## The 6-in-1 Automated Growth Stack

| # | Deliverable | What It Does for the Owner | Existing Asset in This Repo |
|---:|---|---|---|
| 1 | **High-Speed Local SEO Website** | Mobile-first bilingual site (IT/EN), structured JSON-LD for Google Maps + AI search, zero monthly hosting bloat | `kit/` (`turkishbartorino.it` blueprint) |
| 2 | **WhatsApp Website-Update Bot** | Owner texts prices, daily promos, holiday hours, or sold-out items via WhatsApp → live website updates in seconds (zero dashboard logins!) | `kit/worker/` (adapt webhook to WhatsApp Cloud API / Twilio) |
| 3 | **BLE Proximity Beacon** | Small counter/window beacon triggers nearby engagement, instant Wi-Fi/menu/offer tap, or in-store check-in | Eddystone/iBeacon hardware (~€15–€30 unit cost) |
| 4 | **Apple & Google Wallet Pass** | One-tap branded loyalty/VIP card straight into customers' phones (no app download required) with lock-screen push notifications | `clients/turkishbartorino-loyalty/` |
| 5 | **Automated Loyalty Program** | Digital stamp/points card + VIP tier + automated "we miss you" / birthday re-activation to multiply customer LTV | `clients/turkishbartorino-loyalty/` |
| 6 | **Daily Auto-Posting (5 Accounts)** | Hands-free daily posts across **Instagram, Facebook, Google Business Profile, TikTok/Shorts, and LinkedIn/Threads** | `marketing/autopilot.mjs` + webhook scheduler |

---

## Target Verticals Ranked by Customer LTV & Close Speed in Torino

| Priority | Vertical | Typical Customer LTV | Why They Buy Fast |
|---:|---|---:|---|
| 1 | **Beauty, Aesthetics, Nail & Laser Studios** | €2,000 – €8,000+ | Repeat visits every 3–4 weeks; Wallet loyalty + daily visual posts directly fill empty chairs |
| 2 | **Hair Salons & Premium Barbershops** | €1,200 – €4,500+ | High daily cash flow; Wallet stamp cards lock in 6-week return cycle |
| 3 | **Independent Restaurants, Trattorie, Pasticcerie, Gelaterie & Enoteche** | €1,000 – €4,000+ | Massive daily foot traffic; WhatsApp menu/specials update bot is an instant "wow" demo (`turkishbartorino.it`) |
| 4 | **Dental, Physiotherapy, Osteopathy & Veterinary Clinics** | €2,500 – €15,000+ | One single new patient/client pays for 6–12 months of your agency retainer |
| 5 | **Boutique Fitness, Pilates, Yoga & Dance Studios** | €1,500 – €5,000+ | Recurring monthly subscriptions; Apple/Google Wallet membership card + BLE check-in |
| 6 | **Independent Auto Repair, Tires, Detailing, Opticians & Jewelers** | €1,500 – €10,000+ | High ticket size; zero modern web presence despite strong neighborhood trust |

---

## Suggested Torino Pricing Structure (Anchor High on LTV!)

### Tier 1 — **Sistema Presenza & Fedeltà (Core)**
- **Setup:** €1,200 one-time
- **Monthly:** €290 / month
- **Includes:** Custom SEO Website + WhatsApp Update Bot + Apple/Google Wallet Loyalty Pass + BLE Beacon installed in-store.

### Tier 2 — **Sistema Crescita Automatica 6-in-1 (Flagship — Recommended)**
- **Setup:** €1,500 – €2,000 one-time *(or €990 Founding Torino Client promo for first 5 clients)*
- **Monthly:** €490 / month
- **Includes:** Everything in Core **PLUS** Daily Automated Posting across 5 social accounts + monthly Google Business Profile optimization + quarterly Wallet push campaigns.

### The Closing Math (Use in Every Call/Meeting)
- **For a Beauty Studio / Dentist / Osteopath:** Just **2–3 returning clients per month** pays for the entire €490/mo system.
- **For a Restaurant / Pasticceria / Hair Salon:** Converting just **15 walk-ins per month** into repeat Wallet-Pass regulars generates €1,500–€3,000/mo in extra repeat revenue.

---

## The 60-Second "Trojan Horse" Demo Strategy (Highest Close Rate)
Don't pitch "marketing" in abstract terms. Before calling or emailing your top 20 leads:
1. Clone `kit/` and generate a **live preview URL** for their business in 3 minutes using their real Torino address, hours, and photos.
2. Send a 30-second screen recording showing:
   - Their brand-new website live on mobile
   - Sending a WhatsApp/chat message to update a price/offer → site updates immediately
   - Tapping "Add to Apple/Google Wallet" for their branded loyalty card
3. Ask for a 10-minute coffee/in-person demo right at their Torino shop (bringing a live BLE beacon + sample NFC/QR card in hand!).
