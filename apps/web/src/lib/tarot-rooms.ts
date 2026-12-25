import { GROUPS, SPREADS, type Room, type Spread, type SpreadPos } from "./spreads";
import type { Lang } from "./tarot";

/**
 * The options of the two reading rooms (site_settings `tarot_rooms`, Admin › Tarot rooms): Tarot (classic) and Tarot Couture.
 * Everything has a default here; the dashboard keeps only what was changed. `normalizeRooms` is safe on both sides (no server code).
 */
type T = Partial<Record<Lang, string>>;
export type SpreadPatch = { off?: boolean; name?: T; when?: T; pos?: { name?: T; hint?: T }[] };
export type RoomCfg = {
  /** The «sit down for a reading» room opens. */ on: boolean;
  /** Chance of a card coming out reversed, 0–60 %. */ reversed: number;
  /** The visitor may also read with the 22 major arcana only. */ majorsOnly: boolean;
  /** Steps of the table. */ shuffle: boolean; cut: boolean; sound: boolean;
  /** «And for your style?» under the classic reading, «And for your life?» under the couture one. */ bridge: boolean;
  /** Parts of the finished reading. */ cross: boolean; pairs: boolean; synthesis: boolean; steps: boolean; time: boolean;
  /** Paid levels under the free reading (they also need the AI switched on). */ deep: boolean; deeper: boolean; talk: boolean;
};
export type TarotRooms = { classic: RoomCfg; couture: RoomCfg; spreads: Record<string, SpreadPatch> };

const BASE: RoomCfg = { on: true, reversed: 30, majorsOnly: true, shuffle: true, cut: true, sound: false, bridge: true, cross: true, pairs: true, synthesis: true, steps: true, time: true, deep: true, deeper: true, talk: true };
export const ROOMS_DEFAULT: TarotRooms = { classic: { ...BASE }, couture: { ...BASE, reversed: 20 }, spreads: {} };
export const ROOM_KEYS = Object.keys(BASE).filter((k) => k !== "reversed") as Exclude<keyof RoomCfg, "reversed">[];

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
    for (const k of ROOM_KEYS) if (typeof r[k] === "boolean") out[k] = r[k]!;
    return out;
  };
  const spreads: Record<string, SpreadPatch> = {}, raw = (o.spreads ?? {}) as Record<string, SpreadPatch>;
  for (const s of SPREADS) {
    const x = raw[s.id]; if (!x || typeof x !== "object") continue;
    const pos = Array.isArray(x.pos) ? s.pos.map((_, i) => { const name = text(x.pos?.[i]?.name), hint = text(x.pos?.[i]?.hint); return { ...(name ? { name } : {}), ...(hint ? { hint } : {}) }; }) : undefined;
    const p: SpreadPatch = { ...(x.off === true ? { off: true } : {}), ...(text(x.name) ? { name: text(x.name) } : {}), ...(text(x.when) ? { when: text(x.when) } : {}), ...(pos?.some((q) => q.name || q.hint) ? { pos } : {}) };
    if (Object.keys(p).length) spreads[s.id] = p;
  }
  return { classic: room(o.classic, ROOMS_DEFAULT.classic), couture: room(o.couture, ROOMS_DEFAULT.couture), spreads };
}

/** A spread with the texts of the dashboard on it. */
export function patched(s: Spread, p?: SpreadPatch): Spread {
  if (!p) return s;
  const m = (a: Record<Lang, string>, b?: T) => ({ ...a, ...b });
  return { ...s, name: m(s.name, p.name), when: m(s.when, p.when), pos: s.pos.map((q, i): SpreadPos => ({ ...q, name: m(q.name, p.pos?.[i]?.name), hint: m(q.hint, p.pos?.[i]?.hint) })) };
}
/** The spreads open in a room, in the order of its groups. */
export const openSpreads = (r: TarotRooms, room: Room) => GROUPS[room].flatMap((g) => SPREADS.filter((s) => s.room === room && s.group === g && !r.spreads[s.id]?.off)).map((s) => patched(s, r.spreads[s.id]));
export const planOf = (r: TarotRooms, room: Room, id: string) => (r[room].on ? openSpreads(r, room).find((s) => s.id === id) ?? null : null);
