// StudioKit OS v1.0 — 100% Local-First Freelance Business Suite
// Zero external dependencies. All data stays in localStorage with 1-click JSON backup.

const STORAGE_KEY = 'studiokit_os_v1';

const VIEW_META = {
  dashboard: {
    title: 'Studio Pulse',
    subtitle: 'Your freelance business metrics — private, offline-ready, zero subscriptions.'
  },
  pricing: {
    title: 'Rate & Tier Lab',
    subtitle: 'Calculate your real profitable rate and generate anchored 3-tier proposals.'
  },
  proposal: {
    title: 'Proposal Studio',
    subtitle: 'Craft agency-grade 3-tier proposals and export print-ready PDFs in one click.'
  },
  invoice: {
    title: 'Invoice Studio',
    subtitle: 'Generate clean client invoices, export PDFs, and track every dollar collected.'
  },
  scope: {
    title: 'Scope Guard',
    subtitle: 'Price project risk accurately and auto-generate protective scope-creep clauses.'
  },
  clients: {
    title: 'Client Vault',
    subtitle: 'Lightweight client directory synced with your billing ledger.'
  }
};

function isoDateOffset(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const DEFAULT_STATE = {
  theme: 'light',
  studio: {
    name: 'Northstar Design Studio',
    tagline: 'Product Design & Web Systems',
    email: 'hello@northstar.studio',
    website: 'northstar.studio',
    currency: '$',
    accent: '#c88a2b'
  },
  pricing: {
    netGoal: 110000,
    monthlyExp: 650,
    taxPct: 28,
    marginPct: 15,
    weeks: 46,
    billableHrs: 24,
    baseHours: 40,
    multiplier: 1.2
  },
  proposals: [
    {
      id: 'prop-demo-1',
      client: 'Acme Commerce Inc.',
      contact: 'Jordan Vance, VP Growth',
      title: 'Conversion-Focused Storefront Redesign',
      validUntil: isoDateOffset(14),
      summary: 'We will redesign your primary acquisition funnel and storefront experience to reduce checkout friction, elevate brand authority, and lift mobile conversion rates within 4 weeks.',
      deliverables: 'UX audit & conversion architecture blueprint\nHigh-fidelity responsive design system (Desktop & Mobile)\nProduction-ready frontend implementation & speed optimization\nAnalytics event tracking & 14-day post-launch QA support',
      tier1: 5400,
      tier2: 7800,
      tier3: 11500,
      timeline: 'Week 1 — Discovery, UX Audit & Strategy Alignment\nWeek 2–3 — Visual Design System & Interactive Build\nWeek 4 — QA Testing, Performance Audit & Live Launch',
      terms: '50% deposit reserves your start date; 50% due upon final approval prior to handoff. Includes 2 structured revision rounds; out-of-scope additions are quoted separately.'
    }
  ],
  invoices: [
    {
      id: 'inv-demo-1',
      number: 'INV-2026-001',
      status: 'Paid',
      client: 'Lumina Labs',
      clientEmail: 'finance@luminalabs.io',
      issueDate: isoDateOffset(-18),
      dueDate: isoDateOffset(-4),
      items: [
        { desc: 'Landing Page Architecture & Design System', qty: 1, rate: 4200 },
        { desc: 'Interactive Prototype & QA Handoff', qty: 1, rate: 1600 }
      ],
      taxPct: 0,
      discount: 0,
      notes: 'Paid via ACH transfer. Thank you for partnering with us!'
    },
    {
      id: 'inv-demo-2',
      number: 'INV-2026-002',
      status: 'Sent',
      client: 'Acme Commerce Inc.',
      clientEmail: 'billing@acmecommerce.com',
      issueDate: isoDateOffset(-3),
      dueDate: isoDateOffset(11),
      items: [
        { desc: 'Storefront Redesign — 50% Kickoff Deposit (Option 2)', qty: 1, rate: 3900 }
      ],
      taxPct: 0,
      discount: 0,
      notes: 'Pay via ACH/Wire or card at pay.northstar.studio. Net 14.'
    }
  ],
  clients: [
    {
      id: 'cli-demo-1',
      company: 'Acme Commerce Inc.',
      contact: 'Jordan Vance',
      email: 'billing@acmecommerce.com',
      stage: 'Active Project',
      notes: 'Storefront sprint underway. Review prototype Thursday 2pm.'
    },
    {
      id: 'cli-demo-2',
      company: 'Lumina Labs',
      contact: 'Maya Lin',
      email: 'finance@luminalabs.io',
      stage: 'Retainer',
      notes: 'Happy with landing page lift. Pitch Q2 optimization retainer next month.'
    }
  ]
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      studio: { ...DEFAULT_STATE.studio, ...(parsed.studio || {}) },
      pricing: { ...DEFAULT_STATE.pricing, ...(parsed.pricing || {}) }
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

let state = loadState();
let currentInvoiceItems = structuredClone(state.invoices[1]?.items || [
  { desc: 'Design & Strategy Sprint', qty: 1, rate: 3500 }
]);
let editingInvoiceId = state.invoices[1]?.id || null;

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function currency() {
  return state.studio.currency || '$';
}

function fmtMoney(n, decimals = 0) {
  const num = Number(n) || 0;
  return `${currency()}${num.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}`;
}

function calcInvoiceTotal(inv) {
  const sub = (inv.items || []).reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.rate) || 0), 0);
  const disc = Math.min(sub, Math.max(0, Number(inv.discount) || 0));
  const taxable = sub - disc;
  const tax = taxable * ((Number(inv.taxPct) || 0) / 100);
  return { sub, disc, tax, total: taxable + tax };
}

