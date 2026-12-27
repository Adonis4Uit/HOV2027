/** The live table as chosen in the administration (N93), setting «live»: the background, who may change it, planned minutes, the hours that can be asked for. No imports: read on the server and in the browser. */
export const SCENES = ["velvet", "candles", "incense", "moon", "stars", "mist", "glow"] as const;
export type SceneId = (typeof SCENES)[number];
/** The three that are short films (gen/live/<id>.mp4, with a still picture); the others are drawn by the page. */
export const FILMS: readonly SceneId[] = ["candles", "incense", "moon"];
type L3 = { pl: string; en: string; it: string };
export type LiveCfg = { /** The one people find. */ scene: SceneId; /** How much of it is seen: 20–100. */ level: number; /** The ones that can be chosen at the table; one or none = nobody chooses. */ offer: SceneId[]; /** Moving, or a still picture. */ move: boolean; /** Planned length in minutes (0 = no plan); only the reader sees it. */ mins: number; ask: { /** Warsaw time, HH:MM. */ from: string; to: string; /** Weekdays without a table: 0 = Sunday. */ closed: number[]; /** How many days ahead. */ days: number; step: 30 | 60 }; /** A line under the invitation, for example the hours when somebody usually sits. */ note: L3 };
export const LIVE_DEFAULT: LiveCfg = { scene: "candles", level: 75, offer: [...SCENES], move: true, mins: 30, ask: { from: "10:00", to: "20:00", closed: [0], days: 30, step: 30 }, note: { pl: "", en: "", it: "" } };
export const sceneOf = (x: unknown): SceneId | null => (SCENES.includes(x as SceneId) ? (x as SceneId) : null);
const n = (v: unknown, d: number, a: number, b: number) => (Number.isFinite(Number(v)) && v !== null && v !== "" && v !== undefined ? Math.round(Math.min(b, Math.max(a, Number(v)))) : d), hm = (v: unknown, d: string) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v ?? "")) ? String(v) : d), s = (v: unknown) => String(v ?? "").slice(0, 400);
export function normalizeLive(v: unknown): LiveCfg {
  const o = (v && typeof v === "object" ? v : {}) as Partial<LiveCfg>, a = (o.ask && typeof o.ask === "object" ? o.ask : {}) as Partial<LiveCfg["ask"]>, d = LIVE_DEFAULT;
  const from = hm(a.from, d.ask.from), to = hm(a.to, d.ask.to);
  return { scene: sceneOf(o.scene) ?? d.scene, level: n(o.level, d.level, 20, 100), offer: Array.isArray(o.offer) ? SCENES.filter((x) => o.offer!.includes(x)) : [...d.offer], move: o.move !== false, mins: n(o.mins, d.mins, 0, 240),
    ask: { from: from < to ? from : d.ask.from, to: from < to ? to : d.ask.to, closed: Array.isArray(a.closed) ? [0, 1, 2, 3, 4, 5, 6].filter((x) => a.closed!.includes(x)) : [...d.ask.closed], days: n(a.days, d.ask.days, 1, 90), step: a.step === 60 ? 60 : 30 }, note: { pl: s(o.note?.pl), en: s(o.note?.en), it: s(o.note?.it) } };
}
