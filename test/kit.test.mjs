import test from "node:test";
import assert from "node:assert/strict";
import { qrMatrix, qrSvg } from "../src/qr.mjs";
import { renderHandoffPage } from "../src/handoffPage.mjs";

test("qrMatrix produces valid finder patterns, timing patterns, and dark module across versions", () => {
  for (const [payload, expectedSize] of [
    ["https://a.it", 21], // Version 1
    ["https://botanica-demo.vercel.app/menu/", 29], // Version 3 (38 bytes)
    ["https://botanica-demo.vercel.app/en/review/?source=nfc-counter-stand-north-table-01", 37], // Version 5 (83 bytes)
    ["https://example-venue.vercel.app/en/menu/?utm_source=table_qr&utm_medium=print&utm_campaign=summer_terrace_2026", 45], // Version 7 (111 bytes)
    ["https://example-hospitality-venue.vercel.app/en/menu/?utm_source=table_qr&utm_medium=print&utm_campaign=summer_terrace_menu_2026", 49], // Version 8 (127 bytes)
  ]) {
    const m = qrMatrix(payload);
    const n = m.length;
    assert.equal(n, expectedSize, `Expected ${expectedSize}x${expectedSize} for "${payload}"`);
    assert.ok(m.every((row) => row.length === n));

    // Top-left, top-right, bottom-left 7x7 finder corners and centers must be dark
    for (const [r0, c0] of [
      [0, 0],
      [0, n - 7],
      [n - 7, 0],
    ]) {
      assert.equal(m[r0][c0], 1);
      assert.equal(m[r0 + 3][c0 + 3], 1);
      assert.equal(m[r0 + 1][c0 + 1], 0);
      assert.equal(m[r0 + 6][c0 + 6], 1);
    }

    // Timing patterns alternate on row 6 and col 6
    for (let i = 8; i < n - 8; i++) {
      assert.equal(m[6][i], i % 2 === 0 ? 1 : 0);
      assert.equal(m[i][6], i % 2 === 0 ? 1 : 0);
    }

    // Fixed dark module at (n - 8, 8)
    assert.equal(m[n - 8][8], 1);
  }
});

test("qrSvg renders crisp self-contained SVG with accessible label", () => {
  const svg = qrSvg("https://botanica-demo.vercel.app/menu/", { size: 156, label: "QR Menu Botanica" });
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /aria-label="QR Menu Botanica"/);
  assert.match(svg, /<path d="M/);
  assert.match(svg, /<\/svg>$/);
});

test("renderHandoffPage generates noindex printable owner sheet with 3 inline SVG QR codes", () => {
  const html = renderHandoffPage({
    cfg: {
      name: "Botanica Bar",
      hostName: "Marco",
      phoneIntl: "+39 02 5550 1928",
      telegramBot: "@BotanicaEditorBot",
      liveData: "https://venuetext-botanica.workers.dev/api/site.json",
      address: { street: "Via Brera, 24", postalCode: "20121", city: "Milano" },
    },
    urls: {
      it: "https://botanica.it/",
      en: "https://botanica.it/en/",
      menuIt: "https://botanica.it/menu/",
      menuEn: "https://botanica.it/en/menu/",
      reviewIt: "https://botanica.it/recensione/",
      reviewEn: "https://botanica.it/en/review/",
    },
    theme: { canopy: "#17201b", amber: "#e8a23d" },
  });

  assert.ok(html.includes('<meta name="robots" content="noindex, nofollow">'));
  assert.ok(html.includes("@BotanicaEditorBot"));
  assert.ok(html.includes("Telegram Live Edits: Connected"));
  const svgCount = (html.match(/<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g) || []).length;
  assert.equal(svgCount, 3, "Handoff page should embed 3 QR SVGs (menu, review, bot)");
});
