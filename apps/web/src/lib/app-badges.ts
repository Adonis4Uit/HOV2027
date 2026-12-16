/** HOV app badges: small milestones kept on the phone (no account needed). */
const FLAGS = "hov.app.badges";
const DAYS = "hov.app.days";
export type BadgeKey = "firstScan" | "fiveScans" | "daily" | "streak3" | "streak7" | "streak30" | "chart" | "voice" | "couple" | "garment" | "fullMoon" | "nightOwl";
export const BADGES: { key: BadgeKey; icon: string }[] = [
  { key: "firstScan", icon: "eye" }, { key: "fiveScans", icon: "chart" }, { key: "daily", icon: "tarot" }, { key: "chart", icon: "venus" },
  { key: "streak3", icon: "star" }, { key: "streak7", icon: "sun" }, { key: "streak30", icon: "globe" }, { key: "voice", icon: "reading" },
  { key: "couple", icon: "heart" }, { key: "garment", icon: "shop" }, { key: "fullMoon", icon: "moon" }, { key: "nightOwl", icon: "ascendant" },
];
const read = <T,>(k: string, d: T): T => { try { return (JSON.parse(localStorage.getItem(k) ?? "null") as T) ?? d; } catch { return d; } };
export function markBadge(k: BadgeKey) {
  try {
    const f = read<Record<string, string>>(FLAGS, {});
    if (f[k]) return;
    f[k] = new Date().toISOString();
    localStorage.setItem(FLAGS, JSON.stringify(f));
    window.dispatchEvent(new CustomEvent("hov-badge", { detail: k }));
  } catch { /* storage blocked */ }
}
/** Note today's visit (once a day) and the moments that earn a badge. */
export function trackVisit(moonStep?: number) {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const days = read<string[]>(DAYS, []);
    if (days[0] !== today) localStorage.setItem(DAYS, JSON.stringify([today, ...days].slice(0, 400)));
    const h = new Date().getHours();
    if (h >= 0 && h < 4) markBadge("nightOwl");
    if (moonStep === 4) markBadge("fullMoon");
    const s = streak();
    if (s >= 3) markBadge("streak3");
    if (s >= 7) markBadge("streak7");
    if (s >= 30) markBadge("streak30");
  } catch { /* storage blocked */ }
}
/** Consecutive days the app was opened, ending today. */
export function streak(): number {
  const days = new Set(read<string[]>(DAYS, []));
  let n = 0;
  const d = new Date();
  while (days.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
/** Badges earned so far (flags + what can be read from the phone). */
export function earned(): Record<BadgeKey, string | null> {
  const f = read<Record<string, string>>(FLAGS, {});
  const scans = read<unknown[]>("hov.app.scans", []).length;
  const out = Object.fromEntries(BADGES.map((b) => [b.key, f[b.key] ?? null])) as Record<BadgeKey, string | null>;
  if (scans >= 1) out.firstScan ??= "yes";
  if (scans >= 5) out.fiveScans ??= "yes";
  if (localStorage.getItem("hov.app.daily")) out.daily ??= "yes";
  return out;
}
