"use client";
/** B31 · The basket of the account: what she deleted in the last thirty days (table member_trash, function trash_restore). */
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { rereadItems } from "@/lib/my-items";
import { supabaseBrowser } from "@/lib/supabase/client";

type Row = { id: number; tbl: string; data: Record<string, unknown>; deleted_at: string };
const DAYS = 30, sb = () => supabaseBrowser(), table = () => sb().from("member_trash" as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>;
const ITEMS = ["tarot", "reading", "season", "number", "transit", "changeover", "note", "cardnote", "answer", "court", "day_when", "year_cards", "fool", "mdays", "maloud", "mthen", "dreamnum", "cycle", "colour", "folder", "style"] as const, TABLES = ["card_diary", "matrix_notes", "saved_charts", "app_saves", "closet_items", "app_deep_readings"] as const;
type Kind = (typeof ITEMS)[number] | (typeof TABLES)[number];
const kindOf = (r: Row): Kind | null => (r.tbl === "member_items" ? ITEMS.find((k) => k === r.data.kind) ?? null : TABLES.find((k) => k === r.tbl) ?? null);
const text = (v: unknown) => (typeof v === "string" ? v.replace(/[#*_>]+/g, " ").replace(/\s+/g, " ").trim() : "");
/** The words that make her recognise the thing. */
function words(r: Row): string {
  const d = r.data, x = (d.data && typeof d.data === "object" ? d.data : {}) as Record<string, unknown>;
  return [d.title, d.label, d.name, d.note, d.answer, d.question, x.q, x.question, x.note, x.n, x.name, x.text, x.x, x.title, x.u, x.r, x.w, x.a, x.t, x.v].map(text).find((w) => w.length > 1) ?? "";
}

export function Trash() {
  const t = useTranslations("Trash"), f = useFormatter(), { user } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null), [sure, setSure] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(0);
  const load = useCallback(async () => { if (!user) return; const { data } = await table().select("id, tbl, data, deleted_at").order("id", { ascending: false }).limit(300); setRows((data as unknown as Row[] | null) ?? []); }, [user]);
  useEffect(() => { void load(); }, [load]);
  if (!user) return null;
  if (!rows) return <div className="h-48 animate-pulse rounded-3xl bg-current/5" aria-hidden />;
  const back = async (r: Row) => { setBusy(r.id); setMsg(""); const { data, error } = await sb().rpc("trash_restore" as never, { p_id: r.id } as never); setBusy(0); setMsg(t(!error && data === true ? "done" : "busy")); if (!error && data === true) { rereadItems(String(r.data.kind ?? "")); setRows((x) => x && x.filter((y) => y.id !== r.id)); } };
  const drop = async (id: number | null) => { setSure(""); setMsg(""); const old = rows; setRows(id == null ? [] : rows.filter((y) => y.id !== id)); const { error } = await (id == null ? table().delete().eq("user_id", user.id) : table().delete().eq("id", id)); if (error) setRows(old); };
  const pill = "inline-flex min-h-11 flex-auto items-center justify-center rounded-full border border-current/25 whitespace-nowrap px-3 text-center text-[15px] leading-tight transition-colors hover:border-gold disabled:opacity-45 sm:flex-none sm:px-5", red = "border-[#b3402e] text-[#b3402e] dark:border-[#f0a08f] dark:text-[#f0a08f]";
  const shown = rows.map((r) => ({ r, k: kindOf(r) })).filter((x): x is { r: Row; k: Kind } => !!x.k);
  return (
    <div>
      <p role="status" className={cn("text-[16px]", msg && "mb-5 rounded-2xl border border-gold/50 bg-gold/[0.07] px-5 py-4")}>{msg}</p>
      {!shown.length ? <div className="flex items-center gap-5 rounded-[26px] border border-dashed border-current/25 p-7"><Icon name="trash" className="h-9 w-9 shrink-0 text-gold" /><p className="font-display text-[1.6rem] leading-tight">{t("empty")}</p></div> : (
        <>
          <ul className="divide-y divide-current/12 rounded-[26px] border border-current/15">
            {shown.map(({ r, k }) => {
              const w = words(r), at = String(r.data.day ?? r.data.birth_date ?? r.data.created_at ?? "").slice(0, 10), left = Math.max(1, DAYS - Math.floor((Date.now() - Date.parse(r.deleted_at)) / 864e5));
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 p-5">
                  <div className="min-w-0 flex-1 basis-64">
                    <p className="text-[15px] opacity-70">{t(`k.${k}`)}{/^\d{4}-\d\d-\d\d$/.test(at) && <> · {f.dateTime(new Date(`${at}T12:00:00Z`), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</>}</p>
                    <p className="mt-0.5 line-clamp-2 text-[17.5px] leading-snug break-words">{w || (k === "card_diary" && r.data.mood ? t("bad", { n: Number(r.data.mood) }) : t(`k.${k}`))}</p>
                    <p className="mt-1 text-[14.5px] opacity-65">{t("left", { n: left })}</p>
                  </div>
                  <div className="flex w-full flex-wrap gap-2 sm:w-auto"><button type="button" disabled={!!busy} onClick={() => void back(r)} className={cn(pill, "border-gold/60")}>{t("back")}</button><button type="button" onClick={() => (sure === String(r.id) ? void drop(r.id) : setSure(String(r.id)))} onBlur={() => setSure("")} className={cn(pill, sure === String(r.id) && red)}>{sure === String(r.id) ? t("sure") : t("forever")}</button></div>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={() => (sure === "all" ? void drop(null) : setSure("all"))} onBlur={() => setSure("")} className={cn(pill, "mt-5", sure === "all" && red)}>{sure === "all" ? t("sure") : t("all")}</button>
        </>
      )}
    </div>
  );
}
