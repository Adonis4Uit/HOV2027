"use client";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { favName, FAVS_MAX, type AdminFav } from "@/lib/admin-favs";
import { useToast } from "./Toaster";

type Loc = "pl" | "en" | "it";
const T = {
  pl: { title: "Ulubione", add: "Dodaj tę stronę do ulubionych", del: "Usuń tę stronę z ulubionych", full: "Masz już pięć ulubionych: usuń jedną w menu.", added: "Dodano na górę menu", gone: "Usunięto z ulubionych", edit: "Zmień", done: "Gotowe", up: "Wyżej", off: "Usuń" },
  en: { title: "Favourites", add: "Add this page to the favourites", del: "Remove this page from the favourites", full: "You already have five favourites: remove one in the menu.", added: "Added on top of the menu", gone: "Removed from the favourites", edit: "Change", done: "Done", up: "Higher", off: "Remove" },
  it: { title: "Preferiti", add: "Aggiungi questa pagina ai preferiti", del: "Togli questa pagina dai preferiti", full: "Hai già cinque preferiti: togline uno nel menu.", added: "Aggiunta in cima al menu", gone: "Tolta dai preferiti", edit: "Modifica", done: "Fatto", up: "Più in alto", off: "Togli" },
};
type Props = { favs: AdminFav[]; save: (v: AdminFav[]) => void; lang: Loc };
/** The address with only what says which inner page it is (?tab, ?t, ?v, ?view). */
const useHere = () => {
  const path = usePathname(), [q, setQ] = useState("");
  useEffect(() => {
    const read = () => { const p = new URLSearchParams(location.search), keep = ["tab", "t", "v", "view"].flatMap((k) => (p.get(k) ? [`${k}=${p.get(k)}`] : [])); setQ(keep.length ? `?${keep.join("&")}` : ""); };
    read();
    // Inner tabs change the address without a navigation: looked at when something is pressed.
    const later = () => setTimeout(read, 250);
    addEventListener("click", later); addEventListener("popstate", read);
    return () => { removeEventListener("click", later); removeEventListener("popstate", read); };
  }, [path]);
  return path + q;
};
/** The star next to the name of the page: puts it on top of the menu, or takes it away. */
export function FavStar({ favs, save, lang, className }: Props & { className?: string }) {
  const here = useHere(), toast = useToast(), t = T[lang], on = favs.some((f) => f.h === here);
  if (here === "/admin") return null;
  const press = () => {
    if (on) { save(favs.filter((f) => f.h !== here)); toast(t.gone, "ok"); return; }
    if (favs.length >= FAVS_MAX) { toast(t.full, "error"); return; }
    save([...favs, { h: here, n: document.querySelector("main h1")?.textContent?.trim() ?? "" }]);
    toast(t.added, "ok");
  };
  return <button type="button" aria-pressed={on} aria-label={on ? t.del : t.add} title={on ? t.del : t.add} onClick={press} className={cn("inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition hover:bg-black/5 dark:hover:bg-white/10", on ? "text-[#B08D57]" : "text-black/35 hover:text-black/70 dark:text-white/40 dark:hover:text-white/80", className)}><Icon name="star" className={cn("h-5 w-5", on && "fill-current")} /></button>;
}
/** The favourites at the top of the side menu. */
export function FavList({ favs, save, lang, nav, accent }: Props & { nav: Record<string, string>; accent: string }) {
  const here = useHere(), t = T[lang], [edit, setEdit] = useState(false);
  if (!favs.length) return null;
  return (
    <div className="mb-2 border-b border-white/10 pb-3">
      <div className="flex min-h-9 items-center justify-between px-3 text-[13px]" style={{ color: accent }}><span>{t.title}</span><button type="button" onClick={() => setEdit(!edit)} className="rounded px-1 py-1 text-white/55 hover:text-white">{edit ? t.done : t.edit}</button></div>
      {favs.map((f, i) => {
        const on = here === f.h;
        return (
          <div key={f.h} className="flex items-center">
            <Link href={f.h} aria-current={on ? "true" : undefined} className={cn("flex min-h-10 min-w-0 flex-1 items-center gap-3 rounded-md px-3 py-2 text-[13px] leading-snug transition-colors", on ? "bg-white/10 text-white" : "text-white/75 hover:bg-white/5 hover:text-white")}><span className="shrink-0" style={{ color: accent }}><Icon name="star" className="h-4 w-4 fill-current" /></span><span className="line-clamp-2">{favName(f, lang, nav)}</span></Link>
            {edit && <>{i > 0 && <button type="button" aria-label={`${t.up}: ${favName(f, lang, nav)}`} title={t.up} onClick={() => save(favs.map((x, k) => (k === i - 1 ? f : k === i ? favs[i - 1]! : x)))} className="h-10 w-8 shrink-0 text-white/60 hover:text-white">↑</button>}<button type="button" aria-label={`${t.off}: ${favName(f, lang, nav)}`} title={t.off} onClick={() => save(favs.filter((x) => x.h !== f.h))} className="h-10 w-8 shrink-0 text-white/60 hover:text-white">×</button></>}
          </div>
        );
      })}
    </div>
  );
}
