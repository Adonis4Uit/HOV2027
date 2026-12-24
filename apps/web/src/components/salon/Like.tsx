"use client";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

/** A heart that fills and bursts; counts the members who liked a thread, a reply or a wall note. */
export function Like({ type, id, count, liked, userId, big }: { type: "thread" | "post" | "wall" | "answer"; id: string; count: number; liked: boolean; userId: string | null; /** A larger heart, easy to touch. */ big?: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(liked);
  const [n, setN] = useState(count);
  const [burst, setBurst] = useState(0);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={async () => {
        if (!userId) return router.push("/login");
        const sb = supabaseBrowser();
        const next = !on;
        setOn(next);
        setN((x) => x + (next ? 1 : -1));
        if (next) setBurst((b) => b + 1);
        const { error } = next ? await sb.from("salon_likes").insert({ user_id: userId, target_type: type, target_id: id }) : await sb.from("salon_likes").delete().match({ user_id: userId, target_type: type, target_id: id });
        if (error) {
          setOn(!next);
          setN((x) => x + (next ? -1 : 1));
        }
      }}
      className={cn("relative inline-flex items-center gap-1.5 rounded-full border transition-colors", big ? "min-h-11 shrink-0 px-4 text-[16px]" : "px-3 py-1 text-[11px]", on ? "border-plum/40 bg-plum/10 text-plum dark:border-gold/40 dark:bg-gold/10 dark:text-gold" : "border-hairline text-muted hover:text-ink")}
    >
      <span key={burst} className={cn("inline-block", burst && on ? "animate-[hov-pop_.5s_both]" : "")}>{on ? "♥" : "♡"}</span>
      <span className="font-mono tabular-nums">{n}</span>
      {burst > 0 && on && (
        <span key={`b${burst}`} aria-hidden className="pointer-events-none absolute inset-0">
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <span key={k} className="absolute top-1/2 left-3 h-1 w-1 rounded-full bg-gold" style={{ animation: `hov-spark .6s ${k * 20}ms ease-out both`, ["--a" as string]: `${k * 60}deg` }} />
          ))}
        </span>
      )}
    </button>
  );
}
