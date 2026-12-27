/** N94: what the AI is asked for a draft at the live table, and the check of what comes back. The reader sees both. No imports: tested on its own. */
type L3 = { pl: string; en: string; it: string };
export type DraftCard = { place: string; hint: string; name: string; rev: boolean; meaning: string; open: boolean; on: boolean };
export type DraftAsk = { at: "card" | "together" | "final"; lang: "pl" | "en" | "it"; q: string; topic: string; spread: string; cards: DraftCard[]; /** What she has already written in the field. */ mine: string; said: { of: string; text: string }[]; client: string[]; notes: string; size: "short" | "normal" | "long"; /** What was already proposed: something else is wanted. */ not?: string };
const LANG = { pl: "Polish", en: "English", it: "Italian" }, SIZE = { short: [40, 70], normal: [80, 130], long: [150, 220] } as const;
export function draftPrompt(a: DraftAsk): string {
  const [lo, hi] = SIZE[a.size], now = a.cards.find((c) => c.on), rows = (l: DraftCard[]) => l.map((c, i) => `${i + 1}. Place «${c.place}»${c.hint ? ` (${c.hint})` : ""}: ${c.open ? `${c.name}${c.rev ? ", reversed" : ""}. ${c.meaning}` : "still face down"}`).join("\n");
  const job = a.at === "card" ? `explain the card «${now?.name ?? ""}»${now?.rev ? " (reversed)" : ""} in the place «${now?.place ?? ""}». Say what this card means exactly in this place and for this question. The other cards are only the background: name at most one of them, if it really helps` : a.at === "together" ? "say what the cards tell when they are looked at together: what returns, what changes, where they lead. Do not explain them one by one again" : "give the final answer to the question, clearly and first of all, then one concrete step that can be taken this week";
  return [`You help a tarot reader who is sitting with a client at this moment. Write for her the words she can send now. Your task: ${job}.`,
    `Rules: write in ${LANG[a.lang]}, ${lo} to ${hi} words, two or three short paragraphs. Speak to the client directly, warmly and concretely, in complete simple sentences, without gendered forms where the language allows it. No headings, no lists, no quotation marks around the text, no long dashes, no counting of words, no comments about your work. No predictions of illness, death, pregnancy or court decisions. Use only the cards and the meanings below; do not invent facts about the client.`,
    `The question: ${a.q || "none was written; speak in general"}`, a.topic ? `The subject: ${a.topic}` : "", `The spread: ${a.spread}`, `The cards on the table:\n${rows(a.cards)}`,
    a.said.length ? `The reader has already told the client (do not repeat it, continue from it):\n${a.said.map((x) => `${x.of}: ${x.text}`).join("\n")}` : "", a.client.length ? `What the client wrote (take it into account):\n${a.client.map((x) => `- ${x}`).join("\n")}` : "",
    a.notes ? `Private notes of the reader (use their sense, never quote them):\n${a.notes}` : "", a.mine ? `The reader has begun like this. Keep her thought and her tone, and complete it:\n${a.mine}` : "", a.not ? `This was already proposed; write something clearly different:\n${a.not}` : "",
    "Reply only with the text for the client."].filter(Boolean).join("\n\n");
}
const COMMON = { pl: /(?:^|\s)(?:i|w|na|to|jest|się|nie|że|z|do|co|ta|ten|karta)(?=\s|[.,])/gi, en: /(?:^|\s)(?:the|and|is|to|you|of|in|that|this|it|a|card|your)(?=\s|[.,])/gi, it: /(?:^|\s)(?:il|la|e|di|che|è|un|una|non|in|per|questa|ti|carta|con)(?=\s|[.,])/gi };
/** Cleans the answer; null when it is not a text that can be sent (cut, too short, in another language, full of its own notes). */
export function draftClean(raw: string, lang: DraftAsk["lang"]): string | null {
  let s = raw.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/^#+\s.*$/gm, "").replace(/\*\*|__/g, "").replace(/\s+[—–]\s+/g, ", ").replace(/\n{3,}/g, "\n\n").trim();
  s = s.replace(/^["«„“](.*)["»”]$/s, "$1").trim();
  const words = s.split(/\s+/).length; if (words < 25 || !/[.!?…]["»”)]?$/.test(s)) return null;
  if ((s.match(/\(\d+\)/g) ?? []).length > 1 || /\b(word count|words:|liczba słów|numero di parole|draft:|here is|here's)\b/i.test(s)) return null;
  const n = (l: DraftAsk["lang"]) => (s.match(COMMON[l]) ?? []).length, best = (["pl", "en", "it"] as const).reduce((a, b) => (n(b) > n(a) ? b : a), lang);
  return best === lang ? s : null;
}
export const DRAFT_BAD: L3 = { pl: "Żadna odpowiedź nie nadawała się do wysłania, więc nic nie wstawiam. Spróbuj jeszcze raz albo weź jedno z gotowych zdań.", en: "No answer was fit to be sent, so I put nothing in. Try again, or take one of the ready phrases.", it: "Nessuna risposta era adatta da inviare, quindi non inserisco niente. Riprova, oppure prendi una delle frasi pronte." };
