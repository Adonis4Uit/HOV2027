"use client";
/** H39 (N102): «I like it, but in another size». The size stays with us and goes on the list for the markets; when a piece like this arrives, she is written to. */
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

export const WISH_SIZES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL"] as const;
export function SizeWish({ id, slug, size }: { id: string; slug: string; size: string }) {
  const t = useTranslations("SizeWish"), { user } = useAuth(), [open, setOpen] = useState(false), [mine, setMine] = useState<{ size: string; note: string | null } | null>(null), [pick, setPick] = useState(""), [note, setNote] = useState(""), [st, setSt] = useState<"" | "going" | "bad">(""), db = () => supabaseBrowser().from("size_wishes" as never);
  const load = useCallback(async () => { if (!user) return setMine(null); const { data } = await supabaseBrowser().from("size_wishes" as never).select("size, note").eq("product_id", id).eq("user_id", user.id).maybeSingle(); setMine(data as never); }, [user, id]);
  useEffect(() => { void load(); }, [load]);
  if (/one|uni/i.test(size)) return null;
  const save = async () => { if (!user || !pick) return; setSt("going"); track("size.wish"); const { error } = await db().upsert({ product_id: id, user_id: user.id, size: pick, note: note.trim() || null, done: false } as never, { onConflict: "product_id,user_id" }); setSt(error ? "bad" : ""); if (!error) { setOpen(false); void load(); } }, drop = async () => { await db().delete().eq("product_id", id).eq("user_id", user!.id); void load(); };
  const pill = "inline-flex min-h-12 items-center gap-2 rounded-full border border-hairline px-5 text-left text-[16px] leading-tight transition-colors hover:border-gold";
  if (mine && !open) return <p role="status" className="mt-5 text-[16px] leading-relaxed">{t("kept", { s: mine.size })} <button type="button" onClick={() => { setPick(mine.size); setNote(mine.note ?? ""); setOpen(true); }} className="min-h-11 underline underline-offset-4">{t("change")}</button> <button type="button" onClick={() => void drop()} className="ml-2 min-h-11 underline underline-offset-4">{t("drop")}</button></p>;
  return (
    <div className="mt-5">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={pill}>{t("open")}</button>
      {open && <div className="hov-two-in mt-4 rounded-[22px] border border-hairline p-5">
        {!user ? <p className="text-[16px] leading-relaxed">{t("signIn")} <Link href={`/login?next=/shop/${slug}`} className="underline underline-offset-4">{t("login")}</Link></p> : <>
          <p className="text-[16.5px] leading-relaxed">{t("lead")}</p>
          <div role="group" aria-label={t("size")} className="mt-4 flex flex-wrap gap-2">{WISH_SIZES.filter((x) => x !== size).map((x) => <button key={x} type="button" aria-pressed={pick === x} onClick={() => setPick(x)} className={cn("min-h-12 min-w-13 rounded-full border px-4 text-[16px]", pick === x ? "border-gold bg-gold/18" : "border-hairline hover:border-gold")}>{x}</button>)}</div>
          <label className="mt-4 block text-[16px]">{t("note")}<input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder={t("notePh")} className="mt-2 block min-h-12 w-full rounded-[14px] border border-hairline bg-transparent px-4 text-[16.5px] outline-none focus:border-gold" /></label>
          <button type="button" disabled={!pick || st === "going"} onClick={() => void save()} className="mt-4 inline-flex min-h-12 items-center rounded-full bg-ink px-6 text-[16px] text-bg hover:bg-plum disabled:opacity-40">{t(st === "going" ? "going" : "go")}</button></>}
        {st === "bad" && <p role="alert" className="mt-3 text-[16px]">{t("bad")}</p>}
      </div>}
    </div>
  );
}
