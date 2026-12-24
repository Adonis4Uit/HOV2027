// «The right question» (N48, idea 26): how a question for the cards sounds. Only words are looked at, in the browser; nothing is sent.
import type { Lang } from "@/lib/tarot";

export const POINTS = ["open", "you", "one", "kind"] as const;
export type Point = (typeof POINTS)[number];
export type Topic = "love" | "work" | "choice" | "home" | "me";
export type Sound = { bad: Partial<Record<Point, "closed" | "when" | "short" | "other" | "two" | "never">>; topic: Topic; words: number };

const E = "(?=[\\s?!,.;:]|$)", B = "(?:^|[\\s,.;:¿(«\"'’])";
const re = (s: string) => new RegExp(s, "i");
const W: Record<Lang, { open: RegExp; when: RegExp; other: RegExp; two: RegExp; never: RegExp }> = {
  it: {
    open: re(`(?:^|[,:;.]\\s*|${B}e\\s+)(?:(?:di|a|in|con|da|per|su|verso)\\s+)?(?:che cosa|cosa|che|come|qual|quale|quali|chi|dove|perch[eé]|cos'|com'|dov')(?=[\\s'’?a-zèé]|$)`),
    when: re(`${B}(?:quando|fra quanto|tra quanto|entro quanto|per quanto tempo)${E}`),
    other: re(`${B}(?:mi (?:ama|pensa|vuole|tradisce|cerca|cercherà|scrive|scriverà|desidera|lascia|lascerà|sposerà)|(?:lui|lei) (?:mi |è |pensa|prova|sente|vuole|torna|ama|cosa)|(?:pensa|prova|sente|vuole|tornerà|torna) (?:lui|lei|per me|a me|di me|da me)|che (?:cosa )?(?:prova|pensa|sente|vuole)|(?:il|la) mi[oa] ex)`),
    two: re(`\\s(?:o|oppure|o invece)\\s+\\S+|\\?.*\\?`), never: re(`${B}(?:mai|sempre|nessuno|perch[eé] non|perch[eé] tutti)${E}`),
  },
  en: {
    open: re(`(?:^|[,:;.]\\s*|\\band\\s+)(?:(?:in|with|for|to|on|of|from|at)\\s+)?(?:what|how|which|who|whom|where|why)(?=[\\s'’?]|$)`),
    when: re(`${B}(?:when|how long|how soon|by when)${E}`),
    other: re(`${B}(?:(?:does|will|is|has|did|can) (?:he|she|they|my ex)|(?:he|she|my ex) (?:feels?|thinks?|loves?|wants?|misses|will|is)|what (?:does|is|do) (?:he|she|they)|love me|cheating)`),
    two: re(`\\sor\\s+\\S+|\\?.*\\?`), never: re(`${B}(?:never|always|nobody|no one|why (?:don't|doesn't|can't|do i always|does everyone))${E}`),
  },
  pl: {
    open: re(`(?:^|[,:;.]\\s*|${B}[ia]\\s+)(?:(?:w|z|ze|na|do|o|od|dla|przed|po|ku)\\s+)?(?:co|jak|jak(?:i|a|ie|ą|ich|im|iej|iego|imi)|któr(?:y|a|e|ą|ych|ym|ej|ego|zy)|kto|kogo|komu|gdzie|dokąd|dlaczego|czego|czym|czemu)${E}`),
    when: re(`${B}(?:kiedy|za ile|jak długo|do kiedy)${E}`),
    other: re(`${B}(?:(?:czy|co|jak) (?:on|ona|oni|mój były|moja była)${E}|(?:on|ona) (?:mnie|do mnie|wróci|myśli|czuje|kocha|chce)|mnie (?:kocha|zdradza|chce|kocha\\?)|(?:kocha|zdradza|zostawi|pokocha) mnie|(?:wróci|napisze|zadzwoni) do mnie|myśli o mnie|do mnie (?:wróci|napisze|zadzwoni))`),
    two: re(`\\s(?:albo|lub|czy|czy też)\\s+\\S+|\\?.*\\?`), never: re(`${B}(?:nigdy|zawsze|nikt|dlaczego nie|dlaczego wszyscy)${E}`),
  },
};
// The subjects are looked for in the three languages together: people mix them.
const TOPIC: [Topic, RegExp][] = [
  ["choice", /(?:^|[\s,.;:?!'’])(scel|decid|decision|convien|è meglio|oppure|choos|choice|decide|which is better|should i|wybra|wybór|wybor|decyz|czy lepiej|powinnam)/i],
  ["love", /(?:^|[\s,.;:?!'’])(amor|am(?:o|a|are|ato)(?=[\s?!,.]|$)|(?:quest|la nostr)a storia|lui|lei|ex(?=[\s?!,.]|$)|ragazz|marit|mogli|relazion|coppia|cuor|spos|love|boyfriend|girlfriend|husband|wife|heart|relationship|marri|partner|dating|he(?=\s)|she(?=\s)|miłoś|milos|kocha|chłopak|chlopak|dziewczyn|mąż|męż|żon|związ|zwiaz|serc|randk)/i],
  ["work", /(?:^|[\s,.;:?!'’])(lavor|sold[io]|denar|capo(?=[\s?!,.]|$)|carrier|colloqu|progett|affar|guadagn|studi|esam|work|job|money|boss|career|project|business|interview|exam|study|prac|pienią|pieni|szef|karier|projekt|firm|zarob|egzamin|studi)/i],
  ["home", /(?:^|[\s,.;:?!'’])(cas[ae](?=[\s?!,.]|$)|famigli|figli|madre|mamma|padre|papà|sorell|fratell|traslo|home|house|famil|child|kids|mother|father|sister|brother|moving|dom(?=[\s?!,.]|$)|domu|rodzin|dzieck|dziec|mam[aęy]|ojc|tat[aęy]|siostr|brat|przeprowad)/i],
];

export function listen(q: string, lang: Lang): Sound {
  const s = q.trim(), w = W[lang], words = s ? s.split(/\s+/).length : 0, bad: Sound["bad"] = {};
  if (words < 3) bad.open = "short"; else if (w.when.test(s)) bad.open = "when"; else if (!w.open.test(s)) bad.open = "closed";
  if (w.other.test(s)) bad.you = "other";
  if (w.two.test(s) || words > 28) bad.one = "two";
  if (w.never.test(s)) bad.kind = "never";
  return { bad, topic: TOPIC.find(([, r]) => r.test(s))?.[0] ?? "me", words };
}
