"use client";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

/** Newsletter sign-up, stored in the house's own list. */
export function NewsletterForm({ dark }: { dark?: boolean }) {
  const t = useTranslations("Footer");
  const locale = useLocale();
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  return state === "done" ? (
    <p className="mt-8 font-display text-xl italic">{t("thanks")}</p>
  ) : (
    <form
      className={`mt-8 flex max-w-md border-b ${dark ? "border-bg" : "border-ink"}`}
      onSubmit={async (e) => {
        e.preventDefault();
        const email = String(new FormData(e.currentTarget).get("email") ?? "").trim().toLowerCase();
        setState("busy");
        const { error } = await supabaseBrowser().from("newsletter").insert({ email, locale });
        setState(!error || error.code === "23505" ? "done" : "error");
      }}
    >
      <input
        name="email"
        type="email"
        required
        maxLength={254}
        placeholder={t("email")}
        aria-label={t("email")}
        className={`h-12 flex-1 bg-transparent text-sm focus:outline-none ${dark ? "placeholder:text-bg/50" : "placeholder:text-muted"}`}
      />
      <button type="submit" disabled={state === "busy"} className="text-[11px] tracking-[0.28em] uppercase disabled:opacity-50">
        {state === "error" ? t("retry") : t("subscribe")}
      </button>
    </form>
  );
}
