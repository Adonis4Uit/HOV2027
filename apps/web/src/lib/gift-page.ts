/** F50: a Matrix or a number chart given to a friend. Everything is written in the part of the link after «#», which browsers never send to any server. */
export type GiftPage = { k: "matrix" | "number"; name: string; date: string; from?: string; note?: string };
const cut = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
export function packGift(g: GiftPage): string {
  const b = new TextEncoder().encode(JSON.stringify([1, g.k === "matrix" ? "m" : "n", cut(g.name, 60), g.date, cut(g.from, 40), cut(g.note, 240)]));
  return btoa(Array.from(b, (x) => String.fromCharCode(x)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function openGift(hash: string): GiftPage | null {
  try {
    const s = hash.replace(/^#/, ""); if (s.length < 12 || s.length > 1600) return null;
    const v = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)))) as unknown;
    if (!Array.isArray(v) || v[0] !== 1 || !["m", "n"].includes(v[1]) || typeof v[3] !== "string" || !/^(19[2-9]\d|20\d\d)-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v[3])) return null;
    return { k: v[1] === "m" ? "matrix" : "number", name: cut(v[2], 60), date: v[3], from: cut(v[4], 40), note: cut(v[5], 240) };
  } catch { return null; }
}
