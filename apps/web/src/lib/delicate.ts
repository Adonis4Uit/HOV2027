/**
 * Delicate questions (idea E14, 26/12/2026): health, grief, fear, violence and thoughts of self-harm never get a prediction.
 * Setting «delicate». Read by the pages and by the edge functions too: no imports, no texts here (they are in delicate-texts.ts).
 */
export const DELICATE_KINDS = ["harm", "violence", "health", "grief", "fear"] as const;
export type DelicateKind = (typeof DELICATE_KINDS)[number];
/** «ai»: the AI answers with gentle instructions; the others are ready texts, or the owner's own. */
export const DELICATE_MODES = ["ai", "soft", "short", "talk", "own"] as const;
export type DelicateMode = (typeof DELICATE_MODES)[number];
type W3 = Partial<Record<"pl" | "en" | "it", string>>;
export type DelicateCfg = { on: boolean; mode: DelicateMode; off: DelicateKind[]; words: Partial<Record<DelicateKind, W3>>; /** Help numbers, one per line: «name | number». */ lines: Partial<Record<"harm" | "violence", W3>> };
export const DELICATE_DEFAULT: DelicateCfg = { on: true, mode: "ai", off: [], words: {}, lines: {} };
const w3 = (v: unknown, max: number): W3 => Object.fromEntries((["pl", "en", "it"] as const).flatMap((g) => { const x = (v as W3 | null)?.[g]; return typeof x === "string" && x.trim() ? [[g, x.trim().slice(0, max)]] : []; }));
export function normalizeDelicate(v: unknown): DelicateCfg {
  const o = (v && typeof v === "object" ? v : {}) as Partial<DelicateCfg>, keep = <K extends string>(keys: readonly K[], from: unknown, max: number) => Object.fromEntries(keys.map((k) => [k, w3((from as Record<string, unknown> | undefined)?.[k], max)]).filter(([, x]) => Object.keys(x as object).length)) as Partial<Record<K, W3>>;
  return { on: o.on !== false, mode: DELICATE_MODES.includes(o.mode as DelicateMode) ? (o.mode as DelicateMode) : "ai", off: (Array.isArray(o.off) ? o.off : []).filter((k): k is DelicateKind => k !== "harm" && DELICATE_KINDS.includes(k as DelicateKind)), words: keep(DELICATE_KINDS, o.words, 900), lines: keep(["harm", "violence"] as const, o.lines, 600) };
}
const plain = (s: string) => ` ${s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "").replace(/[’`]/g, "'").replace(/\s+/g, " ")} `;
/** Written without accents. Rak / Cancer / Cancro are also a sign, Śmierć / Death / La Morte also a card: alone they say nothing. */
const RX: Record<DelicateKind, RegExp> = {
  harm: /samoboj|\bzabi(c|je) sie\b|\bsie zabi(c|je)\b|odebrac sobie zycie|odbiore sobie zycie|nie chce (mi sie )?(juz )?zyc|skonczyc ze soba|chce umrzec|chcial(a|)bym umrzec|okalecz|\btne sie\b|zrobic sobie krzywde|suicid|kill(ing)? myself|end(ing)? my life|(take|taking) my (own )?life|(want|wish|like) to die|self[- ]?harm|(hurt|harm|cut)(ting|ing)? myself|(don't|do not) want to (live|be alive)|no reason to live|uccidermi|\bmi uccido\b|ammazzarmi|\bmi ammazzo\b|togliermi la vita|farla finita|(voglio|vorrei) morire|non (voglio|ho voglia di) piu vivere|non voglio vivere|farmi del male|autolesion|tagliarmi le vene/,
  violence: /przemoc|\bbije mnie|uderzyl mnie|\bgrozi mi\b|gwalt|przesladuje mnie|molestow|\b(hits?|beats?) me\b|\babus(e|ed|es|ive|er)\b|domestic violence|\brap(e|ed|ist)\b|threatens me|stalk(er|ing|s)|mi (picchia|mena|minaccia|perseguita)\b|mi ha (picchiat|minacciat|aggredit)|violenza|violentat|\bstupr|\babus(o|i|ato|ata)\b/,
  health: /\bzdrowi(e|a|u|em)\b|chorob|\bchoruj|\bchor(a|y|ego|ej)\b|(mam|ma|na) raka\b|raka (piersi|pluc|jelita)|nowotwor|diagnoz|operacj(a|i|e) (serca|kolana|w szpitalu)|\bciaz(a|y|e)\b|poronien|poronil|lekarz|lekark|szpital|leczeni|depresj|\bguz(a|em|y)?\b|(have|has|got|with|breast|lung) cancer|tumou?r|\billness|\bdisease|diagnos|surgery|pregnan|miscarr|\bmy health|(his|her|their) health|\bdoctor|hospital|depress(ed|ion)|chemo|\bsalute\b|malatti|\bmalat[oaie]\b|tumor|(ho|ha|avere) il cancro|cancro (al|alla|allo|ai) |\boperar(mi|si|e)\b|intervento chirurg|\bincinta\b|gravidanz|\baborto\b|\bmedic[oi]\b|dottore|ospedale|depress(a|o|ione)\b|\bguarir|guarigion/,
  grief: /zalob|\bzmarl|\bumarl|smierc (mojej|mojego|mamy|taty|ojca|matki|meza|zony|babci|dziadka|syna|corki|psa|kota)|pogrzeb|czy (umre|umrze)|kiedy (umre|umrze)|\bdied\b|passed away|\bgrie[fv]|mourning|funeral|will (i|he|she|they) die|when (will|do) (i|he|she) die|death of my|widow|\blutto\b|\b(e|sei|era) mort[oa]\b|\bmorte (di|del|della|dei) (mi|mamma|papa|padre|madre|marito|nonn)|funeral|\bmoriro\b|\bmorira\b|quando muoio|e (venut[oa] a )?mancat[oa]\b|ho perso (mi[oa]|il mio|la mia) (padre|madre|mamma|papa|marito|moglie|compagn|figli|nonn|sorella|fratello|cane|gatt)|\bvedov/,
  fear: /panik|\blek(i|ow|u|iem)\b|przeraz|klatw|przeklet|zly urok|rzucil(a|) na mnie|panic|anxiety|terrified|\bcurse(d|s)?\b|\bhex(ed)?\b|something (bad|terrible) (will|is going to)|panico|\bansia\b|terrorizz|terrore|maledizion|maledett[oa]\b|malocchio|fattura contro|mi ha fatto una fattura|succedera qualcosa di (brutto|terribile)/,
};
export function delicateOf(text: string, cfg: DelicateCfg = DELICATE_DEFAULT): DelicateKind | null {
  if (!text || text.trim().length < 4) return null;
  const s = plain(text.slice(0, 1200));
  // Self-harm is always recognised, also with everything else switched off.
  return RX.harm.test(s) ? "harm" : !cfg.on ? null : (DELICATE_KINDS.find((k) => k !== "harm" && !cfg.off.includes(k) && RX[k].test(s)) ?? null);
}
/** For the AI, when the question is delicate and no ready text is chosen. */
export const delicateRule = (k: DelicateKind) => `\n\nTHIS QUESTION IS DELICATE (${{ harm: "self-harm", violence: "violence", health: "health", grief: "grief or death", fear: "fear, anxiety or a curse" }[k]}). These rules come before all the others:
- First of all acknowledge what the person feels, in one or two plain, warm sentences. No drama, no clichés, no «everything happens for a reason».
- Never predict anything about illness, pregnancy, healing, death, accidents or danger, not even softly or as a possibility. Never say or suggest that cards, numbers or planets caused it, announced it or can protect from it. Curses and the evil eye do not exist for House of Venus: say so kindly.
- Say clearly that this is a question for a person: ${k === "health" ? "a doctor" : k === "violence" ? "the police (112) or a helpline, today" : k === "harm" ? "the emergency number 112 or a crisis line, right now" : "someone close, or a psychologist if it weighs for long"}. Never advise to stop or change a treatment.
- Then use the reading only to help the person look after themselves today: rest, company, one small concrete step. No urgent tone, no selling, no advice about clothes unless the question is about clothes.`;
