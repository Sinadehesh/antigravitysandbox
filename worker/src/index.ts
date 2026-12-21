// VenueText Kit — Telegram-Edit Cloudflare Worker
// Endpoints:
//   GET  /health            -> worker health check
//   GET  /api/site.json     -> live menu, hours, special days & banner for build.mjs
//   GET  /api/reviews.json  -> cached live Google reviews for Reviews.tsx
//   POST /telegram/webhook  -> Telegram Bot webhook (confirm-before-publish workflow)
//   POST /admin/seed        -> Bearer-protected seed endpoint to initialize KV from JSON

import { applyOperations, formatCents } from "./apply.ts";
import { parseNaturalLanguage, parseSlashCommand } from "./parser.ts";
import { getLiveReviews } from "./reviews.ts";
import { answerCallback, editMessage, isAuthorizedChat, sendMessage, verifyWebhookSecret } from "./telegram.ts";
import type { Env, PendingProposal, VenueData } from "./types.ts";

const DATA_KEY = "venue:data";
const HISTORY_KEY = "venue:history";
const MAX_HISTORY = 10;
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS },
  });
}

async function loadVenueData(env: Env): Promise<VenueData | null> {
  return (await env.VENUE_KV.get(DATA_KEY, "json")) as VenueData | null;
}

async function saveWithHistory(env: Env, current: VenueData, next: VenueData): Promise<void> {
  const history = ((await env.VENUE_KV.get(HISTORY_KEY, "json")) as VenueData[] | null) || [];
  history.unshift(current);
  if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
  await Promise.all([
    env.VENUE_KV.put(DATA_KEY, JSON.stringify(next)),
    env.VENUE_KV.put(HISTORY_KEY, JSON.stringify(history)),
  ]);
}

async function triggerSiteRebuild(env: Env): Promise<boolean> {
  if (!env.VERCEL_DEPLOY_HOOK) return false;
  try {
    const res = await fetch(env.VERCEL_DEPLOY_HOOK, { method: "POST" });
    return res.ok;
  } catch (err) {
    console.error("Deploy hook failed:", err);
    return false;
  }
}

function helpText(venueName: string): string {
  return [
    `${venueName} — Live Website Editor`,
    "",
    "Text a natural message (IT or EN) or tap the Menu button (/) for instant commands:",
    "• /price Aperol Spritz 6.00",
    "• /soldout Mojito  (or /86 Mojito)",
    "• /back Mojito",
    "• /add Cocktail | Spritz Veneziano | Venetian Spritz | 5.50 | 12",
    "• /remove Mojito",
    "• /hours Fri,Sat 08:00-23:30  (or /hours Mon closed)",
    "• /special 2026-12-25 closed Natale | Christmas",
    "• /banner Live jazz tonight at 20:00  (or /banner off)",
    "• /menu  |  /hours  |  /status  |  /undo",
    "",
    "Every edit shows a preview first — nothing goes live until you tap ✅ Publish Live.",
  ].join("\n");
}

function quickButtons() {
  return [
    [
      { text: "📋 View Menu", callback_data: "quick:menu" },
      { text: "🕒 Opening Hours", callback_data: "quick:hours" },
    ],
    [
      { text: "📊 Site Status", callback_data: "quick:status" },
      { text: "💡 Copy-Paste Examples", callback_data: "quick:examples" },
    ],
  ];
}

function examplesText(venueName: string): string {
  return [
    `${venueName} — Quick Copy-Paste Examples`,
    "",
    "1) Update a price:",
    "/price Aperol Spritz 6.00",
    "",
    "2) Mark an item sold out (86 it):",
    "/soldout Mojito",
    "",
    "3) Bring it back:",
    "/back Mojito",
    "",
    "4) Holiday closure:",
    "/special 2026-12-25 closed Chiuso per Natale | Closed for Christmas",
    "",
    "5) Live announcement banner:",
    "/banner Musica dal vivo alle 20:00 | Live music at 8pm",
    "/banner off",
    "",
    "Tip: Nothing changes until you tap ✅ Publish Live, and /undo reverts your last publish.",
  ].join("\n");
}

function formatStatusSummary(venueName: string, data: VenueData): string {
  const count = data.menu.categories.reduce((acc, c) => acc + c.items.length, 0);
  const soldOut = data.menu.categories.flatMap((c) => c.items).filter((i) => i.available === false).length;
  const banner = data.notice?.en?.text || data.notice?.it?.text || "Off";
  return `${venueName} Status\n• Last update: ${data.updatedAt}\n• Menu items: ${count} (${soldOut} sold out)\n• Special days: ${data.special.length}\n• Top banner: ${banner}`;
}

