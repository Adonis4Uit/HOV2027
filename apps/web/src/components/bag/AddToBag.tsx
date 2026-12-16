"use client";
import { useNotice } from "@/components/ui/Notices";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { type BagItem, useBag } from "./BagProvider";

/** Add a 1-of-1 piece to the bag; reserved or sold pieces cannot be added. */
export function AddToBag({ item, state }: { item: BagItem; state: "available" | "reserved" | "sold" }) {
  const t = useTranslations("Bag");
  const { add, has, setOpen, enabled } = useBag();
  const notice = useNotice();
  if (!enabled) {
    return <p className="flex h-14 w-full items-center justify-center border border-hairline text-[11px] tracking-[0.24em] text-muted uppercase">{t("shopClosed")}</p>;
  }
  if (state !== "available") {
    return (
      <p className="flex h-14 w-full items-center justify-center gap-3 border border-hairline text-[11px] tracking-[0.24em] text-muted uppercase">
        <Icon name="lock" className="h-4 w-4" /> {state === "reserved" ? t("reserved") : t("sold")}
      </p>
    );
  }
  const inBag = has(item.id);
  return (
    <button
      type="button"
      data-magnetic
      onClick={() => { if (inBag) setOpen(true); else { add(item); notice("bag_added", { title: item.title }); } }}
      className="inline-flex h-14 w-full items-center justify-center gap-3 bg-ink text-[11px] font-medium tracking-[0.28em] text-bg uppercase transition-colors duration-500 hover:bg-plum dark:hover:bg-gold"
    >
      <Icon name={inBag ? "check" : "bag"} className="h-4 w-4" />
      {inBag ? t("inBag") : t("add")}
    </button>
  );
}
