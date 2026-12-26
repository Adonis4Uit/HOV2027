"use client";
/** N91 (26/12): a reading of the cards as a PDF. «text» = only the words, with an index; «album» = two bands, the spread drawn with its cards, every card beside its text, the paid readings as chapters. */
import { layout, type Reading } from "@/components/tarot-room/kit";
import { cleanReport } from "../gen-text";
import { lightUrl } from "../light-img";
import { type DeepOuts, talkPairs } from "../tarot-log";
import { cardBlock } from "./card-bytes";
import { downloadPdf } from "./download";

export type TarotPdf = { r: Reading; album: boolean; q?: string; /** Name of the deck. */ deck?: string; at?: string; note?: string; outs?: DeepOuts; /** The same cards for style (or for life) were opened on the page. */ bridge?: boolean; ratio: number; bands: { top?: string; bottom?: string }; open?: Window | null; lang: string; t: (k: string, v?: Record<string, string | number>) => string };

const pic = async (url: string, w: number): Promise<ImageBitmap | null> => { try { const x = await fetch(lightUrl(url, w), { mode: "cors" }); return x.ok ? await createImageBitmap(await x.blob()) : null; } catch { return null; } };
/** A reversed card has a picture of its own, upside down. */
const key = (c: { img: string; rev?: boolean }) => `${c.img}${c.rev ? "#rev" : ""}`;
const jpeg = async (c: HTMLCanvasElement) => { const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.88)); return b ? new Uint8Array(await b.arrayBuffer()) : null; };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };

