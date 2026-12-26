import { GROUPS, SPREADS, type Room, type Spread, type SpreadGroup, type SpreadPos } from "./spreads";
import type { Lang } from "./tarot";

/**
 * The options of the two reading rooms (site_settings `tarot_rooms`, Admin › Tarot rooms): Tarot (classic) and Tarot Couture.
 * Everything has a default here; the dashboard keeps only what was changed. `normalizeRooms` is safe on both sides (no server code).
 */
export type T = Partial<Record<Lang, string>>;
export type SpreadPatch = { off?: boolean; name?: T; when?: T; pos?: { name?: T; hint?: T }[] };
export type RoomCfg = {
  /** The «sit down for a reading» room opens. */ on: boolean;
  /** Chance of a card coming out reversed, 0–60 %. */ reversed: number;
  /** The visitor may also read with the 22 major arcana only. */ majorsOnly: boolean;
  /** Steps of the table. */ shuffle: boolean; cut: boolean; sound: boolean;
  /** «And for your style?» under the classic reading, «And for your life?» under the couture one. */ bridge: boolean;
  /** Parts of the finished reading. */ cross: boolean; pairs: boolean; synthesis: boolean; steps: boolean; time: boolean; /** N91: the whole spread told in chapters. The readings made on the site are kept in the account. */ whole: boolean; history: boolean;
  /** Paid levels under the free reading (they also need the AI switched on). */ deep: boolean; deeper: boolean; talk: boolean;
  /** 26/12 (N88). Cards beyond the spread: the one that jumps out while shuffling (chance in %), the ones asked to explain another, the last of the deck. */ jump: number; clarify: Freq; clarifyMax: number; under: Freq;
  /** Light lines between neighbours that help or quench each other (elemental dignities). */ dignity: boolean;
  /** The visitor chooses how a reversed card is read, and the way proposed first. */ ways: boolean; way: Way;
  /** My significator; my own real deck; the deck cleaned before the reading; the spread photographed (AI, off until switched on). */ signif: boolean; /** N90 (F18, F19, F23): help with the question (by AI only when switched on), the reading in layers, the steps with a date. */ helpQ: boolean; helpAi: boolean; layers: boolean; dates: boolean; ownDeck: boolean; clean: boolean; photo: boolean;
  /** Picture behind the door of the room (own upload), empty = the painted cloth. */ image: string;
};
/** How often an extra card is offered. «some» = only where it helps: a card that comes out reversed or unclear, a spread of five cards or more. */
export type Freq = "never" | "some" | "always";
export const FREQS: Freq[] = ["never", "some", "always"];
/** Three ways of reading a reversed card (E49): the opposite, the energy held back inside, the same meaning in a lower voice. */
export type Way = "contrary" | "inner" | "slow";
export const WAYS: Way[] = ["contrary", "inner", "slow"];
/** A spread invented in the dashboard: the cards lie in one of five shapes, or where the finger left them (E6: «free», in card widths and heights). */
export type Shape = "row" | "two" | "cross" | "arch" | "circle" | "free";
export const SHAPES: Shape[] = ["row", "two", "cross", "arch", "circle", "free"];
export type OwnSpread = { id: string; room: Room; group: SpreadGroup; shape: Shape; off?: boolean; name: T; when: T; pos: OwnPos[] };
export type OwnPos = { name: T; hint: T; x?: number; y?: number; r?: number };
/** E7: a spread put in front on certain days (lib/spread-plan.ts). arg = new|full, a feast or a season; dates = from–to. */
export type SpreadPlan = { id: string; room: Room; spread: string; kind: "moon" | "feast" | "season" | "dates"; arg: string; from?: string; to?: string; name?: T; off?: boolean };
export type TarotRooms = { classic: RoomCfg; couture: RoomCfg; spreads: Record<string, SpreadPatch>; own: OwnSpread[]; plan: SpreadPlan[] };

const BASE: RoomCfg = { on: true, reversed: 30, majorsOnly: true, shuffle: true, cut: true, sound: false, bridge: true, cross: true, pairs: true, synthesis: true, steps: true, time: true, whole: true, history: true, deep: true, deeper: true, talk: true, jump: 12, clarify: "some", clarifyMax: 3, under: "some", dignity: true, ways: true, way: "contrary", signif: true, helpQ: true, helpAi: false, layers: true, dates: true, ownDeck: true, clean: true, photo: false, image: "" };
export const ROOMS_DEFAULT: TarotRooms = { classic: { ...BASE }, couture: { ...BASE, reversed: 20 }, spreads: {}, own: [], plan: [{ id: "full", room: "classic", spread: "fullmoon", kind: "moon", arg: "full" }] };
/** Every option that is a plain switch. */
export type RoomSwitch = { [K in keyof RoomCfg]: RoomCfg[K] extends boolean ? K : never }[keyof RoomCfg];
export const ROOM_KEYS = (Object.keys(BASE) as (keyof RoomCfg)[]).filter((k) => typeof BASE[k] === "boolean") as RoomSwitch[];

