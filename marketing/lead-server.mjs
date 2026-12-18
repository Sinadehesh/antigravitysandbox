#!/usr/bin/env node
/**
 * StudioKit OS — Lightweight Lead Capture & Automated 7-Day Email Drip Worker
 * Zero external dependencies.
 *
 * Endpoints:
 *   GET  /api/health  -> Health check + subscriber count
 *   POST /api/leads   -> Accepts { name, email, source }, stores lead, sends Email #1 via Resend (if configured)
 *
 * Cron / CLI Mode:
 *   node marketing/lead-server.mjs --process-drips
 *   Checks all stored leads and sends any due follow-up emails (Days 1, 3, 4, 5, 6, 7).
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');
const SEQUENCE_FILE = path.join(__dirname, 'emails', 'sequence.json');

const PORT = Number(process.env.PORT || 8787);
const SITE_URL = (process.env.SITE_URL || 'https://studiokit.yourdomain.com').replace(/\/$/, '');
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const FROM_EMAIL = process.env.FROM_EMAIL || 'StudioKit <hello@yourdomain.com>';

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(LEADS_FILE)) fs.writeFileSync(LEADS_FILE, '[]');
}

function readLeads() {
  ensureStore();
  return JSON.parse(fs.readFileSync(LEADS_FILE, 'utf8'));
}

function writeLeads(leads) {
  ensureStore();
  fs.writeFileSync(LEADS_FILE, JSON.stringify(leads, null, 2));
}

function readSequence() {
  return JSON.parse(fs.readFileSync(SEQUENCE_FILE, 'utf8'));
}

async function sendEmail(to, subject, text) {
  if (!RESEND_API_KEY) {
    console.log(`[Email Preview] To: ${to} | Subject: ${subject}`);
    return { delivered: false, previewOnly: true };
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ from: FROM_EMAIL, to, subject, text })
  });

  if (!res.ok) {
    throw new Error(`Resend API error ${res.status}: ${await res.text()}`);
  }
  return { delivered: true };
}

function renderTemplate(str, lead) {
  return str
    .replaceAll('{{NAME}}', lead.name || 'there')
    .replaceAll('{{SITE_URL}}', SITE_URL);
}

async function processDueDrips() {
  const leads = readLeads();
  const sequence = readSequence();
  const now = Date.now();
  let sentCount = 0;

  for (const lead of leads) {
    lead.sentIds = lead.sentIds || [];
    const daysSinceSignup = Math.floor((now - new Date(lead.createdAt).getTime()) / (1000 * 60 * 60 * 24));

    for (const email of sequence) {
      if (lead.sentIds.includes(email.id)) continue;
      if (daysSinceSignup >= email.dayOffset) {
        const subject = renderTemplate(email.subject, lead);
        const body = renderTemplate(email.body, lead);
        await sendEmail(lead.email, subject, body);
        lead.sentIds.push(email.id);
        sentCount++;
      }
    }
  }

  writeLeads(leads);
  console.log(`Processed drips for ${leads.length} subscriber(s). Dispatched ${sentCount} email(s).`);
}

if (process.argv.includes('--process-drips')) {
  processDueDrips().catch(err => {
    console.error(err);
    process.exit(1);
  });
} else {
  const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    if (req.method === 'GET' && req.url === '/api/health') {
      const leads = readLeads();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: true, subscribers: leads.length, resendConfigured: Boolean(RESEND_API_KEY) }));
    }

    if (req.method === 'POST' && req.url === '/api/leads') {
      let raw = '';
      req.on('data', chunk => {
        raw += chunk;
        if (raw.length > 10_000) req.destroy();
      });
      req.on('end', async () => {
        try {
          const { name = '', email = '', source = 'website' } = JSON.parse(raw || '{}');
          const cleanEmail = String(email).trim().toLowerCase();
          if (!cleanEmail || !cleanEmail.includes('@')) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            return res.end(JSON.stringify({ error: 'Valid email is required.' }));
          }

          const leads = readLeads();
          let lead = leads.find(l => l.email === cleanEmail);
          if (!lead) {
            lead = {
              id: `lead-${Date.now()}`,
              name: String(name).trim() || 'there',
              email: cleanEmail,
              source,
              createdAt: new Date().toISOString(),
              sentIds: []
            };
            leads.push(lead);
          }

          const firstEmail = readSequence()[0];
          if (firstEmail && !lead.sentIds.includes(firstEmail.id)) {
            await sendEmail(
              lead.email,
              renderTemplate(firstEmail.subject, lead),
              renderTemplate(firstEmail.body, lead)
            );
            lead.sentIds.push(firstEmail.id);
          }

          writeLeads(leads);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, id: lead.id }));
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        }
      });
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  });

  server.listen(PORT, () => {
    console.log(`StudioKit Lead Server listening on http://localhost:${PORT}`);
    console.log(`Resend API: ${RESEND_API_KEY ? 'CONFIGURED' : 'PREVIEW MODE (set RESEND_API_KEY to send live emails)'}`);
  });
}
