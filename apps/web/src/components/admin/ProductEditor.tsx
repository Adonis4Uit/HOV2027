"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useState, useTransition } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link, useRouter } from "@/i18n/navigation";
import { deleteProduct, saveProduct, type ProductInput } from "@/lib/actions/admin";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { ImageUploader } from "./ImageUploader";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";

const ERAS = ["50s", "60s", "70s", "80s", "90s", "Y2K"];
const SIZES = ["XS", "S", "M", "L", "XL", "One size"];
const CATS = ["dresses", "coats", "tailoring", "tops", "knitwear", "accessories"];

export function ProductEditor({ initial, d, signNames }: { initial: ProductInput; d: AdminDict; signNames: Record<string, string> }) {
  const [p, setP] = useState<ProductInput>(initial);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const f = d.products.fields;
  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setP((s) => ({ ...s, [k]: v }));
  const toggleSign = (s: string) => set("venus", p.venus.includes(s) ? p.venus.filter((x) => x !== s) : [...p.venus, s]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveProduct(p);
          if (r.ok) {
            setMsg(d.common.saved);
            if (!p.id && r.id) router.replace(`/admin/products/${r.id}`);
            else router.refresh();
          } else setMsg(`${d.common.error} (${r.error})`);
        });
      }}
      className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_340px]"
    >
      <div className="space-y-4">
        <Card title={f.images}>
          <ImageUploader value={p.images} onChange={(v) => set("images", v)} folder="products" labels={{ upload: d.common.upload, uploading: d.common.uploading, help: d.products.imagesHelp }} />
        </Card>
        <Card>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Field label={f.title} className="md:col-span-2"><input required value={p.title} onChange={(e) => set("title", e.target.value)} className={inputClass} /></Field>
            <Field label={f.maker}><input value={p.maker} onChange={(e) => set("maker", e.target.value)} className={inputClass} /></Field>
            <Field label={f.origin}><input value={p.origin} onChange={(e) => set("origin", e.target.value)} className={inputClass} /></Field>
            <Field label={f.year}><input type="number" min={1850} max={2100} value={p.year ?? ""} onChange={(e) => set("year", e.target.value ? Number(e.target.value) : null)} className={inputClass} /></Field>
            <Field label={f.era}>
              <select value={p.era} onChange={(e) => set("era", e.target.value)} className={inputClass}>{ERAS.map((x) => <option key={x}>{x}</option>)}</select>
            </Field>
            <Field label={f.category}>
              <select value={p.category} onChange={(e) => set("category", e.target.value)} className={inputClass}>
                {CATS.map((c) => <option key={c} value={c}>{d.products.categories[c as keyof typeof d.products.categories]}</option>)}
              </select>
            </Field>
            <Field label={f.size}>
              <select value={p.size} onChange={(e) => set("size", e.target.value)} className={inputClass}>{SIZES.map((x) => <option key={x}>{x}</option>)}</select>
            </Field>
            <Field label={f.fabric}><input value={p.fabric} onChange={(e) => set("fabric", e.target.value)} className={inputClass} /></Field>
            <Field label={f.color}><input value={p.color} onChange={(e) => set("color", e.target.value)} className={inputClass} /></Field>
            <Field label={f.condition}><input value={p.condition} onChange={(e) => set("condition", e.target.value)} className={inputClass} list="hov-conditions" /></Field>
            <Field label={f.measurements}><input value={p.measurements} onChange={(e) => set("measurements", e.target.value)} className={inputClass} /></Field>
            <datalist id="hov-conditions"><option value="Excellent" /><option value="Very good" /><option value="Good" /></datalist>
            <Field label={f.note} className="md:col-span-2"><textarea rows={3} value={p.note} onChange={(e) => set("note", e.target.value)} className={textareaClass} /></Field>
          </div>
        </Card>
        <Card title={f.venus}>
          <div className="flex flex-wrap gap-2">
            {SIGNS.map((s: Sign) => {
              const i = p.venus.indexOf(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSign(s)}
                  className={cn("flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition", i >= 0 ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 hover:border-black/30 dark:border-white/15")}
                >
                  <Icon name={ZODIAC_ICONS[s]} className="h-4 w-4 text-[#B08D57]" />
                  {signNames[s]}
                  {i >= 0 && <span className="font-mono text-[10px] text-[#B08D57]">{i + 1}</span>}
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <Card>
          <div className="space-y-5">
            <Field label={f.status}>
              <select value={p.status} onChange={(e) => set("status", e.target.value)} className={inputClass}>
                {["draft", "available", "reserved", "sold"].map((s) => <option key={s} value={s}>{d.status[s as keyof typeof d.status]}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={f.price}><input type="number" min={0} required value={p.price} onChange={(e) => set("price", Number(e.target.value))} className={inputClass} /></Field>
              <Field label={f.priceEur}><input type="number" min={0} value={p.price_eur ?? ""} onChange={(e) => set("price_eur", e.target.value ? Number(e.target.value) : null)} placeholder={String(Math.round((p.price || 0) / 4.3))} className={inputClass} /></Field>
            </div>
            <Field label={f.slug} help={d.products.slugHelp}><input value={p.slug ?? ""} onChange={(e) => set("slug", e.target.value)} className={inputClass} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={f.tone}>
                <select value={p.tone} onChange={(e) => set("tone", e.target.value)} className={inputClass}>{["plum", "ink", "gold", "celeste"].map((x) => <option key={x}>{x}</option>)}</select>
              </Field>
              <Field label={f.sort}><input type="number" value={p.sort} onChange={(e) => set("sort", Number(e.target.value))} className={inputClass} /></Field>
            </div>
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={p.is_new} onChange={(e) => set("is_new", e.target.checked)} /> {f.isNew}</label>
          </div>
        </Card>
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" disabled={pending} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {pending ? d.common.saving : d.common.save}</button>
          {p.id && p.slug && <Link href={`/shop/${p.slug}`} target="_blank" className={btnGhost}><Icon name="eye" className="h-4 w-4" /> {d.products.preview}</Link>}
          {p.id && (
            <button
              type="button"
              className={btnDanger}
              onClick={() => {
                if (!confirm(d.common.deleteConfirm)) return;
                start(async () => {
                  const r = await deleteProduct(p.id!);
                  if (r.ok) router.replace("/admin/products");
                  else setMsg(d.common.error);
                });
              }}
            >
              <Icon name="trash" className="h-4 w-4" /> {d.common.delete}
            </button>
          )}
        </div>
        {msg && <p role="status" className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</p>}
      </div>
    </form>
  );
}
