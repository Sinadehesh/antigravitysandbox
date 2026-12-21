// Hybrid Command + Natural-Language Parser for Telegram Venue Edits.
// 1) Slash commands run locally at €0 cost and instant latency.
// 2) Free-form text (Italian or English) optionally delegates to OpenAI, Gemini,
//    or Anthropic to return strictly typed EditOperation[] JSON.

import type { EditOperation, Env, VenueData } from "./types";

const DAY_ALIASES: Record<string, number> = {
  mon: 0, monday: 0, lun: 0, lunedi: 0,
  tue: 1, tuesday: 1, mar: 1, martedi: 1,
  wed: 2, wednesday: 2, mer: 2, mercoledi: 2,
  thu: 3, thursday: 3, gio: 3, giovedi: 3,
  fri: 4, friday: 4, ven: 4, venerdi: 4,
  sat: 5, saturday: 5, sab: 5, sabato: 5,
  sun: 6, sunday: 6, dom: 6, domenica: 6,
};

function parseEuroToCents(raw: string): number | [number, number] | null {
  const cleaned = raw.replace(/[€\s]/g, "").replace(/,/g, ".");
  const range = cleaned.match(/^(\d+(?:\.\d{1,2})?)[-/](\d+(?:\.\d{1,2})?)$/);
  if (range) {
    const a = Math.round(Number(range[1]) * 100);
    const b = Math.round(Number(range[2]) * 100);
    return a > 0 && b > a ? [a, b] : null;
  }
  const single = cleaned.match(/^(\d+(?:\.\d{1,2})?)$/);
  if (!single) return null;
  const v = Math.round(Number(single[1]) * 100);
  return v > 0 ? v : null;
}

function parseDays(spec: string): number[] | null {
  const norm = spec
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  if (norm === "all" || norm === "everyday" || norm === "tutti") return [0, 1, 2, 3, 4, 5, 6];

  const out = new Set<number>();
  for (const part of norm.split(",")) {
    const p = part.trim();
    if (p.includes("-")) {
      const [a, b] = p.split("-").map((x) => DAY_ALIASES[x.trim()]);
      if (a == null || b == null) return null;
      let cur = a;
      for (let guard = 0; guard < 7; guard++) {
        out.add(cur);
        if (cur === b) break;
        cur = (cur + 1) % 7;
      }
    } else {
      const d = DAY_ALIASES[p];
      if (d == null) return null;
      out.add(d);
    }
  }
  return out.size ? [...out].sort((a, b) => a - b) : null;
}

export type ParsedIntent =
  | { kind: "info"; command: "help" | "status" | "menu" | "hours" | "undo" }
  | { kind: "ops"; ops: EditOperation[] }
  | { kind: "error"; message: string }
  | { kind: "natural"; text: string };

