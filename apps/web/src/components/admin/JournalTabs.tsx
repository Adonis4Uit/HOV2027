"use client";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

const T = { pl: ["Artykuły", "Ścieżki czytania", "Vintage blisko Ciebie", "Słowo i historia tygodnia", "Listy klientek", "O co pytają", "Pomysły", "Pytania"], en: ["Posts", "Reading paths", "Vintage near you", "Word and story of the week", "Letters from clients", "What clients ask", "Ideas", "Questions"], it: ["Articoli", "Percorsi di lettura", "Vintage vicino a te", "Parola e storia della settimana", "Lettere delle clienti", "Cosa chiedono", "Idee", "Domande"] };
const KEYS = ["posts", "paths", "vintage", "week", "letters", "asked", "ideas", "questions"];
/** Admin › Journal: the posts, the reading paths, the guide to vintage in Poland (#paths, #vintage, #week, #letters and #asked open their own part, as ?tab= does). */
export function JournalTabs({ parts }: { parts: React.ReactNode[] }) {
  const loc = useLocale() as keyof typeof T, [i, setI] = useState(0);
  useEffect(() => { const k = KEYS.indexOf(location.hash.slice(1) || new URLSearchParams(location.search).get("tab") || ""); if (k > 0) setI(k); }, []);
  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2">{(T[loc] ?? T.en).map((n, k) => !parts[k] ? null : <button key={n} type="button" aria-pressed={k === i} onClick={() => { setI(k); history.replaceState(null, "", k ? `#${KEYS[k]}` : location.pathname); }} className={cn("min-h-10 rounded-full px-4 py-2 text-sm", k === i ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "border border-black/10 dark:border-white/15")}>{n}</button>)}</div>
      {parts[i]}
    </>
  );
}
