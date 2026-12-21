import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.ts";
import { applyOperations, formatCents } from "../src/apply.ts";
import { parseSlashCommand } from "../src/parser.ts";
import type { Env, VenueData } from "../src/types.ts";

function sampleVenue(): VenueData {
  return {
    ok: true,
    updatedAt: "2026-12-20T10:00:00.000Z",
    hours: [
      { day: 0, opens: "08:00", closes: "22:00" },
      { day: 1, opens: "08:00", closes: "22:00" },
      { day: 2, opens: "08:00", closes: "22:00" },
      { day: 3, opens: "08:00", closes: "22:00" },
      { day: 4, opens: "08:00", closes: "22:00" },
      { day: 5, opens: "08:00", closes: "22:00" },
      { day: 6, opens: "08:00", closes: "22:00" },
    ],
    special: [],
    notice: null,
    menu: {
      categories: [
        {
          it: "Caffetteria",
          en: "Coffee and hot drinks",
          items: [
            { it: "Caffè", en: "Espresso", price: [120, 170], allergens: [], available: true },
            { it: "Cappuccino", en: "Cappuccino", price: 150, allergens: [7], available: true },
          ],
        },
        {
          it: "Cocktail",
          en: "Cocktails",
          items: [
            { it: "Aperol Spritz", en: "Aperol Spritz", price: 500, allergens: [12], alcohol: true, available: true },
            { it: "Mojito", en: "Mojito", price: 600, allergens: [12], alcohol: true, available: true },
          ],
        },
      ],
    },
  };
}

test("parseSlashCommand parses price, soldout, banner, hours, and special day edits", () => {
  const p = parseSlashCommand("/price Aperol Spritz 6.50");
  assert.equal(p.kind, "ops");
  assert.deepEqual(p.ops, [{ type: "set_price", item: "Aperol Spritz", price: 650 }]);

  const s = parseSlashCommand("/86 Mojito");
  assert.equal(s.kind, "ops");
  assert.deepEqual(s.ops, [{ type: "set_available", item: "Mojito", available: false }]);

  const b = parseSlashCommand("/banner Jazz stasera alle 20 | Live jazz tonight at 8pm");
  assert.equal(b.kind, "ops");
  assert.deepEqual(b.ops, [{ type: "set_notice", textIt: "Jazz stasera alle 20", textEn: "Live jazz tonight at 8pm" }]);

  const h = parseSlashCommand("/hours Fri,Sat 08:00-23:30");
  assert.equal(h.kind, "ops");
  assert.deepEqual(h.ops, [{ type: "set_hours", days: [4, 5], opens: "08:00", closes: "23:30" }]);

  const sp = parseSlashCommand("/special 2026-12-25 closed Natale | Christmas");
  assert.equal(sp.kind, "ops");
  assert.deepEqual(sp.ops, [{ type: "add_special", date: "2026-12-25", opens: null, closes: null, noteIt: "Natale", noteEn: "Christmas" }]);
});

test("applyOperations updates menu price, sold-out status, hours, special days, and banner immutably", () => {
  const base = sampleVenue();
  const { nextData, summary } = applyOperations(
    base,
    [
      { type: "set_price", item: "Aperol Spritz", price: 600 },
      { type: "set_available", item: "Mojito", available: false },
      { type: "set_hours", days: [4, 5], opens: "08:00", closes: "23:30" },
      { type: "add_special", date: "2026-12-25", opens: null, closes: null, noteIt: "Natale", noteEn: "Christmas" },
      { type: "set_notice", textIt: "Musica dal vivo stasera!", textEn: "Live music tonight!" },
    ],
    "2026-12-20T12:00:00.000Z"
  );

  // Original data untouched
  assert.equal(base.menu.categories[1].items[0].price, 500);
  assert.equal(base.menu.categories[1].items[1].available, true);

  // Updated data accurate
  assert.equal(nextData.menu.categories[1].items[0].price, 600);
  assert.equal(nextData.menu.categories[1].items[1].available, false);
  assert.equal(nextData.hours.find((h) => h.day === 4)?.closes, "23:30");
  assert.equal(nextData.special.length, 1);
  assert.equal(nextData.notice?.en?.text, "Live music tonight!");
  assert.equal(summary.length, 5);
  assert.equal(formatCents(600), "€6.00");
});

test("applyOperations enforces EU allergen and price guardrails", () => {
  const base = sampleVenue();
  assert.throws(() => applyOperations(base, [{ type: "set_price", item: "Mojito", price: -100 }]), /Invalid price/);
  assert.throws(
    () =>
      applyOperations(base, [
        { type: "add_item", category: "Cocktail", it: "Bad Drink", en: "Bad Drink", price: 500, allergens: [99] },
      ]),
    /Invalid EU allergen codes/
  );
  assert.throws(() => applyOperations(base, [{ type: "set_hours", days: [0], opens: "25:99", closes: "22:00" }]), /Invalid opening hours/);
});

test("worker /start returns interactive quick-action buttons and handles quick callbacks", async () => {
  const store = new Map<string, string>([["venue:data", JSON.stringify(sampleVenue())]]);
  const kv = {
    get: async (k: string, type?: string) => {
      const v = store.get(k) ?? null;
      return v && type === "json" ? JSON.parse(v) : v;
    },
    put: async (k: string, v: string) => {
      store.set(k, v);
    },
    delete: async (k: string) => {
      store.delete(k);
    },
  };
  const env = {
    VENUE_KV: kv,
    TELEGRAM_BOT_TOKEN: "123:test",
    TELEGRAM_WEBHOOK_SECRET: "sec",
    ALLOWED_CHAT_IDS: "42",
    ADMIN_TOKEN: "adm",
    VENUE_NAME: "Botanica Bar",
  } as unknown as Env;

  const sent: Array<{ method: string; body: Record<string, unknown> }> = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const method = url.split("/").pop() || "";
    sent.push({ method, body: JSON.parse(String(init?.body || "{}")) });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;

  try {
    const runUpdate = async (update: Record<string, unknown>) => {
      const pending: Promise<unknown>[] = [];
      const res = await worker.fetch(
        new Request("https://worker.test/telegram/webhook", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-telegram-bot-api-secret-token": "sec" },
          body: JSON.stringify(update),
        }),
        env,
        { waitUntil: (p: Promise<unknown>) => pending.push(p) } as unknown as ExecutionContext
      );
      assert.equal(res.status, 200);
      await Promise.all(pending);
    };

    await runUpdate({ message: { chat: { id: 42 }, text: "/start" } });
    const startMsg = sent.find((s) => s.method === "sendMessage");
    assert.ok(startMsg, "Expected sendMessage for /start");
    const kb = (startMsg.body.reply_markup as { inline_keyboard: Array<Array<{ callback_data: string }>> }).inline_keyboard;
    assert.deepEqual(
      kb.flat().map((b) => b.callback_data),
      ["quick:menu", "quick:hours", "quick:status", "quick:examples"]
    );

    sent.length = 0;
    await runUpdate({
      callback_query: { id: "cq1", data: "quick:examples", message: { message_id: 9, chat: { id: 42 } } },
    });
    assert.ok(sent.some((s) => s.method === "answerCallbackQuery"));
    const exMsg = sent.find((s) => s.method === "sendMessage");
    assert.ok(exMsg && String(exMsg.body.text).includes("/price Aperol Spritz 6.00"));
  } finally {
    globalThis.fetch = origFetch;
  }
});
