import { desksOf, roleOf } from "@/lib/team";
import type { Sign } from "@hov/astro/zodiac";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { normalizeReplies } from "@/lib/reply-templates";
import { LearnReply } from "@/components/admin/LearnReply";
import { StaffEditor } from "@/components/admin/StaffEditor";
import { ReplyBox } from "@/components/admin/ReplyBox";
import { Reminders } from "@/components/admin/Reminders";
import { MORE_TEXT } from "@/lib/admin-more-text";
import { ClientLine, type LineRow } from "@/components/admin/ClientLine";
import { CustomerNotes } from "@/components/admin/CustomerNotes";
import { NoAccess } from "@/components/admin/NoAccess";
import { UserFlags } from "@/components/admin/UserFlags";
import { Card, PageHead } from "@/components/admin/ui";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";
import type { DeskId } from "@/lib/desks";
import { STAFF_COLS, type StaffCard } from "@/lib/staff";

const L = {
  pl: { back: "Użytkownicy", profile: "Profil", astro: "Profil astralny", orders: "Zamówienia", readings: "Odczyty", charts: "Zapisane daty", referral: "Polecenia", spent: "Wydane", avg: "Średnie zamówienie", joined: "Dołączyła", lang: "Język", phone: "Telefon", newsletter: "Newsletter", address: "Adres", none: "Brak", code: "Kod polecający", friends: "Polecone osoby", referredBy: "Polecona przez", notes: "Notatki zespołu", save: "Zapisz", placeholder: "Rozmiary, preferencje, rozmowy, przymiarki… (widoczne tylko dla zespołu)", tags: "Tagi", mail: "Napisz e-mail", wishlist: "Ulubione", discount: "rabat", acc: "Konto", paused: "Wstrzymane", active: "Aktywne", pause: "Wstrzymaj", restore: "Przywróć", reason: "Powód (tylko dla zespołu)", nlSwitch: "Zapisana do newslettera", saved: "Zapisano", help: "Wstrzymane konto nie może zamawiać rzeczy ani czytań i widzi komunikat po zalogowaniu." },
  en: { back: "Users", profile: "Profile", astro: "Astral profile", orders: "Orders", readings: "Readings", charts: "Saved dates", referral: "Referrals", spent: "Spent", avg: "Average order", joined: "Joined", lang: "Language", phone: "Phone", newsletter: "Newsletter", address: "Address", none: "None", code: "Referral code", friends: "People referred", referredBy: "Referred by", notes: "Team notes", save: "Save", placeholder: "Sizes, preferences, conversations, fittings… (team only)", tags: "Tags", mail: "Write an e-mail", wishlist: "Wishlist", discount: "discount", acc: "Account", paused: "Paused", active: "Active", pause: "Pause", restore: "Restore", reason: "Reason (team only)", nlSwitch: "Subscribed to the newsletter", saved: "Saved", help: "A paused account can't order pieces or readings and sees a notice when signed in." },
  it: { back: "Utenti", profile: "Profilo", astro: "Profilo astrale", orders: "Ordini", readings: "Letture", charts: "Date salvate", referral: "Inviti", spent: "Speso", avg: "Ordine medio", joined: "Iscritta", lang: "Lingua", phone: "Telefono", newsletter: "Newsletter", address: "Indirizzo", none: "Nessuno", code: "Codice invito", friends: "Persone invitate", referredBy: "Invitata da", notes: "Note del team", save: "Salva", placeholder: "Taglie, preferenze, conversazioni, prove… (solo per il team)", tags: "Tag", mail: "Scrivi un'email", wishlist: "Preferiti", discount: "sconto", acc: "Account", paused: "Sospeso", active: "Attivo", pause: "Sospendi", restore: "Riattiva", reason: "Motivo (solo per il team)", nlSwitch: "Iscritta alla newsletter", saved: "Salvato", help: "Un account sospeso non può ordinare capi né letture e vede un avviso quando accede." },
};

export const dynamic = "force-dynamic";

