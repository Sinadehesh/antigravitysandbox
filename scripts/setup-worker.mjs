#!/usr/bin/env node
// VenueText Kit — Guided Cloudflare Worker + Telegram Bot Onboarding Wizard
// Automates:
//   1) Checking worker dependencies & Cloudflare Wrangler login
//   2) Creating KV namespace (VENUE_KV) and patching worker/wrangler.toml
//   3) Verifying Telegram bot token via getMe & saving @handle to site.config.json
//   4) Auto-generating secure TELEGRAM_WEBHOOK_SECRET & ADMIN_TOKEN
//   5) Uploading secrets to Cloudflare via stdin (never exposed in shell history)
//   6) Deploying Worker, seeding KV from menu.json + site.config.json
//   7) Registering Telegram webhook + native "/" autocomplete commands (setMyCommands)
//   8) Writing liveData & liveReviews into site.config.json
//
// Usage:
//   npm run setup:worker

import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const workerDir = join(root, "worker");
const cfgPath = join(root, "site.config.json");
const wranglerPath = join(workerDir, "wrangler.toml");

function runCapture(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    cwd: opts.cwd || workerDir,
    input: opts.stdin,
    encoding: "utf8",
    stdio: opts.inherit ? "inherit" : ["pipe", "pipe", "pipe"],
    env: { ...process.env, ...(opts.env || {}) },
  });
  return res;
}

function putSecret(name, value) {
  const res = runCapture("npx", ["wrangler", "secret", "put", name], { stdin: `${value}\n` });
  if (res.status !== 0) {
    throw new Error(`Failed to set secret ${name}: ${res.stderr || res.stdout}`);
  }
  console.log(`  ✔ Secret set: ${name}`);
}

const rl = createInterface({ input, output });
const ask = async (label, fallback = "") => {
  const suffix = fallback ? ` [${fallback}]` : "";
  const ans = (await rl.question(`  ${label}${suffix}: `)).trim();
  return ans || fallback;
};

console.log("\n=== VenueText Kit — Telegram & Cloudflare Worker Setup Wizard ===\n");

