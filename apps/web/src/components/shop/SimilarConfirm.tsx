"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

/** A button, not the opening of the page: the programs that read the links of the e-mails must not confirm in place of a person. */
export function SimilarConfirm({ token, stop: start }: { token: string; stop: boolean }) {
  const t = useTranslations("SimilarPage"), [stop, setStop] = useState(start), [st, setSt] = useState<"ask" | "busy" | "done" | "gone">(/^[0-9a-f-]{36}$/i.test(token) ? "ask" : "gone"), [title, setTitle] = useState("");
  const go = async () => {
    setSt("busy"); const { data, error } = await supabaseBrowser().rpc("similar_guest_set" as never, { p_token: token, p_yes: !stop } as never), r = data as { ok?: boolean; title?: string } | null;
    if (error) return setSt("ask"); setTitle(r?.title ?? ""); setSt(r?.ok ? "done" : "gone");
  };
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-2xl flex-col justify-center hov-x py-24">
      <h1 className="font-display hov-h1">{t(stop ? "stopTitle" : "pageTitle")}</h1>
      <p role="status" className="mt-6 text-[18px] leading-relaxed">{st === "gone" ? t("gone") : st === "done" ? (stop ? t("stopped") : t("confirmed", { title })) : t(stop ? "stopLead" : "pageLead")}</p>
      <p className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3 text-[16.5px]">
        {(st === "ask" || st === "busy") && <button type="button" disabled={st === "busy"} onClick={() => void go()} className="inline-flex min-h-14 items-center rounded-full bg-[#C9A46A] px-9 text-[#1A0A14] disabled:opacity-60">{t(stop ? "stop" : "confirm")}</button>}
        {st === "done" && !stop && <button type="button" onClick={() => { setStop(true); setSt("ask"); }} className="min-h-12 underline decoration-[#C9A46A] underline-offset-[6px]">{t("change")}</button>}
        {st !== "ask" && st !== "busy" && <Link href="/shop" className="inline-flex min-h-12 items-center underline decoration-[#C9A46A] underline-offset-[6px]">{t("shop")}</Link>}
      </p>
    </section>
  );
}
