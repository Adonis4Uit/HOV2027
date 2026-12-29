"use client";
import { Icon } from "@/components/icons/Icon";
import { NumInput } from "@/components/ui/NumInput";
import { useLocale } from "next-intl";
import { useMemo, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { Stars } from "@/components/salon/Avatar";
import { cn } from "@/lib/cn";
import type { Category, Member, Review, Thread } from "@/lib/community";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { WeekQuestions } from "@/lib/week-question";
import { useFeature } from "@/components/ui/SiteUi";
import { PersonStory } from "./PersonStory";
import { useToast } from "./Toaster";
import type { BookClub } from "@/lib/book-club";
import { BookClubEditor } from "./BookClubEditor";
import { ClientWords } from "./ClientWords";
import { WeekQuestionCard } from "./WeekQuestionCard";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, textareaClass } from "./ui";

type L3 = { pl: string; en: string; it: string };
type Report = { id: string; target_type: string; target_id: string; reason: string | null; status: string; created_at: string };
const T = {
  reports: { pl: "Zgłoszenia", en: "Reports", it: "Segnalazioni" },
  reviews: { pl: "Opinie", en: "Reviews", it: "Recensioni" },
  rooms: { pl: "Pokoje forum", en: "Forum rooms", it: "Stanze del forum" },
  members: { pl: "Członkowie", en: "Members", it: "Membri" },
  content: { pl: "Ostatnie wątki", en: "Latest threads", it: "Ultime discussioni" },
  open: { pl: "Otwórz", en: "Open", it: "Apri" },
  done: { pl: "Załatwione", en: "Done", it: "Risolta" },
  dismiss: { pl: "Odrzuć", en: "Dismiss", it: "Ignora" },
  hideTarget: { pl: "Ukryj treść", en: "Hide the content", it: "Nascondi il contenuto" },
  none: { pl: "Nic tutaj.", en: "Nothing here.", it: "Niente qui." },
  approve: { pl: "Zatwierdź", en: "Approve", it: "Approva" },
  reject: { pl: "Odrzuć", en: "Reject", it: "Rifiuta" },
  feature: { pl: "Na stronie głównej", en: "On the home page", it: "In home" },
  reply: { pl: "Odpowiedź House of Venus", en: "House of Venus's reply", it: "Risposta di House of Venus" },
  save: { pl: "Zapisz", en: "Save", it: "Salva" },
  del: { pl: "Usuń", en: "Delete", it: "Elimina" },
  samples: { pl: "Przykładowe opinie (widoczne tylko dla zespołu)", en: "Sample reviews (visible to the team only)", it: "Recensioni di esempio (visibili solo al team)" },
  delSamples: { pl: "Usuń wszystkie przykłady", en: "Delete all samples", it: "Elimina tutti gli esempi" },
  pending: { pl: "Do sprawdzenia", en: "To check", it: "Da controllare" },
  approved: { pl: "Opublikowane", en: "Published", it: "Pubblicate" },
  rejected: { pl: "Odrzucone", en: "Rejected", it: "Rifiutate" },
  newRoom: { pl: "Nowy pokój", en: "New room", it: "Nuova stanza" },
  visible: { pl: "Widoczny", en: "Visible", it: "Visibile" },
  locked: { pl: "Tylko do czytania", en: "Read-only", it: "Sola lettura" },
  ban: { pl: "Zablokuj w Salonie", en: "Ban from the Salon", it: "Blocca nel Salotto" },
  unban: { pl: "Odblokuj", en: "Lift the ban", it: "Sblocca" },
  page: { pl: "Strona", en: "Page", it: "Pagina" },
  sure: { pl: "Na pewno?", en: "Are you sure?", it: "Sicuro?" },
  saved: { pl: "Zapisano", en: "Saved", it: "Salvato" },
  overview: { pl: "Przegląd", en: "Overview", it: "Panoramica" },
  sMembers: { pl: "Członkowie", en: "Members", it: "Membri" },
  sNew7: { pl: "Nowi (7 dni)", en: "New (7 days)", it: "Nuovi (7 giorni)" },
  sThreads: { pl: "Wątki", en: "Threads", it: "Discussioni" },
  sActive: { pl: "Aktywne (7 dni)", en: "Active (7 days)", it: "Attive (7 giorni)" },
  sReplies: { pl: "Odpowiedzi", en: "Replies", it: "Risposte" },
  sBanned: { pl: "Zablokowani", en: "Banned", it: "Bloccati" },
  sHidden: { pl: "Ukryte wątki", en: "Hidden threads", it: "Discussioni nascoste" },
  sReports: { pl: "Otwarte zgłoszenia", en: "Open reports", it: "Segnalazioni aperte" },
  find: { pl: "Szukaj…", en: "Search…", it: "Cerca…" },
  fAll: { pl: "Wszyscy", en: "Everyone", it: "Tutti" },
  fBanned: { pl: "Zablokowani", en: "Banned", it: "Bloccati" },
  fPrivate: { pl: "Profil ukryty", en: "Hidden profile", it: "Profilo nascosto" },
  fNoSign: { pl: "Bez znaku Wenus", en: "No Venus sign", it: "Senza segno di Venere" },
  hideProfile: { pl: "Ukryj profil", en: "Hide the profile", it: "Nascondi il profilo" },
  showProfile: { pl: "Pokaż profil", en: "Show the profile", it: "Mostra il profilo" },
  joined: { pl: "od", en: "since", it: "dal" },
  allRooms: { pl: "Wszystkie pokoje", en: "All rooms", it: "Tutte le stanze" },
  fAny: { pl: "Wszystkie", en: "All", it: "Tutte" },
  fPinned: { pl: "Przypięte", en: "Pinned", it: "In evidenza" },
  fLocked: { pl: "Zamknięte", en: "Closed", it: "Chiuse" },
  fHiddenT: { pl: "Ukryte", en: "Hidden", it: "Nascoste" },
  fQuiet: { pl: "Bez odpowiedzi", en: "No replies", it: "Senza risposte" },
  move: { pl: "Przenieś do pokoju", en: "Move to a room", it: "Sposta in una stanza" },
  pin: { pl: "Przypnij", en: "Pin", it: "In evidenza" },
  lock: { pl: "Zamknij", en: "Close", it: "Chiudi" },
  hide: { pl: "Ukryj", en: "Hide", it: "Nascondi" },
  unhide: { pl: "Pokaż", en: "Show", it: "Mostra" },
  shown: { pl: "Widoczne", en: "Shown", it: "Visibili" },
  topRooms: { pl: "Najżywsze pokoje", en: "Busiest rooms", it: "Stanze più vive" },
  question: { pl: "Pytanie tygodnia", en: "Question of the week", it: "Domanda della settimana" },
  topAuthors: { pl: "Najaktywniejsi autorzy", en: "Most active authors", it: "Autori più attivi" },
} satisfies Record<string, L3>;
type K = keyof typeof T;
const TABLE: Record<string, string> = { thread: "forum_threads", post: "forum_posts", wall: "wall_posts", review: "reviews", profile: "community_profiles", answer: "week_answers" };

