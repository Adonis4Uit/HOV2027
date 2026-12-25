"use client";
import { useNotice } from "@/components/ui/Notices";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { enterVelvetCode } from "@/lib/actions/shop";

export function VelvetCode() {
  const t = useTranslations("Velvet");
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const notice = useNotice();
  return (
    <form
      className="mx-auto mt-10 flex max-w-md items-end gap-3 border-b border-[#C9A46A]/50 pb-2"
      onSubmit={(e) => {
        e.preventDefault();
        const code = String(new FormData(e.currentTarget).get("code") ?? "");
        start(async () => {
          const r = await enterVelvetCode(code);
          setMsg(r.ok ? t("opened") : t("wrong"));
          if (r.ok) { notice("velvet_opened"); router.refresh(); }
        });
      }}
    >
      <label className="flex-1 text-left">
        <span className="text-[11px] tracking-[0.22em] text-[#EDE6DA]/50 uppercase">{t("code")}</span>
        <input name="code" autoComplete="off" maxLength={40} className="mt-2 w-full bg-transparent font-mono text-lg tracking-[0.3em] text-[#F3E3BC] uppercase outline-none placeholder:text-[#EDE6DA]/25" placeholder="••••••" />
      </label>
      <button type="submit" disabled={pending} className="text-[11px] tracking-[0.28em] text-[#C9A46A] uppercase">{pending ? "…" : t("open")}</button>
      {msg && <p role="status" className="absolute mt-20 text-xs text-[#EDE6DA]/70">{msg}</p>}
    </form>
  );
}