function calcPricingMetrics() {
  const p = state.pricing;
  const annualExp = (Number(p.monthlyExp) || 0) * 12;
  const targetPreTax = ((Number(p.netGoal) || 0) / Math.max(0.2, 1 - (Number(p.taxPct) || 0) / 100)) + annualExp;
  const targetGross = targetPreTax * (1 + (Number(p.marginPct) || 0) / 100);
  const billableYear = Math.max(100, (Number(p.weeks) || 46) * (Number(p.billableHrs) || 24));
  const hourly = Math.ceil((targetGross / billableYear) / 5) * 5;
  const dayRate = hourly * 7;
  const monthlyGross = targetGross / 12;
  const monthlyTax = ((targetPreTax - annualExp) * ((Number(p.taxPct) || 0) / 100)) / 12;

  const baseCost = hourly * (Number(p.baseHours) || 40) * (Number(p.multiplier) || 1.2);
  const tier1 = Math.round(baseCost / 100) * 100;
  const tier2 = Math.round((baseCost * 1.45) / 100) * 100;
  const tier3 = Math.round((baseCost * 2.15) / 100) * 100;

  return { hourly, dayRate, monthlyGross, monthlyTax, tier1, tier2, tier3 };
}

function $(id) {
  return document.getElementById(id);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function applyThemeAndBrand() {
  document.documentElement.dataset.theme = state.theme || 'light';
  const accent = state.studio.accent || '#c88a2b';
  document.documentElement.style.setProperty('--accent', accent);
  $('studioAccentHex').textContent = accent;
}

// Navigation
function switchView(viewId) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === viewId));
  const target = $(`view-${viewId}`);
  if (target) target.classList.add('active');
  const meta = VIEW_META[viewId] || VIEW_META.dashboard;
  $('viewTitle').textContent = meta.title;
  $('viewSubtitle').textContent = meta.subtitle;

  if (viewId === 'dashboard') renderDashboard();
  if (viewId === 'pricing') renderPricing();
  if (viewId === 'proposal') renderProposalPreview();
  if (viewId === 'invoice') { renderInvoiceItemsEditor(); renderInvoicePreview(); renderInvoiceLedger(); }
  if (viewId === 'scope') renderScopeGuard();
  if (viewId === 'clients') renderClients();
}

