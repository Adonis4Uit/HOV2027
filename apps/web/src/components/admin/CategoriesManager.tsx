"use client";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { deleteCategory, saveCategory, type CategoryInput } from "@/lib/actions/admin";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { useLocale } from "next-intl";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

const LANGS = ["pl", "en", "it"] as const;

/** Shop categories: rename in three languages, reorder, show or hide, add and remove. */
export function CategoriesManager({ rows, counts, d }: { rows: CategoryInput[]; counts: Record<string, number>; d: AdminDict }) {
  const t = d.cats;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const toast = useToast();
  const [draft, setDraft] = useState<CategoryInput>({ slug: "", name: { pl: "", en: "", it: "" }, sort: (rows.at(-1)?.sort ?? 100) + 10, visible: true });

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const r = await fn();
      const text = r.ok ? d.common.saved : r.error === "in_use" ? t.inUse : `${d.common.error} (${r.error})`;
      setMsg(text);
      toast(text, r.ok ? "ok" : "error");
      if (r.ok) router.refresh();
    });

  const swap = (i: number, j: number) => {
    const a = rows[i];
    const b = rows[j];
    if (!a || !b) return;
    run(async () => {
      const sa = a.sort === b.sort ? b.sort + 1 : b.sort;
      const r1 = await saveCategory({ ...a, sort: sa });
      return r1.ok ? saveCategory({ ...b, sort: a.sort }) : r1;
    });
  };

  return (
    <div className="space-y-4">
      {msg && <p role="status" className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</p>}
      <div className="overflow-hidden rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]">
        <ul className="divide-y divide-black/5 dark:divide-white/10">
          {rows.map((c, i) => (
            <Row key={c.slug} c={c} count={counts[c.slug] ?? 0} d={d} open={open === c.slug} onToggle={() => setOpen(open === c.slug ? null : c.slug)}
              first={i === 0} last={i === rows.length - 1} pending={pending}
              onUp={() => swap(i, i - 1)} onDown={() => swap(i, i + 1)}
              onSave={(v) => run(() => saveCategory(v))}
              onDelete={() => { if (confirm(d.common.deleteConfirm)) run(() => deleteCategory(c.slug)); }}
            />
          ))}
        </ul>
      </div>

      <Card title={t.add}>
        <form
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              const r = await saveCategory(draft);
              if (r.ok) setDraft({ slug: "", name: { pl: "", en: "", it: "" }, sort: draft.sort + 10, visible: true });
              return r;
            });
          }}
        >
          <Field label={t.slug} help={t.slugHelp}>
            <input required pattern="[a-z0-9-]{2,40}" value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} className={cn(inputClass, "font-mono")} placeholder="hats" />
          </Field>
          {LANGS.map((l) => (
            <Field key={l} label={l.toUpperCase()}>
              <input value={draft.name[l] ?? ""} onChange={(e) => setDraft({ ...draft, name: { ...draft.name, [l]: e.target.value } })} className={inputClass} />
            </Field>
          ))}
          <div className="sm:col-span-2 lg:col-span-4">
            <button type="submit" disabled={pending} className={btnPrimary}><Icon name="plus" className="h-4 w-4" /> {t.add}</button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function Row({ c, count, d, open, onToggle, first, last, pending, onUp, onDown, onSave, onDelete }: {
  c: CategoryInput; count: number; d: AdminDict; open: boolean; onToggle: () => void; first: boolean; last: boolean; pending: boolean;
  onUp: () => void; onDown: () => void; onSave: (v: CategoryInput) => void; onDelete: () => void;
}) {
  const t = d.cats;
  const [v, setV] = useState(c);
  const lang = useLocale() as (typeof LANGS)[number];
  const others = LANGS.filter((l) => l !== lang);
  return (
    <li>
      <div className="flex items-center gap-2 px-3 py-2.5 sm:px-4">
        <div className="flex flex-col">
          <button type="button" disabled={first || pending} onClick={onUp} aria-label={t.up} className="rounded p-0.5 text-black/40 hover:text-black disabled:opacity-20 dark:text-white/40"><Icon name="arrow" className="h-3.5 w-3.5 -rotate-90" /></button>
          <button type="button" disabled={last || pending} onClick={onDown} aria-label={t.down} className="rounded p-0.5 text-black/40 hover:text-black disabled:opacity-20 dark:text-white/40"><Icon name="arrow" className="h-3.5 w-3.5 rotate-90" /></button>
        </div>
        <button type="button" onClick={onToggle} className="min-w-0 flex-1 text-left">
          <p className={cn("truncate font-medium", !c.visible && "text-black/40 line-through dark:text-white/40")}>{c.name[lang] || c.name.en || c.name.pl || c.slug}</p>
          <p className="truncate text-xs text-black/45 dark:text-white/45"><span className="font-mono">{c.slug}</span>{others.map((l) => <span key={l}> · <span className="uppercase opacity-60">{l}</span> {c.name[l] || "—"}</span>)}</p>
        </button>
        <span className="hidden rounded-full bg-black/5 px-2 py-0.5 font-mono text-[11px] sm:inline dark:bg-white/10">{count} {t.pieces}</span>
        <button
          type="button"
          role="switch"
          aria-checked={c.visible}
          aria-label={t.visible}
          disabled={pending}
          onClick={() => onSave({ ...c, visible: !c.visible })}
          className={cn("relative h-6 w-11 shrink-0 rounded-full transition", c.visible ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}
        >
          <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", c.visible ? "left-[22px]" : "left-0.5")} />
        </button>
        <button type="button" onClick={onToggle} aria-expanded={open} className="rounded p-2 text-black/50 hover:bg-black/5 dark:text-white/50"><Icon name="edit" className="h-4 w-4" /></button>
      </div>
      {open && (
        <div className="grid gap-4 border-t border-black/5 bg-black/[0.015] p-4 sm:grid-cols-3 dark:border-white/10 dark:bg-white/[0.02]">
          {[lang, ...others].map((l) => (
            <Field key={l} label={l.toUpperCase()}>
              <input value={v.name[l] ?? ""} onChange={(e) => setV({ ...v, name: { ...v.name, [l]: e.target.value } })} className={inputClass} />
            </Field>
          ))}
          <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
            <button type="button" disabled={pending} onClick={() => onSave(v)} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {d.common.save}</button>
            <button type="button" disabled={pending || count > 0} title={count > 0 ? t.inUse : undefined} onClick={onDelete} className={cn(btnGhost, "text-red-700 disabled:opacity-40 dark:text-red-300")}><Icon name="trash" className="h-4 w-4" /> {d.common.delete}</button>
            {count > 0 && <span className="text-xs text-black/45 dark:text-white/45">{t.inUse}</span>}
          </div>
        </div>
      )}
    </li>
  );
}
