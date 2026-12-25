"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import type { Member, Signs } from "@/lib/community";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Avatar } from "./Avatar";
import { slugHandle } from "./SalonJoin";
import { SkyRow } from "./SkyRow";

/** The member's own card in the Salon header: picture, names (editable here, with a live availability check), their sky. */
export function SalonMe({ m, signs }: { m: Member; signs: Signs }) {
  const t = useTranslations("Salon");
  const tc = useTranslations("Community");
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(m.display_name);
  const [handle, setHandle] = useState(m.handle);
  const [free, setFree] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!edit || handle === m.handle || handle.length < 3) return setFree(null);
    const id = setTimeout(async () => {
      const { count } = await supabaseBrowser().from("community_profiles").select("id", { count: "exact", head: true }).eq("handle", handle);
      setFree(!count);
    }, 350);
    return () => clearTimeout(id);
  }, [handle, edit, m.handle]);
  const save = async () => {
    setBusy(true);
    const { error } = await supabaseBrowser().from("community_profiles").update({ handle, display_name: name.trim() || handle }).eq("id", m.id);
    setBusy(false);
    if (!error) {
      setEdit(false);
      router.refresh();
    } else if (error.code === "23505") setFree(false);
  };
  return (
    <div className="w-full max-w-2xl rounded-3xl border border-[#EDE6DA]/15 bg-[#0C0B0D]/60 p-5 text-[#EDE6DA] shadow-[0_30px_80px_-30px_rgba(0,0,0,.8)] backdrop-blur-md md:p-6">
      <div className="flex items-center gap-4">
        <Link href={`/u/${m.handle}`} className="shrink-0 transition-transform hover:scale-105">
          <Avatar src={m.avatar_url} name={m.display_name} size={64} ring />
        </Link>
        {edit ? (
          <div className="min-w-0 flex-1 space-y-2">
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="h-10 w-full border-b border-[#EDE6DA]/30 bg-transparent font-display text-xl focus:border-[#C9A46A] focus:outline-none" />
            <span className="flex items-center gap-2 border-b border-[#EDE6DA]/30 focus-within:border-[#C9A46A]">
              <span className="font-mono text-xs opacity-50">@</span>
              <input value={handle} onChange={(e) => setHandle(slugHandle(e.target.value))} className="h-9 w-full bg-transparent font-mono text-sm focus:outline-none" />
              {free !== null && <span className={cn("shrink-0 text-[11px] tracking-[0.13em] uppercase", free ? "text-emerald-400" : "text-red-400")}>{free ? `✓ ${t("free")}` : `✕ ${t("taken")}`}</span>}
            </span>
          </div>
        ) : (
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-2xl leading-tight">{m.display_name}</p>
            <p className="truncate font-mono text-xs text-[#EDE6DA]/55">@{m.handle}</p>
          </div>
        )}
        {edit ? (
          <div className="flex shrink-0 flex-col gap-1.5">
            <button type="button" onClick={save} disabled={busy || free === false || handle.length < 3} className="h-9 rounded-full bg-[#C9A46A] px-4 text-[11px] tracking-[0.16em] text-[#0C0B0D] uppercase disabled:opacity-40">{busy ? "…" : t("save")}</button>
            <button type="button" onClick={() => { setEdit(false); setName(m.display_name); setHandle(m.handle); }} className="text-[11px] tracking-[0.16em] uppercase opacity-60">{t("cancel")}</button>
          </div>
        ) : (
          <button type="button" onClick={() => setEdit(true)} className="shrink-0 rounded-full border border-[#EDE6DA]/25 px-3.5 py-2 text-[11px] tracking-[0.16em] uppercase hover:border-[#C9A46A] hover:text-[#C9A46A]">✎ {t("editNames")}</button>
        )}
      </div>
      <div className="mt-5 border-t border-[#EDE6DA]/10 pt-4">
        <p className="mb-3 text-[11px] tracking-[0.22em] text-[#C9A46A] uppercase">{t("sky")}</p>
        <SkyRow signs={signs} tone="dark" calcHref="/calculator" />
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[11px] tracking-[0.18em] uppercase">
        <Link href={`/u/${m.handle}`} className="hover:text-[#C9A46A]">{tc("view")} →</Link>
        <Link href="/account/community" className="opacity-70 hover:text-[#C9A46A] hover:opacity-100">{t("edit_page")}</Link>
        <Link href="/account/messages" className="opacity-70 hover:text-[#C9A46A] hover:opacity-100">✉ {tc("messages")}</Link>
      </div>
    </div>
  );
}