const text = (v: unknown): T | undefined => {
  const o = (v ?? {}) as Record<string, unknown>, out: T = {};
  for (const l of ["pl", "en", "it"] as const) { const s = typeof o[l] === "string" ? (o[l] as string).trim().slice(0, 300) : ""; if (s) out[l] = s; }
  return Object.keys(out).length ? out : undefined;
};
export function normalizeRooms(v: unknown): TarotRooms {
  const o = (v ?? {}) as Partial<Record<keyof TarotRooms, unknown>>;
  const room = (x: unknown, d: RoomCfg): RoomCfg => {
    const r = (x ?? {}) as Partial<RoomCfg>, out = { ...d }, n = Number(r.reversed);
    if (r.reversed !== undefined && Number.isFinite(n)) out.reversed = Math.min(60, Math.max(0, Math.round(n)));
    const num = (x: unknown, a: number, b: number, d0: number) => { const y = Number(x); return x === undefined || x === null || !Number.isFinite(y) ? d0 : Math.min(b, Math.max(a, Math.round(y))); };
    out.jump = num(r.jump, 0, 100, d.jump); out.clarifyMax = num(r.clarifyMax, 1, 6, d.clarifyMax);
    if (FREQS.includes(r.clarify as Freq)) out.clarify = r.clarify!; if (FREQS.includes(r.under as Freq)) out.under = r.under!; if (WAYS.includes(r.way as Way)) out.way = r.way!;
    for (const k of ROOM_KEYS) if (typeof r[k] === "boolean") out[k] = r[k]!;
    if (typeof r.image === "string" && /^(https:\/\/|\/)[^\s"'<>]{3,400}$/.test(r.image)) out.image = r.image;
    return out;
  };
  const spreads: Record<string, SpreadPatch> = {}, raw = (o.spreads ?? {}) as Record<string, SpreadPatch>;
  for (const s of SPREADS) {
    const x = raw[s.id]; if (!x || typeof x !== "object") continue;
    const pos = Array.isArray(x.pos) ? s.pos.map((_, i) => { const name = text(x.pos?.[i]?.name), hint = text(x.pos?.[i]?.hint); return { ...(name ? { name } : {}), ...(hint ? { hint } : {}) }; }) : undefined;
    const p: SpreadPatch = { ...(x.off === true ? { off: true } : {}), ...(text(x.name) ? { name: text(x.name) } : {}), ...(text(x.when) ? { when: text(x.when) } : {}), ...(pos?.some((q) => q.name || q.hint) ? { pos } : {}) };
    if (Object.keys(p).length) spreads[s.id] = p;
  }
  return { classic: room(o.classic, ROOMS_DEFAULT.classic), couture: room(o.couture, ROOMS_DEFAULT.couture), spreads, own: ownList(o.own), plan: Array.isArray(o.plan) ? planList(o.plan) : ROOMS_DEFAULT.plan };
}
function planList(v: unknown[]): SpreadPlan[] {
  const day = (x: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x ?? "")) ? String(x) : undefined);
  return (v.slice(0, 40) as Partial<SpreadPlan>[]).filter((p) => p && /^[a-z0-9-]{1,30}$/.test(String(p.id ?? "")) && /^[a-z0-9-]{2,30}$/.test(String(p.spread ?? "")) && ["moon", "feast", "season", "dates"].includes(p.kind as string))
    .map((p) => ({ id: p.id!, room: p.room === "couture" ? "couture" : "classic", spread: p.spread!, kind: p.kind!, arg: String(p.arg ?? "").replace(/[^a-z]/g, "").slice(0, 20), ...(p.kind === "dates" ? { from: day(p.from), to: day(p.to) } : {}), ...(text(p.name) ? { name: text(p.name) } : {}), ...(p.off === true ? { off: true } : {}) }));
}

