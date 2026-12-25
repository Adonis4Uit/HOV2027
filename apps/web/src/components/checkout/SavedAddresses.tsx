"use client";
/** The saved addresses at the checkout (B29): one tap fills the fields below. */
import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { type Address, addressLine } from "@/lib/my-addresses";
import type { Item } from "@/lib/my-items";

export function SavedAddresses({ items, now, pick, other }: { items: Item<Address>[]; now: string; pick: (ref: string, a: Address) => void; other: () => void }) {
  const t = useTranslations("Addresses"), list = [...items].sort((a, b) => Number(!!b.data.fav) - Number(!!a.data.fav));
  const box = (on: boolean) => cn("flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors", on ? "border-gold bg-gold/[0.08]" : "border-hairline hover:border-gold");
  return (
    <div className="sm:col-span-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6"><p className="font-display text-[1.6rem] leading-tight">{t("pick")}</p><Link href="/account/addresses" className="inline-flex min-h-11 items-center text-[15.5px] underline decoration-[#C9A46A] underline-offset-[6px]">{t("manage")}</Link></div>
      <ul className="mt-2 grid gap-3 sm:grid-cols-2">
        {list.map(({ ref, data: a }) => (
          <li key={ref} className="flex"><button type="button" aria-pressed={now === ref} onClick={() => pick(ref, a)} className={box(now === ref)}>
            <Icon name={a.gift ? "gift" : a.t === "point" ? "truck" : "account"} className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
            <span className="min-w-0 flex-1"><span className="block text-[17px] leading-snug break-words">{a.l}</span><span className="mt-0.5 block text-[14.5px] leading-snug break-words text-muted">{[addressLine(a), a.city].filter(Boolean).join(", ")}</span></span>
            {now === ref && <Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-gold" />}
          </button></li>
        ))}
        <li className="flex"><button type="button" aria-pressed={now === "-"} onClick={other} className={cn(box(now === "-"), "items-center")}><Icon name="plus" className="h-5 w-5 shrink-0 text-gold" /><span className="text-[17px]">{t("other")}</span></button></li>
      </ul>
    </div>
  );
}