try {
  // 1. Ensure worker dependencies exist
  if (!existsSync(join(workerDir, "node_modules"))) {
    console.log("Installing worker dependencies (npm --prefix worker install)...");
    const inst = runCapture("npm", ["install"], { inherit: true });
    if (inst.status !== 0) throw new Error("npm install in worker/ failed.");
  }

  // 2. Check Wrangler auth
  const whoami = runCapture("npx", ["wrangler", "whoami"]);
  if (whoami.status !== 0 || /not authenticated/i.test(whoami.stdout + whoami.stderr)) {
    console.log("You are not logged in to Cloudflare Wrangler yet. Opening login...");
    const login = runCapture("npx", ["wrangler", "login"], { inherit: true });
    if (login.status !== 0) throw new Error("Cloudflare login failed. Run `cd worker && npx wrangler login` and retry.");
  } else {
    console.log("  ✔ Cloudflare Wrangler authenticated");
  }

  const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
  let toml = readFileSync(wranglerPath, "utf8");

  // 3. Create KV namespace if still placeholder
  if (toml.includes("REPLACE_WITH_YOUR_KV_NAMESPACE_ID")) {
    console.log("\nCreating Cloudflare KV namespace (VENUE_KV)...");
    const kv = runCapture("npx", ["wrangler", "kv", "namespace", "create", "VENUE_KV"]);
    const combined = `${kv.stdout}\n${kv.stderr}`;
    const idMatch = combined.match(/id\s*=\s*"([a-f0-9]{32})"/i) || combined.match(/"id"\s*:\s*"([a-f0-9]{32})"/i);
    if (kv.status !== 0 || !idMatch) {
      console.error(combined);
      throw new Error("Could not auto-create KV namespace. Create it manually and paste the ID into worker/wrangler.toml.");
    }
    toml = toml.replace("REPLACE_WITH_YOUR_KV_NAMESPACE_ID", idMatch[1]);
    writeFileSync(wranglerPath, toml);
    console.log(`  ✔ Created KV namespace ${idMatch[1]} and patched worker/wrangler.toml`);
  } else {
    console.log("  ✔ KV namespace already configured in worker/wrangler.toml");
  }

  // 4. Telegram Bot Token + auto-discover @username
  console.log("\nTelegram Bot setup (create one in 30s via @BotFather -> /newbot):");
  const botToken = await ask("TELEGRAM_BOT_TOKEN");
  if (!botToken || !botToken.includes(":")) throw new Error("A valid TELEGRAM_BOT_TOKEN (e.g. 123456:ABC...) is required.");

  let botHandle = cfg.telegramBot || "";
  try {
    const meRes = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
    const me = await meRes.json();
    if (!meRes.ok || !me.ok) throw new Error(me.description || "Invalid bot token");
    botHandle = `@${me.result.username}`;
    console.log(`  ✔ Verified Telegram bot: ${botHandle} (${me.result.first_name})`);
  } catch (err) {
    throw new Error(`Telegram getMe failed: ${err.message}`);
  }

  console.log("\n  Tip: Find the venue owner's numeric Telegram chat ID via @userinfobot (or message the bot once after deploy).");
  const allowedChatIds = await ask("ALLOWED_CHAT_IDS (comma-separated numeric IDs)");
  if (!allowedChatIds) throw new Error("At least one numeric chat ID is required for ALLOWED_CHAT_IDS.");

  const vercelHook = await ask("VERCEL_DEPLOY_HOOK URL (optional, press Enter to skip)", "");

  console.log("\n  Optional AI natural-language parser (free slash commands always work at €0):");
  const aiProvider = await ask("AI_PROVIDER (openai | gemini | anthropic | none)", "openai");
  const aiKey = aiProvider === "none" ? "" : await ask("AI_API_KEY (leave blank for slash commands only)", "");

  const googleKey = await ask("GOOGLE_PLACES_API_KEY (optional, for live Google reviews)", "");
  const googlePlaceId = googleKey ? await ask("GOOGLE_PLACE_ID") : "";

  // Update AI_PROVIDER in wrangler.toml if changed
  if (["openai", "gemini", "anthropic", "none"].includes(aiProvider)) {
    toml = toml.replace(/^AI_PROVIDER\s*=\s*"[^"]*"/m, `AI_PROVIDER = "${aiProvider}"`);
    writeFileSync(wranglerPath, toml);
  }

  // 5. Generate strong random tokens & push secrets
  const webhookSecret = randomBytes(24).toString("hex");
  const adminToken = randomBytes(24).toString("hex");

  console.log("\nUploading secrets to Cloudflare Workers...");
  putSecret("TELEGRAM_BOT_TOKEN", botToken);
  putSecret("TELEGRAM_WEBHOOK_SECRET", webhookSecret);
  putSecret("ALLOWED_CHAT_IDS", allowedChatIds);
  putSecret("ADMIN_TOKEN", adminToken);
  if (vercelHook) putSecret("VERCEL_DEPLOY_HOOK", vercelHook);
  if (aiKey) putSecret("AI_API_KEY", aiKey);
  if (googleKey) putSecret("GOOGLE_PLACES_API_KEY", googleKey);
  if (googlePlaceId) putSecret("GOOGLE_PLACE_ID", googlePlaceId);

  // 6. Deploy worker
  console.log("\nDeploying Cloudflare Worker...");
  const dep = runCapture("npx", ["wrangler", "deploy"]);
  const depOut = `${dep.stdout}\n${dep.stderr}`;
  if (dep.status !== 0) {
    console.error(depOut);
    throw new Error("wrangler deploy failed.");
  }
  const urlMatch = depOut.match(/https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/i);
  const workerUrl = (await ask("Deployed Worker URL", urlMatch ? urlMatch[0] : "")).replace(/\/+$/, "");
  if (!workerUrl) throw new Error("Worker URL is required to seed KV and register webhook.");
  console.log(`  ✔ Worker live at ${workerUrl}`);

  // 7. Seed KV from menu.json + site.config.json
  console.log("\nSeeding KV from menu.json + site.config.json...");
  const seed = runCapture("node", ["scripts/seed.mjs"], {
    env: { WORKER_URL: workerUrl, ADMIN_TOKEN: adminToken },
    inherit: true,
  });
  if (seed.status !== 0) throw new Error("Seeding KV failed.");

  // 8. Register Telegram webhook + native "/" commands
  console.log("\nRegistering Telegram webhook & bot command menu...");
  const wh = runCapture("node", ["scripts/set-webhook.mjs"], {
    env: { TELEGRAM_BOT_TOKEN: botToken, WORKER_URL: workerUrl, TELEGRAM_WEBHOOK_SECRET: webhookSecret },
    inherit: true,
  });
  if (wh.status !== 0) throw new Error("Registering Telegram webhook failed.");

  // 9. Update site.config.json
  cfg.telegramBot = botHandle;
  cfg.liveData = `${workerUrl}/api/site.json`;
  cfg.liveReviews = `${workerUrl}/api/reviews.json`;
  writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");

  console.log("\n=== Done! Your Telegram-Edited Website Backend Is Live ===");
  console.log(`  • Worker API:   ${cfg.liveData}`);
  console.log(`  • Telegram Bot: ${botHandle} (send /start to test!)`);
  console.log("  • Next: run `npm run verify && npm run doctor` then push to Vercel.\n");
} catch (err) {
  console.error(`\nSetup stopped: ${err.message}\n`);
  process.exit(1);
} finally {
  rl.close();
}
