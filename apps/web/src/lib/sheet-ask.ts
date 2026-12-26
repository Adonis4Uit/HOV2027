/** Asks the finished reading of numbers, Matrix or birth chart (/api/sheet). Only numbers travel. What was already asked comes back at once. */
import type { Sheet, SheetAbout } from "./sheet";
const ready = new Map<string, Promise<Sheet>>();
export function askSheet(about: SheetAbout, room: "classic" | "couture", lang: string, facts: unknown) {
  const id = JSON.stringify([about, room, lang, facts]);
  let p = ready.get(id);
  if (!p) { p = fetch("/api/sheet", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ about, room, lang, facts }) }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Sheet>; }); ready.set(id, p); p.catch(() => ready.delete(id)); }
  return p;
}
