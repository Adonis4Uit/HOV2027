"use client";
import { useLocale } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { setUserFlags, setUserRole } from "@/lib/actions/admin";
import { Link } from "@/i18n/navigation";
import { CsvButton } from "./CsvButton";
import { ALL_ROLES } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { DESK_IDS, DESKS } from "@/lib/desks";
import type { Sign } from "@hov/astro/zodiac";
import { inputClass } from "./ui";

type U = { id: string; email: string; full_name: string | null; role: string; venus_sign: string | null; created_at: string; orders: number; blocked?: boolean | null; newsletter?: boolean | null; locale?: string | null; desks?: string[] | null };

const X = {
  pl: { blocked: "Wstrzymane", newsletter: "Newsletter", active: "Aktywne", selected: "zaznaczone", pause: "Wstrzymaj konto", restore: "Przywróć", nlOn: "Zapisz do newslettera", nlOff: "Wypisz z newslettera", clear: "Odznacz", done: "Zrobione", self: "Nie możesz wstrzymać siebie.", confirm: "Wstrzymać zaznaczone konta? Nie będą mogły zamawiać ani zamawiać czytań.", status: "Status", lang: "Język" },
  en: { blocked: "Paused", newsletter: "Newsletter", active: "Active", selected: "selected", pause: "Pause account", restore: "Restore", nlOn: "Add to newsletter", nlOff: "Remove from newsletter", clear: "Clear", done: "Done", self: "You can't pause yourself.", confirm: "Pause the selected accounts? They won't be able to order pieces or readings.", status: "Status", lang: "Lang" },
  it: { blocked: "Sospesi", newsletter: "Newsletter", active: "Attivi", selected: "selezionati", pause: "Sospendi account", restore: "Riattiva", nlOn: "Iscrivi alla newsletter", nlOff: "Togli dalla newsletter", clear: "Deseleziona", done: "Fatto", self: "Non puoi sospendere te stesso.", confirm: "Sospendere gli account selezionati? Non potranno ordinare capi né letture.", status: "Stato", lang: "Lingua" },
};

const ROLE_TONE: Record<string, string> = {
  admin: "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black",
  shop_manager: "bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200",
  editor: "bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-200",
  astrologer: "bg-violet-100 text-violet-900 dark:bg-violet-500/20 dark:text-violet-200",
  moderator: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200",
  readings_only: "bg-violet-50 text-violet-900 dark:bg-violet-500/10 dark:text-violet-200",
  shop_only: "bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200",
  social_only: "bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200",
  customer: "bg-black/5 text-black/70 dark:bg-white/10 dark:text-white/70",
};

