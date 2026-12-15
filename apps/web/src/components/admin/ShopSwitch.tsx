"use client";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";

/** One-tap shop on/off, used on the overview and in settings. */
export function ShopSwitch({ initial, labels }: { initial: boolean; labels: { on: string; off: string; action: string } }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const next = !on;
          const r = await setSetting("shop_enabled", next);
          if (r.ok) {
            setOn(next);
            router.refresh();
          }
        })
      }
      className="flex w-full items-center justify-between gap-4 rounded-lg border border-black/[0.06] p-4 text-left transition hover:border-[#B08D57] disabled:opacity-60 dark:border-white/10"
    >
      <span>
        <span className="block text-sm font-medium">{labels.action}</span>
        <span className={cn("mt-0.5 block text-xs", on ? "text-emerald-700 dark:text-emerald-300" : "text-black/50 dark:text-white/50")}>{on ? labels.on : labels.off}</span>
      </span>
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}>
        <span className={cn("absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition", on && "translate-x-5")} />
      </span>
    </button>
  );
}
