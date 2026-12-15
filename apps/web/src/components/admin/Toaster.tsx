"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

type Kind = "ok" | "error" | "info";
type Toast = { id: number; text: string; kind: Kind };
type Push = (text: string, kind?: Kind) => void;

const Ctx = createContext<Push>(() => {});

/** Dashboard notifications: a short card in the corner for every save, error or action. */
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const seq = useRef(0);
  const drop = useCallback((id: number) => setList((l) => l.filter((t) => t.id !== id)), []);
  const push = useCallback<Push>(
    (text, kind = "ok") => {
      if (!text) return;
      const id = ++seq.current;
      setList((l) => [...l.slice(-3), { id, text, kind }]);
      setTimeout(() => drop(id), kind === "error" ? 7000 : 3500);
    },
    [drop],
  );
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[150] flex flex-col items-center gap-2 px-4 xl:right-6 xl:bottom-6 xl:left-auto xl:items-end" aria-live="polite">
        {list.map((t) => (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className={cn(
              "hov-toast pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-[0_12px_40px_-12px_rgba(0,0,0,0.35)] backdrop-blur",
              t.kind === "error" ? "border-red-500/30 bg-[#2A1215]/95 text-red-100" : "border-white/10 bg-[#17151A]/95 text-[#EDE8E0]",
            )}
          >
            <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full", t.kind === "error" ? "bg-red-500/80" : t.kind === "info" ? "bg-white/20" : "bg-[#C6A15B] text-black")}>
              <Icon name={t.kind === "error" ? "close" : t.kind === "info" ? "star" : "check"} className="h-3 w-3" />
            </span>
            <p className="flex-1 leading-snug">{t.text}</p>
            <button type="button" onClick={() => drop(t.id)} className="-m-1 rounded p-1 text-white/40 hover:text-white" aria-label="Close">
              <Icon name="close" className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