/** Deterministic zero-cost parser for slash commands. */
export function parseSlashCommand(input: string): ParsedIntent {
  const text = input.trim();
  if (!text.startsWith("/")) return { kind: "natural", text };

  const spaceIdx = text.indexOf(" ");
  const cmd = (spaceIdx === -1 ? text : text.slice(0, spaceIdx)).toLowerCase().replace(/@\w+$/, "");
  const rest = spaceIdx === -1 ? "" : text.slice(spaceIdx + 1).trim();

  if (cmd === "/start" || cmd === "/help") return { kind: "info", command: "help" };
  if (cmd === "/status") return { kind: "info", command: "status" };
  if (cmd === "/menu") return { kind: "info", command: "menu" };
  if (cmd === "/undo") return { kind: "info", command: "undo" };
  if (cmd === "/hours" && !rest) return { kind: "info", command: "hours" };

  if (cmd === "/price" || cmd === "/prezzo") {
    const m = rest.match(/^(.+?)\s+([€\d.,/-]+)$/);
    if (!m) return { kind: "error", message: "Usage: /price Aperol Spritz 6.00 (or /price Espresso 1.30-1.80)" };
    const price = parseEuroToCents(m[2]);
    if (!price) return { kind: "error", message: `Could not understand price "${m[2]}". Example: 5.50` };
    return { kind: "ops", ops: [{ type: "set_price", item: m[1].trim(), price }] };
  }

  if (cmd === "/soldout" || cmd === "/86" || cmd === "/esaurito") {
    if (!rest) return { kind: "error", message: "Usage: /soldout Mojito" };
    return { kind: "ops", ops: [{ type: "set_available", item: rest, available: false }] };
  }

  if (cmd === "/back" || cmd === "/disponibile") {
    if (!rest) return { kind: "error", message: "Usage: /back Mojito" };
    return { kind: "ops", ops: [{ type: "set_available", item: rest, available: true }] };
  }

  if (cmd === "/remove" || cmd === "/delete") {
    if (!rest) return { kind: "error", message: "Usage: /remove Mojito" };
    return { kind: "ops", ops: [{ type: "remove_item", item: rest }] };
  }

  if (cmd === "/add") {
    // Format: /add Category | Italian Name | English Name | Price | Allergens (optional)
    const parts = rest.split("|").map((s) => s.trim());
    if (parts.length < 4) {
      return {
        kind: "error",
        message: "Usage: /add Category | Italian name | English name | Price | Allergens\nExample: /add Cocktail | Spritz Veneziano | Venetian Spritz | 5.50 | 12",
      };
    }
    const [category, it, en, rawPrice, rawAllergens = "ask"] = parts;
    const price = parseEuroToCents(rawPrice);
    if (!price) return { kind: "error", message: `Invalid price "${rawPrice}".` };
    let allergens: number[] | "ask" = "ask";
    if (rawAllergens.toLowerCase() === "none" || rawAllergens === "0" || rawAllergens === "-") {
      allergens = [];
    } else if (rawAllergens.toLowerCase() !== "ask") {
      const nums = rawAllergens.split(/[,\s]+/).filter(Boolean).map(Number);
      if (!nums.length || !nums.every((n) => Number.isInteger(n) && n >= 1 && n <= 14)) {
        return { kind: "error", message: 'Allergens must be EU numbers 1-14 (e.g. "1,7"), "none", or "ask".' };
      }
      allergens = nums;
    }
    return { kind: "ops", ops: [{ type: "add_item", category, it, en, price, allergens }] };
  }

  if (cmd === "/banner" || cmd === "/notice") {
    if (!rest) return { kind: "error", message: "Usage: /banner Live jazz tonight at 20:00  (or /banner off)" };
    if (/^(off|clear|none|remove|elimina)$/i.test(rest)) {
      return { kind: "ops", ops: [{ type: "clear_notice" }] };
    }
    const [textIt, textEn] = rest.includes("|") ? rest.split("|").map((s) => s.trim()) : [rest, rest];
    return { kind: "ops", ops: [{ type: "set_notice", textIt, textEn: textEn || textIt }] };
  }

  if (cmd === "/hours" || cmd === "/orari") {
    // Format: /hours Fri,Sat 08:00-23:30  OR  /hours Mon closed
    const m = rest.match(/^(\S+)\s+(closed|chiuso|(\d{2}:\d{2})\s*[-–]\s*(\d{2}:\d{2}))$/i);
    if (!m) return { kind: "error", message: "Usage: /hours Fri,Sat 08:00-23:30  or  /hours Mon closed" };
    const days = parseDays(m[1]);
    if (!days) return { kind: "error", message: `Could not understand days "${m[1]}". Use Mon, Tue, Wed, Thu, Fri, Sat, Sun or Mon-Fri.` };
    const closed = !m[3];
    return { kind: "ops", ops: [{ type: "set_hours", days, opens: closed ? null : m[3], closes: closed ? null : m[4] }] };
  }

  if (cmd === "/special") {
    if (/^clear(\s+\d{4}-\d{2}-\d{2})?$/i.test(rest)) {
      const date = rest.split(/\s+/)[1];
      return { kind: "ops", ops: [{ type: "clear_special", ...(date ? { date } : {}) }] };
    }
    // Format: /special 2026-12-25 closed Natale | Christmas
    //     or: /special 2026-12-26 10:00-18:00 Santo Stefano | Boxing Day
    const m = rest.match(/^(\d{4}-\d{2}-\d{2})\s+(closed|chiuso|(\d{2}:\d{2})\s*[-–]\s*(\d{2}:\d{2}))(?:\s+(.*))?$/i);
    if (!m) {
      return { kind: "error", message: "Usage: /special 2026-12-25 closed Natale | Christmas\nor: /special 2026-12-26 10:00-18:00 Boxing Day" };
    }
    const closed = !m[3];
    const notes = (m[5] || "").split("|").map((s) => s.trim());
    return {
      kind: "ops",
      ops: [
        {
          type: "add_special",
          date: m[1],
          opens: closed ? null : m[3],
          closes: closed ? null : m[4],
          noteIt: notes[0] || undefined,
          noteEn: notes[1] || notes[0] || undefined,
        },
      ],
    };
  }

  return { kind: "error", message: `Unknown command "${cmd}". Send /help to see available commands.` };
}

