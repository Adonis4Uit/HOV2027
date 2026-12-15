"use client";
import { useLocale } from "next-intl";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { Stars } from "@/components/salon/Avatar";
import { cn } from "@/lib/cn";
import type { Category, Member, Review, Thread } from "@/lib/community";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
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
  reply: { pl: "Odpowiedź domu", en: "The house's reply", it: "Risposta della maison" },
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
} satisfies Record<string, L3>;
type K = keyof typeof T;
const TABLE: Record<string, string> = { thread: "forum_threads", post: "forum_posts", wall: "wall_posts", review: "reviews", profile: "community_profiles" };

export function CommunityManager({ reports, reviews, rooms, members, threads }: { reports: Report[]; reviews: Review[]; rooms: Category[]; members: Member[]; threads: Thread[] }) {
  const lang = (useLocale() as keyof L3) ?? "en";
  const t = (k: K) => T[k][lang] ?? T[k].en;
  const [tab, setTab] = useState<"reports" | "reviews" | "rooms" | "members" | "content">(reports.some((r) => r.status === "open") ? "reports" : "reviews");
  const [rf, setRf] = useState<"pending" | "approved" | "rejected">("pending");
  const sb = supabaseBrowser();
  const router = useRouter();
  const toast = useToast();
  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await p;
    toast(error ? error.message : t("saved"), error ? "error" : undefined);
    router.refresh();
  };
  const tabs: [typeof tab, string, number][] = [
    ["reports", t("reports"), reports.filter((r) => r.status === "open").length],
    ["reviews", t("reviews"), reviews.filter((r) => r.status === "pending").length],
    ["rooms", t("rooms"), rooms.length],
    ["members", t("members"), members.length],
    ["content", t("content"), threads.length],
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

      {tab === "members" && (
        <Card>
          <ul className="divide-y divide-black/5 dark:divide-white/10">
            {members.map((m) => (
              <li key={m.id} className={cn("flex flex-wrap items-center gap-3 py-3 text-sm", m.banned && "opacity-60")}>
                <span className="flex-1"><b>{m.display_name}</b> <span className="font-mono text-xs opacity-60">@{m.handle}</span>{!m.visible && " · 🔒"}</span>
                <a href={`/u/${m.handle}`} target="_blank" className={cn(btnGhost, "h-8 text-xs")}>{t("page")} ↗</a>
                <button type="button" className={cn(m.banned ? btnGhost : btnDanger, "h-8 text-xs")} onClick={() => run(sb.from("community_profiles").update({ banned: !m.banned }).eq("id", m.id))}>{m.banned ? t("unban") : t("ban")}</button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {tab === "content" && (
        <Card>
          <ul className="divide-y divide-black/5 dark:divide-white/10">
            {threads.map((th) => (
              <li key={th.id} className={cn("flex flex-wrap items-center gap-2 py-3 text-sm", th.hidden && "opacity-50")}>
                <span className="min-w-0 flex-1 truncate">{th.pinned && "📌 "}{th.locked && "🔒 "}{th.title} <span className="font-mono text-[10px] opacity-50">· {th.reply_count}</span></span>
                <a href={`/salon/t/${th.id}`} target="_blank" className={cn(btnGhost, "h-8 text-xs")}>{t("open")} ↗</a>
                <button type="button" className={cn(btnGhost, "h-8 text-xs")} onClick={() => run(sb.from("forum_threads").update({ pinned: !th.pinned }).eq("id", th.id))}>📌</button>
                <button type="button" className={cn(btnGhost, "h-8 text-xs")} onClick={() => run(sb.from("forum_threads").update({ locked: !th.locked }).eq("id", th.id))}>🔒</button>
                <button type="button" className={cn(btnGhost, "h-8 text-xs")} onClick={() => run(sb.from("forum_threads").update({ hidden: !th.hidden }).eq("id", th.id))}>{th.hidden ? "👁" : "⦸"}</button>
                <button type="button" className={cn(btnDanger, "h-8 text-xs")} onClick={() => confirm(t("sure")) && run(sb.from("forum_threads").delete().eq("id", th.id))}>{t("del")}</button>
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
        <span className="text-xs opacity-60">{r.is_sample ? `🧪 ${r.sample_name}` : ""} {r.verified ? "✓" : ""} {new Date(r.created_at).toLocaleDateString()}</span>
      </div>
      {r.title && <p className="mt-2 font-medium">{r.title}</p>}
      {r.body && <p className="mt-1 text-sm opacity-75">{r.body}</p>}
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
            <input type="number" value={c.sort} onChange={(e) => upd(i, { sort: Number(e.target.value) })} className={cn(inputClass, "w-20")} />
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
