"use client";
/** The texts of a garment translated by the AI of the dashboard (task «translate»): only what is missing, known words first, always «to be read». */
import { askAi, jsonOf } from "@/lib/ai-client";
import { knownWord, mainLang, PIECE_FIELDS, PIECE_LANGS, STORY_FIELDS, type PieceI18n, type PieceLang, type PieceTexts } from "@/lib/piece-i18n";

type Base = Partial<Record<(typeof PIECE_FIELDS)[number], string | null>> & { story?: { intro?: string; restorations?: string; timeline?: { year: string; text: string }[] } | null; i18n?: PieceI18n | null };
const NAME: Record<PieceLang, string> = { pl: "Polish", en: "English", it: "Italian" };

/** `all` = also the texts that are already there. Gives the new texts, or the reason why it could not. */
export async function translatePiece(p: Base, o: { all?: boolean; only?: PieceLang } = {}): Promise<{ ok: true; i18n: PieceI18n; wrote: number } | { ok: false; error: string }> {
  const from = mainLang(p.i18n), next: PieceI18n = { ...p.i18n, lang: from }, check = new Set(p.i18n?.check ?? []);
  let wrote = 0;
  for (const to of PIECE_LANGS) {
    if (to === from || (o.only && o.only !== to)) continue;
    const have: PieceTexts = { ...next[to] }, ask: Record<string, string> = {};
    for (const f of PIECE_FIELDS) {
      const base = p[f]?.trim();
      if (!base || !/\p{L}{2}/u.test(base) || (have[f]?.trim() && !o.all && !(f === "sale_label" && p.i18n?.label !== base))) continue;
      const known = knownWord(f, base, to);
      if (known) { have[f] = known; wrote++; } else ask[f] = base;
    }
    for (const f of STORY_FIELDS) if (p.story?.[f]?.trim() && (o.all || !have[f]?.trim())) ask[f] = p.story[f]!.trim();
    const steps = p.story?.timeline ?? [], tl = steps.map((_, i) => have.timeline?.[i] ?? "");
    steps.forEach((s, i) => { if (s.text.trim() && (o.all || !tl[i]!.trim())) ask[`step${i}`] = s.text.trim(); });
    if (Object.keys(ask).length) {
      const r = await askAi("translate", [{ role: "user", content: `You translate the card of one second-hand garment in the online shop of House of Venus, from ${NAME[from]} into ${NAME[to]}. Rules: natural words of the fashion trade in ${NAME[to]}, elegant and short, never word for word; same facts, nothing added; leave names of makers, sizes, numbers and units as they are; ${to === "pl" ? "correct Polish cases, no English words when a Polish one exists; " : ""}\"color\", \"condition\" and \"origin\" are labels of one or two words with a capital letter. Answer ONLY with the JSON, same keys.\n${JSON.stringify(ask)}` }], to);
      if (!r.ok) return { ok: false, error: r.error };
      const j = jsonOf(r.reply);
      if (!j) return { ok: false, error: "json" };
      for (const [k, v] of Object.entries(j)) {
        if (typeof v !== "string" || !v.trim() || !(k in ask)) continue;
        if (k.startsWith("step")) tl[Number(k.slice(4))] = v.trim(); else have[k as "title"] = v.trim();
        wrote++;
      }
      check.add(to);
    }
    if (tl.some(Boolean)) have.timeline = tl;
    next[to] = have;
  }
  next.label = p.sale_label ?? undefined; next.check = [...check].filter((l) => l !== from);
  return { ok: true, i18n: next, wrote };
}