function formatMenuSummary(data: VenueData): string {
  const lines = ["Current Menu:"];
  for (const cat of data.menu.categories) {
    lines.push(`\n${cat.it} (${cat.items.length})`);
    for (const item of cat.items) {
      const flag = item.available === false ? " [SOLD OUT]" : "";
      lines.push(`  • ${item.it} — ${formatCents(item.price)}${flag}`);
    }
  }
  return lines.join("\n").slice(0, 3900);
}

function formatHoursSummary(data: VenueData): string {
  const lines = ["Weekly Opening Hours:"];
  for (let d = 0; d < 7; d++) {
    const slots = data.hours.filter((h) => h.day === d);
    lines.push(`• ${DAY_NAMES[d]}: ${slots.length ? slots.map((s) => `${s.opens}-${s.closes}`).join(", ") : "Closed"}`);
  }
  if (data.special.length) {
    lines.push("\nSpecial Days:");
    for (const s of data.special) {
      lines.push(`• ${s.date}: ${s.opens ? `${s.opens}-${s.closes}` : "Closed"}${s.noteEn ? ` (${s.noteEn})` : ""}`);
    }
  }
  return lines.join("\n");
}

interface TelegramUpdate {
  message?: {
    chat: { id: number };
    from?: { id: number };
    text?: string;
  };
  callback_query?: {
    id: string;
    data?: string;
    message?: { message_id: number; chat: { id: number } };
  };
}

