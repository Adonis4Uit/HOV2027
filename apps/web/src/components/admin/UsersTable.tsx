"use client";
import { useMemo, useState, useTransition } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { setUserRole } from "@/lib/actions/admin";
import { Link } from "@/i18n/navigation";
import { CsvButton } from "./CsvButton";
import { ALL_ROLES } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import type { Sign } from "@hov/astro/zodiac";
import { inputClass } from "./ui";

type U = { id: string; email: string; full_name: string | null; role: string; venus_sign: string | null; created_at: string; orders: number };

const ROLE_TONE: Record<string, string> = {
  admin: "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black",
  shop_manager: "bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200",
  editor: "bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-200",
  astrologer: "bg-violet-100 text-violet-900 dark:bg-violet-500/20 dark:text-violet-200",
  moderator: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200",
  customer: "bg-black/5 text-black/70 dark:bg-white/10 dark:text-white/70",
};

export function UsersTable({ users, me, canEdit, d }: { users: U[]; me: string; canEdit: boolean; d: { search: string; all: string; roles: Record<string, string>; roleHelp: Record<string, string>; venus: string; joined: string; orders: string; you: string; saved: string; onlyAdmin: string; none: string } }) {
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [rows, setRows] = useState(users);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const list = useMemo(() => rows.filter((u) => (role === "all" || u.role === role) && (!q || `${u.email} ${u.full_name ?? ""}`.toLowerCase().includes(q.toLowerCase()))), [rows, q, role]);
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
      <div className="rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex items-center justify-between gap-4 border-b border-black/5 p-4 dark:border-white/10">
          <p className="text-xs text-black/50 dark:text-white/50">{canEdit ? msg : d.onlyAdmin}</p>
          <CsvButton label="CSV" filename="users.csv" rows={list.map((u) => ({ name: u.full_name ?? "", email: u.email, role: u.role, venus: u.venus_sign ?? "", orders: String(u.orders), joined: u.created_at.slice(0, 10) }))} />
          <div className="relative w-72">
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/40" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={d.search} className={`${inputClass} pl-9`} />
          </div>
        </div>
        <div className="overflow-x-auto hov-noscrollbar">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-[11px] tracking-[0.12em] text-black/45 uppercase dark:text-white/45">
              <tr><th className="px-4 py-3 font-medium">User</th><th className="py-3 font-medium">{d.venus}</th><th className="py-3 font-medium">{d.orders}</th><th className="py-3 font-medium">{d.joined}</th><th className="px-4 py-3 text-right font-medium">Role</th></tr>
            </thead>
            <tbody className="divide-y divide-black/5 dark:divide-white/10">
              {list.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#B08D57]/15 font-display text-[#8A6A33]">{(u.full_name || u.email).charAt(0).toUpperCase()}</span>
                      <div className="min-w-0">
                        <p className="truncate font-medium"><Link href={`/admin/users/${u.id}`} className="hover:text-[#8A6A33] hover:underline">{u.full_name || "—"}</Link> {u.id === me && <span className="text-xs text-black/40">({d.you})</span>}</p>
                        <p className="truncate text-xs text-black/50 dark:text-white/50">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3">{u.venus_sign ? <Icon name={ZODIAC_ICONS[u.venus_sign as Sign]} className="h-4 w-4 text-[#B08D57]" /> : <span className="text-black/30">—</span>}</td>
                  <td className="py-3 font-mono">{u.orders}</td>
                  <td className="py-3 text-black/60 dark:text-white/60">{u.created_at.slice(0, 10)}</td>
                  <td className="px-4 py-3 text-right">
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
                        className={cn("h-8 rounded-full border-0 px-3 text-xs font-medium", ROLE_TONE[u.role])}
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
