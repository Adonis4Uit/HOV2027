"use client";
import { useRef, useState } from "react";
import { NavIcon } from "@/components/icons/NavIcon";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";

const T = {
  it: { up: "Icona tua", clear: "Togli l'icona personalizzata", hint: "PNG, SVG o WebP con sfondo trasparente (prende il colore del menu), max 1 MB" },
  en: { up: "Own icon", clear: "Remove the custom icon", hint: "PNG, SVG or WebP with a transparent background (it takes the menu colour), max 1 MB" },
  pl: { up: "Własna ikona", clear: "Usuń własną ikonę", hint: "PNG, SVG lub WebP z przezroczystym tłem (przyjmuje kolor menu), maks. 1 MB" },
} as const;

/** A small "upload your own icon" control for the menu editors: the file goes to Storage (media/icons). */
export function IconUpload({ value, onChange, locale }: { value?: string; onChange: (url: string | undefined) => void; locale?: string }) {
  const t = T[(locale ?? "en") as keyof typeof T] ?? T.en;
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const upload = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 1024 * 1024) return toast(`${f.name}: > 1 MB`, "error");
    setBusy(true);
    const sb = supabaseBrowser();
    const ext = (f.name.split(".").pop() ?? "png").toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
    const path = `icons/${crypto.randomUUID()}.${ext}`;
    const { error } = await sb.storage.from("media").upload(path, f, { contentType: f.type, cacheControl: "31536000" });
    setBusy(false);
    if (error) return toast(error.message, "error");
    onChange(sb.storage.from("media").getPublicUrl(path).data.publicUrl);
  };
  return (
    <span className="inline-flex items-center gap-1.5">
      <input ref={input} type="file" accept="image/png,image/svg+xml,image/webp,image/jpeg" hidden onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
      {value && <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#17151A] text-[#C6A15B]"><NavIcon url={value} className="h-5 w-5" /></span>}
      <button type="button" disabled={busy} title={t.hint} onClick={() => input.current?.click()} className="h-9 rounded-md border border-black/15 px-2.5 text-xs hover:border-[#B08D57] disabled:opacity-50 dark:border-white/20">{busy ? "…" : `↑ ${t.up}`}</button>
      {value && <button type="button" aria-label={t.clear} title={t.clear} onClick={() => onChange(undefined)} className="h-9 w-9 rounded-md border border-black/15 text-sm hover:border-red-400 hover:text-red-600 dark:border-white/20">×</button>}
    </span>
  );
}
