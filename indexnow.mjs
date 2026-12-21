// Tells Bing (and the other IndexNow search engines) that the pages changed.
// ChatGPT's search and Copilot draw on Bing, so this helps them see updates sooner.
// Run after a deploy, once the site is live: node indexnow.mjs
import { readFileSync } from "node:fs";

const cfg = JSON.parse(readFileSync(new URL("./site.config.json", import.meta.url), "utf8"));
const site = cfg.siteUrl.replace(/\/+$/, "");
const host = new URL(site).host;
const key = cfg.indexNowKey;
if (!key) throw new Error("indexNowKey is empty in site.config.json");

const keyUrl = `${site}/${key}.txt`;
const live = await fetch(keyUrl).then((r) => (r.ok ? r.text() : "")).catch(() => "");
if (live.trim() !== key) {
  console.error(`The key file is not live yet at ${keyUrl}. Deploy first, then run this again.`);
  process.exit(1);
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation: keyUrl, urlList: [`${site}/`, `${site}/en/`, `${site}/llms.txt`] }),
});
console.log(`IndexNow answered ${res.status} ${res.statusText} (200 or 202 means it was accepted).`);
