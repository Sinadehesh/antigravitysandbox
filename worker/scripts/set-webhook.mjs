#!/usr/bin/env node
// Registers your Cloudflare Worker as the Telegram Bot webhook AND sets Telegram's
// native "/" autocomplete command menu (setMyCommands) in one command.
// Usage:
//   TELEGRAM_BOT_TOKEN=123:abc WORKER_URL=https://venuetext-bar.workers.dev TELEGRAM_WEBHOOK_SECRET=xyz npm --prefix worker run webhook

const token = process.env.TELEGRAM_BOT_TOKEN;
const workerUrl = (process.env.WORKER_URL || "").replace(/\/+$/, "");
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

if (!token || !workerUrl) {
  console.error("Missing TELEGRAM_BOT_TOKEN or WORKER_URL.");
  console.error("Example: TELEGRAM_BOT_TOKEN=123:abc WORKER_URL=https://venuetext-bar.workers.dev TELEGRAM_WEBHOOK_SECRET=xyz npm --prefix worker run webhook");
  process.exit(1);
}

const BOT_COMMANDS = [
  { command: "price", description: "Change price: /price Aperol Spritz 6.00" },
  { command: "soldout", description: "Mark item sold out: /soldout Mojito" },
  { command: "back", description: "Restore sold-out item: /back Mojito" },
  { command: "hours", description: "View or edit hours: /hours Fri,Sat 08:00-23:30" },
  { command: "special", description: "Holiday hours: /special 2026-12-25 closed Natale" },
  { command: "banner", description: "Top notice bar: /banner Jazz tonight | /banner off" },
  { command: "add", description: "Add item: /add Cat | IT | EN | 5.50 | 12" },
  { command: "remove", description: "Remove item: /remove Mojito" },
  { command: "menu", description: "View current live menu & prices" },
  { command: "status", description: "Check live site & last update" },
  { command: "undo", description: "Undo the last published change" },
  { command: "help", description: "Show quick-start guide & examples" },
];

const webhookUrl = `${workerUrl}/telegram/webhook`;
const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    url: webhookUrl,
    ...(secret ? { secret_token: secret } : {}),
    allowed_updates: ["message", "callback_query"],
  }),
});

const body = await res.json();
if (!res.ok || !body.ok) {
  console.error("Failed to set webhook:", body);
  process.exit(1);
}
console.log(`Telegram webhook registered -> ${webhookUrl}`);

const cmdRes = await fetch(`https://api.telegram.org/bot${token}/setMyCommands`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ commands: BOT_COMMANDS }),
});
const cmdBody = await cmdRes.json();
if (!cmdRes.ok || !cmdBody.ok) {
  console.warn("Warning: webhook set, but setMyCommands failed:", cmdBody);
} else {
  console.log(`Registered ${BOT_COMMANDS.length} native Telegram "/" menu commands.`);
}
