// Minimal zero-dependency Telegram Bot API client for Cloudflare Workers.

import type { Env } from "./types";

export interface InlineButton {
  text: string;
  callback_data: string;
}

async function tgCall(env: Env, method: string, payload: Record<string, unknown>): Promise<void> {
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const txt = await res.text();
    console.error(`Telegram ${method} failed (${res.status}): ${txt}`);
  }
}

export function isAuthorizedChat(chatId: string | number, env: Env): boolean {
  const allowed = (env.ALLOWED_CHAT_IDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return allowed.includes(String(chatId));
}

export function verifyWebhookSecret(request: Request, env: Env): boolean {
  if (!env.TELEGRAM_WEBHOOK_SECRET) return true;
  return request.headers.get("x-telegram-bot-api-secret-token") === env.TELEGRAM_WEBHOOK_SECRET;
}

export async function sendMessage(env: Env, chatId: string | number, text: string, buttons?: InlineButton[][]): Promise<void> {
  await tgCall(env, "sendMessage", {
    chat_id: chatId,
    text,
    ...(buttons ? { reply_markup: { inline_keyboard: buttons } } : {}),
  });
}

export async function editMessage(env: Env, chatId: string | number, messageId: number, text: string): Promise<void> {
  await tgCall(env, "editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text,
  });
}

export async function answerCallback(env: Env, callbackQueryId: string, text?: string): Promise<void> {
  await tgCall(env, "answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    ...(text ? { text } : {}),
  });
}
