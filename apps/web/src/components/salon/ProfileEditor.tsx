"use client";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import type { Member } from "@/lib/community";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Avatar } from "./Avatar";
import { slugHandle } from "./SalonJoin";

/** The member's own Salon page: picture, cover, names, bio and what to show. */
export function ProfileEditor({ m }: { m: Member }) {
  const t = useTranslations("Community");
  const ts = useTranslations("Salon");
  const router = useRouter();
  const sb = supabaseBrowser();
  const [f, setF] = useState({ handle: m.handle, display_name: m.display_name, bio: m.bio ?? "", visible: m.visible, show_purchases: m.show_purchases, show_signs: m.show_signs ?? true, avatar_url: m.avatar_url, cover_url: m.cover_url });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const av = useRef<HTMLInputElement>(null);
  const cv = useRef<HTMLInputElement>(null);
  const upload = async (file: File | undefined, kind: "avatar" | "cover") => {
    if (!file) return;
    setBusy(true);
    const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${m.id}/${kind}-${Date.now().toString(36)}.${ext}`;
    const { error } = await sb.storage.from("avatars").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    setBusy(false);
    if (error) return setMsg(error.message);
    const url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    setF((p) => ({ ...p, [kind === "avatar" ? "avatar_url" : "cover_url"]: url }));
  };
  const save = async () => {
    setBusy(true);
    const { error } = await sb.from("community_profiles").update({ ...f, bio: f.bio || null }).eq("id", m.id);
    setBusy(false);
    setMsg(error ? (error.code === "23505" ? t("taken") : error.message) : t("saved"));
    if (!error) router.refresh();
  };
  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-2xl border border-hairline">
        <button type="button" onClick={() => cv.current?.click()} className="group relative block h-44 w-full bg-[radial-gradient(ellipse_at_30%_20%,#3B2A3F,#0C0B0D)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {f.cover_url && <img src={f.cover_url} alt="" className="h-full w-full object-cover" />}
          <span className="absolute right-3 bottom-3 rounded-full bg-black/60 px-3 py-1.5 text-[10px] tracking-[0.2em] text-white uppercase opacity-80 group-hover:opacity-100">{t("cover")} · {t("pick")}</span>
        </button>
        <div className="flex items-end gap-4 px-6 pb-6">
          <button type="button" onClick={() => av.current?.click()} className="-mt-12 rounded-full ring-4 ring-bg transition-transform hover:scale-105" aria-label={t("avatar")}>
            <Avatar src={f.avatar_url} name={f.display_name} size={96} />
          </button>
          <p className="pb-2 text-[11px] tracking-[0.2em] text-muted uppercase">{t("avatar")} · {t("pick")}</p>
        </div>
        <input ref={av} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0], "avatar")} />
        <input ref={cv} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0], "cover")} />
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[10px] tracking-[0.24em] text-muted uppercase">{t("display")}</span>
          <input value={f.display_name} onChange={(e) => setF({ ...f, display_name: e.target.value })} maxLength={60} className="h-11 w-full border-b border-hairline bg-transparent focus:border-gold focus:outline-none" />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10px] tracking-[0.24em] text-muted uppercase">{t("handle")}</span>
          <span className="flex items-center border-b border-hairline focus-within:border-gold"><span className="font-mono text-sm text-muted">/u/</span><input value={f.handle} onChange={(e) => setF({ ...f, handle: slugHandle(e.target.value) })} className="h-11 w-full bg-transparent font-mono focus:outline-none" /></span>
          <span className="mt-1 block text-[11px] text-muted">{t("handleHint")}</span>
        </label>
      </div>
      <label className="block">
        <span className="mb-1 block text-[10px] tracking-[0.24em] text-muted uppercase">{t("bio")}</span>
        <textarea value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} maxLength={600} rows={4} className="w-full border border-hairline bg-transparent p-3 focus:border-gold focus:outline-none" />
      </label>
      <div className="space-y-3 text-sm">
        <label className="flex items-center gap-3"><input type="checkbox" checked={f.visible} onChange={(e) => setF({ ...f, visible: e.target.checked })} /> {t("visible")}</label>
        <label className="flex items-center gap-3"><input type="checkbox" checked={f.show_signs} onChange={(e) => setF({ ...f, show_signs: e.target.checked })} /> {t("showSigns")}</label>
        <label className="flex items-center gap-3"><input type="checkbox" checked={f.show_purchases} onChange={(e) => setF({ ...f, show_purchases: e.target.checked })} /> {t("showPurchases")}</label>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={save} disabled={busy} className="inline-flex h-12 items-center bg-ink px-8 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum disabled:opacity-50">{busy ? "…" : ts("save")}</button>
        <Link href={`/u/${m.handle}`} className="border-b border-gold pb-1 text-[11px] tracking-[0.24em] uppercase">{t("view")} →</Link>
        {msg && <span className="text-sm text-gold">{msg}</span>}
      </div>
    </div>
  );
}
