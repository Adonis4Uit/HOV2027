"use client";
// E7: the calendar of the spreads. Choose which spread stands in front at every Moon, feast, season or between two dates of yours.
import { useMemo } from "react";
import { cn } from "@/lib/cn";
import { FEASTS, MOONS, planNext, SEASONS, spreadToday } from "@/lib/spread-plan";
import type { Room } from "@/lib/spreads";
import type { Lang } from "@/lib/tarot";
import { openSpreads, type SpreadPlan, type T as Txt, type TarotRooms } from "@/lib/tarot-rooms";
import { btnDanger, btnGhost, inputClass } from "./ui";

type L3 = Record<Lang, string>;
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it }), LANGS: Lang[] = ["pl", "en", "it"];
const X = {
  lead: l("W wybrane dni jeden rozkład stoi na drzwiach pokoju i otwiera się jako pierwszy. Gdy kilka wierszy jest prawdziwych tego samego dnia, wygrywają Twoje daty, potem święto, Księżyc i pora roku.", "On the days you choose, one spread stands on the door of the room and opens first. When several lines are true on the same day your own dates win, then the feast, the Moon and the season.", "Nei giorni che scegli una stesa sta sulla porta della sala e si apre per prima. Se più righe valgono lo stesso giorno vincono le tue date, poi la festa, la Luna e la stagione."),
  today: l("Dzisiaj na drzwiach:", "On the door today:", "Oggi sulla porta:"), nobody: l("nic szczególnego", "nothing in particular", "niente in particolare"), when: l("Kiedy", "When", "Quando"), which: l("Rozkład", "Spread", "Stesa"), moon: l("Księżyc", "Moon", "Luna"), feast: l("Święta", "Feasts", "Feste"), season: l("Pory roku", "Seasons", "Stagioni"), dates: l("Twoje daty", "Your dates", "Le tue date"), from: l("Od", "From", "Dal"), to: l("Do", "To", "Al"), name: l("Napis na drzwiach", "Words on the door", "Scritta sulla porta"), next: l("Najbliższe dni:", "Next days:", "Prossimi giorni:"), never: l("Nie wypada w ciągu roku.", "It does not fall within a year.", "Non cade entro un anno."), add: l("Dodaj wiersz", "Add a line", "Aggiungi una riga"), del: l("Usuń", "Delete", "Elimina"), on: l("Włączone", "On", "Acceso"), off: l("Wyłączone", "Off", "Spento"),
};
export function SpreadCalendar({ v, set, room, L }: { v: TarotRooms; set: (plan: SpreadPlan[]) => void; room: Room; L: Lang }) {
  const spreads = openSpreads(v, room), rows = v.plan.filter((p) => p.room === room), today = useMemo(() => spreadToday(v, room), [v, room]), put = (id: string, p: Partial<SpreadPlan>) => set(v.plan.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const day = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString(L, { day: "numeric", month: "short" });
  return (
    <div>
      <p className="max-w-3xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{X.lead[L]}</p>
      <p className="mt-3 text-[16px]">{X.today[L]} <strong className="font-medium">{today ? `${spreads.find((s) => s.id === today.id)?.name[L] ?? today.id} (${today.why[L]})` : X.nobody[L]}</strong></p>
      <ul className="mt-4 divide-y divide-black/[0.07] border-y border-black/[0.07] dark:divide-white/10 dark:border-white/10">{rows.map((p) => { const next = planNext(p); return (
        <li key={p.id} className={cn("py-5", p.off && "opacity-60")}>
          <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <label className="block min-w-0"><span className="mb-1.5 block text-[15px] font-medium">{X.when[L]}</span><select value={p.kind === "dates" ? "dates" : `${p.kind}|${p.arg}`} onChange={(e) => { const [kind, arg = ""] = e.target.value.split("|") as [SpreadPlan["kind"], string?]; put(p.id, { kind, arg, ...(kind === "dates" ? { from: p.from ?? new Date().toLocaleDateString("sv-SE"), to: p.to ?? new Date(Date.now() + 7 * 86_400_000).toLocaleDateString("sv-SE") } : {}) }); }} className={cn(inputClass, "w-full text-[16px]")}>
              <optgroup label={X.moon[L]}>{MOONS.map((m) => <option key={m.id} value={`moon|${m.id}`}>{m.name[L]}</option>)}</optgroup><optgroup label={X.feast[L]}>{FEASTS.map((m) => <option key={m.id} value={`feast|${m.id}`}>{m.name[L]}</option>)}</optgroup><optgroup label={X.season[L]}>{SEASONS.map((m) => <option key={m.id} value={`season|${m.id}`}>{m.name[L]}</option>)}</optgroup><option value="dates">{X.dates[L]}</option></select></label>
            <label className="block min-w-0"><span className="mb-1.5 block text-[15px] font-medium">{X.which[L]}</span><select value={p.spread} onChange={(e) => put(p.id, { spread: e.target.value })} className={cn(inputClass, "w-full text-[16px]")}>{!spreads.some((s) => s.id === p.spread) && <option value={p.spread}>{p.spread}</option>}{spreads.map((s) => <option key={s.id} value={s.id}>{s.name[L]}</option>)}</select></label>
            <span className="flex gap-2"><button type="button" role="switch" aria-checked={!p.off} onClick={() => put(p.id, { off: !p.off })} className={btnGhost}>{X[p.off ? "off" : "on"][L]}</button><button type="button" onClick={() => set(v.plan.filter((x) => x.id !== p.id))} className={btnDanger}>{X.del[L]}</button></span>
          </div>
          {p.kind === "dates" && <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{(["from", "to"] as const).map((k) => <label key={k} className="block min-w-0"><span className="mb-1.5 block text-[15px]">{X[k][L]}</span><input type="date" value={p[k] ?? ""} onChange={(e) => put(p.id, { [k]: e.target.value })} className={cn(inputClass, "w-full text-[16px]")} /></label>)}{LANGS.map((g) => <label key={g} className="block min-w-0"><span className="mb-1.5 block truncate text-[15px]">{X.name[L]} ({g})</span><input value={p.name?.[g] ?? ""} maxLength={60} onChange={(e) => put(p.id, { name: { ...(p.name ?? {}), [g]: e.target.value } as Txt })} className={cn(inputClass, "w-full text-[16px]")} /></label>)}</div>}
          <p className="mt-3 text-[15px] text-black/65 dark:text-white/65">{next.length ? `${X.next[L]} ${next.map(([a, b]) => (a === b ? day(a) : `${day(a)} – ${day(b)}`)).join(" · ")}` : X.never[L]}</p>
        </li>
      ); })}</ul>
      <button type="button" disabled={v.plan.length >= 40 || !spreads.length} onClick={() => set([...v.plan, { id: Date.now().toString(36), room, spread: spreads[0]!.id, kind: "moon", arg: "new" }])} className={cn(btnGhost, "mt-4")}>{X.add[L]}</button>
    </div>
  );
}
