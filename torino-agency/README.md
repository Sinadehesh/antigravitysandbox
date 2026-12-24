# Torino Digital Marketing Agency — Lead Engine & 6-in-1 Outreach Kit

Ready-to-launch B2B acquisition system for selling your **6-in-1 Automated Local Growth Package** in **Torino**:
1. High-Speed Local SEO Website (`kit/`)
2. WhatsApp Website-Update Bot (`kit/worker/`)
3. In-Store BLE Proximity Beacon
4. Apple & Google Wallet Pass (`clients/turkishbartorino-loyalty/`)
5. Automated Digital Loyalty Program
6. Daily Automated Posting across 5 Social Accounts (`marketing/autopilot.mjs`)

---

## What's Inside

### 1. Verified 100 High-LTV Torino Leads (`leads/`)
Every business in this list was individually audited via web search to confirm:
- **Real, verified public email address** (zero guessed emails)
- **No own official website** (relying only on Google Maps, Instagram/Facebook, Fresha/Treatwell/MioDottore/TheFork, or directories)
- **Privately owned & currently operating** (all chains, franchises, closed venues, and false positives with hidden websites were filtered out)
- **High cash flow + high customer LTV** in **Torino (80 leads)** and immediate **Prima Cintura (20 leads)**

Files:
- [torino_100_high_ltv_leads.csv](leads/torino_100_high_ltv_leads.csv) — Excel/Google Sheets ready (UTF-8 BOM), ranked 1–100 by Agency Fit Score with Google Maps 1-click verification links, phone, address, zone, vertical, estimated LTV, and tailored pitch angle
- [torino_100_high_ltv_leads.json](leads/torino_100_high_ltv_leads.json) — Structured JSON for automations/CRM
- [torino_100_emails_only.txt](leads/torino_100_emails_only.txt) — Clean 100-email list (one per line)

### 2. Automated Lead-Finder Scripts (`scripts/`)
- [google_places_torino.mjs](scripts/google_places_torino.mjs) — Official **Google Places API (New)** finder (zero scraping, zero CAPTCHA, covered by Google's $200/month free tier). Pulls live Torino businesses where Google Maps `websiteUri` is empty, `rating >= 4.0`, and `userRatingCount >= 20`.
- [osm_torino_finder.mjs](scripts/osm_torino_finder.mjs) — Zero-API-key OpenStreetMap Overpass API finder for Torino (`--scope=city` or `--scope=metro`).
- [mail_merge_preview.mjs](scripts/mail_merge_preview.mjs) — Generates 100 personalized 1-to-1 Italian cold email + WhatsApp drafts tailored by vertical and neighborhood.

### 3. Italian Outreach & Offer Playbooks (`outreach/`)
- [agency_package_offer.md](outreach/agency_package_offer.md) — Pricing tiers, vertical LTV math, and the 60-second live demo close strategy using `turkishbartorino.it`
- [cold_email_and_whatsapp_it.md](outreach/cold_email_and_whatsapp_it.md) — 3-touch Italian B2B cold email sequence, vertical-specific hooks, WhatsApp/walk-in script, and Italian GDPR B2B guidelines
- [generated_drafts.json](outreach/generated_drafts.json) — Pre-generated personalized Italian email + WhatsApp drafts for all 100 leads

---

## Quick Commands

```bash
cd torino-agency

# Preview the first 5 personalized Italian email & WhatsApp drafts
npm run outreach:preview

# Regenerate all 100 personalized drafts with your real name & WhatsApp number
node scripts/mail_merge_preview.mjs --sender="Your Name" --phone="+39 3XX XXXXXXX" --export=outreach/generated_drafts.json

# View the official Google Maps Places API query plan (free monthly tier)
npm run gmaps:plan

# Pull 120+ fresh Google Maps no-website Torino leads via official Google Places API (New)
GOOGLE_PLACES_API_KEY="AIza..." npm run gmaps:fetch

# Pull fresh OpenStreetMap no-website Torino leads (no API key required)
npm run osm:city
```
