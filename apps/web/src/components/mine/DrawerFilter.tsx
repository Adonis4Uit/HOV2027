"use client";
/** C34 in the shop: the colours of her drawer as a filter. Without a drawer nothing shows. */
import { useTranslations } from "next-intl";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { useMyColours } from "@/lib/my-colours";

export function DrawerFilter(p: { value: string[]; onChange: (v: string[]) => void }) { return useFeature("colourDrawer") ? <Inner {...p} /> : null; }
function Inner({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const t = useTranslations("ColourDrawer"), { items } = useMyColours();
  // Colours that came with the address (a link from the drawer of another device) stay visible too.
  const all = [...(items ?? []).map((x) => ({ k: x.data.hex.slice(1).toLowerCase(), name: x.data.name })), ...value.filter((v) => !(items ?? []).some((x) => x.data.hex.slice(1).toLowerCase() === v.toLowerCase())).map((v) => ({ k: v.toLowerCase(), name: `#${v}` }))];
  if (!all.length) return null;
  return (
    <fieldset className="md:col-span-12">
      <legend className="mb-4 text-[11px] tracking-[0.28em] text-muted uppercase">{t("filter")}</legend>
      <div className="flex flex-wrap gap-2.5">
        {all.map(({ k, name }) => { const on = value.some((v) => v.toLowerCase() === k); return (
          <button key={k} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((v) => v.toLowerCase() !== k) : [...value, k])} className={cn("inline-flex min-h-11 items-center gap-2.5 rounded-full border py-1 pr-4 pl-1.5 text-[15px] transition-colors", on ? "border-gold bg-gold/15" : "border-hairline hover:border-ink")}>
            <span aria-hidden className="h-8 w-8 rounded-full border border-current/20" style={{ background: `#${k}` }} />{name}
          </button>
        ); })}
      </div>
    </fieldset>
  );
}