export function UsersTable({ users, me, canEdit, d }: { users: U[]; me: string; canEdit: boolean; d: { search: string; all: string; roles: Record<string, string>; roleHelp: Record<string, string>; venus: string; joined: string; orders: string; you: string; saved: string; onlyAdmin: string; none: string } }) {
  const loc = useLocale();
  const x = X[(loc in X ? loc : "en") as keyof typeof X];
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [flag, setFlag] = useState<"all" | "blocked" | "newsletter">("all");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [rows, setRows] = useState(users);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const list = useMemo(
    () => rows.filter((u) => (role === "all" || u.role === role) && (flag === "all" || (flag === "blocked" ? u.blocked : u.newsletter)) && (!q || `${u.email} ${u.full_name ?? ""}`.toLowerCase().includes(q.toLowerCase()))),
    [rows, q, role, flag],
  );
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allOn = list.length > 0 && list.every((u) => sel.has(u.id));
  const bulk = (flags: { blocked?: boolean; newsletter?: boolean }) => {
    const ids = [...sel];
    if (flags.blocked && !confirm(x.confirm)) return;
    start(async () => {
      const r = await setUserFlags(ids, flags);
      if (r.ok) {
        setRows((rs) => rs.map((u) => (sel.has(u.id) ? { ...u, ...flags } : u)));
        setMsg(`${ids.length} · ${x.done}`);
        setSel(new Set());
      } else setMsg(r.error === "self" ? x.self : r.error);
    });
  };
  const count = (r: string) => rows.filter((u) => u.role === r).length;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {ALL_ROLES.map((r) => (
          <button key={r} type="button" onClick={() => setRole(role === r ? "all" : r)} className={cn("rounded-xl border p-4 text-left transition", role === r ? "border-[#B08D57] bg-[#B08D57]/5" : "border-black/[0.06] bg-white hover:border-black/20 dark:border-white/10 dark:bg-white/[0.03]")}>
            <p className="font-display text-3xl">{count(r)}</p>
            <p className="mt-1 text-xs font-medium">{d.roles[r]}</p>
            <p className="mt-1 text-[11px] leading-snug text-black/45 dark:text-white/45">{d.roleHelp[r]}</p>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {(["all", "blocked", "newsletter"] as const).map((f) => (
          <button key={f} type="button" onClick={() => setFlag(f)} className={cn("rounded-full border px-4 py-1.5 text-xs transition", flag === f ? "border-[#B08D57] bg-[#B08D57]/10 text-[#8A6A33]" : "border-black/10 hover:border-black/30 dark:border-white/15")}>
            {f === "all" ? d.all : f === "blocked" ? x.blocked : x.newsletter} <span className="ml-1 font-mono opacity-60">{f === "all" ? rows.length : rows.filter((u) => (f === "blocked" ? u.blocked : u.newsletter)).length}</span>
          </button>
        ))}
      </div>
      {sel.size > 0 && (
        <div className="sticky top-[calc(var(--admin-top,0px)+0.5rem)] z-20 flex flex-wrap items-center gap-2 rounded-xl bg-[#17151A] p-3 text-sm text-white shadow-xl dark:bg-[#2A272E]">
          <span className="px-2 font-medium">{sel.size} {x.selected}</span>
          <button type="button" disabled={pending} onClick={() => bulk({ blocked: true })} className="rounded-md bg-red-500/20 px-3 py-1.5 text-red-100 hover:bg-red-500/30">{x.pause}</button>
          <button type="button" disabled={pending} onClick={() => bulk({ blocked: false })} className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20">{x.restore}</button>
          <button type="button" disabled={pending} onClick={() => bulk({ newsletter: true })} className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20">{x.nlOn}</button>
          <button type="button" disabled={pending} onClick={() => bulk({ newsletter: false })} className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20">{x.nlOff}</button>
          <CsvButton label="CSV" filename="users-selected.csv" rows={rows.filter((u) => sel.has(u.id)).map((u) => ({ name: u.full_name ?? "", email: u.email, role: u.role, locale: u.locale ?? "", newsletter: u.newsletter ? "yes" : "no", blocked: u.blocked ? "yes" : "no" }))} />
          <button type="button" onClick={() => setSel(new Set())} className="ml-auto px-3 py-1.5 text-white/60 hover:text-white">{x.clear}</button>
        </div>
      )}
      <div className="rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/5 p-4 dark:border-white/10">
          <p className="text-xs text-black/50 dark:text-white/50">{canEdit ? msg : d.onlyAdmin}</p>
          <CsvButton label="CSV" filename="users.csv" rows={list.map((u) => ({ name: u.full_name ?? "", email: u.email, role: u.role, venus: u.venus_sign ?? "", orders: String(u.orders), joined: u.created_at.slice(0, 10) }))} />
          <div className="relative w-full sm:w-72">
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/40" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={d.search} className={`${inputClass} pl-9`} />
          </div>
        </div>
        <label className="flex min-h-11 items-center gap-3 border-t border-black/5 px-4 text-xs text-black/55 md:hidden dark:border-white/10 dark:text-white/55"><input type="checkbox" checked={allOn} onChange={() => setSel(allOn ? new Set() : new Set(list.map((u) => u.id)))} className="h-4 w-4 accent-[#B08D57]" />{d.all}</label>
        <div className="overflow-x-auto hov-noscrollbar">
          <table className="block w-full text-sm md:table md:min-w-[860px]">
            <thead className="hidden text-left md:table-header-group text-[11px] tracking-[0.12em] text-black/45 uppercase dark:text-white/45">
              <tr><th className="w-10 pl-4"><input type="checkbox" aria-label="all" checked={allOn} onChange={() => setSel(allOn ? new Set() : new Set(list.map((u) => u.id)))} className="h-4 w-4 accent-[#B08D57]" /></th><th className="px-4 py-3 font-medium">{loc === "it" ? "Persona" : loc === "en" ? "Person" : "Osoba"}</th><th className="py-3 font-medium">{d.venus}</th><th className="py-3 font-medium">{d.orders}</th><th className="py-3 font-medium">{x.status}</th><th className="py-3 font-medium">{d.joined}</th><th className="px-4 py-3 text-right font-medium">{loc === "it" ? "Ruolo" : loc === "en" ? "Role" : "Rola"}</th></tr>
            </thead>
            <tbody className="block divide-y divide-black/5 md:table-row-group dark:divide-white/10">
              {list.map((u) => (
                <tr key={u.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-3 px-4 py-4 md:table-row", sel.has(u.id) && "bg-[#B08D57]/[0.06]", u.blocked && "opacity-70")}>
                  <td className="md:pl-4"><input type="checkbox" aria-label={u.email} checked={sel.has(u.id)} onChange={() => toggle(u.id)} className="h-4 w-4 accent-[#B08D57]" /></td>
                  <td className="min-w-0 flex-1 md:px-4 md:py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#B08D57]/15 font-display text-[#8A6A33]">{(u.full_name || u.email).charAt(0).toUpperCase()}</span>
                      <div className="min-w-0">
                        <p className="truncate font-medium"><Link href={`/admin/users/${u.id}`} className="hover:text-[#8A6A33] hover:underline">{u.full_name || "—"}</Link> {u.id === me && <span className="text-xs text-black/40">({d.you})</span>}</p>
                        <p className="truncate text-xs text-black/50 dark:text-white/50">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="md:py-3">{u.venus_sign ? <Icon name={ZODIAC_ICONS[u.venus_sign as Sign]} className="h-4 w-4 text-[#B08D57]" /> : <span className="text-black/30">—</span>}</td>
                  <td className="hidden py-3 font-mono md:table-cell">{u.orders}</td>
                  <td className="order-last basis-full pl-7 md:py-3 md:pl-0">
                    <span className="flex flex-wrap gap-1">
                      {u.blocked ? <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] text-red-800 dark:bg-red-500/20 dark:text-red-200">{x.blocked}</span> : <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200">{x.active}</span>}
                      {u.newsletter && <span className="rounded-full bg-[#B08D57]/15 px-2 py-0.5 text-[11px] text-[#8A6A33]">✉ Newsletter</span>}
                      {u.role !== "admin" && DESK_IDS.filter((k) => u.desks?.includes(k)).map((k) => <span key={k} className="rounded-full px-2 py-0.5 text-[11px] text-white" style={{ background: DESKS[k].color }}>{DESKS[k].name[loc as "pl"] ?? DESKS[k].name.en}</span>)}
                      {u.locale && <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] uppercase dark:bg-white/10">{u.locale}</span>}
                      <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] text-black/60 md:hidden dark:bg-white/10 dark:text-white/60">{d.orders}: {u.orders} · {u.created_at.slice(0, 10)}</span>
                    </span>
                  </td>
                  <td className="hidden py-3 text-black/60 md:table-cell dark:text-white/60">{u.created_at.slice(0, 10)}</td>
                  <td className="order-last ml-7 md:ml-0 md:px-4 md:py-3 md:text-right">
                    {canEdit && u.id !== me ? (
                      <select
                        value={u.role}
                        disabled={pending}
                        onChange={(e) => {
                          const next = e.target.value;
                          start(async () => {
                            const r = await setUserRole(u.id, next);
                            if (r.ok) {
                              setRows((rs) => rs.map((x) => (x.id === u.id ? { ...x, role: next } : x)));
                              setMsg(`${u.email}: ${d.roles[next]} · ${d.saved}`);
                            } else setMsg(r.error);
                          });
                        }}
                        className={cn("h-10 rounded-full border-0 px-3 text-xs font-medium md:h-8", ROLE_TONE[u.role])}
                      >
                        {ALL_ROLES.map((r) => <option key={r} value={r}>{d.roles[r]}</option>)}
                      </select>
                    ) : (
                      <span className={cn("inline-flex h-8 items-center rounded-full px-3 text-xs font-medium", ROLE_TONE[u.role])}>{d.roles[u.role]}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!list.length && <p className="p-10 text-center text-sm text-black/45">{d.none}</p>}
        </div>
      </div>
    </div>
  );
}
