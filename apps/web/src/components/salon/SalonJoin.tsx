"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link, useRouter } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

export const slugHandle = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9_.]+/g, ".").replace(/^\.+|\.+$/g, "").slice(0, 24);

/** One step into the Salon: a name in the address and a display name (the rest later, in the account). */
export function SalonJoin({ compact, onDone }: { compact?: boolean; onDone?: () => void }) {
  const t = useTranslations("Salon");
  const tc = useTranslations("Community");
  const { user, profile } = useAuth();
  const router = useRouter();
  const base = (profile?.full_name as string | undefined) || user?.email?.split("@")[0] || "";
  const [name, setName] = useState(base);
  const [handle, setHandle] = useState(slugHandle(base));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (!user)
    return (
      <Link href="/login?next=/salon" className="inline-flex h-12 items-center gap-3 bg-[#EDE6DA] px-7 text-[11px] tracking-[0.24em] text-[#0C0B0D] uppercase hover:bg-[#C9A46A]">{t("login")}</Link>
    );
  return (
    <form
      className={compact ? "flex flex-wrap items-end gap-3" : "grid max-w-xl gap-4 sm:grid-cols-2"}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr("");
        const { error } = await supabaseBrowser().from("community_profiles").insert({ id: user.id, handle, display_name: name.trim() || handle, venus_sign: (profile?.venus_sign as string | undefined) ?? null });
        setBusy(false);
        if (error) return setErr(error.code === "23505" ? tc("taken") : error.message);
        onDone?.();
        router.refresh();
      }}
    >
      <label className="block">
        <span className="mb-1 block text-[10px] tracking-[0.24em] uppercase opacity-60">{tc("display")}</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="h-11 w-full border-b border-current/30 bg-transparent focus:border-[#C9A46A] focus:outline-none" />
      </label>
      <label className="block">
        <span className="mb-1 block text-[10px] tracking-[0.24em] uppercase opacity-60">{tc("handle")}</span>
        <span className="flex items-center border-b border-current/30 focus-within:border-[#C9A46A]">
          <span className="font-mono text-sm opacity-50">/u/</span>
          <input value={handle} onChange={(e) => setHandle(slugHandle(e.target.value))} className="h-11 w-full bg-transparent font-mono focus:outline-none" />
        </span>
      </label>
      <button type="submit" disabled={busy || handle.length < 3} className="inline-flex h-12 items-center justify-center gap-2 bg-[#C9A46A] px-7 text-[11px] tracking-[0.24em] text-[#0C0B0D] uppercase disabled:opacity-40 sm:col-span-2 sm:w-fit">{busy ? "…" : t("join")}</button>
      {err && <p className="text-sm text-red-500 sm:col-span-2">{err}</p>}
    </form>
  );
}