// Dashboard
function renderDashboard() {
  const paid = state.invoices.filter(i => i.status === 'Paid');
  const pending = state.invoices.filter(i => i.status === 'Sent' || i.status === 'Overdue');
  const collected = paid.reduce((s, i) => s + calcInvoiceTotal(i).total, 0);
  const outstanding = pending.reduce((s, i) => s + calcInvoiceTotal(i).total, 0);
  const metrics = calcPricingMetrics();

  $('kpiCollected').textContent = fmtMoney(collected);
  $('kpiPaidCount').textContent = `${paid.length} paid invoice${paid.length === 1 ? '' : 's'}`;
  $('kpiOutstanding').textContent = fmtMoney(outstanding);
  $('kpiPendingCount').textContent = `${pending.length} awaiting payment`;
  $('kpiRate').textContent = `${fmtMoney(metrics.hourly)}/hr`;
  $('kpiDayRate').textContent = `${fmtMoney(metrics.dayRate)} / day target`;
  $('kpiClients').textContent = String(state.clients.length);
  $('kpiProposalsCount').textContent = `${state.proposals.length} saved proposal${state.proposals.length === 1 ? '' : 's'}`;

  // Sync studio inputs
  $('studioName').value = state.studio.name;
  $('studioTagline').value = state.studio.tagline;
  $('studioEmail').value = state.studio.email;
  $('studioWebsite').value = state.studio.website;
  $('studioCurrency').value = state.studio.currency;
  $('studioAccent').value = state.studio.accent;
  $('studioAccentHex').textContent = state.studio.accent;

  const list = $('dashInvoiceList');
  list.innerHTML = '';
  if (!state.invoices.length) {
    list.appendChild(el('p', 'muted', 'No invoices yet. Create your first invoice in Invoice Studio.'));
    return;
  }
  state.invoices.slice(0, 6).forEach(inv => {
    const totals = calcInvoiceTotal(inv);
    const row = el('div', 'list-row');
    const left = el('div');
    left.appendChild(el('div', 'list-row-title', `${inv.number} — ${inv.client}`));
    left.appendChild(el('div', 'list-row-sub', `Due ${inv.dueDate || '—'}`));

    const right = el('div', 'inline-btns');
    right.appendChild(el('span', `badge badge-${inv.status.toLowerCase()}`, inv.status));
    right.appendChild(el('strong', 'mono', fmtMoney(totals.total)));

    row.append(left, right);
    list.appendChild(row);
  });
}

// Pricing & Rate Lab
function renderPricing() {
  const p = state.pricing;
  $('rateNetGoal').value = p.netGoal;
  $('rateMonthlyExp').value = p.monthlyExp;
  $('rateTaxPct').value = p.taxPct;
  $('rateMarginPct').value = p.marginPct;
  $('rateWeeks').value = p.weeks;
  $('rateBillableHrs').value = p.billableHrs;
  $('tierBaseHours').value = p.baseHours;
  $('tierMultiplier').value = p.multiplier;

  const m = calcPricingMetrics();
  $('outHourlyRate').textContent = `${fmtMoney(m.hourly)}/hr`;
  $('outDayRate').textContent = `${fmtMoney(m.dayRate)}/day`;
  $('outMonthlyGross').textContent = `${fmtMoney(Math.round(m.monthlyGross))}/mo`;
  $('outMonthlyTax').textContent = `${fmtMoney(Math.round(m.monthlyTax))}/mo`;

  $('tier1Price').textContent = fmtMoney(m.tier1);
  $('tier2Price').textContent = fmtMoney(m.tier2);
  $('tier3Price').textContent = fmtMoney(m.tier3);

  const hrs = Math.max(1, Number(p.baseHours) || 40);
  $('tier1Eff').textContent = `≈ ${fmtMoney(Math.round(m.tier1 / hrs))}/hr effective`;
  $('tier2Eff').textContent = `≈ ${fmtMoney(Math.round(m.tier2 / (hrs * 1.15)))}/hr effective`;
  $('tier3Eff').textContent = `≈ ${fmtMoney(Math.round(m.tier3 / (hrs * 1.35)))}/hr effective`;
}