export function CommunityManager({ reports, reviews, rooms, members, threads, questions, weeks, books, ai = true, first }: { books: BookClub; ai?: boolean; /** ?tab= of the address. */ first?: string; reports: Report[]; reviews: Review[]; rooms: Category[]; members: Member[]; threads: Thread[]; questions: WeekQuestions; weeks: { week: string; dates: string }[] }) {
  const lang = (useLocale() as keyof L3) ?? "en";
  const t = (k: K) => T[k][lang] ?? T[k].en;
  const [tab, setTab] = useState<"overview" | "reports" | "reviews" | "rooms" | "members" | "content" | "question" | "books" | "words">(first === "books" || first === "words" || first === "question" || first === "reviews" || first === "reports" ? first : reports.some((r) => r.status === "open") ? "reports" : "overview");
  const story = useFeature("personStory"), useBooks = useFeature("bookClub"), useWords = useFeature("clientWords");
  const [mq, setMq] = useState("");
  const [mf, setMf] = useState<"all" | "banned" | "private" | "nosign">("all");
  const [tq, setTq] = useState("");
  const [tRoom, setTRoom] = useState("all");
  const [tf, setTf] = useState<"any" | "pinned" | "locked" | "hidden" | "quiet">("any");
  const [rf, setRf] = useState<"pending" | "approved" | "rejected">("pending");
  const sb = supabaseBrowser();
  const router = useRouter();
  const toast = useToast();
  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await p;
    toast(error ? error.message : t("saved"), error ? "error" : undefined);
    router.refresh();
  };
  const [week] = useState(() => Date.now() - 7 * 864e5);
  const roomName = (id: string) => { const r = rooms.find((x) => x.id === id); return r ? (r.name[lang] ?? r.name.en ?? r.slug) : "—"; };
  const memberName = (id: string) => members.find((m) => m.id === id)?.display_name ?? "—";
  const shownMembers = useMemo(() => {
    const q = mq.trim().toLowerCase();
    return members.filter((m) => (mf === "all" || (mf === "banned" ? m.banned : mf === "private" ? !m.visible : !m.venus_sign)) && (!q || m.display_name.toLowerCase().includes(q) || m.handle.toLowerCase().includes(q)));
  }, [members, mq, mf]);
  const shownThreads = useMemo(() => {
    const q = tq.trim().toLowerCase();
    return threads.filter((th) => (tRoom === "all" || th.category_id === tRoom) && (tf === "any" || (tf === "pinned" ? th.pinned : tf === "locked" ? th.locked : tf === "hidden" ? th.hidden : th.reply_count === 0)) && (!q || th.title.toLowerCase().includes(q) || th.body.toLowerCase().includes(q)));
  }, [threads, tq, tRoom, tf]);
  const stats: [K, number][] = [
    ["sMembers", members.length],
    ["sNew7", members.filter((m) => new Date(m.created_at).getTime() > week).length],
    ["sThreads", threads.length],
    ["sActive", threads.filter((th) => new Date(th.last_post_at).getTime() > week).length],
    ["sReplies", threads.reduce((n, th) => n + th.reply_count, 0)],
    ["sReports", reports.filter((r) => r.status === "open").length],
    ["sBanned", members.filter((m) => m.banned).length],
    ["sHidden", threads.filter((th) => th.hidden).length],
  ];
  const top = <T,>(items: T[], key: (x: T) => string, weight: (x: T) => number) => {
    const m = new Map<string, number>();
    for (const x of items) m.set(key(x), (m.get(key(x)) ?? 0) + weight(x));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  };
  const tabs: [typeof tab, string, number][] = [
    ["overview", t("overview"), 0],
    ["reports", t("reports"), reports.filter((r) => r.status === "open").length],
    ["reviews", t("reviews"), reviews.filter((r) => r.status === "pending").length],
    ["rooms", t("rooms"), rooms.length],
    ["members", t("members"), members.length],
    ["content", t("content"), threads.length],
    ["question", t("question"), 0],
    ...(useBooks ? [["books", { pl: "Klub książki", en: "Book club", it: "Club del libro" }[lang] ?? "Book club", 0] as [typeof tab, string, number]] : []),
    ...(useWords ? [["words", { pl: "Słowa klientek", en: "Words of the clients", it: "Parole delle clienti" }[lang] ?? "Words", 0] as [typeof tab, string, number]] : []),
  ];
  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map(([k, label, n]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={cn("rounded-full px-4 py-2 text-sm", tab === k ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "border border-black/10 dark:border-white/15")}>
            {label} {n > 0 && <span className="ml-1 font-mono text-[11px] opacity-70">{n}</span>}
          </button>
        ))}
      </div>

      {tab === "books" && <BookClubEditor set={books} ai={ai} />}
      {tab === "words" && <ClientWords ai={ai} />}
      {tab === "question" && <WeekQuestionCard set={questions} weeks={weeks} />}

      {tab === "reports" && (
        <Card>
          {!reports.length && <p className="py-8 text-center text-sm opacity-60">{t("none")}</p>}
          <ul className="divide-y divide-black/5 dark:divide-white/10">
            {reports.map((r) => (
              <li key={r.id} className={cn("flex flex-wrap items-center gap-3 py-3 text-sm", r.status !== "open" && "opacity-50")}>
                <span className="rounded bg-black/5 px-2 py-0.5 font-mono text-[11px] dark:bg-white/10">{r.target_type}</span>
                <span className="flex-1">{r.reason || "—"} <span className="font-mono text-[10px] opacity-50">{new Date(r.created_at).toLocaleString()}</span></span>
                {r.target_type === "thread" && <a href={`/salon/t/${r.target_id}`} target="_blank" className={cn(btnGhost, "h-8 text-xs")}>{t("open")} ↗</a>}
                {TABLE[r.target_type] && r.target_type !== "profile" && <button type="button" className={cn(btnGhost, "h-8 text-xs")} onClick={() => run(sb.from(TABLE[r.target_type]!).update(r.target_type === "review" ? { status: "rejected" } : { hidden: true }).eq("id", r.target_id))}>{t("hideTarget")}</button>}
                {r.status === "open" && <button type="button" className={cn(btnPrimary, "h-8 text-xs")} onClick={() => run(sb.from("reports").update({ status: "done" }).eq("id", r.id))}>{t("done")}</button>}
                {r.status === "open" && <button type="button" className={cn(btnGhost, "h-8 text-xs")} onClick={() => run(sb.from("reports").update({ status: "dismissed" }).eq("id", r.id))}>{t("dismiss")}</button>}
                {story && <PersonStory target={{ type: r.target_type, id: r.target_id }} />}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {tab === "reviews" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["pending", "approved", "rejected"] as const).map((s) => (
              <button key={s} type="button" onClick={() => setRf(s)} className={cn("rounded-full px-3 py-1 text-xs", rf === s ? "bg-[#B08D57] text-black" : "border border-black/10 dark:border-white/15")}>{t(s)} {reviews.filter((r) => r.status === s).length}</button>
            ))}
            {reviews.some((r) => r.is_sample) && <button type="button" className={cn(btnDanger, "ml-auto h-8 text-xs")} onClick={() => confirm(t("sure")) && run(sb.from("reviews").delete().eq("is_sample", true))}>{t("delSamples")}</button>}
          </div>
          {reviews.some((r) => r.is_sample) && <p className="text-xs opacity-60">{t("samples")}</p>}
          <div className="grid gap-4 md:grid-cols-2">
            {reviews.filter((r) => r.status === rf).map((r) => <ReviewCard key={r.id} r={r} t={t} run={run} />)}
          </div>
        </div>
      )}

      {tab === "rooms" && <Rooms rooms={rooms} t={t} run={run} />}

      {tab === "overview" && (
        <div className="space-y-4">
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map(([k, n]) => (
              <li key={k} className="rounded-xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
                <p className="font-display text-4xl leading-none">{n}</p>
                <p className="mt-2 text-[10px] tracking-[0.14em] text-black/50 uppercase dark:text-white/50">{t(k)}</p>
              </li>
            ))}
          </ul>
          <div className="grid gap-4 md:grid-cols-2">
            {([["topRooms", top(threads, (th) => th.category_id, (th) => 1 + th.reply_count).map(([id, n]) => [roomName(id), n] as const)], ["topAuthors", top(threads, (th) => th.author_id, () => 1).map(([id, n]) => [memberName(id), n] as const)]] as const).map(([k, rows]) => (
              <Card key={k} title={t(k)}>
                {rows.length === 0 ? <p className="text-sm opacity-60">{t("none")}</p> : (
                  <ul className="space-y-2.5">
                    {rows.map(([name, n]) => (
                      <li key={name} className="text-sm">
                        <span className="flex justify-between gap-3"><span className="truncate">{name}</span><span className="font-mono text-xs opacity-60">{n}</span></span>
                        <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/10"><span className="block h-full rounded-full bg-[#B08D57]" style={{ width: `${Math.round((n / (rows[0]?.[1] || 1)) * 100)}%` }} /></span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === "members" && (
        <Card>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <input value={mq} onChange={(e) => setMq(e.target.value)} placeholder={t("find")} className={cn(inputClass, "min-w-[10rem] flex-1")} />
            <select value={mf} onChange={(e) => setMf(e.target.value as typeof mf)} className={cn(inputClass, "w-auto")}>
              <option value="all">{t("fAll")}</option><option value="banned">{t("fBanned")}</option><option value="private">{t("fPrivate")}</option><option value="nosign">{t("fNoSign")}</option>
            </select>
            <span className="text-xs opacity-60">{t("shown")}: {shownMembers.length}</span>
          </div>
          <ul className="divide-y divide-black/5 dark:divide-white/10">
            {shownMembers.map((m) => (
              <li key={m.id} className={cn("flex flex-wrap items-center gap-3 py-3 text-sm", m.banned && "opacity-60")}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate"><b>{m.display_name}</b> <span className="font-mono text-xs opacity-60">@{m.handle}</span>{!m.visible && <> · <Icon name="lock" className="inline-block h-3.5 w-3.5 align-[-2px]" /></>}</span>
                  <span className="block text-[11px] opacity-55">{m.venus_sign ? `♀ ${m.venus_sign} · ` : ""}{t("joined")} {new Date(m.created_at).toLocaleDateString(lang)} · {threads.filter((th) => th.author_id === m.id).length} {t("sThreads").toLowerCase()}</span>
                </span>
                <a href={`/u/${m.handle}`} target="_blank" className={cn(btnGhost, "h-8 text-xs")}>{t("page")} ↗</a>
                <button type="button" className={cn(btnGhost, "h-8 text-xs")} onClick={() => run(sb.from("community_profiles").update({ visible: !m.visible }).eq("id", m.id))}>{m.visible ? t("hideProfile") : t("showProfile")}</button>
                <button type="button" className={cn(m.banned ? btnGhost : btnDanger, "h-8 text-xs")} onClick={() => run(sb.from("community_profiles").update({ banned: !m.banned }).eq("id", m.id))}>{m.banned ? t("unban") : t("ban")}</button>
                {story && <PersonStory user={m.id} />}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {tab === "content" && (
        <Card>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <input value={tq} onChange={(e) => setTq(e.target.value)} placeholder={t("find")} className={cn(inputClass, "min-w-[10rem] flex-1")} />
            <select value={tRoom} onChange={(e) => setTRoom(e.target.value)} className={cn(inputClass, "w-auto")}>
              <option value="all">{t("allRooms")}</option>
              {rooms.map((r) => <option key={r.id} value={r.id}>{r.name[lang] ?? r.name.en ?? r.slug}</option>)}
            </select>
            <select value={tf} onChange={(e) => setTf(e.target.value as typeof tf)} className={cn(inputClass, "w-auto")}>
              <option value="any">{t("fAny")}</option><option value="pinned">{t("fPinned")}</option><option value="locked">{t("fLocked")}</option><option value="hidden">{t("fHiddenT")}</option><option value="quiet">{t("fQuiet")}</option>
            </select>
            <span className="text-xs opacity-60">{t("shown")}: {shownThreads.length}</span>
          </div>
          <ul className="divide-y divide-black/5 dark:divide-white/10">
            {shownThreads.map((th) => (
              <li key={th.id} className={cn("py-3 text-sm", th.hidden && "opacity-50")}>
                <div className="flex flex-wrap items-start gap-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{th.pinned && <Icon name="pin" className="mr-1 inline-block h-3.5 w-3.5 align-[-2px]" />}{th.locked && <Icon name="lock" className="mr-1 inline-block h-3.5 w-3.5 align-[-2px]" />}{th.title}</span>
                    <span className="block truncate text-[11px] opacity-55">{roomName(th.category_id)} · {memberName(th.author_id)} · {th.reply_count} · {new Date(th.last_post_at).toLocaleDateString(lang)}</span>
                  </span>
                  <a href={`/salon/t/${th.id}`} target="_blank" className={cn(btnGhost, "h-8 text-xs")}>{t("open")} ↗</a>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" aria-pressed={th.pinned} className={cn(btnGhost, "h-8 text-xs", th.pinned && "border-[#B08D57] bg-[#B08D57]/15")} onClick={() => run(sb.from("forum_threads").update({ pinned: !th.pinned }).eq("id", th.id))}><Icon name="pin" className="h-3.5 w-3.5" /> {t("pin")}</button>
                  <button type="button" aria-pressed={th.locked} className={cn(btnGhost, "h-8 text-xs", th.locked && "border-[#B08D57] bg-[#B08D57]/15")} onClick={() => run(sb.from("forum_threads").update({ locked: !th.locked }).eq("id", th.id))}><Icon name="lock" className="h-3.5 w-3.5" /> {t("lock")}</button>
                  <button type="button" className={cn(btnGhost, "h-8 text-xs")} onClick={() => run(sb.from("forum_threads").update({ hidden: !th.hidden }).eq("id", th.id))}>{th.hidden ? t("unhide") : t("hide")}</button>
                  <select aria-label={t("move")} value={th.category_id} onChange={(e) => run(sb.from("forum_threads").update({ category_id: e.target.value }).eq("id", th.id))} className={cn(inputClass, "h-8 w-auto py-0 text-xs")}>
                    {rooms.map((r) => <option key={r.id} value={r.id}>→ {r.name[lang] ?? r.name.en ?? r.slug}</option>)}
                  </select>
                  <button type="button" className={cn(btnDanger, "ml-auto h-8 text-xs")} onClick={() => confirm(t("sure")) && run(sb.from("forum_threads").delete().eq("id", th.id))}>{t("del")}</button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function ReviewCard({ r, t, run }: { r: Review; t: (k: K) => string; run: (p: PromiseLike<{ error: { message: string } | null }>) => void }) {
  const sb = supabaseBrowser();
  const [reply, setReply] = useState(r.reply ?? "");
  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <Stars n={r.rating} />
        <span className="text-xs opacity-60">{r.is_sample ? `${r.sample_name} ·` : ""} {r.verified ? "✓" : ""} {new Date(r.created_at).toLocaleDateString()}</span>
      </div>
      {r.title && <p className="mt-2 font-medium">{r.title}</p>}
      {r.body && <p className="mt-1 text-sm opacity-75">{r.body}</p>}
      {(r as { photo?: string | null }).photo && <a href={(r as { photo?: string }).photo} target="_blank" rel="noreferrer"><img src={(r as { photo?: string }).photo} alt="" className="mt-2 h-28 w-20 rounded-lg object-cover" /></a>}
      <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={2} placeholder={t("reply")} className={cn(textareaClass, "mt-3")} />
      <div className="mt-3 flex flex-wrap gap-2">
        {r.status !== "approved" && <button type="button" className={cn(btnPrimary, "h-8 text-xs")} onClick={() => run(sb.from("reviews").update({ status: "approved", reply: reply || null }).eq("id", r.id))}>{t("approve")}</button>}
        {r.status !== "rejected" && <button type="button" className={cn(btnGhost, "h-8 text-xs")} onClick={() => run(sb.from("reviews").update({ status: "rejected" }).eq("id", r.id))}>{t("reject")}</button>}
        {reply !== (r.reply ?? "") && <button type="button" className={cn(btnGhost, "h-8 text-xs")} onClick={() => run(sb.from("reviews").update({ reply: reply || null }).eq("id", r.id))}>{t("save")}</button>}
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={r.featured} onChange={(e) => run(sb.from("reviews").update({ featured: e.target.checked }).eq("id", r.id))} /> {t("feature")}</label>
        <button type="button" className={cn(btnDanger, "ml-auto h-8 text-xs")} onClick={() => confirm(t("sure")) && run(sb.from("reviews").delete().eq("id", r.id))}>{t("del")}</button>
      </div>
    </Card>
  );
}

function Rooms({ rooms, t, run }: { rooms: Category[]; t: (k: K) => string; run: (p: PromiseLike<{ error: { message: string } | null }>) => void }) {
  const sb = supabaseBrowser();
  const [list, setList] = useState(rooms);
  const upd = (i: number, patch: Partial<Category>) => setList(list.map((c, k) => (k === i ? { ...c, ...patch } : c)));
  return (
    <div className="space-y-4">
      {list.map((c, i) => (
        <Card key={c.id}>
          <div className="grid gap-3 md:grid-cols-3">
            {(["pl", "en", "it"] as const).map((l) => (
              <div key={l} className="space-y-2">
                <input value={c.name[l] ?? ""} onChange={(e) => upd(i, { name: { ...c.name, [l]: e.target.value } })} placeholder={`${l.toUpperCase()} · name`} className={inputClass} />
                <textarea value={c.description[l] ?? ""} onChange={(e) => upd(i, { description: { ...c.description, [l]: e.target.value } })} rows={2} placeholder={`${l.toUpperCase()} · description`} className={textareaClass} />
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <input value={c.slug} onChange={(e) => upd(i, { slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} className={cn(inputClass, "w-40 font-mono")} />
            <input value={c.icon ?? ""} onChange={(e) => upd(i, { icon: e.target.value })} placeholder="icon" className={cn(inputClass, "w-28")} />
            <input value={c.image ?? ""} onChange={(e) => upd(i, { image: e.target.value })} placeholder="image URL (Admin › Images › Library)" className={cn(inputClass, "min-w-[220px] flex-1")} />
            <NumInput type="number" value={c.sort} onChange={(e) => upd(i, { sort: Number(e.target.value) })} className={cn(inputClass, "w-20")} />
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={c.visible} onChange={(e) => upd(i, { visible: e.target.checked })} /> {t("visible")}</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={c.locked} onChange={(e) => upd(i, { locked: e.target.checked })} /> {t("locked")}</label>
            <button type="button" className={cn(btnPrimary, "ml-auto h-9")} onClick={() => run(c.id.startsWith("new-") ? sb.from("forum_categories").insert({ slug: c.slug, name: c.name, description: c.description, icon: c.icon, image: c.image || null, sort: c.sort, visible: c.visible, locked: c.locked }) : sb.from("forum_categories").update({ slug: c.slug, name: c.name, description: c.description, icon: c.icon, image: c.image || null, sort: c.sort, visible: c.visible, locked: c.locked }).eq("id", c.id))}>{t("save")}</button>
            {!c.id.startsWith("new-") && <button type="button" className={cn(btnDanger, "h-9")} onClick={() => confirm(t("sure")) && run(sb.from("forum_categories").delete().eq("id", c.id))}>{t("del")}</button>}
          </div>
        </Card>
      ))}
      <button type="button" className={btnGhost} onClick={() => setList([...list, { id: `new-${Date.now()}`, slug: "new-room", name: {}, description: {}, icon: "star", sort: list.length + 1, visible: true, locked: false }])}>+ {t("newRoom")}</button>
    </div>
  );
}
