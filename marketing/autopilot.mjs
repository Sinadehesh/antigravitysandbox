#!/usr/bin/env node
/**
 * StudioKit OS — Automated Daily Marketing Dispatcher (Zero Dependencies)
 *
 * Usage:
 *   node marketing/autopilot.mjs --dry-run --day=1
 *   SOCIAL_WEBHOOK_URL=https://hook.make.com/... SITE_URL=https://... node marketing/autopilot.mjs
 *
 * Works with GitHub Actions (.github/workflows/marketing-autopilot.yml) to automatically
 * dispatch 1 scheduled social/community post per day to Make.com, Zapier, n8n, Buffer,
 * Slack, or Discord webhooks—cycling seamlessly across the 30-day content calendar.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CALENDAR_PATH = path.join(__dirname, 'content-calendar.json');
const LOG_PATH = path.join(__dirname, 'autopilot-log.json');

const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const dayFlag = args.find(a => a.startsWith('--day='));

function loadConfig() {
  const localCfgPath = path.join(__dirname, 'config.json');
  const exampleCfgPath = path.join(__dirname, 'config.example.json');
  const fileCfg = fs.existsSync(localCfgPath)
    ? JSON.parse(fs.readFileSync(localCfgPath, 'utf8'))
    : JSON.parse(fs.readFileSync(exampleCfgPath, 'utf8'));

  return {
    siteUrl: process.env.SITE_URL || fileCfg.siteUrl,
    launchStartDate: process.env.LAUNCH_START_DATE || fileCfg.launchStartDate,
    socialWebhookUrl: process.env.SOCIAL_WEBHOOK_URL || fileCfg.socialWebhookUrl
  };
}

function getTargetDay(calendarLength, startDateStr) {
  if (dayFlag) {
    const n = Number(dayFlag.split('=')[1]);
    if (Number.isFinite(n) && n >= 1) return ((n - 1) % calendarLength) + 1;
  }
  const start = new Date(`${startDateStr}T00:00:00Z`);
  const today = new Date();
  const diffDays = Math.max(0, Math.floor((today - start) / (1000 * 60 * 60 * 24)));
  return (diffDays % calendarLength) + 1;
}

function readLog() {
  if (!fs.existsSync(LOG_PATH)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOG_PATH, 'utf8'));
  } catch {
    return [];
  }
}

async function main() {
  const cfg = loadConfig();
  const calendar = JSON.parse(fs.readFileSync(CALENDAR_PATH, 'utf8'));
  const targetDay = getTargetDay(calendar.length, cfg.launchStartDate);
  const entry = calendar.find(item => item.day === targetDay) || calendar[0];
  const todayIso = new Date().toISOString().slice(0, 10);

  const renderedBody = entry.body.replaceAll('{{SITE_URL}}', cfg.siteUrl.replace(/\/$/, ''));
  const payload = {
    date: todayIso,
    day: entry.day,
    channel: entry.channel,
    theme: entry.theme,
    title: entry.title,
    text: renderedBody,
    // Convenience fields for Discord/Slack webhooks
    content: `**[Day ${entry.day} • ${entry.channel}] ${entry.title}**\n\n${renderedBody}`
  };

  if (isDryRun) {
    console.log('=== StudioKit Marketing Autopilot (DRY RUN) ===');
    console.log(`Date:    ${payload.date}`);
    console.log(`Day:     ${payload.day} of ${calendar.length}`);
    console.log(`Channel: ${payload.channel}`);
    console.log(`Theme:   ${payload.theme}`);
    console.log(`Title:   ${payload.title}`);
    console.log('\n--- Post Copy ---\n');
    console.log(payload.text);
    console.log('\n--- Status: Dry run succeeded (no external request sent). ---');
    return;
  }

  const log = readLog();
  if (log.some(r => r.date === todayIso && r.day === entry.day)) {
    console.log(`Already dispatched Day ${entry.day} on ${todayIso}. Skipping duplicate send.`);
    return;
  }

  if (!cfg.socialWebhookUrl) {
    console.error('Error: SOCIAL_WEBHOOK_URL is not configured. Set it in env or marketing/config.json (or use --dry-run).');
    process.exit(1);
  }

  const res = await fetch(cfg.socialWebhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(`Webhook dispatch failed (${res.status}): ${errText}`);
    process.exit(1);
  }

  log.push({ date: todayIso, day: entry.day, channel: entry.channel, title: entry.title, sentAt: new Date().toISOString() });
  fs.writeFileSync(LOG_PATH, JSON.stringify(log, null, 2));
  console.log(`Dispatched Day ${entry.day} (${entry.channel}) successfully.`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