// Proposal Studio
function loadProposalToEditor(prop) {
  $('propClient').value = prop.client || '';
  $('propContact').value = prop.contact || '';
  $('propTitle').value = prop.title || '';
  $('propValidUntil').value = prop.validUntil || isoDateOffset(14);
  $('propSummary').value = prop.summary || '';
  $('propDeliverables').value = prop.deliverables || '';
  $('propTier1').value = prop.tier1 || 0;
  $('propTier2').value = prop.tier2 || 0;
  $('propTier3').value = prop.tier3 || 0;
  $('propTimeline').value = prop.timeline || '';
  $('propTerms').value = prop.terms || '';
  renderProposalPreview();
}

function getProposalFromEditor() {
  return {
    id: `prop-${Date.now()}`,
    client: $('propClient').value.trim() || 'Client Name',
    contact: $('propContact').value.trim(),
    title: $('propTitle').value.trim() || 'Project Proposal',
    validUntil: $('propValidUntil').value || isoDateOffset(14),
    summary: $('propSummary').value.trim(),
    deliverables: $('propDeliverables').value,
    tier1: Number($('propTier1').value) || 0,
    tier2: Number($('propTier2').value) || 0,
    tier3: Number($('propTier3').value) || 0,
    timeline: $('propTimeline').value,
    terms: $('propTerms').value.trim()
  };
}

function renderProposalPreview() {
  const p = getProposalFromEditor();
  $('pvPropStudio').textContent = state.studio.name;
  $('pvPropTagline').textContent = state.studio.tagline;
  $('pvPropEmail').textContent = state.studio.email;
  $('pvPropWeb').textContent = state.studio.website;
  $('pvPropDate').textContent = `Valid until ${p.validUntil}`;
  $('pvPropClient').textContent = p.client;
  $('pvPropContact').textContent = p.contact || 'Team';
  $('pvPropTitle').textContent = p.title;
  $('pvPropSummary').textContent = p.summary;
  $('pvPropTier1').textContent = fmtMoney(p.tier1);
  $('pvPropTier2').textContent = fmtMoney(p.tier2);
  $('pvPropTier3').textContent = fmtMoney(p.tier3);
  $('pvPropTerms').textContent = p.terms;

  const delivList = $('pvPropDeliverables');
  delivList.innerHTML = '';
  p.deliverables.split('\n').map(s => s.trim()).filter(Boolean).forEach(line => {
    delivList.appendChild(el('li', '', line));
  });

  const timeList = $('pvPropTimeline');
  timeList.innerHTML = '';
  p.timeline.split('\n').map(s => s.trim()).filter(Boolean).forEach(line => {
    timeList.appendChild(el('li', '', line));
  });

  const savedWrap = $('savedProposalsList');
  savedWrap.innerHTML = '';
  state.proposals.forEach(saved => {
    const chip = el('button', 'chip', `${saved.client} • ${fmtMoney(saved.tier2)}`);
    chip.type = 'button';
    chip.addEventListener('click', () => loadProposalToEditor(saved));
    savedWrap.appendChild(chip);
  });
}

// Invoice Studio
function loadInvoiceToEditor(inv) {
  editingInvoiceId = inv.id;
  $('invNumber').value = inv.number;
  $('invStatus').value = inv.status;
  $('invClient').value = inv.client;
  $('invClientEmail').value = inv.clientEmail || '';
  $('invIssueDate').value = inv.issueDate || isoDateOffset(0);
  $('invDueDate').value = inv.dueDate || isoDateOffset(14);
  $('invTaxPct').value = inv.taxPct || 0;
  $('invDiscount').value = inv.discount || 0;
  $('invNotes').value = inv.notes || '';
  currentInvoiceItems = structuredClone(inv.items || []);
  renderInvoiceItemsEditor();
  renderInvoicePreview();
}

