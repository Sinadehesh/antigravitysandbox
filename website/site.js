const PREVIEW_TABS = {
  rate: {
    html: `
      <div class="pv-kpis">
        <div class="pv-box"><small>Minimum Hourly</small><strong class="mono accent-text">$140/hr</strong></div>
        <div class="pv-box"><small>Target Day Rate</small><strong class="mono">$980/day</strong></div>
        <div class="pv-box"><small>Monthly Gross Target</small><strong class="mono">$13,860</strong></div>
        <div class="pv-box"><small>Tax Reserve / Mo</small><strong class="mono good">$3,250</strong></div>
      </div>
      <p class="pv-note">Automatically accounts for 28% tax reserve, business expenses, 15% profit margin, and realistic billable utilization—then pushes directly to 3-tier proposals.</p>
    `
  },
  proposal: {
    html: `
      <div class="pv-box" style="margin-bottom:10px;">
        <small>PROPOSAL • ACME COMMERCE INC.</small>
        <strong>Conversion-Focused Storefront Redesign</strong>
      </div>
      <div class="pv-tiers">
        <div class="pv-tier"><small>Essential</small><strong class="mono">$5,400</strong></div>
        <div class="pv-tier hl"><small>Recommended ★</small><strong class="mono accent-text">$7,800</strong></div>
        <div class="pv-tier"><small>Full Partner</small><strong class="mono">$11,500</strong></div>
      </div>
      <p class="pv-note">1-click Print-to-PDF with your studio colors, deliverables, timeline, signature block, and 1-click conversion into a 50% deposit invoice.</p>
    `
  },
  invoice: {
    html: `
      <div class="pv-kpis">
        <div class="pv-box"><small>INV-2026-001 • Lumina Labs</small><strong class="mono good">$5,800 • PAID</strong></div>
        <div class="pv-box"><small>INV-2026-002 • Acme Corp</small><strong class="mono accent-text">$3,900 • SENT</strong></div>
      </div>
      <p class="pv-note">Clean agency-grade PDF invoices with multi-currency support, automatic tax/discount math, payment instructions, and a live revenue dashboard.</p>
    `
  },
  scope: {
    html: `
      <div class="pv-kpis">
        <div class="pv-box"><small>Detected Risk Level</small><strong class="accent-text">Elevated Risk</strong></div>
        <div class="pv-box"><small>Recommended Buffer</small><strong class="mono">+30% ($6,500)</strong></div>
      </div>
      <p class="pv-note">Check off client red flags (committee approvals, tight launch date, missing copy) and auto-generate polite Scope Guardrail Clauses ready to paste into your proposal.</p>
    `
  }
};

function initPreviewTabs() {
  const body = document.getElementById('heroPreviewBody');
  const tabs = document.querySelectorAll('.ptab');
  if (!body || !tabs.length) return;

  function render(key) {
    body.innerHTML = PREVIEW_TABS[key]?.html || PREVIEW_TABS.rate.html;
    tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === key));
  }

  tabs.forEach(t => t.addEventListener('click', () => render(t.dataset.tab)));
  render('rate');
}

function initCalculator() {
  const incEl = document.getElementById('calcIncome');
  const hrsEl = document.getElementById('calcHours');
  const saasEl = document.getElementById('calcSaas');
  if (!incEl || !hrsEl || !saasEl) return;

  function update() {
    const netGoal = Number(incEl.value);
    const billableHrs = Number(hrsEl.value);
    const saasMo = Number(saasEl.value);

    document.getElementById('calcIncomeVal').textContent = `$${netGoal.toLocaleString()}`;
    document.getElementById('calcHoursVal').textContent = `${billableHrs} hrs/wk`;
    document.getElementById('calcSaasVal').textContent = `$${saasMo}/mo`;

    const annualExp = 600 * 12;
    const preTax = (netGoal / (1 - 0.28)) + annualExp;
    const gross = preTax * 1.15;
    const hourly = Math.ceil((gross / (46 * billableHrs)) / 5) * 5;

    const base40 = hourly * 40 * 1.2;
    const t1 = Math.round(base40 / 100) * 100;
    const t2 = Math.round((base40 * 1.45) / 100) * 100;
    const t3 = Math.round((base40 * 2.15) / 100) * 100;

    const savings3yr = Math.max(0, (saasMo * 36) - 39);

    document.getElementById('resHourly').textContent = `$${hourly}/hr`;
    document.getElementById('resProject').textContent = `$${t1.toLocaleString()} • $${t2.toLocaleString()} • $${t3.toLocaleString()}`;
    document.getElementById('resSavings').textContent = `$${savings3yr.toLocaleString()} saved`;
  }

  [incEl, hrsEl, saasEl].forEach(el => el.addEventListener('input', update));
  update();
}

function initConfigLinks() {
  const cfg = window.STUDIOKIT_CONFIG || {};
  const soloBtn = document.getElementById('buySoloBtn');
  const agencyBtn = document.getElementById('buyAgencyBtn');
  const demoLink = document.getElementById('heroDemoLink');

  if (soloBtn && cfg.checkoutSoloUrl) soloBtn.href = cfg.checkoutSoloUrl;
  if (agencyBtn && cfg.checkoutAgencyUrl) agencyBtn.href = cfg.checkoutAgencyUrl;
  if (demoLink && cfg.liveDemoUrl) demoLink.href = cfg.liveDemoUrl;
}

function initLeadForm() {
  const form = document.getElementById('leadForm');
  const status = document.getElementById('leadStatus');
  if (!form || !status) return;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = document.getElementById('leadName').value.trim();
    const email = document.getElementById('leadEmail').value.trim();
    const cfg = window.STUDIOKIT_CONFIG || {};

    status.textContent = 'Sending your free kit...';
    status.className = 'lead-status muted';

    try {
      if (cfg.leadWebhookUrl) {
        const res = await fetch(cfg.leadWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, source: 'landing-page' })
        });
        if (!res.ok) throw new Error('Webhook returned non-200');
      }
      status.textContent = `You're in, ${name}! `;
      const link = document.createElement('a');
      link.href = cfg.leadMagnetUrl || './lead-magnet.html';
      link.style.color = 'var(--accent)';
      link.style.textDecoration = 'underline';
      link.textContent = 'Open your Free Rate Kit now →';
      status.appendChild(link);
      status.className = 'lead-status good';
      form.reset();
    } catch {
      // Graceful fallback when previewed statically without lead-server running
      status.textContent = `Welcome, ${name}! `;
      const link = document.createElement('a');
      link.href = cfg.leadMagnetUrl || './lead-magnet.html';
      link.style.color = 'var(--accent)';
      link.style.textDecoration = 'underline';
      link.textContent = 'Access your Free Rate Sheet & Scripts immediately →';
      status.appendChild(link);
      status.className = 'lead-status good';
      form.reset();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initPreviewTabs();
  initCalculator();
  initConfigLinks();
  initLeadForm();
});
