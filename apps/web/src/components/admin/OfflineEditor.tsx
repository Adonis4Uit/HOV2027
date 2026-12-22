"use client";
import { useLocale } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { APP_OFFLINE_DEFAULT, type AppOffline } from "@/lib/app-offline";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const L = {
  it: {
    title: "L'app senza internet", lead: "Il telefono tiene una copia dell'app (pagine, programma e immagini). Con la rete si vede sempre il sito vero; senza rete si apre la copia, con il cielo ricalcolato sul telefono.",
    who: "Chi riceve la copia da solo", whos: { installed: ["App installata", "APK, app del computer e app aggiunta alla schermata Home"], always: ["Tutti quelli che aprono l'app", "Anche dal browser"], never: ["Nessuno", "Solo con il pulsante in Altro › L'app senza internet"] },
    hours: "Ogni quante ore controlla se il sito è cambiato", wifi: "Da sola solo con il Wi-Fi", inside: "Che cosa contiene", decks: "Le carte di tutti i mazzi", fabrics: "I tessuti in 3D delle dodici Veneri", fitting: "Il camerino con i manichini (pesante)", base: "Sempre dentro: cielo del giorno, Veneri, oracolo, matrice, numeri, rituali, diario, corso, ruota.",
    never: "Ha bisogno di internet in ogni caso: report e letture dell'IA, pagamenti, accesso, scanner dei capi, bacheche e gemella di Venere.", files: "Programma", pages: "Pagine per lingua", pics: "Immagini elencate", off: "Spenta in Funzioni extra › App offline: riaccendila lì.", save: "Salva", reset: "Torna al predefinito", saved: "Salvato", def: "predefinito",
  },
  en: {
    title: "The app without internet", lead: "The phone keeps a copy of the app (pages, program and pictures). With a network people always see the live site; without it the copy opens, with the sky calculated on the phone.",
    who: "Who gets the copy by itself", whos: { installed: ["Installed app", "APK, computer app and app added to the Home Screen"], always: ["Everyone who opens the app", "In the browser too"], never: ["Nobody", "Only with the button in More › The app without internet"] },
    hours: "How many hours between checks for changes on the site", wifi: "By itself only on Wi-Fi", inside: "What it holds", decks: "The cards of every deck", fabrics: "The 3D fabrics of the twelve Venus signs", fitting: "The fitting room with the mannequins (heavy)", base: "Always inside: today's sky, Venus signs, oracle, matrix, numbers, rituals, diary, course, wheel.",
    never: "These need the internet in any case: AI reports and readings, payments, sign-in, the wardrobe scanner, boards and the Venus twin.", files: "Program", pages: "Pages per language", pics: "Listed pictures", off: "Switched off in Extra features › App offline: switch it on there.", save: "Save", reset: "Back to the default", saved: "Saved", def: "default",
  },
  pl: {
    title: "Aplikacja bez internetu", lead: "Telefon przechowuje kopię aplikacji (strony, program i obrazy). Z siecią zawsze widać prawdziwą stronę; bez sieci otwiera się kopia, a niebo jest liczone w telefonie.",
    who: "Kto dostaje kopię automatycznie", whos: { installed: ["Zainstalowana aplikacja", "APK, aplikacja na komputer i dodana do ekranu głównego"], always: ["Każdy, kto otworzy aplikację", "Także w przeglądarce"], never: ["Nikt", "Tylko przyciskiem w Więcej › Aplikacja bez internetu"] },
    hours: "Co ile godzin sprawdza, czy strona się zmieniła", wifi: "Automatycznie tylko przez Wi-Fi", inside: "Co zawiera", decks: "Karty wszystkich talii", fabrics: "Tkaniny 3D dwunastu znaków Wenus", fitting: "Przymierzalnia z manekinami (ciężka)", base: "Zawsze w środku: niebo dnia, znaki Wenus, wyrocznia, matryca, liczby, rytuały, dziennik, kurs, koło.",
    never: "Zawsze wymagają internetu: raporty i odczyty AI, płatności, logowanie, skaner ubrań, tablice i bliźniaczka Wenus.", files: "Program", pages: "Strony w jednym języku", pics: "Obrazy na liście", off: "Wyłączone w Funkcje dodatkowe › Aplikacja offline: włącz tam.", save: "Zapisz", reset: "Przywróć domyślne", saved: "Zapisano", def: "domyślne",
  },
} as const;

