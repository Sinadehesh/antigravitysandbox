// Printable Owner Handoff Sheet & QR Pack (public/handoff/index.html)
// Generated automatically from site.config.json during `node build.mjs`.
// Excluded from sitemap.xml and marked `noindex, nofollow` so search engines never index it.
import { qrSvg } from "./qr.mjs";

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function renderHandoffPage({ cfg, urls, theme }) {
  const botHandle = cfg.telegramBot || "@YourVenueBot";
  const botUrl = cfg.telegramBot ? `https://t.me/${cfg.telegramBot.replace(/^@/, "")}` : "https://t.me/BotFather";
  const menuQr = qrSvg(urls.menuIt, { size: 156, label: `QR Menu ${cfg.name}` });
  const reviewQr = qrSvg(urls.reviewIt, { size: 156, label: `QR Review ${cfg.name}` });
  const botQr = qrSvg(botUrl, { size: 156, label: `Telegram Bot ${botHandle}` });
  const liveConnected = Boolean(cfg.liveData);
  const accent = theme?.amber || "#e8a23d";
  const ink = theme?.canopy || "#17201b";

  return `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>Owner Handoff &amp; QR Pack — ${esc(cfg.name)}</title>
  <style>
    :root { --ink: ${esc(ink)}; --accent: ${esc(accent)}; --muted: #525b56; --border: #dce1de; --bg: #f6f5f0; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: var(--ink); background: var(--bg); line-height: 1.5; }
    .toolbar { position: sticky; top: 0; z-index: 10; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 24px; background: var(--ink); color: #fff; }
    .toolbar a { color: #fff; opacity: .85; text-decoration: none; font-size: 14px; }
    .toolbar button { background: var(--accent); color: var(--ink); border: 0; border-radius: 999px; padding: 9px 18px; font-weight: 700; font-size: 14px; cursor: pointer; }
    .sheet { max-width: 900px; margin: 24px auto; background: #fff; border: 1px solid var(--border); border-radius: 16px; padding: 32px; box-shadow: 0 12px 32px rgba(0,0,0,.06); }
    header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 16px; padding-bottom: 18px; border-bottom: 2px solid var(--ink); }
    .eyebrow { text-transform: uppercase; letter-spacing: .12em; font-size: 11px; font-weight: 700; color: var(--muted); margin: 0 0 4px; }
    h1 { margin: 0; font-size: 26px; line-height: 1.15; }
    .sub { margin: 4px 0 0; color: var(--muted); font-size: 14px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; background: ${liveConnected ? "#dcfce7" : "#fef3c7"}; color: ${liveConnected ? "#166534" : "#92400e"}; }
    h2 { font-size: 15px; text-transform: uppercase; letter-spacing: .08em; margin: 24px 0 10px; color: var(--muted); }
    .qr-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .qr-card { border: 1px solid var(--border); border-radius: 12px; padding: 16px; text-align: center; background: #fcfcfa; }
    .qr-card svg { display: block; margin: 0 auto 10px; max-width: 100%; height: auto; border-radius: 6px; border: 1px solid var(--border); }
    .qr-card h3 { margin: 0 0 4px; font-size: 15px; }
    .qr-card p { margin: 0; font-size: 12px; color: var(--muted); word-break: break-all; }
    table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
    th { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; background: #f1f3f1; padding: 2px 6px; border-radius: 5px; }
    .note-box { margin-top: 18px; padding: 14px 16px; border-left: 4px solid var(--accent); background: #fbf9f2; border-radius: 0 10px 10px 0; font-size: 13.5px; }
    .links { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 18px; font-size: 13px; }
    .links div { padding: 6px 0; border-bottom: 1px dashed var(--border); }
    .links strong { display: block; font-size: 11px; text-transform: uppercase; color: var(--muted); }
    @media (max-width: 720px) { .qr-grid, .links { grid-template-columns: 1fr; } .sheet { margin: 0; border-radius: 0; border: 0; padding: 20px; } }
    @media print {
      body { background: #fff; }
      .toolbar { display: none; }
      .sheet { margin: 0; max-width: none; border: 0; box-shadow: none; padding: 0; }
      .qr-card { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div><strong>${esc(cfg.name)}</strong> — Client Handoff &amp; Printable QR Pack (internal, noindex)</div>
    <div style="display:flex;align-items:center;gap:14px;">
      <a href="/">← Back to site</a>
      <button type="button" onclick="window.print()">Print / Save PDF</button>
    </div>
  </div>

  <main class="sheet">
    <header>
      <div>
        <p class="eyebrow">Owner Quick-Start Card · Guida Rapida Titolare</p>
        <h1>${esc(cfg.name)}</h1>
        <p class="sub">${esc(cfg.address.street)}, ${esc(cfg.address.postalCode)} ${esc(cfg.address.city)} · Host: ${esc(cfg.hostName)} · ${esc(cfg.phoneIntl)}</p>
      </div>
      <span class="badge">${liveConnected ? "Telegram Live Edits: Connected" : "Telegram Worker: Pending Setup"}</span>
    </header>

    <h2>1. Printable QR Codes · Codici QR Pronti da Stampare</h2>
    <div class="qr-grid">
      <div class="qr-card">
        ${menuQr}
        <h3>Table QR Menu</h3>
        <p>Zero-JS mobile menu (IT + EN)<br>${esc(urls.menuIt)}</p>
      </div>
      <div class="qr-card">
        ${reviewQr}
        <h3>Counter Review Card</h3>
        <p>Google review + menu card (NFC/QR)<br>${esc(urls.reviewIt)}</p>
      </div>
      <div class="qr-card">
        ${botQr}
        <h3>Owner Telegram Bot</h3>
        <p>${esc(botHandle)} (private editor)<br>${esc(botUrl)}</p>
      </div>
    </div>

    <h2>2. Edit Your Website From Telegram · Modifica il Sito da Telegram</h2>
    <table>
      <thead>
        <tr>
          <th>Action / Azione</th>
          <th>Send to ${esc(botHandle)}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Change a price / Cambia prezzo</td>
          <td><code>/price Aperol Spritz 6.00</code> (range: <code>1.30-1.80</code>)</td>
        </tr>
        <tr>
          <td>Mark sold out / Segna esaurito</td>
          <td><code>/soldout Mojito</code> (or <code>/esaurito Mojito</code>)</td>
        </tr>
        <tr>
          <td>Restore item / Rimetti disponibile</td>
          <td><code>/back Mojito</code> (or <code>/disponibile Mojito</code>)</td>
        </tr>
        <tr>
          <td>Add new item / Aggiungi prodotto</td>
          <td><code>/add Cocktail | Spritz Veneziano | Venetian Spritz | 5.50 | 12</code></td>
        </tr>
        <tr>
          <td>Update weekly hours / Cambia orari</td>
          <td><code>/hours Fri,Sat 08:00-23:30</code> or <code>/hours Mon closed</code></td>
        </tr>
        <tr>
          <td>Holiday closure / Chiusura festiva</td>
          <td><code>/special 2026-12-25 closed Natale | Christmas</code></td>
        </tr>
        <tr>
          <td>Top announcement / Avviso in alto</td>
          <td><code>/banner Jazz stasera alle 20 | Live jazz tonight at 8pm</code> · <code>/banner off</code></td>
        </tr>
        <tr>
          <td>Undo last publish / Annulla</td>
          <td><code>/undo</code> (keeps 10 versions) · <code>/menu</code> · <code>/status</code></td>
        </tr>
      </tbody>
    </table>

    <div class="note-box">
      <strong>Safe by design / Zero rischi:</strong> Every message shows a preview with <strong>✅ Publish Live</strong> and <strong>❌ Cancel</strong> buttons. Nothing changes on your public website until you confirm, and <code>/undo</code> reverts instantly.
    </div>

    <h2>3. Live URLs · Link Utili</h2>
    <div class="links">
      <div><strong>Website (IT)</strong>${esc(urls.it)}</div>
      <div><strong>Website (EN)</strong>${esc(urls.en)}</div>
      <div><strong>QR Menu (IT / EN)</strong>${esc(urls.menuIt)} · ${esc(urls.menuEn)}</div>
      <div><strong>Review Card (IT / EN)</strong>${esc(urls.reviewIt)} · ${esc(urls.reviewEn)}</div>
    </div>
  </main>
</body>
</html>
`;
}
