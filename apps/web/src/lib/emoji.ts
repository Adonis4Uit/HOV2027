import type { IconName } from "@/components/icons/Icon";

/** The house set: our own gold glyphs, written as :code: and drawn as icons wherever text is shown. */
export const HOUSE_EMOJI: { code: string; icon: IconName }[] = [
  { code: "venus", icon: "venus" }, { code: "sun", icon: "sun" }, { code: "moon", icon: "moon" }, { code: "asc", icon: "ascendant" },
  { code: "star", icon: "star" }, { code: "heart", icon: "heart" }, { code: "tarot", icon: "tarot" }, { code: "matrix", icon: "matrix" },
  { code: "numbers", icon: "numerology" }, { code: "reading", icon: "reading" }, { code: "gift", icon: "gift" }, { code: "hanger", icon: "shop" },
  { code: "bag", icon: "bag" }, { code: "drop", icon: "drops" }, { code: "globe", icon: "globe" },
  { code: "fire", icon: "fire" }, { code: "earth", icon: "earth" }, { code: "air", icon: "air" }, { code: "water", icon: "water" },
  { code: "aries", icon: "aries" }, { code: "taurus", icon: "taurus" }, { code: "gemini", icon: "gemini" }, { code: "cancer", icon: "cancer" },
  { code: "leo", icon: "leo" }, { code: "virgo", icon: "virgo" }, { code: "libra", icon: "libra" }, { code: "scorpio", icon: "scorpio" },
  { code: "sagittarius", icon: "sagittarius" }, { code: "capricorn", icon: "capricorn" }, { code: "aquarius", icon: "aquarius" }, { code: "pisces", icon: "pisces" },
];
const HOUSE_BY_CODE = new Map(HOUSE_EMOJI.map((e) => [e.code, e.icon]));
/** Other names people type, in our three languages. */
const ALIAS: Record<string, string> = {
  venere: "venus", wenus: "venus", sole: "sun", slonce: "sun", luna: "moon", ksiezyc: "moon", ascendente: "asc", ascendant: "asc",
  stella: "star", gwiazda: "star", cuore: "heart", serce: "heart", tarocchi: "tarot", karty: "tarot", regalo: "gift", prezent: "gift",
  ariete: "aries", baran: "aries", toro: "taurus", byk: "taurus", gemelli: "gemini", bliznieta: "gemini", cancro: "cancer", rak: "cancer",
  leone: "leo", lew: "leo", vergine: "virgo", panna: "virgo", bilancia: "libra", waga: "libra", scorpione: "scorpio", skorpion: "scorpio",
  sagittario: "sagittarius", strzelec: "sagittarius", capricorno: "capricorn", koziorozec: "capricorn", acquario: "aquarius", wodnik: "aquarius", pesci: "pisces", ryby: "pisces",
};
export const houseIcon = (code: string): IconName | undefined => HOUSE_BY_CODE.get(ALIAS[code] ?? code);

/** Ordinary emoji by group, for the picker and for :name: codes. */
export const EMOJI_GROUPS: { key: string; list: string[] }[] = [
  { key: "faces", list: ["😊", "🙂", "😄", "😂", "🥰", "😍", "😘", "😉", "😌", "🤩", "😎", "🥹", "😮", "🤔", "😅", "😢", "🙁", "😴", "🤭", "🫶"] },
  { key: "love", list: ["❤️", "🤍", "🖤", "🤎", "💛", "💜", "🩷", "💕", "💖", "💘", "💋", "💌", "💔", "❣️"] },
  { key: "style", list: ["👗", "👠", "👢", "👜", "👛", "🧥", "👒", "🧣", "💄", "💍", "💎", "👑", "🕶️", "🪞", "🧵", "🪡", "🛍️", "🎀"] },
  { key: "magic", list: ["✨", "🌙", "🌕", "🌑", "⭐", "🌟", "💫", "🔮", "🃏", "🕯️", "🌹", "🥀", "🌸", "🍷", "☕", "🦋", "🪐", "☀️"] },
  { key: "hands", list: ["👍", "👏", "🙏", "🙌", "👋", "🤝", "✌️", "🤞", "👌", "💪", "🫡", "👀"] },
];
const NAMED: Record<string, string> = {
  smile: "😊", laugh: "😂", love: "😍", kiss: "😘", wink: "😉", cool: "😎", cry: "😢", wow: "😮", think: "🤔",
  sparkles: "✨", crown: "👑", dress: "👗", heels: "👠", lipstick: "💄", ring: "💍", gem: "💎", rose: "🌹", candle: "🕯️",
  crystal: "🔮", card: "🃏", wave: "👋", clap: "👏", pray: "🙏", ok: "👌", thumbsup: "👍", wine: "🍷", coffee: "☕", butterfly: "🦋",
};
/** Typed faces turned into emoji. Only when they stand alone, so links and times are left untouched. */
const FACES: [string, string][] = [
  [":'(", "😢"], ["</3", "💔"], ["<3", "❤️"], [":-)", "🙂"], [":)", "🙂"], [":-D", "😄"], [":D", "😄"], ["xD", "😆"], ["XD", "😆"],
  [";-)", "😉"], [";)", "😉"], [":-(", "🙁"], [":(", "🙁"], [":P", "😛"], [":p", "😛"], [":*", "😘"], [":O", "😮"], [":o", "😮"],
  ["B)", "😎"], ["^^", "😊"], ["^_^", "😊"], ["*_*", "🤩"], [":|", "😐"], ["o/", "👋"],
];
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const FACE_RE = new RegExp(`(^|\\s)(${FACES.map(([f]) => esc(f)).sort((a, b) => b.length - a.length).join("|")})(?=\\s|$|[.,!?])`, "g");
const FACE_MAP = new Map(FACES);

/** Faces and :named: codes → emoji. House codes stay as :code: so they can be drawn as icons. */
export function emojify(text: string) {
  return text
    .replace(FACE_RE, (_, pre: string, f: string) => pre + (FACE_MAP.get(f) ?? f))
    .replace(/:([a-z_]{2,16}):/g, (m, c: string) => NAMED[c] ?? m);
}
/** Same, while typing: a face is converted only once a space follows it. */
export function emojifyTyping(text: string) {
  return text
    .replace(new RegExp(FACE_RE.source.replace("(?=\\s|$|[.,!?])", "(?=\\s)"), "g"), (_, pre: string, f: string) => pre + (FACE_MAP.get(f) ?? f))
    .replace(/:([a-z_]{2,16}):/g, (m, c: string) => NAMED[c] ?? m);
}
/** Splits text into plain parts and house glyphs. */
export function tokens(text: string): ({ t: string } | { icon: IconName; code: string })[] {
  const out: ({ t: string } | { icon: IconName; code: string })[] = [];
  const src = emojify(text);
  let last = 0;
  for (const m of src.matchAll(/:([a-z_]{2,16}):/g)) {
    const icon = houseIcon(m[1] ?? "");
    if (!icon) continue;
    out.push({ t: src.slice(last, m.index) }, { icon, code: m[1] ?? "" });
    last = m.index! + m[0].length;
  }
  out.push({ t: src.slice(last) });
  return out.filter((p) => !("t" in p) || p.t);
}