function getInvoiceFromEditor() {
  return {
    id: editingInvoiceId || `inv-${Date.now()}`,
    number: $('invNumber').value.trim() || `INV-${Date.now().toString().slice(-4)}`,
    status: $('invStatus').value,
    client: $('invClient').value.trim() || 'Client',
    clientEmail: $('invClientEmail').value.trim(),
    issueDate: $('invIssueDate').value || isoDateOffset(0),
    dueDate: $('invDueDate').value || isoDateOffset(14),
    items: structuredClone(currentInvoiceItems),
    taxPct: Number($('invTaxPct').value) || 0,
    discount: Number($('invDiscount').value) || 0,
    notes: $('invNotes').value.trim()
  };
}

function renderInvoiceItemsEditor() {
  const wrap = $('invLineItemsEditor');
  wrap.innerHTML = '';
  currentInvoiceItems.forEach((item, idx) => {
    const row = el('div', 'line-item-row');

    const descInput = document.createElement('input');
    descInput.type = 'text';
    descInput.placeholder = 'Deliverable or service';
    descInput.value = item.desc;
    descInput.addEventListener('input', e => {
      currentInvoiceItems[idx].desc = e.target.value;
      renderInvoicePreview();
    });

    const qtyInput = document.createElement('input');
    qtyInput.type = 'number';
    qtyInput.min = '0';
    qtyInput.step = '0.5';
    qtyInput.value = item.qty;
    qtyInput.addEventListener('input', e => {
      currentInvoiceItems[idx].qty = Number(e.target.value) || 0;
      renderInvoicePreview();
    });

    const rateInput = document.createElement('input');
    rateInput.type = 'number';
    rateInput.min = '0';
    rateInput.step = '50';
    rateInput.value = item.rate;
    rateInput.addEventListener('input', e => {
      currentInvoiceItems[idx].rate = Number(e.target.value) || 0;
      renderInvoicePreview();
    });

    const delBtn = el('button', 'btn btn-danger btn-sm', '×');
    delBtn.type = 'button';
    delBtn.title = 'Remove item';
    delBtn.addEventListener('click', () => {
      currentInvoiceItems.splice(idx, 1);
      if (!currentInvoiceItems.length) currentInvoiceItems.push({ desc: '', qty: 1, rate: 0 });
      renderInvoiceItemsEditor();
      renderInvoicePreview();
    });

    row.append(descInput, qtyInput, rateInput, delBtn);
    wrap.appendChild(row);
  });
}

function renderInvoicePreview() {
  const inv = getInvoiceFromEditor();
  const totals = calcInvoiceTotal(inv);

  $('pvInvStudio').textContent = state.studio.name;
  $('pvInvEmail').textContent = `${state.studio.email} • ${state.studio.website}`;
  $('pvInvNumber').textContent = inv.number;
  $('pvInvStatus').textContent = inv.status;
  $('pvInvClient').textContent = inv.client;
  $('pvInvClientEmail').textContent = inv.clientEmail;
  $('pvInvIssue').textContent = inv.issueDate;
  $('pvInvDue').textContent = inv.dueDate;
  $('pvInvNotes').textContent = inv.notes;

  const tbody = $('pvInvItemsBody');
  tbody.innerHTML = '';
  inv.items.forEach(it => {
    const tr = document.createElement('tr');
    const amount = (Number(it.qty) || 0) * (Number(it.rate) || 0);
    tr.appendChild(el('td', '', it.desc || 'Service item'));
    tr.appendChild(el('td', 'num', String(it.qty || 0)));
    tr.appendChild(el('td', 'num', fmtMoney(it.rate, 2)));
    tr.appendChild(el('td', 'num', fmtMoney(amount, 2)));
    tbody.appendChild(tr);
  });

  $('pvInvSubtotal').textContent = fmtMoney(totals.sub, 2);
  $('pvInvDiscountRow').style.display = totals.disc > 0 ? 'flex' : 'none';
  $('pvInvDiscount').textContent = `-${fmtMoney(totals.disc, 2)}`;
  $('pvInvTaxRow').style.display = inv.taxPct > 0 ? 'flex' : 'none';
  $('pvInvTaxPct').textContent = String(inv.taxPct);
  $('pvInvTax').textContent = fmtMoney(totals.tax, 2);
  $('pvInvTotal').textContent = fmtMoney(totals.total, 2);
}

