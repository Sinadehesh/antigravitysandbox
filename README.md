# VenueText Hospitality Kit (v1.1.0)

**The Telegram-Edited Website Kit for Bars, Cafés, Restaurants, and Bakeries.**

Deploy a blazing-fast, SEO-audited React 19 + Tailwind v4 venue website once, hand the owner a private Telegram bot + printable QR Quick-Start Card, and let them update prices, mark items sold out, change holiday hours, and toggle top banners by text message — with **€0/month hosting** on Cloudflare Workers + Vercel.

---

## What’s Included

| Folder / File | Purpose |
| :--- | :--- |
| `site.config.json` | Single config file for venue name, schema type, theme preset, hours, phone, WhatsApp, legal/VAT, Telegram bot `@handle`, Google Maps & review links |
| `menu.json` | Fallback bilingual menu with integer-cent prices and EU 14-allergen codes |
| `src/themes.mjs` | 3 curated hospitality themes (`night-garden`, `espresso-bistro`, `coastal-aperitivo`) |
| `app/` | React 19 + TypeScript + Vite 8 + Tailwind v4 frontend (pre-rendered to static HTML at build time) |
| `build.mjs` + `src/` | Builds `/`, `/en/`, zero-JS QR `/menu/`, zero-JS NFC `/recensione/` & `/en/review/`, printable owner handoff `/handoff/` (with inline SVG QR codes), `sitemap.xml`, `robots.txt`, and `llms.txt` |
| `check.mjs` | Automated SEO & quality CI gate (verifies H1, hreflang, JSON-LD `Menu`, EU allergens, zero broken links) |
| `scripts/setup.mjs` | 60-second interactive agency client setup wizard (`npm run setup`) + 4 ready-to-build presets (`demo`, `cafe`, `restaurant`, `bakery`) |
| `scripts/setup-worker.mjs` | 1-command Cloudflare Worker + Telegram onboarding wizard (`npm run setup:worker`) |
| `scripts/doctor.mjs` | Launch-readiness preflight checker (`npm run doctor`) that flags leftover placeholders and pings live KV |
| `scripts/preview.mjs` | Zero-dependency local static preview server (`npm run preview`) |
| `worker/` | Production Cloudflare Worker with Telegram webhook, native `/` command menu, interactive `/start` buttons, Confirm/Cancel preview buttons, 10-step `/undo`, AI natural-language parser (OpenAI/Gemini/Claude), KV storage, Google Reviews proxy, and Vercel Deploy Hook |
| `sales-page/index.html` | Self-contained sales & pre-sell landing page with live interactive Telegram-to-Website simulator |
| `tools/photos.py` | Generates responsive 480w / 800w / 1200w AVIF sets from client JPGs |

---

## Agency Quick Start (Under 5 Minutes)

### 1. Install Dependencies & Configure Your Client
```bash
npm --prefix app ci
npm run setup
```
Or try any of the 4 built-in venue presets / 3 themes instantly:
```bash
npm run setup -- --preset=cafe         # Bar, Cafe, Restaurant, or Bakery presets
npm run setup -- --preset=restaurant
npm run setup -- --theme=coastal-aperitivo
```

### 2. Build, Verify & Preview Locally
```bash
npm run verify
npm run preview
```
Open `http://localhost:4173` to review:
- `/` and `/en/` — Main bilingual website
- `/menu/` and `/en/menu/` — Zero-JS mobile QR menu
- `/recensione/` and `/en/review/` — Zero-JS NFC/QR review card
- `/handoff/` — Printable **Owner Quick-Start Card & QR Pack** (excluded from Google via `noindex` & `sitemap.xml`)

### 3. Deploy the Telegram-Edit Cloudflare Worker (1 Guided Command)
Create a Telegram bot via `@BotFather` (`/newbot`) and grab the token, then run:
```bash
npm run setup:worker
```
The wizard automatically:
1. Installs `worker/` dependencies & checks `wrangler` login.
2. Creates the `VENUE_KV` namespace and patches `worker/wrangler.toml`.
3. Verifies your Telegram bot token via `getMe` and saves `@YourBot` to `site.config.json`.
4. Auto-generates strong random `TELEGRAM_WEBHOOK_SECRET` and `ADMIN_TOKEN` secrets and uploads all secrets securely via `wrangler secret put`.
5. Deploys the Worker, seeds KV from `menu.json` + `site.config.json`, registers the Telegram webhook + native `/` command menu (`setMyCommands`), and writes `liveData` / `liveReviews` into `site.config.json`.

### 4. Preflight Check & Push to Vercel
```bash
npm run verify
npm run doctor
```
Fix any placeholder warnings flagged by `doctor` (VAT number, real domain, Google review link), push to GitHub, and connect the repo to **Vercel** (`vercel.json` is pre-configured). Print `/handoff/` to PDF and hand it to the venue owner!

---

## Telegram Commands for the Venue Owner

Every command appears in Telegram's native **`/` Menu button** automatically, works out of the box at **€0 AI cost**, and also accepts natural Italian/English sentences when `AI_API_KEY` is set:

- `/start` — welcome guide + one-tap quick buttons (`📋 View Menu`, `🕒 Opening Hours`, `📊 Site Status`, `💡 Examples`)
- `/price Aperol Spritz 6.00` — update a single price (or range like `1.30-1.80`)
- `/soldout Mojito` (or `/86 Mojito` / `/esaurito Mojito`) — show "Sold out" badge
- `/back Mojito` — restore item to menu
- `/add Cocktail | Spritz Veneziano | Venetian Spritz | 5.50 | 12` — add a new item with EU allergen IDs
- `/remove Mojito` — remove an item
- `/hours Fri,Sat 08:00-23:30` (or `/hours Mon closed`) — update weekly opening hours
- `/special 2026-12-25 closed Natale | Christmas` — add holiday closure or special hours
- `/banner Live jazz tonight at 20:00` (or `/banner off`) — toggle top announcement strip
- `/menu`, `/hours`, `/status`, `/undo`, `/help`

Every edit shows a diff preview with **`✅ Publish Live`** / **`❌ Cancel`** inline buttons before touching the live site.

---

## Testing
```bash
npm test          # runs kit unit tests (QR + handoff) and Cloudflare Worker tests
npm run typecheck # TypeScript check for the React app
```
