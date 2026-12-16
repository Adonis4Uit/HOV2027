"use client";
import { useLocale } from "next-intl";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { NOTICE_DEFAULT, NOTICES, noticeText, type NoticeConfig, type NoticeDef, type NoticeKind } from "@/lib/notices";

type Item = { id: number; text: string; kind: NoticeKind };
type Ctx = { push: (text: string, kind?: NoticeKind) => void; notice: (key: string, vars?: Record<string, string | number>) => void };
const NoticeCtx = createContext<Ctx>({ push: () => {}, notice: () => {} });

/** Free text (the dashboard's old toast). */
export const useToast = () => useContext(NoticeCtx).push;
/** A notice from the catalogue: its text, switch and look come from Admin › Pop-up notices. */
export const useNotice = () => useContext(NoticeCtx).notice;

const POS: Record<NoticeConfig["position"], string> = {
  "bottom-center": "inset-x-0 bottom-20 items-center xl:bottom-6",
  "bottom-right": "inset-x-0 bottom-20 items-center xl:right-6 xl:bottom-6 xl:left-auto xl:items-end",
  "top-center": "inset-x-0 top-20 items-center",
  "top-right": "inset-x-0 top-20 items-center xl:right-6 xl:left-auto xl:items-end",
};
const LOOK: Record<NoticeConfig["style"], { ok: string; error: string; info: string; dot: string }> = {
  noir: { ok: "border-white/10 bg-[#17151A]/95 text-[#EDE8E0]", error: "border-red-500/30 bg-[#2A1215]/95 text-red-100", info: "border-white/10 bg-[#17151A]/95 text-[#EDE8E0]", dot: "bg-[#C6A15B] text-black" },
  ivory: { ok: "border-black/10 bg-[#FBF8F2]/95 text-[#17151A]", error: "border-red-300 bg-[#FFF3F1]/95 text-[#7A1F1F]", info: "border-black/10 bg-[#FBF8F2]/95 text-[#17151A]", dot: "bg-[#17151A] text-[#F3E3BC]" },
  gold: { ok: "border-[#E3C98F]/60 bg-[linear-gradient(135deg,#F3E3BC,#C9A46A)] text-[#1E140A]", error: "border-red-400/40 bg-[#3A1416]/95 text-red-100", info: "border-[#E3C98F]/60 bg-[linear-gradient(135deg,#F3E3BC,#C9A46A)] text-[#1E140A]", dot: "bg-[#1E140A] text-[#F3E3BC]" },
  glass: { ok: "border-white/30 bg-white/30 text-[#17151A] backdrop-blur-xl dark:bg-black/30 dark:text-white", error: "border-red-400/40 bg-red-500/20 text-red-900 backdrop-blur-xl dark:text-red-100", info: "border-white/30 bg-white/30 text-[#17151A] backdrop-blur-xl dark:bg-black/30 dark:text-white", dot: "bg-[#C6A15B] text-black" },
};

export function NoticeProvider({ config = NOTICE_DEFAULT, children }: { config?: NoticeConfig; children: React.ReactNode }) {
  const locale = useLocale();
  const [list, setList] = useState<Item[]>([]);
  const seq = useRef(0);
  const drop = useCallback((id: number) => setList((l) => l.filter((t) => t.id !== id)), []);
  const push = useCallback((text: string, kind: NoticeKind = "ok") => {
    if (!text) return;
    const id = ++seq.current;
    setList((l) => [...l.slice(-3), { id, text, kind }]);
    setTimeout(() => drop(id), kind === "error" ? config.duration * 2 : config.duration);
  }, [drop, config.duration]);
  const notice = useCallback((key: string, vars: Record<string, string | number> = {}) => {
    const text = noticeText(config, key, locale, vars);
    if (text) push(text, (NOTICES as Record<string, NoticeDef>)[key]?.kind ?? "ok");
  }, [config, locale, push]);
  const look = LOOK[config.style];
  return (
    <NoticeCtx.Provider value={{ push, notice }}>
      {children}
      <div className={cn("pointer-events-none fixed z-[150] flex flex-col gap-2 px-4", POS[config.position])} aria-live="polite">
        {list.map((t) => (
          <div key={t.id} role={t.kind === "error" ? "alert" : "status"} className={cn("hov-toast pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 text-sm shadow-[0_14px_44px_-14px_rgba(0,0,0,0.4)]", look[t.kind])}>
            {config.icons && (
              <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full", t.kind === "error" ? "bg-red-500/80 text-white" : look.dot)}>
                <Icon name={t.kind === "error" ? "close" : t.kind === "info" ? "star" : "check"} className="h-3 w-3" />
              </span>
            )}
            <p className="flex-1 leading-snug">{t.text}</p>
            <button type="button" onClick={() => drop(t.id)} className="-m-1 rounded p-1 opacity-50 hover:opacity-100" aria-label="Close">
              <Icon name="close" className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </NoticeCtx.Provider>
  );
}
