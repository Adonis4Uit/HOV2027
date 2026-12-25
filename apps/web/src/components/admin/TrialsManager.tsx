"use client";
// Dashboard › Products › Two versions (C47, switch «pieceTrials»): another title or another first photo of a piece for half of the visitors, and which one is opened more.
import Image from "next/image";
import { useLocale } from "next-intl";
import { useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { endTrial } from "@/lib/actions/admin";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { type L3p, sayL3 } from "@/lib/l3";
import { setSetting } from "@/lib/save-setting";
import { type Count, decided, rate, sureness, type Trial, TRIALS_MAX } from "@/lib/trials";
import { L3Field } from "./L3Field";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Empty, inputClass } from "./ui";

export type TrialPiece = { id: string; slug: string; title: string; images: string[]; keys: string };
const T = {
  pl: { new: "Nowa próba", find: "Wybierz rzecz", kind: "Co porównać", kinds: { title: "Dwa tytuły", photo: "Dwa zdjęcia" }, title: "Drugi tytuł", photo: "Drugie zdjęcie (z tych, które ma rzecz)", few: "Ta rzecz ma tylko jedno zdjęcie: dodaj drugie na jej stronie.", start: "Zacznij", cancel: "Anuluj", none: "Jeszcze żadnej próby. Wybierz rzecz, na którą mało kto klika, i daj jej drugi tytuł albo drugie zdjęcie.", how: "Połowa osób, które zgodziły się na „Statystyki”, widzi wersję A, połowa wersję B. Liczymy, ile osób zobaczyło rzecz w sklepie i ile ją otworzyło. Wynik jest pewny po co najmniej 100 osobach na wersję.", seen: "zobaczyło", goal: "otworzyło", now: "teraz", wait: "Za wcześnie, by powiedzieć", equal: "Na razie nie widać różnicy", better: (v: string, n: number) => `Wersja ${v} działa lepiej (pewność ${n}%)`, keep: (v: string) => `Zostaw wersję ${v}`, sure: (v: string) => (v === "B" ? "Wersja B trafi na stronę rzeczy dla wszystkich. Dalej?" : "Zostaje wersja A, próba się kończy. Dalej?"), pause: "Zatrzymaj", go: "Wznów", del: "Usuń", delSure: "Usunąć tę próbę i jej wynik?", on: "Trwa", off: "Wstrzymana", done: "Zakończona", won: "wygrała", since: "od", saved: "Zapisano", err: "Nie udało się.", max: `Naraz najwyżej ${TRIALS_MAX} prób.`, busy: "Ta rzecz ma już próbę w toku.", gone: "Tej rzeczy już nie ma w sprzedaży" },
  en: { new: "New test", find: "Choose a piece", kind: "What to compare", kinds: { title: "Two titles", photo: "Two photos" }, title: "Second title", photo: "Second photo (among those of the piece)", few: "This piece has only one photo: add another on its page.", start: "Start", cancel: "Cancel", none: "No test yet. Choose a piece few people click on and give it a second title or a second photo.", how: "Half of the people who said yes to «Statistics» see version A, half version B. We count how many saw the piece in the shop and how many opened it. The result is safe after at least 100 people for each version.", seen: "saw it", goal: "opened it", now: "now", wait: "Too early to tell", equal: "No difference to be seen so far", better: (v: string, n: number) => `Version ${v} works better (${n}% sure)`, keep: (v: string) => `Keep version ${v}`, sure: (v: string) => (v === "B" ? "Version B goes on the page of the piece for everyone. Go on?" : "Version A stays and the test ends. Go on?"), pause: "Pause", go: "Go on", del: "Delete", delSure: "Delete this test and its result?", on: "Running", off: "Paused", done: "Finished", won: "won", since: "since", saved: "Saved", err: "It did not work.", max: `At most ${TRIALS_MAX} tests at once.`, busy: "This piece already has a test running.", gone: "This piece is no longer on sale" },
  it: { new: "Nuova prova", find: "Scegli un capo", kind: "Che cosa confrontare", kinds: { title: "Due titoli", photo: "Due foto" }, title: "Secondo titolo", photo: "Seconda foto (tra quelle del capo)", few: "Questo capo ha una foto sola: aggiungine un'altra nella sua pagina.", start: "Comincia", cancel: "Annulla", none: "Ancora nessuna prova. Scegli un capo su cui cliccano in pochi e dagli un secondo titolo o una seconda foto.", how: "Metà di chi ha detto sì a «Statistiche» vede la versione A, metà la B. Contiamo quante persone hanno visto il capo in negozio e quante l'hanno aperto. Il risultato è sicuro dopo almeno 100 persone per versione.", seen: "l'hanno visto", goal: "l'hanno aperto", now: "adesso", wait: "Troppo presto per dirlo", equal: "Per ora non si vede differenza", better: (v: string, n: number) => `La versione ${v} funziona meglio (sicurezza ${n}%)`, keep: (v: string) => `Tieni la versione ${v}`, sure: (v: string) => (v === "B" ? "La versione B va sulla pagina del capo per tutti. Vai avanti?" : "Resta la versione A e la prova finisce. Vai avanti?"), pause: "Ferma", go: "Riprendi", del: "Elimina", delSure: "Eliminare questa prova e il suo risultato?", on: "In corso", off: "Ferma", done: "Finita", won: "ha vinto", since: "dal", saved: "Salvato", err: "Non è andata a buon fine.", max: `Al massimo ${TRIALS_MAX} prove insieme.`, busy: "Questo capo ha già una prova in corso.", gone: "Questo capo non è più in vendita" },
} as const;

