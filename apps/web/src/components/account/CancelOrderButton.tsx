"use client";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { cancelMyOrder } from "@/lib/actions/account";

export function CancelOrderButton({ id }: { id: string }) {
  const t = useTranslations("Account.orders");
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirm(t("cancelConfirm"))) start(async () => void (await cancelMyOrder(id)));
      }}
      className="text-[11px] tracking-[0.16em] text-muted uppercase underline-offset-4 hover:text-ink hover:underline disabled:opacity-50"
    >
      {t("cancel")}
    </button>
  );
}
