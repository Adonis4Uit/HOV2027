"use client";
import { useEffect, useRef, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { cn } from "@/lib/cn";

type Todo = Partial<Record<"orders" | "readings" | "app_orders" | "requests" | "reviews" | "reports" | "holds" | "privacy" | "unseen", number>>;
type Ev = { id: number; kind: string; label: string; href: string | null; created_at: string };

const L = {
  it: { title: "Notifiche", todo: "Da fare", feed: "Attività", none: "Tutto in ordine.", noFeed: "Nessuna attività recente.", seen: "Segna come viste", all: "Apri il centro avvisi",
    todoL: { orders: "ordini da confermare", readings: "letture da confermare", app_orders: "ordini HOV APP in attesa", requests: "richieste (caccia / permuta) aperte", privacy: "richieste sui dati (GDPR)", reviews: "recensioni da approvare", reports: "segnalazioni aperte", holds: "capi tenuti da parte ora" },
    kinds: { order: "Ordine", reading: "Lettura", app_order: "HOV APP", request: "Richiesta", question: "Domanda", review: "Recensione", report: "Segnalazione", member: "Nuovo membro", subscriber: "Newsletter", privacy: "Dati personali", withdrawal: "Recesso", plan: "Programma" } },
  en: { title: "Notifications", todo: "To do", feed: "Activity", none: "All in order.", noFeed: "No recent activity.", seen: "Mark as seen", all: "Open the notice centre",
    todoL: { orders: "orders to confirm", readings: "readings to confirm", app_orders: "HOV APP orders waiting", requests: "open requests (hunt / trade-in)", privacy: "data requests (GDPR)", reviews: "reviews to approve", reports: "open reports", holds: "pieces held right now" },
    kinds: { order: "Order", reading: "Reading", app_order: "HOV APP", request: "Request", question: "Question", review: "Review", report: "Report", member: "New member", subscriber: "Newsletter", privacy: "Personal data", withdrawal: "Withdrawal", plan: "Plan" } },
  pl: { title: "Powiadomienia", todo: "Do zrobienia", feed: "Aktywność", none: "Wszystko w porządku.", noFeed: "Brak ostatniej aktywności.", seen: "Oznacz jako widziane", all: "Otwórz centrum powiadomień",
    todoL: { orders: "zamówienia do potwierdzenia", readings: "odczyty do potwierdzenia", app_orders: "zamówienia HOV APP czekają", requests: "otwarte prośby (poszukiwania / wymiana)", privacy: "prośby o dane (RODO)", reviews: "opinie do zatwierdzenia", reports: "otwarte zgłoszenia", holds: "rzeczy teraz zatrzymane" },
    kinds: { order: "Zamówienie", reading: "Odczyt", app_order: "HOV APP", request: "Prośba", question: "Pytanie", review: "Opinia", report: "Zgłoszenie", member: "Nowy członek", subscriber: "Newsletter", privacy: "Dane osobowe", withdrawal: "Odstąpienie", plan: "Plan" } },
};
const TODO_HREF: Record<string, string> = { orders: "/admin/orders", readings: "/admin/readings", app_orders: "/admin/hovapp", requests: "/admin/lab", privacy: "/admin/users", reviews: "/admin/community", reports: "/admin/community", holds: "/admin/products" };

/** The team's bell: live to-do counts and the feed of what happened on the site (Admin › Notifications sets which). */
export function AdminBell({ lang, dark = false, right = false }: { lang: string; dark?: boolean; /** Opens towards the left: the bell is at the right end of the screen. */ right?: boolean }) {
  const t = L[(lang in L ? lang : "en") as keyof typeof L];
  const path = usePathname();
  const [todo, setTodo] = useState<Todo>({});
  const [feed, setFeed] = useState<Ev[]>([]);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = async () => {
    const sb = supabaseBrowser();
    const [{ data: td }, { data: ev }] = await Promise.all([sb.rpc("admin_todo"), sb.from("admin_events").select("id, kind, label, href, created_at").order("created_at", { ascending: false }).limit(40)]);
    setTodo((td ?? {}) as Todo);
    setFeed((ev ?? []) as Ev[]);
  };
  useEffect(() => {
    void load();
    const id = setInterval(load, 45_000);
    return () => clearInterval(id);
  }, [path]);
  useEffect(() => {
    const off = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("click", off);
    return () => document.removeEventListener("click", off);
  }, []);

  const tasks = (Object.keys(t.todoL) as (keyof typeof t.todoL)[]).filter((k) => (todo[k] ?? 0) > 0);
  const urgent = tasks.filter((k) => k !== "holds").reduce((a, k) => a + (todo[k] ?? 0), 0);
  const unseen = todo.unseen ?? 0;
  const seen = async () => {
    const sb = supabaseBrowser();
    const { data: u } = await sb.auth.getUser();
    if (u.user) await sb.from("admin_event_reads").upsert({ user_id: u.user.id, seen_at: new Date().toISOString() });
    setTodo((x) => ({ ...x, unseen: 0 }));
  };

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label={t.title} className={cn("relative flex h-9 w-9 items-center justify-center rounded-full border transition-colors", dark ? "border-white/15 hover:border-[#C6A15B]" : "border-black/10 hover:border-black/40 dark:border-white/15")}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className={cn("h-[18px] w-[18px]", urgent + unseen > 0 && "origin-top animate-[hov-bell_2.4s_ease-in-out_infinite]")} aria-hidden>
          <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" /><path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
        {urgent > 0 && <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#B3261E] px-1 font-mono text-[10px] text-white">{urgent}</span>}
        {urgent === 0 && unseen > 0 && <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#C6A15B]" />}
      </button>
      {open && (
        <div className={cn("fixed inset-x-3 top-16 z-[70] overflow-hidden rounded-2xl border border-black/10 bg-white text-[#17151A] shadow-2xl sm:absolute sm:inset-x-auto sm:top-full sm:mt-2 sm:w-[400px] dark:border-white/10 dark:bg-[#17151A] dark:text-[#EDE8E0]", right ? "sm:right-0" : "sm:left-0")}>
          <div className="border-b border-black/5 px-5 py-3 text-[10px] tracking-[0.24em] text-black/50 uppercase dark:border-white/10 dark:text-white/50">{t.todo}</div>
          <ul className="px-2 py-2">
            {tasks.length === 0 && <li className="px-3 py-3 text-sm text-black/50 dark:text-white/50">{t.none}</li>}
            {tasks.map((k) => (
              <li key={k}>
                <Link href={TODO_HREF[k]!} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-black/5 dark:hover:bg-white/5">
                  <span className={cn("flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 font-mono text-xs", k === "holds" ? "bg-[#C6A15B]/20" : "bg-[#B3261E] text-white")}>{todo[k]}</span>
                  {t.todoL[k]}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-y border-black/5 px-5 py-3 text-[10px] tracking-[0.24em] text-black/50 uppercase dark:border-white/10 dark:text-white/50">
            {t.feed}
            {unseen > 0 && <button type="button" onClick={() => void seen()} className="tracking-[0.16em] hover:text-black dark:hover:text-white">{t.seen}</button>}
          </div>
          <ul className="max-h-[45vh] overflow-y-auto" data-lenis-prevent>
            {feed.length === 0 && <li className="px-5 py-6 text-sm text-black/50 dark:text-white/50">{t.noFeed}</li>}
            {feed.map((e, i) => (
              <li key={e.id}>
                <Link href={e.href ?? "/admin"} onClick={() => setOpen(false)} className="flex items-start gap-3 px-5 py-2.5 text-sm hover:bg-black/5 dark:hover:bg-white/5">
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", i < unseen ? "bg-[#C6A15B]" : "bg-black/15 dark:bg-white/15")} />
                  <span className="min-w-0">
                    <span className="block text-[9px] tracking-[0.2em] text-black/50 uppercase dark:text-white/50">{t.kinds[e.kind as keyof typeof t.kinds] ?? e.kind} · {new Date(e.created_at).toLocaleString(lang)}</span>
                    <span className="block truncate">{e.label}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/admin/inbox" onClick={() => setOpen(false)} className="block border-t border-black/5 px-5 py-3 text-center text-[11px] tracking-[0.2em] uppercase hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5">{t.all}</Link>
        </div>
      )}
    </div>
  );
}
