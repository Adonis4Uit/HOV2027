"use client";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { saveCustomerNote } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { useToast } from "./Toaster";
import { btnPrimary, Card, textareaClass } from "./ui";

const PRESET = ["vip", "regular", "stylist", "press", "wholesale", "fitting"];

/** Private notes and tags on a customer, visible only to the team. */
export function CustomerNotes({ userId, initial, labels }: { userId: string; initial: { notes: string; tags: string[] }; labels: { title: string; save: string; saved: string; error: string; placeholder: string; tags: string } }) {
  const [notes, setNotes] = useState(initial.notes);
  const [tags, setTags] = useState<string[]>(initial.tags);
  const [custom, setCustom] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  const toggle = (x: string) => setTags((t) => (t.includes(x) ? t.filter((y) => y !== x) : [...t, x]));
  return (
    <Card title={labels.title}>
      <p className="mb-2 text-[11px] font-medium tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{labels.tags}</p>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {[...new Set([...PRESET, ...tags])].map((x) => (
          <button key={x} type="button" onClick={() => toggle(x)} className={cn("rounded-full border px-3 py-1 text-xs transition", tags.includes(x) ? "border-[#B08D57] bg-[#B08D57] text-black" : "border-black/10 hover:border-black/30 dark:border-white/15")}>
            {x}
          </button>
        ))}
        <input value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && custom.trim()) { e.preventDefault(); toggle(custom.trim().toLowerCase()); setCustom(""); } }} placeholder="+" className="h-7 w-24 rounded-full border border-dashed border-black/20 bg-transparent px-3 text-xs dark:border-white/20" />
      </div>
      <textarea rows={6} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={labels.placeholder} className={textareaClass} />
      <button type="button" disabled={pending} onClick={() => start(async () => { const r = await saveCustomerNote(userId, notes, tags); toast(r.ok ? labels.saved : `${labels.error} (${r.ok ? "" : r.error})`, r.ok ? "ok" : "error"); })} className={cn(btnPrimary, "mt-3")}>
        <Icon name="check" className="h-4 w-4" /> {labels.save}
      </button>
    </Card>
  );
}