function renderInvoiceLedger() {
  const wrap = $('invoiceLedgerList');
  wrap.innerHTML = '';
  state.invoices.forEach(inv => {
    const totals = calcInvoiceTotal(inv);
    const row = el('div', 'list-row');

    const left = el('div');
    left.appendChild(el('div', 'list-row-title', `${inv.number} • ${inv.client}`));
    left.appendChild(el('div', 'list-row-sub', `${fmtMoney(totals.total)} • Due ${inv.dueDate}`));

    const right = el('div', 'inline-btns');
    const statusBtn = el('button', `badge badge-${inv.status.toLowerCase()}`, inv.status);
    statusBtn.style.border = 'none';
    statusBtn.style.cursor = 'pointer';
    statusBtn.title = 'Click to cycle status (Draft → Sent → Paid)';
    statusBtn.addEventListener('click', () => {
      const order = ['Draft', 'Sent', 'Paid', 'Overdue'];
      inv.status = order[(order.indexOf(inv.status) + 1) % order.length];
      saveState();
      renderInvoiceLedger();
      renderDashboard();
      if (editingInvoiceId === inv.id) {
        $('invStatus').value = inv.status;
        renderInvoicePreview();
      }
    });

    const editBtn = el('button', 'btn btn-ghost btn-sm', 'Edit');
    editBtn.addEventListener('click', () => loadInvoiceToEditor(inv));

    const delBtn = el('button', 'btn btn-danger btn-sm', '×');
    delBtn.addEventListener('click', () => {
      state.invoices = state.invoices.filter(x => x.id !== inv.id);
      saveState();
      renderInvoiceLedger();
      renderDashboard();
    });

    right.append(statusBtn, editBtn, delBtn);
    row.append(left, right);
    wrap.appendChild(row);
  });
}

// Scope Guard
function renderScopeGuard() {
  const base = Number($('scopeBaseBudget').value) || 0;
  const checks = Array.from(document.querySelectorAll('#scopeChecklist input[type="checkbox"]:checked'));
  const riskSum = checks.reduce((s, c) => s + (Number(c.dataset.risk) || 0), 0);
  const bufferPct = Math.min(60, 10 + Math.round(riskSum * 0.65));
  const adjusted = Math.round((base * (1 + bufferPct / 100)) / 50) * 50;

  let riskLabel = 'Low Risk';
  let deposit = '50% Upfront';
  if (riskSum >= 45) {
    riskLabel = 'High Risk — Guard Strictly';
    deposit = '60% Upfront (Non-Refundable)';
  } else if (riskSum >= 20) {
    riskLabel = 'Elevated Risk';
    deposit = '50% Upfront + Milestone Gates';
  }

  $('scopeRiskLabel').textContent = riskLabel;
  $('scopeBufferPct').textContent = `+${bufferPct}%`;
  $('scopeAdjustedQuote').textContent = fmtMoney(adjusted);
  $('scopeDepositPct').textContent = deposit;

  const clauses = checks.map((c, i) => `${i + 1}. ${c.dataset.clause}`);
  if (!clauses.length) {
    clauses.push('1. Project includes two (2) consolidated revision rounds. Additional work is quoted via a written Change Order before execution.');
  }
  $('scopeClausesOut').value = clauses.join('\n\n');
}

// Client Vault
function renderClients() {
  const wrap = $('clientsList');
  wrap.innerHTML = '';
  if (!state.clients.length) {
    wrap.appendChild(el('p', 'muted', 'No clients added yet.'));
    return;
  }
  state.clients.forEach(c => {
    const billed = state.invoices
      .filter(i => i.client.toLowerCase() === c.company.toLowerCase())
      .reduce((s, i) => s + calcInvoiceTotal(i).total, 0);

    const row = el('div', 'list-row');
    const left = el('div');
    left.appendChild(el('div', 'list-row-title', `${c.company} — ${c.contact}`));
    left.appendChild(el('div', 'list-row-sub', `${c.email || 'No email'} • ${c.notes || 'No notes'}`));

    const right = el('div', 'inline-btns');
    right.appendChild(el('span', 'badge badge-sent', c.stage));
    right.appendChild(el('span', 'mono', fmtMoney(billed)));
    const delBtn = el('button', 'btn btn-danger btn-sm', '×');
    delBtn.addEventListener('click', () => {
      state.clients = state.clients.filter(x => x.id !== c.id);
      saveState();
      renderClients();
      renderDashboard();
    });
    right.appendChild(delBtn);

    row.append(left, right);
    wrap.appendChild(row);
  });
}