function ownList(v: unknown): OwnSpread[] {
  const out: OwnSpread[] = [], seen = new Set(SPREADS.map((s) => s.id));
  for (const x of (Array.isArray(v) ? v : []).slice(0, 40) as Partial<OwnSpread>[]) {
    const id = String(x?.id ?? ""), rm: Room = x?.room === "couture" ? "couture" : "classic", name = text(x?.name), pos = (Array.isArray(x?.pos) ? x.pos : []).slice(0, 12).map((q): OwnPos => { const n = (z: unknown, a: number, b: number) => { const y = Number(z); return z === undefined || z === null || !Number.isFinite(y) ? undefined : Math.min(b, Math.max(a, Math.round(y * 100) / 100)); }, px = n(q?.x, 0, 12), py = n(q?.y, 0, 12), pr = n(q?.r, 0, 90); return { name: text(q?.name) ?? {}, hint: text(q?.hint) ?? {}, ...(px !== undefined && py !== undefined ? { x: px, y: py } : {}), ...(pr ? { r: 90 } : {}) }; });
    if (!/^my-[a-z0-9]{3,20}$/.test(id) || seen.has(id) || !name || !pos.length) continue;
    seen.add(id);
    out.push({ id, room: rm, group: GROUPS[rm].includes(x.group as SpreadGroup) ? x.group! : GROUPS[rm][0]!, shape: SHAPES.includes(x.shape as Shape) ? x.shape! : "row", ...(x.off === true ? { off: true } : {}), name, when: text(x.when) ?? {}, pos });
  }
  return out;
}
/** Where the n cards of a shape lie. */
export function shapePos(shape: Shape, n: number): { x: number; y: number }[] {
  const r2 = (v: number) => Math.round(v * 100) / 100, per = n > 6 ? Math.ceil(n / 2) : n;
  if (shape === "cross" && n >= 4) return Array.from({ length: n }, (_, i) => [{ x: 1, y: 1 }, { x: 0, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 0 }, { x: 1, y: 2 }][i] ?? { x: 3.2 + Math.floor((i - 5) / 3) * 1.05, y: (i - 5) % 3 });
  if (shape === "arch" && n >= 3) return Array.from({ length: n }, (_, i) => { const a = Math.PI * (i / (n - 1)), w = (n - 1) / 2; return { x: r2(w - Math.cos(a) * w), y: r2((1 - Math.sin(a)) * Math.min(1.6, n * 0.24)) }; });
  if (shape === "circle" && n >= 5) return Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (i / n) * 2 * Math.PI, R = Math.max(1.35, n * 0.235); return { x: r2(R + Math.cos(a) * R), y: r2((1 + Math.sin(a)) * R * 0.86) }; });
  const cols = shape === "two" && n > 2 ? Math.ceil(n / 2) : per;
  return Array.from({ length: n }, (_, i) => { const y = Math.floor(i / cols), inRow = Math.min(cols, n - y * cols); return { x: r2((i % cols) + (cols - inRow) / 2), y: y * 1.06 }; });
}
/** A text of the dashboard in all three languages: a missing one takes the first that there is. */
const full = (t: T, d = ""): Record<Lang, string> => { const f = t.pl || t.en || t.it || d; return { pl: t.pl || f, en: t.en || f, it: t.it || f }; };
export const ownSpread = (o: OwnSpread): Spread => { const xy = shapePos(o.shape, o.pos.length); return { id: o.id, room: o.room, group: o.group, level: o.pos.length < 4 ? 1 : o.pos.length < 8 ? 2 : 3, name: full(o.name), when: full(o.when), pos: o.pos.map((q, i) => ({ ...xy[i]!, ...(o.shape === "free" && q.x !== undefined && q.y !== undefined ? { x: q.x, y: q.y, ...(q.r ? { r: 90 } : {}) } : {}), name: full(q.name, String(i + 1)), hint: full(q.hint) })) }; };

/** A spread with the texts of the dashboard on it. */
export function patched(s: Spread, p?: SpreadPatch): Spread {
  if (!p) return s;
  const m = (a: Record<Lang, string>, b?: T) => ({ ...a, ...b });
  return { ...s, name: m(s.name, p.name), when: m(s.when, p.when), pos: s.pos.map((q, i): SpreadPos => ({ ...q, name: m(q.name, p.pos?.[i]?.name), hint: m(q.hint, p.pos?.[i]?.hint) })) };
}
/** The spreads open in a room, in the order of its groups. */
export const openSpreads = (r: TarotRooms, room: Room) => GROUPS[room].flatMap((g) => [...SPREADS.filter((s) => s.room === room && s.group === g && !r.spreads[s.id]?.off).map((s) => patched(s, r.spreads[s.id])), ...r.own.filter((s) => s.room === room && s.group === g && !s.off).map(ownSpread)]);
export const planOf = (r: TarotRooms, room: Room, id: string) => (r[room].on ? openSpreads(r, room).find((s) => s.id === id) ?? null : null);
