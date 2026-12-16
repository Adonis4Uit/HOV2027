"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { barHidden, readBack, setBarHidden, TEST_EVENT, type Back } from "@/lib/impersonate";

/** Is the administrator browsing as a test account in this browser? And is the test bar hidden? */
export function useTestSession() {
  const { user } = useAuth();
  const [b, setB] = useState<Back | null>(null);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const sync = () => { setB(readBack()); setHidden(barHidden()); };
    sync();
    window.addEventListener(TEST_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(TEST_EVENT, sync); window.removeEventListener("storage", sync); };
  }, [user?.id]);
  const active = !!b && !!user && user.email !== b.email;
  return { active, name: b?.as || user?.email || "", hidden, setHidden: setBarHidden };
}

export type TestL = "pl" | "en" | "it";
export const TT = {
  as: { pl: "Jesteś w koncie testowym", en: "You are in a test account", it: "Sei in un account di prova" },
  back: { pl: "Wróć do administratora", en: "Back to administrator", it: "Torna all'amministratore" },
  going: { pl: "Wracam…", en: "Going back…", it: "Torno…" },
  hide: { pl: "Ukryj pasek", en: "Hide the bar", it: "Nascondi la barra" },
  show: { pl: "Pokaż pasek testu", en: "Show the test bar", it: "Mostra la barra di prova" },
  hideWhy: {
    pl: "Ukryj pasek, aby strona wyglądała dokładnie jak dla prawdziwej klientki.",
    en: "Hide the bar so the site looks exactly as it does for a real customer.",
    it: "Nascondi la barra perché il sito si veda esattamente come per una cliente vera.",
  },
  hiddenNote: {
    pl: "Pasek ukryty: sesja wygląda jak prawdziwa. Aby wrócić do administratora: menu konta (u góry) albo strona Konto.",
    en: "Bar hidden: the session looks real. To go back to the administrator: the account menu (top) or the Account page.",
    it: "Barra nascosta: la sessione sembra vera. Per tornare all'amministratore: il menu dell'account (in alto) o la pagina Account.",
  },
  hiddenNoteApp: {
    pl: "Pasek ukryty: sesja wygląda jak prawdziwa. Aby wrócić do administratora: Ja (profil) albo Więcej.",
    en: "Bar hidden: the session looks real. To go back to the administrator: Me (profile) or More.",
    it: "Barra nascosta: la sessione sembra vera. Per tornare all'amministratore: Io (profilo) o Altro.",
  },
  card: {
    pl: "Przeglądasz jako konto testowe. Twoje konto administratora czeka w tej przeglądarce: jedno kliknięcie i wracasz.",
    en: "You are browsing as a test account. Your administrator account is waiting in this browser: one click and you are back.",
    it: "Stai navigando come account di prova. Il tuo account amministratore ti aspetta in questo browser: un clic e torni.",
  },
};
export const testL = (loc: string): TestL => (["pl", "en", "it"].includes(loc) ? loc : "en") as TestL;