/** Admin › HOV APP › «Without internet». */
export function OfflineEditor({ initial, on }: { initial: AppOffline; on: boolean }) {
  const loc = useLocale();
  const t = L[(loc in L ? loc : "en") as keyof typeof L];
  const [v, setV] = useState(initial);
  const [info, setInfo] = useState<{ files: number; docs: number; pics: number } | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  useEffect(() => { fetch(`/api/hovapp/pack?l=${loc}`).then((r) => r.json()).then((d) => d.files && setInfo({ files: d.files.length, docs: d.docs.length, pics: d.pics.length })).catch(() => undefined); }, [loc]);
  const save = (x: AppOffline) => start(async () => { const r = await setSetting("app_offline", x); toast(r.ok ? t.saved : r.error, r.ok ? "ok" : "error"); if (r.ok) router.refresh(); });
  const tick = (k: "wifi" | "decks" | "fabrics" | "fitting") => (
    <label key={k} className="flex items-center gap-3 border-b border-black/5 py-3 text-sm last:border-0 dark:border-white/10">
      <input type="checkbox" checked={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.checked })} className="h-4 w-4 shrink-0 accent-[#B08D57]" /><span className="min-w-0">{t[k]}</span>
    </label>
  );
  return (
    <Card title={t.title} action={<button type="button" disabled={pending} className={btnGhost} onClick={() => { setV(APP_OFFLINE_DEFAULT); save(APP_OFFLINE_DEFAULT); }}>{t.reset}</button>}>
      <p className="max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      {!on && <p className="mt-3 text-sm text-[#B0302C]">{t.off}</p>}
      {info && (
        <div className="mt-5 grid grid-cols-3 gap-2">
          {([[t.files, info.files], [t.pages, info.docs], [t.pics, info.pics]] as const).map(([k, n]) => <div key={k} className="rounded-xl border border-black/10 p-3 dark:border-white/10"><p className="text-xl font-semibold tabular-nums">{n}</p><p className="mt-0.5 text-[11px] leading-snug text-black/55 dark:text-white/55">{k}</p></div>)}
        </div>
      )}
      <p className="mt-6 mb-2 text-sm font-medium">{t.who}</p>
      <div className="grid gap-2 md:grid-cols-3">
        {(["installed", "always", "never"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setV({ ...v, auto: k })} className={cn("min-w-0 rounded-xl border p-3 text-left transition", v.auto === k ? "border-[#C6A15B] bg-[#C6A15B]/10 ring-1 ring-[#C6A15B]" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
            <span className="block text-sm font-medium">{t.whos[k][0]}{k === APP_OFFLINE_DEFAULT.auto && <span className="ml-1.5 text-[10px] tracking-wide text-black/45 uppercase dark:text-white/45">· {t.def}</span>}</span>
            <span className="mt-1 block text-xs leading-snug text-black/55 dark:text-white/55">{t.whos[k][1]}</span>
          </button>
        ))}
      </div>
      <label className="mt-6 grid gap-2 text-sm md:grid-cols-[minmax(0,1fr)_10rem] md:items-center">
        <span>{t.hours}</span>
        <select value={v.hours} onChange={(e) => setV({ ...v, hours: Number(e.target.value) })} className={inputClass}>{[...new Set([1, 3, 6, 12, 24, 72, 168, v.hours])].sort((a, b) => a - b).map((h) => <option key={h} value={h}>{h}</option>)}</select>
      </label>
      <div className="mt-2">{tick("wifi")}</div>
      <p className="mt-6 text-sm font-medium">{t.inside}</p>
      <p className="mt-1 text-xs leading-relaxed text-black/55 dark:text-white/55">{t.base}</p>
      <div className="mt-1">{tick("decks")}{tick("fabrics")}{tick("fitting")}</div>
      <p className="mt-3 text-xs leading-relaxed text-black/55 dark:text-white/55">{t.never}</p>
      <div className="mt-5 flex justify-end"><button type="button" disabled={pending} className={btnPrimary} onClick={() => save(v)}>{t.save}</button></div>
    </Card>
  );
}
