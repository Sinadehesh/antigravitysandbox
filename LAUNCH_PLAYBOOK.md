# StudioKit OS — 60-Minute Launch & Path to $1,000/Month Playbook

> **Honest Reality Check:** No product or automation script can *guarantee* $1,000 in Month 1 on its own — revenue comes from putting a genuinely valuable product in front of buyers who feel the pain. This playbook gives you the exact setup, unit economics, and repeatable distribution machine to give StudioKit OS the strongest realistic shot at $1,000+/month.

---

## The Math to $1,000/Month

| Tier | Price | Sales/Month Needed | Sales/Week |
|---|---:|---:|---:|
| Solo Studio License | $39 | 26 | ~6/wk |
| Agency & Source License | $79 | 13 | ~3/wk |
| **Realistic Mix (75% Solo / 25% Agency)** | **$49 avg** | **21 sales/month** | **~5/wk (< 1/day)** |

At a typical **2.0%–3.0%** warm landing-page conversion rate, you need **~750 to 1,050 targeted visitors/month** (freelance designers, developers, copywriters, consultants) — very achievable through Product Hunt + Indie Hackers + Reddit value posts + daily X/LinkedIn distribution + lead-magnet email sequence.

---

## Step 1: Package & Upload the Product (10 Minutes)
1. Run `npm run build:bundle` — this generates `dist/StudioKit-OS-v1.0.zip`.
2. Create two products on **Lemon Squeezy** (handles global VAT/sales tax automatically) or **Gumroad**:
   - **Solo Studio License ($39)** → upload `dist/StudioKit-OS-v1.0.zip`
   - **Agency & White-Label License ($79)** → upload `dist/StudioKit-OS-v1.0.zip`
3. Copy both checkout links into `website/config.js` (`checkoutSoloUrl` and `checkoutAgencyUrl`).

---

## Step 2: Deploy the Sales Website for Free (10 Minutes)
Deploy the `website/` folder (plus `product/app/` if you want the live interactive demo button to work) to **Cloudflare Pages**, **Netlify**, or **Vercel** (all free for static sites):
- Connect your custom domain (e.g., `studiokitos.com`).
- Verify the interactive ROI calculator, checkout buttons, and SEO guides load cleanly.

---

## Step 3: Turn On Marketing Autopilot (15 Minutes)
1. Create a free **Make.com** (or Zapier / n8n) scenario starting with a **Custom Webhook** trigger → connected to **Buffer**, **X**, and **LinkedIn**.
2. In your GitHub repository settings (`Settings → Secrets and variables → Actions`), add:
   - Secret `SITE_URL`: your live domain (e.g., `https://studiokitos.com`)
   - Secret `SOCIAL_WEBHOOK_URL`: your Make.com/Buffer webhook URL
3. GitHub Actions (`.github/workflows/marketing-autopilot.yml`) now runs **every day at 14:00 UTC**, automatically posting through all 30 posts in `marketing/content-calendar.json` on an infinite loop.

---

## Step 4: Turn On the Automated 7-Day Email Funnel (15 Minutes)
Option A (**No-Code**): Import the 7 emails from `marketing/emails/sequence.json` into **ConvertKit**, **Loops**, or **Beehiiv** and point `leadWebhookUrl` in `website/config.js` to your form endpoint.

Option B (**Self-Hosted Zero-Cost**): Deploy `marketing/lead-server.mjs` to Render/Fly.io/Railway with a free **Resend** API key (`RESEND_API_KEY`), and run `node marketing/lead-server.mjs --process-drips` daily via cron to drip Days 0–7 automatically.

---

## Step 5: High-Leverage Month-1 Launch Bursts (Where Sales Actually Come From)
Automation keeps daily traffic flowing, while 3 focused launch bursts drive your initial wave of buyers:
1. **Week 1 — Product Hunt & Indie Hackers Launch:** Record a crisp 60-second Loom demoing the Rate Lab → 3-Tier Proposal PDF → 1-Click Deposit Invoice flow. Post the Day 14 launch copy from `marketing/content-calendar.json`.
2. **Week 2 — Value-First Community Posts:** Share the free Rate Formula + Scope-Creep scripts in freelance Slack/Discord communities, r/freelance, and LinkedIn (lead with genuine help, link to the free calculator at the bottom).
3. **Week 3–4 — Partner & Affiliate Split (30–40% Commission):** Turn on Lemon Squeezy / Gumroad Affiliates at 35% commission and DM 20 freelance YouTubers/newsletter writers offering them free access + 35% recurring referral payouts. Just 2 newsletter mentions can generate 20+ sales in a weekend.
