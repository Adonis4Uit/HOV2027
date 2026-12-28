// Writes docs/TELEGRAM.md and docs/it/TELEGRAM.md from src/lib/telegram-guide.ts (one text for the page and for the documents).
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const ts = createRequire(import.meta.url)("typescript");
const js = ts.transpileModule(readFileSync(new URL("../src/lib/telegram-guide.ts", import.meta.url), "utf8"), { compilerOptions: { target: 99, module: 99 } }).outputText;
const { TG_GUIDE } = await import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
const W = { en: { t: "Telegram for the House of Venus team: from zero", see: "Then", who: "For", site: "The same guide is on the site: Admin › Guides › Telegram.", dev: "## For developers\nFunction `supabase/functions/hov-telegram` (verify_jwt off, it checks its callers), token only in the secret `TELEGRAM_BOT_TOKEN`, tables `staff_telegram` and `telegram_codes`, setting `telegram`, trigger `telegram_send`. SQL in `supabase/sql/` (n95). The commands live in `CMDS` of the function; this text lives in `apps/web/src/lib/telegram-guide.ts` and is written here by `node scripts/telegram-doc.mjs`." }, it: { t: "Telegram per il team di House of Venus: da zero", see: "Poi", who: "Per", site: "La stessa guida è sul sito: Admin › Guide › Telegram.", dev: "## Per chi sviluppa\nVedi [../TELEGRAM.md](../TELEGRAM.md)." } };
for (const [l, file] of [["en", "TELEGRAM.md"], ["it", "it/TELEGRAM.md"]]) {
  const w = W[l], out = [`# ${w.t}`, w.site];
  for (const p of TG_GUIDE) {
    out.push(`## ${p.t[l]}${p.time ? ` (${p.time[l]})` : ""}`);
    if (p.lead) out.push(p.lead[l]);
    if (p.steps) out.push(p.steps.map((s, i) => `${i + 1}. ${s.do[l]}${s.say ? ` \`${s.say}\`` : ""}${s.href ? ` [${s.hrefT[l]}](${s.href.startsWith("/") ? `https://houseofvenus.pl/${l}${s.href}` : s.href})` : ""}${s.see ? `\n   ${w.see}: ${s.see[l]}` : ""}`).join("\n"));
    if (p.cmds) out.push(p.cmds.map((c) => `- \`${c.c}\` ${c.d[l]}${c.who ? ` (${c.who[l]})` : ""}`).join("\n"));
    if (p.list) out.push(p.list.map((x) => `- ${x[l]}`).join("\n"));
    if (p.qa) out.push(p.qa.map((x) => `**${x.q[l]}**\n${x.a[l]}`).join("\n\n"));
  }
  writeFileSync(new URL(`../../../docs/${file}`, import.meta.url), `${[...out, w.dev].join("\n\n")}\n`);
}
