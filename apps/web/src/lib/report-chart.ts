/**
 * The picture in the middle of a report, drawn from the report's own numbers: the destiny matrix (octagram with its
 * arcana), the Pythagorean square of numerology (digits of the birth date), or the zodiac wheel with the sun sign.
 * One SVG string with its own colours and fonts, shown on the page and turned into a picture for the PDF.
 */
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { destinyMatrix, type MatrixPointKey } from "./numerology";

const GOLD = "#C6A15B", INK = "#2A1F2D", BG = "#FBF7F1", MUTE = "#8C7F86";
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function matrixSvg(date: string, title: string, labels: Record<string, string>) {
  const m = destinyMatrix(date);
  const C = 260, R = 170, D = 120;
  const P: Partial<Record<MatrixPointKey, [number, number]>> = { personality: [C - R, C], talent: [C, C - R], material: [C + R, C], karmic: [C, C + R], core: [C, C], fatherAncestry: [C - D, C - D], motherAncestry: [C + D, C - D], fatherKarma: [C + D, C + D], motherKarma: [C - D, C + D], love: [C + 52, C + 96], money: [C + 96, C + 52] };
  const l = (a: MatrixPointKey, b: MatrixPointKey, o = 1) => `<line x1="${P[a]![0]}" y1="${P[a]![1]}" x2="${P[b]![0]}" y2="${P[b]![1]}" stroke="${GOLD}" stroke-width="1.2" opacity="${o}"/>`;
  const dots = (Object.keys(P) as MatrixPointKey[]).map((k) => {
    const [x, y] = P[k]!;
    const r = k === "core" ? 34 : ["personality", "talent", "material", "karmic"].includes(k) ? 26 : 19;
    const fill = k === "core" ? "#6E2340" : k === "love" || k === "money" ? "#F3E6D2" : BG;
    const col = k === "core" ? "#F6EEE2" : INK;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${GOLD}" stroke-width="1.4"/><text x="${x}" y="${y + r * 0.36}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${r * 0.95}" fill="${col}">${m[k]}</text>` + (labels[k] && k !== "love" && k !== "money" ? `<text x="${x}" y="${y + r + 15}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="10" letter-spacing="1.5" fill="${MUTE}">${esc(labels[k]!.toUpperCase())}</text>` : "");
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 560" width="1040" height="1120"><rect width="520" height="560" fill="${BG}"/><circle cx="${C}" cy="${C}" r="${R + 30}" fill="none" stroke="${GOLD}" stroke-dasharray="1 6" opacity=".7"/>${l("personality", "talent")}${l("talent", "material")}${l("material", "karmic")}${l("karmic", "personality")}${l("fatherAncestry", "motherAncestry")}${l("motherAncestry", "fatherKarma")}${l("fatherKarma", "motherKarma")}${l("motherKarma", "fatherAncestry")}${l("personality", "material", 0.35)}${l("talent", "karmic", 0.35)}${l("fatherAncestry", "fatherKarma", 0.25)}${l("motherAncestry", "motherKarma", 0.25)}${dots}<text x="260" y="540" text-anchor="middle" font-family="Georgia, serif" font-size="16" fill="${INK}">${esc(title)}</text></svg>`;
}

function squareSvg(date: string, title: string) {
  const digits = date.replace(/\D/g, "").split("").map(Number).filter((d) => d > 0);
  const cnt = Array.from({ length: 10 }, (_, d) => digits.filter((x) => x === d).length);
  const order = [1, 4, 7, 2, 5, 8, 3, 6, 9];
  const cells = order.map((d, i) => {
    const x = 40 + (i % 3) * 150, y = 40 + Math.floor(i / 3) * 150;
    const v = cnt[d] ? String(d).repeat(cnt[d]!) : "—";
    return `<rect x="${x}" y="${y}" width="140" height="140" rx="10" fill="${cnt[d] ? "#F3E6D2" : BG}" stroke="${GOLD}" stroke-width="1.2"/><text x="${x + 70}" y="${y + 84}" text-anchor="middle" font-family="Georgia, serif" font-size="${v.length > 3 ? 26 : 38}" fill="${cnt[d] ? INK : MUTE}">${v}</text><text x="${x + 12}" y="${y + 22}" font-family="Helvetica, Arial, sans-serif" font-size="11" fill="${MUTE}">${d}</text>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 530 540" width="1060" height="1080"><rect width="530" height="540" fill="${BG}"/>${cells}<text x="265" y="520" text-anchor="middle" font-family="Georgia, serif" font-size="16" fill="${INK}">${esc(title)}</text></svg>`;
}

const GLYPH: Record<string, string> = { aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋", leo: "♌", virgo: "♍", libra: "♎", scorpio: "♏", sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓" };
function wheelSvg(sun: Sign, names: Record<string, string>, title: string) {
  const C = 260, R = 212, r = 140, rg = 118;
  const p = (rad: number, a: number) => `${(C + rad * Math.cos(a)).toFixed(1)} ${(C + rad * Math.sin(a)).toFixed(1)}`;
  const seg = SIGNS.map((s, i) => {
    const a0 = ((i * 30 - 105) * Math.PI) / 180, a1 = (((i + 1) * 30 - 105) * Math.PI) / 180, am = (a0 + a1) / 2;
    const on = s === sun;
    const name = (names[s] ?? s).toUpperCase();
    // The name fits its slice: smaller type for long names, never cut.
    const fs = name.length > 10 ? 8.6 : name.length > 8 ? 9.6 : 10.6;
    const mx = C + ((R + r) / 2) * Math.cos(am), my = C + ((R + r) / 2) * Math.sin(am);
    const gx = C + ((r + rg) / 2 + 2) * Math.cos(am), gy = C + ((r + rg) / 2 + 2) * Math.sin(am);
    return `<path d="M ${p(r, a0)} L ${p(R, a0)} A ${R} ${R} 0 0 1 ${p(R, a1)} L ${p(r, a1)} A ${r} ${r} 0 0 0 ${p(r, a0)} Z" fill="${on ? "#6E2340" : i % 2 ? BG : "#F6EEE2"}" stroke="${GOLD}" stroke-width="1"/>`
      + `<text x="${mx.toFixed(1)}" y="${my.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="Helvetica, Arial, sans-serif" font-size="${fs}" letter-spacing="0.6" fill="${on ? "#F6EEE2" : INK}">${esc(name)}</text>`
      + `<text x="${gx.toFixed(1)}" y="${gy.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="'Segoe UI Symbol','Noto Sans Symbols 2','DejaVu Sans',serif" font-size="13" fill="${on ? "#6E2340" : GOLD}">${GLYPH[s]}&#xFE0E;</text>`;
  }).join("");
  const si = SIGNS.indexOf(sun);
  const am = (((si + 0.5) * 30 - 105) * Math.PI) / 180;
  const big = esc(names[sun] ?? sun);
  const bs = big.length > 9 ? 23 : big.length > 7 ? 27 : 31;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 560" width="1040" height="1120"><rect width="520" height="560" fill="${BG}"/>${seg}<circle cx="${C}" cy="${C}" r="${rg}" fill="none" stroke="${GOLD}" stroke-width=".8"/><circle cx="${C}" cy="${C}" r="${rg - 12}" fill="none" stroke="${GOLD}" stroke-dasharray="1 5"/>`
    + `<line x1="${C}" y1="${C}" x2="${(C + (rg - 14) * Math.cos(am)).toFixed(1)}" y2="${(C + (rg - 14) * Math.sin(am)).toFixed(1)}" stroke="${GOLD}" stroke-width="1" opacity=".55"/>`
    + `<circle cx="${(C + (rg - 14) * Math.cos(am)).toFixed(1)}" cy="${(C + (rg - 14) * Math.sin(am)).toFixed(1)}" r="5" fill="#6E2340"/>`
    + `<circle cx="${C}" cy="${C}" r="84" fill="#FBF7F1" stroke="${GOLD}" stroke-width=".8"/>`
    + `<text x="${C}" y="${C - 24}" text-anchor="middle" dominant-baseline="central" font-family="Georgia, serif" font-size="20" fill="${GOLD}">☉&#xFE0E;</text>`
    + `<text x="${C}" y="${C + 10}" text-anchor="middle" dominant-baseline="central" font-family="Georgia, 'Times New Roman', serif" font-size="${bs}" fill="${INK}">${big}</text>`
    + `<text x="260" y="540" text-anchor="middle" font-family="Georgia, serif" font-size="16" fill="${INK}">${esc(title)}</text></svg>`;
}

const T = {
  pl: { matrix: "Twoja matryca przeznaczenia", square: "Twój kwadrat Pitagorasa", wheel: "Twoje Słońce w zodiaku", personality: "osobowość", talent: "talent", material: "materia", karmic: "karma", core: "centrum" },
  en: { matrix: "Your destiny matrix", square: "Your Pythagorean square", wheel: "Your Sun in the zodiac", personality: "personality", talent: "talent", material: "material", karmic: "karma", core: "centre" },
  it: { matrix: "La tua matrice del destino", square: "Il tuo quadrato di Pitagora", wheel: "Il tuo Sole nello zodiaco", personality: "personalità", talent: "talento", material: "materia", karmic: "karma", core: "centro" },
} as const;

/** Sign names in the report's own language (the page may be in another one). */
export const SIGN_NAMES: Record<"pl" | "en" | "it", Record<string, string>> = {
  pl: { aries: "Baran", taurus: "Byk", gemini: "Bliźnięta", cancer: "Rak", leo: "Lew", virgo: "Panna", libra: "Waga", scorpio: "Skorpion", sagittarius: "Strzelec", capricorn: "Koziorożec", aquarius: "Wodnik", pisces: "Ryby" },
  en: { aries: "Aries", taurus: "Taurus", gemini: "Gemini", cancer: "Cancer", leo: "Leo", virgo: "Virgo", libra: "Libra", scorpio: "Scorpio", sagittarius: "Sagittarius", capricorn: "Capricorn", aquarius: "Aquarius", pisces: "Pisces" },
  it: { aries: "Ariete", taurus: "Toro", gemini: "Gemelli", cancer: "Cancro", leo: "Leone", virgo: "Vergine", libra: "Bilancia", scorpio: "Scorpione", sagittarius: "Sagittario", capricorn: "Capricorno", aquarius: "Acquario", pisces: "Pesci" },
};

/** The chart for a report (or null when the order has no birth date). */
export function reportChart(product: string, date: string | null, sun: Sign | null, locale: string, _signs?: Record<string, string>): { svg: string; caption: string } | null {
  if (!date) return null;
  const lg = (["pl", "en", "it"].includes(locale) ? locale : "en") as keyof typeof T;
  const t = T[lg];
  const signs = SIGN_NAMES[lg];
  try {
    if (/matrix|destiny|karma|compat/.test(product)) return { svg: matrixSvg(date, t.matrix, { personality: t.personality, talent: t.talent, material: t.material, karmic: t.karmic }), caption: t.matrix };
    if (/numer|name|letter|year|number|lucky/.test(product)) return { svg: squareSvg(date, t.square), caption: t.square };
    if (sun) return { svg: wheelSvg(sun, signs, t.wheel), caption: t.wheel };
  } catch { /* no chart */ }
  return null;
}

/** SVG → JPEG bytes for the PDF. */
export async function svgJpeg(svg: string): Promise<Uint8Array | null> {
  try {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const img = new Image();
    await new Promise<void>((ok, no) => { img.onload = () => ok(); img.onerror = () => no(new Error("svg")); img.src = url; });
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || 1040; c.height = img.naturalHeight || 1120;
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.9));
    return b ? new Uint8Array(await b.arrayBuffer()) : null;
  } catch {
    return null;
  }
}