/** Natural-language parser powered by OpenAI, Gemini, or Anthropic (zero SDKs). */
export async function parseNaturalLanguage(text: string, data: VenueData, env: Env): Promise<EditOperation[]> {
  const provider = (env.AI_PROVIDER || "none").toLowerCase();
  const apiKey = env.AI_API_KEY;
  if (!apiKey || provider === "none") {
    throw new Error(
      "Natural-language AI parsing is not configured yet (set AI_API_KEY).\n" +
        "You can still use instant commands like:\n" +
        "• /price Aperol Spritz 6\n• /soldout Mojito\n• /banner Live music tonight\n• /help"
    );
  }

  const timeZone = env.TIMEZONE || "Europe/Rome";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());
  const menuList = data.menu.categories
    .map((c) => `${c.it} (${c.en}): ${c.items.map((i) => `${i.it}=${Array.isArray(i.price) ? i.price.join("-") : i.price}`).join(", ")}`)
    .join("\n");

  const systemPrompt = `You convert a hospitality venue owner's Telegram message (Italian or English) into a strict JSON object: { "ops": EditOperation[] }.
Today's date (${timeZone}) is ${today}.
Current menu (prices in integer cents, e.g. 500 = €5.00):
${menuList}

Allowed EditOperation shapes:
1. {"type":"set_price","item":"<exact item name>","price":500} (or [low,high])
2. {"type":"set_available","item":"<exact item name>","available":false|true}
3. {"type":"add_item","category":"<category>","it":"<Italian name>","en":"<English name>","price":500,"allergens":[12]|"ask","alcohol":true|false}
4. {"type":"remove_item","item":"<exact item name>"}
5. {"type":"set_hours","days":[0..6 where 0=Mon],"opens":"08:00"|null,"closes":"22:00"|null}
6. {"type":"add_special","date":"YYYY-MM-DD","opens":"10:00"|null,"closes":"18:00"|null,"noteIt":"...","noteEn":"..."}
7. {"type":"clear_special","date":"YYYY-MM-DD"} (omit date to clear all)
8. {"type":"set_notice","textIt":"...","textEn":"...","linkIt":"Scopri","linkEn":"See more","target":"menu"}
9. {"type":"clear_notice"}

Rules:
- Convert euro prices to integer cents (6 euros -> 600, €5.50 -> 550).
- Always provide BOTH natural Italian and natural English strings for notices, new items, and special-day notes.
- Return ONLY valid JSON with key "ops". If the message is ambiguous or not an edit, return {"ops":[],"error":"short explanation"}.`;

  let rawJson = "";
  if (provider === "openai") {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: env.AI_MODEL || "gpt-4o-mini",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: text },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI error (${res.status})`);
    const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    rawJson = body.choices?.[0]?.message?.content || "";
  } else if (provider === "gemini") {
    const model = env.AI_MODEL || "gemini-2.5-flash";
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text }] }],
          generationConfig: { temperature: 0, responseMimeType: "application/json" },
        }),
      }
    );
    if (!res.ok) throw new Error(`Gemini error (${res.status})`);
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    rawJson = body.candidates?.[0]?.content?.parts?.[0]?.text || "";
  } else if (provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: env.AI_MODEL || "claude-haiku-4-5",
        max_tokens: 1024,
        temperature: 0,
        system: systemPrompt,
        messages: [{ role: "user", content: text }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic error (${res.status})`);
    const body = (await res.json()) as { content?: { text?: string }[] };
    rawJson = body.content?.[0]?.text || "";
  } else {
    throw new Error(`Unsupported AI_PROVIDER "${provider}". Use openai, gemini, anthropic, or none.`);
  }

  const cleaned = rawJson.trim().replace(/^```json\s*/i, "").replace(/```$/, "").trim();
  const parsed = JSON.parse(cleaned) as { ops?: EditOperation[]; error?: string };
  if (parsed.error) throw new Error(parsed.error);
  if (!Array.isArray(parsed.ops) || !parsed.ops.length) {
    throw new Error("I couldn't figure out what to update. Try e.g. '/price Aperol Spritz 6' or '/help'.");
  }
  return parsed.ops;
}