// Wire up events
function init() {
  applyThemeAndBrand();

  // Nav & Jump buttons
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
  document.querySelectorAll('[data-jump]').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.jump));
  });

  // Theme Toggle
  $('btnThemeToggle').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState();
    applyThemeAndBrand();
  });

  // Backup Export / Import
  $('btnExportBackup').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studiokit-backup-${isoDateOffset(0)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  $('inputImportBackup').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object' || !parsed.studio) throw new Error('Invalid backup');
      state = { ...structuredClone(DEFAULT_STATE), ...parsed };
      saveState();
      applyThemeAndBrand();
      renderDashboard();
      alert('StudioKit backup restored successfully.');
    } catch {
      alert('Could not read that JSON backup file.');
    }
    e.target.value = '';
  });

  // Studio Profile Save
  $('studioAccent').addEventListener('input', e => {
    $('studioAccentHex').textContent = e.target.value;
    document.documentElement.style.setProperty('--accent', e.target.value);
  });

  $('btnSaveStudio').addEventListener('click', () => {
    state.studio = {
      name: $('studioName').value.trim() || 'My Studio',
      tagline: $('studioTagline').value.trim(),
      email: $('studioEmail').value.trim(),
      website: $('studioWebsite').value.trim(),
      currency: $('studioCurrency').value,
      accent: $('studioAccent').value
    };
    saveState();
    applyThemeAndBrand();
    renderDashboard();
    $('studioSaveMsg').textContent = 'Saved ✓';
    setTimeout(() => { $('studioSaveMsg').textContent = ''; }, 2000);
  });

  // Pricing inputs
  const pricingMap = [
    ['rateNetGoal', 'netGoal'],
    ['rateMonthlyExp', 'monthlyExp'],
    ['rateTaxPct', 'taxPct'],
    ['rateMarginPct', 'marginPct'],
    ['rateWeeks', 'weeks'],
    ['rateBillableHrs', 'billableHrs'],
    ['tierBaseHours', 'baseHours'],
    ['tierMultiplier', 'multiplier']
  ];
  pricingMap.forEach(([id, key]) => {
    $(id).addEventListener('input', e => {
      state.pricing[key] = Number(e.target.value) || 0;
      saveState();
      renderPricing();
    });
  });

  $('btnPushTiers').addEventListener('click', () => {
    const m = calcPricingMetrics();
    $('propTier1').value = m.tier1;
    $('propTier2').value = m.tier2;
    $('propTier3').value = m.tier3;
    switchView('proposal');
  });

  // Proposal inputs
  ['propClient', 'propContact', 'propTitle', 'propValidUntil', 'propSummary', 'propDeliverables', 'propTier1', 'propTier2', 'propTier3', 'propTimeline', 'propTerms']
    .forEach(id => $(id).addEventListener('input', renderProposalPreview));

  $('btnSaveProposal').addEventListener('click', () => {
    const prop = getProposalFromEditor();
    state.proposals.unshift(prop);
    saveState();
    renderProposalPreview();
    renderDashboard();
  });

  $('btnProposalToInvoice').addEventListener('click', () => {
    const prop = getProposalFromEditor();
    const nextNum = `INV-${new Date().getFullYear()}-${String(state.invoices.length + 1).padStart(3, '0')}`;
    const deposit = Math.round(prop.tier2 * 0.5);
    loadInvoiceToEditor({
      id: null,
      number: nextNum,
      status: 'Draft',
      client: prop.client,
      clientEmail: '',
      issueDate: isoDateOffset(0),
      dueDate: isoDateOffset(14),
      items: [{ desc: `${prop.title} — 50% Kickoff Deposit (Recommended Tier)`, qty: 1, rate: deposit }],
      taxPct: 0,
      discount: 0,
      notes: '50% kickoff deposit to reserve start date. Thank you!'
    });
    switchView('invoice');
  });

  $('btnPrintProposal').addEventListener('click', () => window.print());

  // Invoice controls
  ['invNumber', 'invStatus', 'invClient', 'invClientEmail', 'invIssueDate', 'invDueDate', 'invTaxPct', 'invDiscount', 'invNotes']
    .forEach(id => $(id).addEventListener('input', renderInvoicePreview));

  $('btnAddLineItem').addEventListener('click', () => {
    currentInvoiceItems.push({ desc: '', qty: 1, rate: 0 });
    renderInvoiceItemsEditor();
    renderInvoicePreview();
  });

  $('btnNewInvoice').addEventListener('click', () => {
    const nextNum = `INV-${new Date().getFullYear()}-${String(state.invoices.length + 1).padStart(3, '0')}`;
    loadInvoiceToEditor({
      id: null,
      number: nextNum,
      status: 'Draft',
      client: '',
      clientEmail: '',
      issueDate: isoDateOffset(0),
      dueDate: isoDateOffset(14),
      items: [{ desc: 'Consulting & Implementation', qty: 1, rate: 1500 }],
      taxPct: 0,
      discount: 0,
      notes: 'Pay via ACH/Wire or payment link. Net 14.'
    });
  });

  $('btnSaveInvoice').addEventListener('click', () => {
    const inv = getInvoiceFromEditor();
    const existingIdx = state.invoices.findIndex(x => x.id === inv.id);
    if (existingIdx >= 0) {
      state.invoices[existingIdx] = inv;
    } else {
      state.invoices.unshift(inv);
      editingInvoiceId = inv.id;
    }
    saveState();
    renderInvoiceLedger();
    renderDashboard();
  });

  $('btnPrintInvoice').addEventListener('click', () => window.print());

  // Scope Guard
  $('scopeBaseBudget').addEventListener('input', renderScopeGuard);
  document.querySelectorAll('#scopeChecklist input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', renderScopeGuard);
  });

  $('btnCopyClauses').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('scopeClausesOut').value);
      $('scopeMsg').textContent = 'Copied to clipboard ✓';
    } catch {
      $('scopeClausesOut').select();
      $('scopeMsg').textContent = 'Selected — press Ctrl/Cmd+C';
    }
    setTimeout(() => { $('scopeMsg').textContent = ''; }, 2200);
  });

  $('btnAppendClauses').addEventListener('click', () => {
    const current = $('propTerms').value.trim();
    const extra = $('scopeClausesOut').value.trim();
    $('propTerms').value = current ? `${current}\n\n${extra}` : extra;
    switchView('proposal');
  });

  // Clients
  $('btnAddClient').addEventListener('click', () => {
    const company = $('cliCompany').value.trim();
    if (!company) return;
    state.clients.unshift({
      id: `cli-${Date.now()}`,
      company,
      contact: $('cliContact').value.trim() || 'Primary Contact',
      email: $('cliEmail').value.trim(),
      stage: $('cliStage').value,
      notes: $('cliNotes').value.trim()
    });
    saveState();
    $('cliCompany').value = '';
    $('cliContact').value = '';
    $('cliEmail').value = '';
    $('cliNotes').value = '';
    renderClients();
    renderDashboard();
  });

  // Initialize first views
  if (state.proposals[0]) loadProposalToEditor(state.proposals[0]);
  if (state.invoices[1]) loadInvoiceToEditor(state.invoices[1]);
  else if (state.invoices[0]) loadInvoiceToEditor(state.invoices[0]);
  renderDashboard();
  renderPricing();
  renderScopeGuard();
}

document.addEventListener('DOMContentLoaded', init);