/** The table as it lay: the cards in their places, with the number of each. */
async function table(r: Reading, ratio: number, faces: Map<string, ImageBitmap | null>) {
  const pos = r.cards.map((c) => ({ x: c.x, y: c.y, r: c.r })) as Parameters<typeof layout>[0], W = 1500, probe = layout(pos, W - 160, 100_000, ratio, r.cards.length < 4 ? 250 : 210), top = Math.min(...probe.spots.map((s) => s.top)), low = Math.max(...probe.spots.map((s) => s.top + probe.ch)), H = Math.min(1010, low - top + 170), l = layout(pos, W - 160, H - 150, ratio, r.cards.length < 4 ? 250 : 210);
  const c = canvas(W, H), g = c.getContext("2d")!, bg = g.createRadialGradient(W / 2, H * 0.4, 40, W / 2, H / 2, W * 0.62); bg.addColorStop(0, "#54193c"); bg.addColorStop(0.55, "#33102a"); bg.addColorStop(1, "#1a0b15"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#C9A46A"; g.lineWidth = 3; g.strokeRect(22, 22, W - 44, H - 44); g.lineWidth = 1; g.strokeRect(32, 32, W - 64, H - 64);
  const round = (x: number, y: number, w: number, h: number, k: number) => { g.beginPath(); g.roundRect(x, y, w, h, k); };
  l.spots.forEach((s, i) => {
    const card = r.cards[i]!, im = faces.get(card.img); g.save(); g.translate(80 + s.left + l.cw / 2, 75 + s.top + l.ch / 2); g.rotate(((s.r + (card.rev ? 180 : 0)) * Math.PI) / 180);
    g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 28; g.shadowOffsetY = card.rev ? -10 : 10; g.fillStyle = "#F3EEE6"; round(-l.cw / 2, -l.ch / 2, l.cw, l.ch, l.cw * 0.055); g.fill(); g.shadowColor = "transparent";
    if (im) { g.save(); g.clip(); const k = Math.max(l.cw / im.width, l.ch / im.height), w = im.width * k, h = im.height * k; g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); }
    g.strokeStyle = "#C9A46A"; g.lineWidth = 2; g.stroke(); g.restore();
  });
  // The numbers last, so that a card never covers one: at the foot of each card, or at the end of the one laid across.
  if (r.cards.length > 1) l.spots.forEach((s, i) => { const x = 80 + s.left + (s.r ? l.cw / 2 + l.ch / 2 : l.cw / 2), y = 75 + s.top + (s.r ? l.ch / 2 : l.ch), k = Math.max(15, Math.min(24, l.cw * 0.12)); g.beginPath(); g.arc(x, y, k, 0, 7); g.fillStyle = "#C9A46A"; g.fill(); g.lineWidth = 3; g.strokeStyle = "#1a0b15"; g.stroke(); g.fillStyle = "#1a0b15"; g.font = `600 ${Math.round(k * 1.15)}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(i + 1), x, y + 1); });
  return jpeg(c);
}

/** The words. With `album` every card is a block «picture + text». */
function words(o: TarotPdf) {
  const { r, t, album } = o, couture = r.room === "couture", rev = (c: { name: string; rev?: boolean }) => `${c.name}${c.rev ? ` (${t("reversed")})` : ""}`, L: (string | false | null | undefined)[] = [];
  const card = (head: string, c: { img: string; name: string; rev?: boolean }, lines: (string | false | null | undefined)[], palette?: string[]) => (album ? L.push(cardBlock({ img: key(c), k: head, t: rev(c), lines: [palette?.length ? `@c ${palette.join(" ")}` : false, ...lines.map((x) => x || false)] })) : L.push(`### ${head}: ${rev(c)}`, ...lines.map((x) => (x ? x.replace(/^@m /, "") : ""))));
  L.push(r.open, r.answer && `> ${r.answer.text}`, album && r.cards.length > 1 && "![](chart:mid)");
  L.push(`## ${t("pdfC.cards")}`);
  r.cards.forEach((c, i) => card(r.cards.length > 1 ? `${i + 1}. ${c.pos}` : c.pos, c, couture ? [c.style, `${t("shadow")}: ${c.shadow}`, `@m ${c.fabric}`] : [c.kw.length > 0 && `@m ${c.kw.join(", ")}`, `${c.text} ${c.here}`.trim(), ...(c.life ?? []).map((x, j) => `${t(`on.${(["love", "work", "money"] as const)[j]!}`)} ${x}`), c.on && `${t(`on.${r.topic}`)} ${c.on}`, c.near && c.near.text], couture ? c.palette : undefined));
  for (const e of r.extra) card(e.kind === "clear" ? t("x.clearOf", { c: r.cards[e.of!]?.name ?? "" }) : e.pos, e, [e.say, couture ? e.style : e.text]);
  if (r.me) card(t("me.title"), r.me, [r.me.text]);
  if (r.duo) L.push(`## ${t("x.duo")}`, ...r.duo.rows, r.duo.end);
  if (r.pairs.length || r.crossings.length || r.synthesis) L.push(`## ${t("together")}`, ...r.pairs.map((p) => `**${p.a} + ${p.b}.** ${p.text}`), ...r.crossings.map((c) => c.text), r.tiesText);
  if (r.synthesis) card(t("synthesis"), r.synthesis, [r.synthesis.text]);
  if (r.more) L.push(`## ${r.more.title}`, ...r.more.rows.map((m) => `${m.title ? `**${m.title}.** ` : ""}${m.text}`));
  if (r.whole.length) L.push(`## ${t("whole.title")}`, ...r.whole.flatMap((c) => [`### ${c.title}`, ...c.text]));
  if (!couture && r.steps.length) L.push(`## ${t("steps")}`, r.steps.map((x) => `- ${x}`).join("\n"));
  if (o.bridge) L.push(`## ${t(couture ? "toLife" : "toStyle")}`, ...r.cards.map((c) => `**${c.name}.** ${couture ? c.text : c.style}`));
  // The paid readings are part of this one: their own titles go one step down.
  for (const k of ["deep", "deeper"] as const) { const x = o.outs?.[k]; if (x) L.push(`## ${t(`pdfC.${k}`)}`, cleanReport(x.body).replace(/^#{1,3} /gm, "### ").replace(/^(### .+)\n(?!\n)/gm, "$1\n\n").replace(/\n(?=### )/g, "\n\n")); }
  if (o.outs?.talk) L.push(`## ${t("pdfC.talk")}`, ...talkPairs(o.outs.talk.body).flatMap((x) => [`### ${x.q}`, x.a]));
  if (o.note?.trim()) L.push(`## ${t("pdfC.note")}`, o.note.trim().replace(/^([@#>^-])/gm, "·$1"));
  L.push("---", t("note"));
  return L.filter(Boolean).join("\n\n");
}

export async function tarotPdf(o: TarotPdf) {
  const { r, t, album } = o, day = new Date(o.at ?? Date.now()).toLocaleDateString(o.lang, { day: "numeric", month: "long", year: "numeric" }), body = words(o);
  const base = { title: o.q || r.spread.name, titleName: o.q ? r.spread.name : undefined, kicker: album ? t(`${r.room}.name`) : `House of Venus · ${t(`${r.room}.name`)}`, subtitle: day, lang: o.lang, footer: "House of Venus · houseofvenus.pl", file: `house-of-venus-tarot-${r.spread.id}${album ? "" : "-text"}`, toc: t("pdfC.toc"), body, open: o.open ?? undefined };
  if (!album) return downloadPdf(base);
  const urls = [...new Set([...r.cards, ...r.extra, ...(r.me ? [r.me] : []), ...(r.synthesis ? [r.synthesis] : [])].map((c) => c.img))], faces = new Map(await Promise.all(urls.map(async (u) => [u, await pic(u, 390)] as const)));
  const images: Record<string, Uint8Array> = {}, all = [...r.cards, ...r.extra, ...(r.me ? [r.me] : []), ...(r.synthesis ? [r.synthesis] : [])] as { img: string; rev?: boolean }[];
  for (const x of all) { const im = faces.get(x.img); if (!im || images[key(x)]) continue; const k = Math.min(1, 360 / im.width), c = canvas(im.width * k, im.height * k), g = c.getContext("2d")!; if (x.rev) { g.translate(c.width, c.height); g.rotate(Math.PI); } g.drawImage(im, 0, 0, im.width * k, im.height * k); const b = await jpeg(c); if (b) images[key(x)] = b; }
  const band = async (u?: string) => { const im = u ? await pic(u, 1920) : null; if (!im) return null; const c = canvas(im.width, im.height); c.getContext("2d")!.drawImage(im, 0, 0); return jpeg(c); };
  const [top, bottom, map] = await Promise.all([band(o.bands.top), band(o.bands.bottom), r.cards.length > 1 ? table(r, o.ratio, faces) : null]); if (map) images["chart:mid"] = map;
  const facts: [string, string][] = [[t("pdfC.day"), day], [t("spread"), r.spread.name], [t("pdfC.cards"), String(r.cards.length)], ...(r.room === "classic" ? [[t("topic"), t(`topics.${r.topic}`)] as [string, string]] : []), ...(o.deck ? [[t("deck"), o.deck] as [string, string]] : [])];
  return downloadPdf({ ...base, hero: { banner: top, facts }, images, layout: { imageMaxH: 282 }, closing: { banner: bottom ?? top } });
}
