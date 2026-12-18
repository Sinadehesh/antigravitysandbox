# StudioKit OS — Complete Digital Product, Sales Site & Automated Marketing System

A ready-to-launch digital product business-in-a-box built with zero external runtime dependencies.

## What's Inside

1. **The Digital Product ([product/](file:///workspaces/antigravitysandbox/product/))** — *StudioKit OS*:
   - **Interactive Local-First Web App** ([product/app/index.html](file:///workspaces/antigravitysandbox/product/app/index.html)): Rate & 3-Tier Pricing Lab, Agency-Grade Print-to-PDF Proposal Studio, Invoice Studio & Revenue Ledger, Scope Guard Risk Diagnostic, Client Vault, Light/Dark theme, and 1-click JSON Backup/Restore.
   - **Freelance Template Vault** ([product/templates/](file:///workspaces/antigravitysandbox/product/templates/)): 12 Client Email Scripts, 20-Minute Discovery Call Playbook, Scope-Creep Pushback Scripts, Plain-English Services Agreement Starter Template, and Client Onboarding Checklist.
2. **The Flagship Sales Website ([website/](file:///workspaces/antigravitysandbox/website/))**:
   - High-converting landing page ([website/index.html](file:///workspaces/antigravitysandbox/website/index.html)) with an interactive Rate & 3-Year SaaS Savings Calculator, live module preview tabs, Solo ($39) / Agency ($79) pricing cards, free lead-magnet capture form, and 3 SEO guides ([website/guides/](file:///workspaces/antigravitysandbox/website/guides/)).
3. **The Automated Marketing Engine ([marketing/](file:///workspaces/antigravitysandbox/marketing/))**:
   - 30-day multi-channel content calendar ([marketing/content-calendar.json](file:///workspaces/antigravitysandbox/marketing/content-calendar.json))
   - Daily auto-poster ([marketing/autopilot.mjs](file:///workspaces/antigravitysandbox/marketing/autopilot.mjs)) + GitHub Actions daily cron ([.github/workflows/marketing-autopilot.yml](file:///workspaces/antigravitysandbox/.github/workflows/marketing-autopilot.yml))
   - Automated 7-day email drip sequence ([marketing/emails/sequence.json](file:///workspaces/antigravitysandbox/marketing/emails/sequence.json)) + lead capture server ([marketing/lead-server.mjs](file:///workspaces/antigravitysandbox/marketing/lead-server.mjs))

## Quick Commands

```bash
# Preview the Sales Website & live Product App locally
npm run dev

# Build the downloadable store ZIP (dist/StudioKit-OS-v1.0.zip)
npm run build:bundle

# Test the daily marketing autopilot in dry-run mode
npm run marketing:dry-run

# Run the local lead-capture & email drip server
npm run leads:server
```

See [LAUNCH_PLAYBOOK.md](file:///workspaces/antigravitysandbox/LAUNCH_PLAYBOOK.md) for the step-by-step 60-minute launch checklist.
