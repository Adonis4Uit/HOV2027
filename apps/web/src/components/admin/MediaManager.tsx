"use client";
import { shrinkImage } from "@/lib/shrink-image";
import Image, { type StaticImageData } from "next/image";
import { useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { saveMedia, setSetting } from "@/lib/actions/admin";
import type { MediaDefaults, MediaSet } from "@/lib/media-defaults";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useLocale } from "next-intl";
import { ZoomButton } from "./Lightbox";
import { libraryLabels, MediaLibrary } from "./MediaLibrary";
import { useToast } from "./Toaster";
import { uploadMedia } from "@/lib/files/upload";
import { SourceBadge } from "./SourceBadge";

type Slot = { group: string; key: string; label: string; original: StaticImageData | string; modern?: string };

/** Every editorial image, grouped; each can be replaced by an upload or returned to the original. */
export function MediaManager({ slots, overrides, signNames, d, defaults }: { slots: Slot[]; overrides: Record<string, string>; signNames: Record<string, string>; d: AdminDict; defaults: MediaDefaults }) {
  const t = d.media;
  const router = useRouter();
  const toast = useToast();
  const [def, setDef] = useState(defaults);
  const [saving, startSave] = useTransition();
  const saveDef = (next: MediaDefaults) => {
    setDef(next);
    startSave(async () => {
      const r = await setSetting("media_defaults", next);
      toast(r.ok ? t.defSaved : `${d.common.error} (${r.error})`, r.ok ? undefined : "error");
      router.refresh();
    });
  };
  const groups = [...new Set(slots.map((s) => s.group))];
  const [g, setG] = useState(groups[0]!);
  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-sm font-semibold">{t.defTitle}</p>
            <p className="mt-1 text-xs leading-relaxed text-black/55 dark:text-white/55">{t.defLead}</p>
          </div>
          <SetSwitch value={def.pick} disabled={saving} labels={[t.def1, t.def2]} onChange={(v) => v && saveDef({ ...def, pick: v })} />
        </div>
      </section>
      <div className="-mx-1 flex gap-1 overflow-x-auto hov-noscrollbar px-1">
        {groups.map((x) => {
          const n = slots.filter((s) => s.group === x && overrides[s.key]).length;
          return (
            <button key={x} type="button" onClick={() => setG(x)} className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm transition", g === x ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60")}>
              {t.groups[x as keyof typeof t.groups] ?? x} {n > 0 && <span className="ml-1 font-mono text-[10px] opacity-70">{n}</span>}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
        {slots.filter((s) => s.group === g).map((s) => (
          <Tile key={s.key} slot={s} url={overrides[s.key]} label={signNames[s.label] ?? s.label} d={d} pin={def.slots[s.key]} site={def.pick} saving={saving} onPin={(v) => { const slots2 = { ...def.slots }; if (v) slots2[s.key] = v; else delete slots2[s.key]; saveDef({ ...def, slots: slots2 }); }} />
        ))}
      </div>
    </div>
  );
}

function Tile({ slot, url, label, d, pin, site, saving, onPin }: { slot: Slot; url?: string; label: string; d: AdminDict; pin?: MediaSet; site: MediaSet; saving: boolean; onPin: (v: MediaSet | null) => void }) {
  const t = d.media;
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  const [lib, setLib] = useState(false);
  const libText = libraryLabels(useLocale()).open;
  const set = pin ?? site;
  const src = url || (slot.modern && set === "d1" ? slot.modern : slot.original);
  const toast = useToast();
  const done = (r: { ok: boolean; error?: string }) => {
    if (r.ok) toast(`${label} · ${d.common.saved}`);
    else {
      setErr(r.error ?? "");
      toast(`${label}: ${d.common.error} (${r.error})`, "error");
    }
    router.refresh();
  };
  const upload = (f0?: File) => {
    if (!f0) return;
    start(async () => {
      setErr("");
      const f = await shrinkImage(f0);
      const sb = supabaseBrowser();
      const ext = (f.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `site/${slot.key.replace(/\./g, "-")}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const up = await uploadMedia(path, f);
      if (!up.ok) {
        setErr(up.error);
        toast(up.error, "error");
        return;
      }
      done(await saveMedia(slot.key, up.url));
    });
  };
  return (
    <figure className="overflow-hidden rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]">
      <div className={cn("relative aspect-[3/4] bg-[#0C0B0D]", (slot.key === "hero" || slot.group === "pages") && "aspect-[4/3]", (slot.group === "planets" || slot.group === "emblems") && "aspect-square")}>
        <Image src={src} alt="" fill sizes="240px" aria-hidden className="scale-110 object-cover opacity-40 blur-xl" />
        <SourceBadge src={src} />
        <Image src={src} alt="" fill sizes="240px" className={cn("object-contain transition", pending && "opacity-40")} placeholder={typeof src === "string" ? "empty" : "blur"} />
        <ZoomButton images={[typeof src === "string" ? src : src.src]} className="absolute top-2 right-2" />
        {url && <span className="absolute top-2 left-2 rounded bg-[#B08D57] px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-black uppercase">{t.custom}</span>}
        {pending && <span className="absolute inset-0 m-auto h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" />}
      </div>
      <figcaption className="space-y-2 p-3">
        <p className="truncate text-sm font-medium capitalize">{label}</p>
        <div className="flex gap-1.5">
          <button type="button" disabled={pending} onClick={() => file.current?.click()} className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md bg-[#17151A] text-xs text-white disabled:opacity-50 dark:bg-[#C6A15B] dark:text-black">
            <Icon name="upload" className="h-3.5 w-3.5" /> {t.replace}
          </button>
          <button type="button" disabled={pending} onClick={() => setLib(true)} title={libText} aria-label={libText} className="flex h-8 w-9 items-center justify-center rounded-md border border-black/10 dark:border-white/15">
            <Icon name="dashboard" className="h-3.5 w-3.5" />
          </button>
          {url && (
            <button type="button" disabled={pending} onClick={() => start(async () => done(await saveMedia(slot.key, null)))} className="h-8 rounded-md border border-black/10 px-2 text-xs dark:border-white/15">
              {t.reset}
            </button>
          )}
        </div>
        {slot.modern && (
          <div className="flex rounded-md border border-black/10 p-0.5 text-[10px] dark:border-white/15">
            {([[null, t.defSite], ["d1", "1"], ["d2", "2"]] as const).map(([v, l]) => (
              <button key={String(v)} type="button" disabled={saving} onClick={() => onPin(v)} title={v === "d1" ? t.def1 : v === "d2" ? t.def2 : t.defSite} className={cn("h-6 min-w-0 flex-1 truncate rounded px-1.5 transition", (pin ?? null) === v ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/55 dark:text-white/55")}>
                {l}
              </button>
            ))}
          </div>
        )}
        {err && <p className="text-[11px] text-red-700">{err}</p>}
      </figcaption>
      <MediaLibrary open={lib} onClose={() => setLib(false)} onPick={(u) => u[0] && start(async () => done(await saveMedia(slot.key, u[0]!)))} />
      <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
    </figure>
  );
}

function SetSwitch({ value, labels, disabled, onChange }: { value: MediaSet; labels: [string, string]; disabled?: boolean; onChange: (v: MediaSet) => void }) {
  return (
    <div className="flex shrink-0 rounded-full border border-black/10 p-1 text-xs dark:border-white/15">
      {(["d1", "d2"] as const).map((v, i) => (
        <button key={v} type="button" disabled={disabled} onClick={() => onChange(v)} className={cn("h-8 rounded-full px-3.5 whitespace-nowrap transition", value === v ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 dark:text-white/60")}>
          {labels[i]}
        </button>
      ))}
    </div>
  );
}