/** One customer: profile, sky, orders, readings, saved dates, referrals and private team notes. */
export default async function AdminUser({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed, user, role } = await getAdmin();
  if (!allowed("users")) return <NoAccess text={d.common.noAccess} />;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const t = L[(locale in L ? locale : "en") as keyof typeof L];
  const ts = await getTranslations("Signs");
  const [{ data: p }, { data: orders }, { data: readings }, { data: charts }, { data: note }, { data: codes }, { data: friends }, { count: wish }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase.from("orders").select("id, number, status, total, currency, discount, discount_code, created_at").eq("user_id", id).order("created_at", { ascending: false }),
    supabase.from("readings").select("id, number, kind, status, price, currency, created_at").eq("user_id", id).order("created_at", { ascending: false }),
    supabase.from("saved_charts").select("id, label, relation, birth_date, venus_sign, sun_sign").eq("user_id", id).order("created_at", { ascending: false }),
    supabase.from("customer_notes").select("notes, tags").eq("user_id", id).maybeSingle(),
    supabase.from("discount_codes").select("code, uses, source, value").or(`owner_id.eq.${id},only_user.eq.${id}`),
    supabase.from("profiles").select("id, full_name, email").eq("referred_by", id),
    supabase.from("wishlist").select("product_id", { count: "exact", head: true }).eq("user_id", id),
  ]);
  if (!p) notFound();
  const team = role === "admin" ? ((await supabase.from("staff_cards" as never).select(STAFF_COLS).eq("user_id", id).maybeSingle()).data as StaffCard | null) : null, desks = ((p as { desks?: DeskId[] | null }).desks ?? []) as DeskId[], works = p.role !== "customer" || desks.length > 0 || !!team;
  const { data: rt } = await supabase.from("site_settings").select("value").eq("key", "reply_templates").maybeSingle();
  const { data: referrer } = p.referred_by ? await supabase.from("profiles").select("id, full_name, email").eq("id", p.referred_by).maybeSingle() : { data: null };
  const paid = (orders ?? []).filter((o) => !["cancelled", "refunded", "pending"].includes(o.status));
  const spent = paid.reduce((s, o) => s + Number(o.total) * (o.currency === "EUR" ? 4.3 : 1), 0);
  const pln = new Intl.NumberFormat(locale, { style: "currency", currency: "PLN", maximumFractionDigits: 0 });
  const date = (s: string) => new Date(s).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  const sign = (s: string | null) => (s ? <span className="inline-flex items-center gap-1.5"><Icon name={ZODIAC_ICONS[s as Sign]} className="h-4 w-4 text-[#B08D57]" />{ts(s as Sign)}</span> : <span className="text-black/40">—</span>);
  const ft = (await getSettings()).features, learn = !!p.email && ft.replyMemory !== false;
  // F7: everything she did on one line, read by the database only for administrators.
  const story = role === "admin" && ft.clientLine !== false ? ((await supabase.rpc("client_line" as never, { p_user: id } as never)).data as LineRow[] | null) : null;
  const signs = ([["venus", p.venus_sign], ["sun", p.sun_sign], ["moon", p.moon_sign], ["asc", p.ascendant_sign]] as const).flatMap(([k, s]) => (s ? [[k, `${s}|${ts(s as Sign)}`] as ["venus" | "sun" | "moon" | "asc", string]] : []));
  const MS: Record<string, string> = ({ pl: { bust: "biust", waist: "talia", hips: "biodra", shoulders: "ramiona", length: "długość", height: "wzrost", inseam: "noga", foot: "stopa" }, it: { bust: "seno", waist: "vita", hips: "fianchi", shoulders: "spalle", length: "lunghezza", height: "altezza", inseam: "gamba", foot: "piede" } } as Record<string, Record<string, string>>)[locale] ?? { bust: "bust", waist: "waist", hips: "hips", shoulders: "shoulders", length: "length", height: "height", inseam: "inside leg", foot: "foot" };
  const body = Object.entries(((p as { measures?: unknown }).measures ?? {}) as Record<string, unknown>).flatMap(([k, v]) => (MS[k] && Number(v) > 0 ? [[MS[k]!, `${Number(v)} cm`] as [string, string]] : []));
  const addr = (p.address ?? {}) as Record<string, string>;

  return (
    <>
      <Link href="/admin/users" className="mb-5 inline-flex h-11 items-center gap-2 rounded-full border border-black/10 px-4 text-sm text-black/70 hover:bg-black/[0.04] hover:text-black dark:border-white/15 dark:text-white/70 dark:hover:bg-white/5"><span aria-hidden className="text-base">←</span> {t.back}</Link>
      <PageHead
        title={p.full_name || p.email || "—"}
        lead={`${p.email ?? ""} · ${roleOf(p).split("+").map((r) => d.roles[r as keyof typeof d.roles] ?? r).join(", ")}`}
        action={p.email ? <a href={`mailto:${p.email}`} className="inline-flex h-10 items-center gap-2 rounded-md border border-black/10 px-4 text-sm hover:bg-black/[0.04] dark:border-white/15"><Icon name="mail" className="h-4 w-4" /> {t.mail}</a> : undefined}
      />

      {story && <ClientLine rows={story} now={Date.now()} c={{ id, name: p.full_name ?? "", email: p.email ?? "", since: p.created_at, lang: p.locale ?? "pl", signs, birth: p.birth_date ?? null, tags: note?.tags ?? [], note: note?.notes ?? "", measures: body, spent, newsletter: !!p.newsletter, test: /@houseofvenus\.test$|\+test/i.test(p.email ?? "") }} />}
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          [t.orders, String(orders?.length ?? 0)],
          [t.spent, pln.format(spent)],
          [t.avg, paid.length ? pln.format(spent / paid.length) : "—"],
          [t.readings, String(readings?.length ?? 0)],
          [t.wishlist, String(wish ?? 0)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <p className="text-[10px] tracking-[0.14em] text-black/45 uppercase dark:text-white/45">{k}</p>
            <p className="mt-2 font-display text-2xl leading-none whitespace-nowrap sm:text-3xl">{v}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-4">
          {!story && <Card title={t.orders}>
            {orders?.length ? (
              <ul className="divide-y divide-black/5 dark:divide-white/10">
                {orders.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-[#8A6A33]">
                      <span className="font-mono">HOV-{o.number}</span>
                      <span className="text-xs text-black/50 dark:text-white/50">{date(o.created_at)}</span>
                      <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] dark:bg-white/10">{d.status[o.status as keyof typeof d.status] ?? o.status}</span>
                      {o.discount_code && <span className="font-mono text-[11px] text-[#6E2340]">{o.discount_code}</span>}
                      <span className="ml-auto font-mono">{Number(o.total)} {o.currency}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-black/45">{t.none}</p>}
          </Card>}
          {!story && <Card title={t.readings}>
            {readings?.length ? (
              <ul className="divide-y divide-black/5 text-sm dark:divide-white/10">
                {readings.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="font-mono">R{r.number}</span><span>{r.kind}</span>
                    <span className="text-xs text-black/50">{date(r.created_at)}</span>
                    <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] dark:bg-white/10">{r.status}</span>
                    <span className="ml-auto font-mono">{Number(r.price)} {r.currency}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-black/45">{t.none}</p>}
          </Card>}
          {role === "admin" && <Card title={({ pl: "W zespole", it: "Nel team" } as Record<string, string>)[locale] ?? "In the team"}><details open={works} className="group"><summary className="flex min-h-11 cursor-pointer items-center text-[15.5px] underline underline-offset-4 group-open:mb-5">{({ pl: "Panele, tytuły i wizytówka na stronie", it: "Pannelli, titoli e scheda sul sito" } as Record<string, string>)[locale] ?? "Panels, titles and card on the site"}</summary><StaffEditor id={id} admin={p.role === "admin"} sup={!!(p as { super?: boolean | null }).super} desks={p.role === "admin" ? desks : desksOf(p)} card={team} name={p.full_name ?? ""} /></details></Card>}
          <Card title={t.charts}>
            {charts?.length ? (
              <ul className="grid gap-2 sm:grid-cols-2">
                {charts.map((c) => (
                  <li key={c.id} className="rounded-lg border border-black/[0.06] p-3 text-sm dark:border-white/10">
                    <p className="font-medium">{c.label} <span className="text-xs text-black/45">· {c.relation}</span></p>
                    <p className="mt-1 flex flex-wrap gap-3 text-xs"><span className="font-mono">{c.birth_date}</span> {sign(c.venus_sign)} {sign(c.sun_sign)}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-black/45">{t.none}</p>}
          </Card>
        </div>

        <div className="space-y-4">
          <UserFlags id={id} disabled={id === user?.id} initial={{ blocked: !!p.blocked, reason: p.blocked_reason ?? "", newsletter: !!p.newsletter }} labels={{ title: t.acc, paused: t.paused, active: t.active, pause: t.pause, restore: t.restore, reason: t.reason, newsletter: t.nlSwitch, saved: t.saved, help: t.help }} />
          <CustomerNotes userId={id} initial={{ notes: note?.notes ?? "", tags: note?.tags ?? [] }} labels={{ title: t.notes, save: t.save, saved: d.common.saved, error: d.common.error, placeholder: t.placeholder, tags: t.tags }} />
          <Reminders customer={id} t={(MORE_TEXT[locale] ?? MORE_TEXT.en!).rem} />
          <Card title={t.astro}>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-black/50">{({ pl: "Wenus", en: "Venus", it: "Venere" } as Record<string, string>)[locale]}</dt><dd>{sign(p.venus_sign)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-black/50">{({ pl: "Słońce", en: "Sun", it: "Sole" } as Record<string, string>)[locale]}</dt><dd>{sign(p.sun_sign)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-black/50">{({ pl: "Księżyc", en: "Moon", it: "Luna" } as Record<string, string>)[locale]}</dt><dd>{sign(p.moon_sign)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-black/50">{({ pl: "Ascendent", en: "Ascendant", it: "Ascendente" } as Record<string, string>)[locale]}</dt><dd>{sign(p.ascendant_sign)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-black/50">{({ pl: "Urodziny", en: "Born", it: "Nascita" } as Record<string, string>)[locale]}</dt><dd className="font-mono text-xs">{p.birth_date ?? "—"} {p.birth_time ? String(p.birth_time).slice(0, 5) : ""} {p.birth_city_name ?? ""}</dd></div>
            </dl>
          </Card>
          {learn && <Card title={({ pl: "Napisz w trzech słowach", it: "Scrivi con tre parole" } as Record<string, string>)[locale] ?? "Write with three words"}><LearnReply source={`client-${id.slice(0, 8)}`} email={p.email ?? ""} name={(p.full_name ?? "").trim().split(" ")[0] ?? ""} lang={p.locale ?? "pl"} /></Card>}
          {p.email && <ReplyBox initial={normalizeReplies(rt?.value)} email={p.email} lang={p.locale ?? "pl"} canEdit={role === "admin"} vars={{ name: (p.full_name ?? "").trim().split(" ")[0] ?? "" }} />}
          <Card title={t.profile}>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-black/50">{t.joined}</dt><dd>{date(p.created_at)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-black/50">{t.lang}</dt><dd className="uppercase">{p.locale ?? "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-black/50">{t.phone}</dt><dd>{p.phone || "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-black/50">{t.newsletter}</dt><dd>{p.newsletter ? "✓" : "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-black/50">{t.address}</dt><dd className="text-right text-xs">{[addr.line1, addr.postcode, addr.city, addr.country].filter(Boolean).join(", ") || "—"}</dd></div>
            </dl>
          </Card>
          <Card title={t.referral}>
            <dl className="space-y-2 text-sm">
              {(codes ?? []).map((c) => (
                <div key={c.code} className="flex justify-between gap-3"><dt className="text-black/50">{c.source === "referral" ? t.code : c.source}</dt><dd className="font-mono">{c.code} · {c.uses}×</dd></div>
              ))}
              <div className="flex justify-between gap-3"><dt className="text-black/50">{t.friends}</dt><dd>{friends?.length ?? 0}</dd></div>
              {(friends ?? []).map((f) => <p key={f.id} className="pl-3 text-xs"><Link href={`/admin/users/${f.id}`} className="hover:underline">{f.full_name || f.email}</Link></p>)}
              {referrer && <div className="flex justify-between gap-3"><dt className="text-black/50">{t.referredBy}</dt><dd><Link href={`/admin/users/${referrer.id}`} className="hover:underline">{referrer.full_name || referrer.email}</Link></dd></div>}
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