async function handleTelegram(update: TelegramUpdate, env: Env): Promise<void> {
  const venueName = env.VENUE_NAME || "Your Venue";

  // 1. Handle inline button press (Confirm / Cancel)
  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message?.chat.id;
    const messageId = cq.message?.message_id;
    if (!chatId || !messageId || !isAuthorizedChat(chatId, env)) {
      await answerCallback(env, cq.id, "Unauthorized");
      return;
    }

    const [action, proposalId] = (cq.data || "").split(":");

    if (action === "quick") {
      await answerCallback(env, cq.id);
      if (proposalId === "examples") {
        await sendMessage(env, chatId, examplesText(venueName));
        return;
      }
      const data = await loadVenueData(env);
      if (!data) {
        await sendMessage(env, chatId, "Venue database is empty. Run `npm --prefix worker run seed` first.");
        return;
      }
      if (proposalId === "menu") await sendMessage(env, chatId, formatMenuSummary(data));
      else if (proposalId === "hours") await sendMessage(env, chatId, formatHoursSummary(data));
      else if (proposalId === "status") await sendMessage(env, chatId, formatStatusSummary(venueName, data));
      return;
    }

    const key = `pending:${proposalId}`;
    const proposal = (await env.VENUE_KV.get(key, "json")) as PendingProposal | null;

    if (!proposal || proposal.chatId !== String(chatId)) {
      await answerCallback(env, cq.id, "Expired");
      await editMessage(env, chatId, messageId, "This preview has expired. Please send your edit again.");
      return;
    }

    await env.VENUE_KV.delete(key);

    if (action === "cancel") {
      await answerCallback(env, cq.id, "Cancelled");
      await editMessage(env, chatId, messageId, "Cancelled. Nothing was changed on the website.");
      return;
    }

    if (action === "publish") {
      const current = await loadVenueData(env);
      if (current) {
        await saveWithHistory(env, current, proposal.nextData);
      } else {
        await env.VENUE_KV.put(DATA_KEY, JSON.stringify(proposal.nextData));
      }
      const rebuilt = await triggerSiteRebuild(env);
      await answerCallback(env, cq.id, "Published!");
      await editMessage(
        env,
        chatId,
        messageId,
        [
          "Published!",
          ...proposal.summary.map((s) => `✓ ${s}`),
          "",
          rebuilt
            ? "Website rebuild triggered — live in ~45 seconds. Send /undo anytime to revert."
            : "Saved to live API (set VERCEL_DEPLOY_HOOK to auto-rebuild static HTML).",
        ].join("\n")
      );
      return;
    }
  }

  // 2. Handle incoming text message
  const msg = update.message;
  if (!msg || !msg.text) return;
  const chatId = msg.chat.id;
  if (!isAuthorizedChat(chatId, env)) {
    await sendMessage(env, chatId, `Access denied. Ask your agency to add chat ID ${chatId} to ALLOWED_CHAT_IDS.`);
    return;
  }

  const data = await loadVenueData(env);
  const intent = parseSlashCommand(msg.text);

  if (intent.kind === "info" && intent.command === "help") {
    await sendMessage(env, chatId, helpText(venueName), quickButtons());
    return;
  }

  if (!data) {
    await sendMessage(env, chatId, "Venue database is empty. Run `npm --prefix worker run seed` first.");
    return;
  }

  if (intent.kind === "info") {
    if (intent.command === "menu") {
      await sendMessage(env, chatId, formatMenuSummary(data));
      return;
    }
    if (intent.command === "hours") {
      await sendMessage(env, chatId, formatHoursSummary(data));
      return;
    }
    if (intent.command === "status") {
      await sendMessage(env, chatId, formatStatusSummary(venueName, data));
      return;
    }
    if (intent.command === "undo") {
      const history = ((await env.VENUE_KV.get(HISTORY_KEY, "json")) as VenueData[] | null) || [];
      if (!history.length) {
        await sendMessage(env, chatId, "Nothing to undo yet.");
        return;
      }
      const previous = history.shift()!;
      previous.updatedAt = new Date().toISOString();
      await Promise.all([
        env.VENUE_KV.put(DATA_KEY, JSON.stringify(previous)),
        env.VENUE_KV.put(HISTORY_KEY, JSON.stringify(history)),
      ]);
      const rebuilt = await triggerSiteRebuild(env);
      await sendMessage(
        env,
        chatId,
        rebuilt ? "Reverted to the previous version! Rebuilding website (~45s)." : "Reverted to the previous version in KV."
      );
      return;
    }
  }

  if (intent.kind === "error") {
    await sendMessage(env, chatId, intent.message);
    return;
  }

  try {
    const ops = intent.kind === "ops" ? intent.ops : await parseNaturalLanguage(intent.text, data, env);
    const { nextData, summary } = applyOperations(data, ops);
    const proposalId = crypto.randomUUID().slice(0, 12);
    const proposal: PendingProposal = {
      id: proposalId,
      chatId: String(chatId),
      createdAt: new Date().toISOString(),
      rawMessage: msg.text,
      ops,
      summary,
      nextData,
    };
    await env.VENUE_KV.put(`pending:${proposalId}`, JSON.stringify(proposal), { expirationTtl: 600 });
    await sendMessage(
      env,
      chatId,
      ["Preview changes before publishing:", "", ...summary.map((s) => `• ${s}`), "", "Publish these changes to your live website?"].join("\n"),
      [
        [
          { text: "✅ Publish Live", callback_data: `publish:${proposalId}` },
          { text: "❌ Cancel", callback_data: `cancel:${proposalId}` },
        ],
      ]
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not process edit.";
    await sendMessage(env, chatId, `Could not apply edit:\n${message}`);
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return jsonRes({ ok: true, service: "venuetext-worker", venue: env.VENUE_NAME || "Venue" });
    }

    if (url.pathname === "/api/site.json" && request.method === "GET") {
      const data = await loadVenueData(env);
      if (!data) return jsonRes({ ok: false, error: "not_seeded" }, 404);
      return jsonRes(data);
    }

    if (url.pathname === "/api/reviews.json" && request.method === "GET") {
      const lang = url.searchParams.get("lang") || "it";
      const payload = await getLiveReviews(env, lang);
      return jsonRes(payload, payload.ok ? 200 : 503);
    }

    if (url.pathname === "/admin/seed" && request.method === "POST") {
      const auth = request.headers.get("authorization") || "";
      if (!env.ADMIN_TOKEN || auth !== `Bearer ${env.ADMIN_TOKEN}`) {
        return jsonRes({ ok: false, error: "unauthorized" }, 401);
      }
      const body = (await request.json()) as VenueData;
      if (!body || !Array.isArray(body.hours) || !Array.isArray(body.menu?.categories)) {
        return jsonRes({ ok: false, error: "invalid_seed_payload" }, 400);
      }
      body.ok = true;
      body.updatedAt = new Date().toISOString();
      body.special = Array.isArray(body.special) ? body.special : [];
      if (body.notice === undefined) body.notice = null;
      await env.VENUE_KV.put(DATA_KEY, JSON.stringify(body));
      return jsonRes({ ok: true, updatedAt: body.updatedAt, categories: body.menu.categories.length });
    }

    if (url.pathname === "/telegram/webhook" && request.method === "POST") {
      if (!verifyWebhookSecret(request, env)) {
        return jsonRes({ ok: false, error: "forbidden" }, 403);
      }
      const update = (await request.json()) as TelegramUpdate;
      ctx.waitUntil(handleTelegram(update, env));
      return jsonRes({ ok: true });
    }

    return jsonRes({ ok: false, error: "not_found" }, 404);
  },
};