export function TrialsManager({ initial, counts, pieces }: { initial: Trial[]; counts: Record<string, { a: Count; b: Count }>; pieces: TrialPiece[] }) {
  const loc = useLocale(), t = T[adminLang(loc)], toast = useToast(), router = useRouter(), [list, setList] = useState(initial), [busy, setBusy] = useState(false);
  const [mk, setMk] = useState<{ q: string; slug: string; kind: Trial["kind"]; title: L3p; photo: string } | null>(null);
  const live = list.filter((x) => x.status !== "done").length, piece = pieces.find((p) => p.slug === mk?.slug);
  const save = async (next: Trial[]) => { setBusy(true); const r = await setSetting("trials", { list: next }); setBusy(false); toast(r.ok ? t.saved : t.err, r.ok ? "ok" : "error"); if (r.ok) { setList(next); router.refresh(); } return r.ok; };
  const end = async (x: Trial, won: "a" | "b") => { if (!confirm(t.sure(won.toUpperCase()))) return; setBusy(true); const r = await endTrial(x.id, won); setBusy(false); toast(r.ok ? t.saved : t.err, r.ok ? "ok" : "error"); if (r.ok) { setList((l) => l.map((y) => (y.id === x.id ? { ...y, status: "done", won } : y))); router.refresh(); } };
  const start = async () => {
    if (!mk || !piece) return;
    if (list.some((x) => x.slug === mk.slug && x.status !== "done")) return toast(t.busy, "error");
    const one: Trial = { id: Date.now().toString(36), slug: mk.slug, kind: mk.kind, title: mk.kind === "title" ? mk.title : {}, photo: mk.kind === "photo" ? mk.photo : "", status: "on", from: new Date().toISOString().slice(0, 10) };
    if (await save([one, ...list])) setMk(null);
  };
  const f = mk && finder(mk.q), found = !mk || piece ? [] : pieces.filter((p) => !f || f(p.keys)).slice(0, 8);
  return (
    <div className="space-y-5">
      <Card><div className="flex flex-wrap items-center gap-4"><p className="min-w-0 flex-1 basis-80 text-sm leading-relaxed text-black/65 dark:text-white/65">{t.how}</p>{!mk && <button type="button" disabled={live >= TRIALS_MAX} title={live >= TRIALS_MAX ? t.max : undefined} onClick={() => setMk({ q: "", slug: "", kind: "title", title: {}, photo: "" })} className={cn(btnPrimary, "h-11")}>{t.new}</button>}</div></Card>
      {mk && (
        <Card title={t.new}>
          {!piece ? (
            <>
              <input autoFocus type="search" value={mk.q} onChange={(e) => setMk({ ...mk, q: e.target.value })} placeholder={t.find} aria-label={t.find} className={cn(inputClass, "h-11")} />
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{found.map((p) => <li key={p.id}><button type="button" onClick={() => setMk({ ...mk, slug: p.slug, photo: p.images[1] ?? "" })} className="flex w-full items-center gap-3 rounded-lg border border-black/10 p-2 text-left text-sm transition hover:border-[#C6A15B] dark:border-white/15"><span className="relative h-14 w-11 shrink-0 overflow-hidden rounded bg-black/5">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="44px" className="object-cover" />}</span><span className="line-clamp-2 min-w-0">{p.title}</span></button></li>)}</ul>
            </>
          ) : (
            <div className="space-y-5">
              <p className="font-display text-2xl">{piece.title}</p>
              <div role="group" aria-label={t.kind} className="flex flex-wrap gap-2">{(["title", "photo"] as const).map((k) => <button key={k} type="button" aria-pressed={mk.kind === k} onClick={() => setMk({ ...mk, kind: k })} className={cn("min-h-11 rounded-full border px-5 text-sm", mk.kind === k ? "border-[#C6A15B] bg-[#C6A15B]/12" : "border-black/10 dark:border-white/15")}>{t.kinds[k]}</button>)}</div>
              {mk.kind === "title" ? <L3Field label={t.title} value={mk.title} onChange={(title) => setMk({ ...mk, title })} about="the name of a second-hand garment in a shop" max={120} />
                : piece.images.length < 2 ? <p className="text-sm">{t.few} <Link href={`/admin/products/${piece.id}`} className="underline underline-offset-4">{piece.title}</Link></p>
                : <div><p className="mb-2 text-sm">{t.photo}</p><ul className="flex flex-wrap gap-3">{piece.images.slice(1).map((src) => <li key={src}><button type="button" aria-pressed={mk.photo === src} onClick={() => setMk({ ...mk, photo: src })} className={cn("relative block h-32 w-24 overflow-hidden rounded-lg border-2", mk.photo === src ? "border-[#C6A15B]" : "border-transparent")}><Image src={src} alt="" fill sizes="96px" className="object-cover" /></button></li>)}</ul></div>}
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-2">{piece && <button type="button" disabled={busy || (mk.kind === "title" ? !Object.values(mk.title).some((x) => x?.trim()) : !mk.photo)} onClick={() => void start()} className={cn(btnPrimary, "h-11")}>{t.start}</button>}<button type="button" onClick={() => setMk(null)} className={cn(btnGhost, "h-11")}>{t.cancel}</button></div>
        </Card>
      )}
      {!list.length ? !mk && <Empty>{t.none}</Empty> : (
        <ul className="grid items-start gap-4 xl:grid-cols-2">
          {list.map((x) => {
            const p = pieces.find((y) => y.slug === x.slug), c = counts[x.id] ?? { a: { seen: 0, goal: 0 }, b: { seen: 0, goal: 0 } }, top = rate(c.b) > rate(c.a) ? "b" : "a", sure = decided(c.a, c.b), max = Math.max(rate(c.a), rate(c.b), 0.01);
            const word = x.status === "done" ? `${(x.won ?? "a").toUpperCase()} ${t.won}` : sure ? t.better(top.toUpperCase(), Math.floor(sureness(c.a, c.b) * 100)) : c.a.seen < 100 || c.b.seen < 100 ? t.wait : t.equal;
            return (
              <li key={x.id} className="rounded-xl border border-black/[0.06] bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><h3 className="min-w-0 font-display text-xl leading-tight">{p ? <Link href={`/admin/products/${p.id}`} className="hover:underline">{p.title}</Link> : t.gone}</h3><p className="text-[13px] text-black/55 dark:text-white/55">{t.kinds[x.kind]} · {t[x.status]} {x.from && `${t.since} ${new Date(`${x.from}T12:00:00`).toLocaleDateString(loc, { day: "numeric", month: "short" })}`}</p></div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {(["a", "b"] as const).map((v) => { const src = v === "a" ? p?.images[0] : x.photo; return (
                    <div key={v} className={cn("rounded-lg border p-3", (sure || x.status === "done") && (x.won ?? top) === v ? "border-[#C6A15B] bg-[#C6A15B]/8" : "border-black/10 dark:border-white/15")}>
                      <div className="flex items-start gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/6 text-sm dark:bg-white/12">{v.toUpperCase()}</span>{x.kind === "photo" ? <span className="relative h-24 w-[72px] overflow-hidden rounded bg-black/5">{src && <Image src={src} alt="" fill sizes="72px" className="object-cover" />}</span> : <p className="min-w-0 text-[15px] leading-snug break-words">{v === "a" ? p?.title : sayL3(x.title, loc)}</p>}</div>
                      <p className="mt-3 text-2xl tabular-nums">{(rate(c[v]) * 100).toLocaleString(loc, { maximumFractionDigits: 1 })}%</p>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-black/6 dark:bg-white/10"><span className="block h-full rounded-full bg-[#B08D57]" style={{ width: `${(rate(c[v]) / max) * 100}%` }} /></span>
                      <p className="mt-2 text-[13px] text-black/60 dark:text-white/60">{c[v].seen} {t.seen}, {c[v].goal} {t.goal}</p>
                    </div>
                  ); })}
                </div>
                <p className="mt-4 text-sm font-medium">{word}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {x.status !== "done" && p && (["a", "b"] as const).map((v) => <button key={v} type="button" disabled={busy} onClick={() => void end(x, v)} className={sure && top === v ? btnPrimary : btnGhost}>{t.keep(v.toUpperCase())}</button>)}
                  {x.status !== "done" && <button type="button" disabled={busy} onClick={() => void save(list.map((y) => (y.id === x.id ? { ...y, status: y.status === "on" ? "off" : "on" } : y)))} className={btnGhost}>{x.status === "on" ? t.pause : t.go}</button>}
                  <button type="button" disabled={busy} onClick={() => { if (confirm(t.delSure)) void save(list.filter((y) => y.id !== x.id)); }} className={cn(btnDanger, "ml-auto")}>{t.del}</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
