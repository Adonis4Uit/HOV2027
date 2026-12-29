"use client";
import { ARCANA, pickLang } from "@/lib/tarot";
import { NumInput } from "@/components/ui/NumInput";
import { useLocale } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { createGift, deleteDiscount, saveDiscount, type DiscountInput, type GiftInput } from "@/lib/actions/admin";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { CsvButton } from "./CsvButton";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

export type DiscountRow = DiscountInput & { gift?: { from?: string; to?: string } | null; id: string; uses: number; source: string; owner_name: string | null; only_name: string | null; saved: number; created_at: string };
type Referral = { enabled: boolean; friend_percent: number; owner_percent: number };

const L = {
  pl: { gift: "Bony", card: "Kartka", giftTitle: "Bon podarunkowy", giftLead: "Jednorazowy kod o stałej kwocie z własną kartką w motywie znaku. Do czasu Stripe kupująca płaci tak, jak się umówicie (np. przelewem), a potem tworzysz bon tutaj.", gFrom: "Od kogo", gTo: "Dla kogo", gSign: "Znak Wenus osoby obdarowanej", gMsg: "Wiadomość", gAmount: "Kwota PLN", gEnds: "Ważny do (puste = bez terminu)", gCreate: "Utwórz bon i otwórz kartkę", gNone: "— bez znaku —", gCard: "Karta tarota na bilecie (zamiast znaku)", gNoCard: "— bez karty: motyw znaku —", lead: "Kody rabatowe, kody poleceń klientek i nagrody. Rabat liczony jest w bazie przy zamówieniu.", new: "Nowy kod", code: "Kod", kind: "Rodzaj", percent: "Procent", fixed: "Kwota PLN", shipping: "Darmowa wysyłka", value: "Wartość", min: "Minimalny koszyk (PLN)", starts: "Od", ends: "Do", maxUses: "Limit użyć (puste = bez limitu)", perUser: "Na osobę", first: "Tylko pierwsze zamówienie", active: "Aktywny", note: "Notatka", save: "Zapisz", del: "Usuń", uses: "użyć", saved: "rabatu", all: "Wszystkie", manual: "Ręczne", referral: "Polecenia", reward: "Nagrody", search: "Szukaj kodu lub osoby…", ref: "Program poleceń", refLead: "Każda zalogowana osoba ma swój kod w koncie. Znajoma dostaje rabat na pierwsze zamówienie, polecająca kod-nagrodę, gdy zamówienie zostanie opłacone.", refOn: "Program aktywny", friend: "Rabat dla znajomej %", owner: "Nagroda dla polecającej %", owner_of: "kod osoby", for_: "dla", random: "Losowy", errors: { code: "Kod: 3–32 znaki A–Z, 0–9, -", value: "Podaj wartość (procent 1–100).", exists: "Taki kod już istnieje." }, expired: "wygasł", inactive: "nieaktywny", edit: "Edytuj", cancel: "Anuluj" },
  en: { gift: "Vouchers", card: "Card", giftTitle: "Gift voucher", giftLead: "A single-use code of a fixed amount, with its own card in the theme of a sign. Until Stripe, the buyer pays as you agree (by bank transfer, say), then you create the voucher here.", gFrom: "From", gTo: "To", gSign: "Venus sign of the person receiving it", gMsg: "Message", gAmount: "Amount PLN", gEnds: "Valid until (empty = no end)", gCreate: "Create the voucher and open the card", gNone: "— no sign —", gCard: "Tarot card on the ticket (instead of the sign)", gNoCard: "— no card: theme of the sign —", lead: "Discount codes, customers' referral codes and rewards. The discount is computed in the database at checkout.", new: "New code", code: "Code", kind: "Type", percent: "Percent", fixed: "Amount PLN", shipping: "Free shipping", value: "Value", min: "Minimum bag (PLN)", starts: "From", ends: "Until", maxUses: "Use limit (empty = unlimited)", perUser: "Per person", first: "First order only", active: "Active", note: "Note", save: "Save", del: "Delete", uses: "uses", saved: "discounted", all: "All", manual: "Manual", referral: "Referrals", reward: "Rewards", search: "Search code or person…", ref: "Referral programme", refLead: "Every signed-in person has a code in their account. The friend gets a discount on the first order, the referrer a reward code once that order is paid.", refOn: "Programme on", friend: "Friend's discount %", owner: "Referrer's reward %", owner_of: "code of", for_: "for", random: "Random", errors: { code: "Code: 3–32 characters A–Z, 0–9, -", value: "Enter a value (percent 1–100).", exists: "This code already exists." }, expired: "expired", inactive: "inactive", edit: "Edit", cancel: "Cancel" },
  it: { gift: "Buoni", card: "Cartolina", giftTitle: "Buono regalo", giftLead: "Un codice monouso di importo fisso, con la sua cartolina nel tema di un segno. Finché non c'è Stripe, chi compra paga come vi accordate (con bonifico, per esempio), poi crei il buono qui.", gFrom: "Da chi", gTo: "Per chi", gSign: "Segno di Venere di chi lo riceve", gMsg: "Messaggio", gAmount: "Importo PLN", gEnds: "Valido fino al (vuoto = senza scadenza)", gCreate: "Crea il buono e apri la cartolina", gNone: "— nessun segno —", gCard: "Carta dei tarocchi sul biglietto (al posto del segno)", gNoCard: "— nessuna carta: tema del segno —", lead: "Codici sconto, codici invito delle clienti e premi. Lo sconto è calcolato nel database al momento dell'ordine.", new: "Nuovo codice", code: "Codice", kind: "Tipo", percent: "Percentuale", fixed: "Importo PLN", shipping: "Spedizione gratuita", value: "Valore", min: "Carrello minimo (PLN)", starts: "Dal", ends: "Al", maxUses: "Limite utilizzi (vuoto = illimitato)", perUser: "Per persona", first: "Solo primo ordine", active: "Attivo", note: "Nota", save: "Salva", del: "Elimina", uses: "utilizzi", saved: "scontati", all: "Tutti", manual: "Manuali", referral: "Inviti", reward: "Premi", search: "Cerca codice o persona…", ref: "Programma inviti", refLead: "Ogni persona registrata ha il suo codice nell'account. L'amica ha lo sconto sul primo ordine, chi invita riceve un codice premio quando quell'ordine è pagato.", refOn: "Programma attivo", friend: "Sconto per l'amica %", owner: "Premio per chi invita %", owner_of: "codice di", for_: "per", random: "Casuale", errors: { code: "Codice: 3–32 caratteri A–Z, 0–9, -", value: "Inserisci un valore (percentuale 1–100).", exists: "Questo codice esiste già." }, expired: "scaduto", inactive: "spento", edit: "Modifica", cancel: "Annulla" },
};

const blank: DiscountInput = { code: "", kind: "percent", value: 10, min_subtotal: 0, starts_at: null, ends_at: null, max_uses: null, per_user: 1, first_order_only: false, active: true, note: "" };
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

export function DiscountsManager({ rows, referral, savedLabel, errorLabel, canSettings }: { rows: DiscountRow[]; referral: Referral; savedLabel: string; errorLabel: string; canSettings: boolean }) {
  const loc = useLocale();
  const t = L[(loc in L ? loc : "en") as keyof typeof L];
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [filter, setFilter] = useState<"all" | "manual" | "referral" | "reward" | "gift">("all");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<DiscountInput | null>(null);
  const [ref, setRef] = useState(referral);
  const list = useMemo(
    () => rows.filter((r) => (filter === "all" || r.source === filter) && (!q || `${r.code} ${r.owner_name ?? ""} ${r.only_name ?? ""} ${r.note}`.toLowerCase().includes(q.toLowerCase()))),
    [rows, filter, q],
  );
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        toast(savedLabel);
        after?.();
        router.refresh();
      } else toast(t.errors[r.error as keyof typeof t.errors] ?? `${errorLabel} (${r.error})`, "error");
    });
  const now = Date.now();

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "manual", "referral", "reward", "gift"] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={cn("rounded-full px-3.5 py-1.5 text-sm transition", filter === f ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60")}>
              {t[f]} <span className="ml-1 font-mono text-[10px] opacity-60">{f === "all" ? rows.length : rows.filter((r) => r.source === f).length}</span>
            </button>
          ))}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className={cn(inputClass, "ml-auto w-full sm:w-64")} />
          <CsvButton label="CSV" filename="discount-codes.csv" rows={list.map((r) => ({ code: r.code, type: r.kind, value: String(r.value), uses: String(r.uses), source: r.source, owner: r.owner_name ?? "", active: r.active ? "yes" : "no" }))} />
        </div>
        <div className="overflow-hidden rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]">
          <ul className="divide-y divide-black/5 dark:divide-white/10">
            {list.map((r) => {
              const expired = !!r.ends_at && Date.parse(r.ends_at) < now;
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", r.active && !expired ? "bg-[#B08D57]/15 text-[#8A6A33] dark:text-[#C6A15B]" : "bg-black/5 text-black/30 dark:bg-white/5")}>
                    <Icon name={r.source === "referral" ? "users" : r.source === "reward" ? "star" : r.source === "gift" ? "heart" : "gift"} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-mono text-sm font-semibold tracking-wider">
                      {r.code}
                      <span className="rounded bg-[#6E2340] px-1.5 py-0.5 text-[10px] font-normal text-white">{r.kind === "percent" ? `−${r.value}%` : r.kind === "fixed" ? `−${r.value} zł` : t.shipping}</span>
                      {!r.active && <span className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-normal uppercase dark:bg-white/10">{t.inactive}</span>}
                      {expired && <span className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-normal uppercase dark:bg-white/10">{t.expired}</span>}
                    </p>
                    <p className="mt-1 text-[14px] leading-snug text-black/60 dark:text-white/60">
                      {r.owner_name && <>{t.owner_of} {r.owner_name} · </>}
                      {r.only_name && <>{t.for_} {r.only_name} · </>}
                      {r.uses}{r.max_uses ? `/${r.max_uses}` : ""} {t.uses} · {r.saved} zł {t.saved}
                      {r.ends_at && ` · ${t.ends} ${new Date(r.ends_at).toLocaleDateString()}`}
                      {r.note && (r.source === "manual" || r.source === "gift") && ` · ${r.note}`}
                      {r.source === "gift" && r.gift && ` · ${r.gift.from ?? ""} → ${r.gift.to ?? ""}`}
                    </p>
                  </div>
                  {r.source === "gift" && <a href={`/${loc}/gift/${r.code}`} target="_blank" rel="noreferrer" className={btnGhost}><Icon name="external" className="h-4 w-4" /> <span className="hidden sm:inline">{t.card}</span></a>}
                  <button type="button" onClick={() => setEdit({ ...r })} className={btnGhost}><Icon name="edit" className="h-4 w-4" /> <span className="hidden sm:inline">{t.edit}</span></button>
                </li>
              );
            })}
            {!list.length && <li className="p-10 text-center text-sm text-black/45">—</li>}
          </ul>
        </div>
      </div>

      <div className="space-y-4 xl:sticky xl:top-[calc(var(--admin-top,0px)+1.5rem)] xl:self-start">
        <Card title={edit?.id ? `${t.edit} · ${edit.code}` : t.new}>
          <CodeForm key={edit?.id ?? "new"} initial={edit ?? blank} t={t} pending={pending}
            onSave={(v) => run(() => saveDiscount(v), () => setEdit(null))}
            onDelete={edit?.id ? () => confirm(`${t.del} ${edit.code}?`) && run(() => deleteDiscount(edit.id!), () => setEdit(null)) : undefined}
            onCancel={edit ? () => setEdit(null) : undefined} />
        </Card>
        <GiftForm t={t} loc={loc} pending={pending} onCreate={(v) => start(async () => {
          const r = await createGift(v);
          if (r.ok && r.code) { toast(`${savedLabel} · ${r.code}`); window.open(`/${loc}/gift/${r.code}`, "_blank"); router.refresh(); }
          else { const e = "error" in r ? String(r.error) : ""; toast(t.errors[e as keyof typeof t.errors] ?? `${errorLabel} (${e})`, "error"); }
        })} />
        {canSettings && (
          <Card title={t.ref}>
            <p className="mb-4 text-xs leading-relaxed text-black/50 dark:text-white/50">{t.refLead}</p>
            <label className="mb-4 flex items-center justify-between gap-3 text-sm">
              {t.refOn}
              <input type="checkbox" checked={ref.enabled} onChange={(e) => setRef({ ...ref, enabled: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t.friend}><NumInput type="number" min={1} max={50} value={ref.friend_percent} onChange={(e) => setRef({ ...ref, friend_percent: Number(e.target.value) })} className={inputClass} /></Field>
              <Field label={t.owner}><NumInput type="number" min={1} max={50} value={ref.owner_percent} onChange={(e) => setRef({ ...ref, owner_percent: Number(e.target.value) })} className={inputClass} /></Field>
            </div>
            <button type="button" disabled={pending} onClick={() => run(() => setSetting("referral", { enabled: ref.enabled, friend_percent: Math.min(50, Math.max(1, ref.friend_percent)), owner_percent: Math.min(50, Math.max(1, ref.owner_percent)) }))} className={cn(btnPrimary, "mt-4")}>
              <Icon name="check" className="h-4 w-4" /> {t.save}
            </button>
          </Card>
        )}
      </div>
    </div>
  );
}

function CodeForm({ initial, t, pending, onSave, onDelete, onCancel }: { initial: DiscountInput; t: (typeof L)["en"]; pending: boolean; onSave: (v: DiscountInput) => void; onDelete?: () => void; onCancel?: () => void }) {
  const [v, setV] = useState<DiscountInput>(initial);
  const set = <K extends keyof DiscountInput>(k: K, x: DiscountInput[K]) => setV((s) => ({ ...s, [k]: x }));
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onSave(v); }}>
      <Field label={t.code}>
        <div className="flex gap-2">
          <input required value={v.code} onChange={(e) => set("code", e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))} className={cn(inputClass, "font-mono tracking-wider")} placeholder="VENUS-20" />
          <button type="button" onClick={() => set("code", `VENUS-${Math.random().toString(36).slice(2, 7).toUpperCase()}`)} className={btnGhost}>{t.random}</button>
        </div>
      </Field>
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-black/5 p-1 text-xs dark:bg-white/10">
        {(["percent", "fixed", "shipping"] as const).map((k) => (
          <button key={k} type="button" onClick={() => set("kind", k)} className={cn("rounded-md py-2 transition", v.kind === k ? "bg-white shadow-sm dark:bg-[#2A272E]" : "text-black/55 dark:text-white/55")}>{t[k]}</button>
        ))}
      </div>
      {v.kind !== "shipping" && (
        <Field label={`${t.value} ${v.kind === "percent" ? "%" : "zł"}`}><NumInput type="number" min={0} max={v.kind === "percent" ? 100 : undefined} value={v.value} onChange={(e) => set("value", Number(e.target.value))} className={cn(inputClass, "font-mono")} /></Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.min}><NumInput type="number" min={0} value={v.min_subtotal} onChange={(e) => set("min_subtotal", Number(e.target.value))} className={inputClass} /></Field>
        <Field label={t.perUser}><NumInput type="number" min={1} value={v.per_user} onChange={(e) => set("per_user", Number(e.target.value))} className={inputClass} /></Field>
        <Field label={t.starts}><input type="datetime-local" value={toLocal(v.starts_at)} onChange={(e) => set("starts_at", e.target.value ? new Date(e.target.value).toISOString() : null)} className={inputClass} /></Field>
        <Field label={t.ends}><input type="datetime-local" value={toLocal(v.ends_at)} onChange={(e) => set("ends_at", e.target.value ? new Date(e.target.value).toISOString() : null)} className={inputClass} /></Field>
      </div>
      <Field label={t.maxUses}><NumInput type="number" min={1} value={v.max_uses ?? ""} onChange={(e) => set("max_uses", e.target.value ? Number(e.target.value) : null)} className={inputClass} /></Field>
      <Field label={t.note}><input value={v.note ?? ""} onChange={(e) => set("note", e.target.value)} className={inputClass} /></Field>
      <label className="flex items-center justify-between gap-3 text-sm">{t.first}<input type="checkbox" checked={v.first_order_only} onChange={(e) => set("first_order_only", e.target.checked)} className="h-5 w-5 accent-[#B08D57]" /></label>
      <label className="flex items-center justify-between gap-3 text-sm">{t.active}<input type="checkbox" checked={v.active} onChange={(e) => set("active", e.target.checked)} className="h-5 w-5 accent-[#B08D57]" /></label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {t.save}</button>
        {onCancel && <button type="button" onClick={onCancel} className={btnGhost}>{t.cancel}</button>}
        {onDelete && <button type="button" onClick={onDelete} className={cn(btnGhost, "ml-auto text-red-700 dark:text-red-300")}><Icon name="trash" className="h-4 w-4" /></button>}
      </div>
    </form>
  );
}

const SIGNS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"] as const;
const SIGN_NAMES: Record<string, string[]> = {
  pl: ["Baran", "Byk", "Bliźnięta", "Rak", "Lew", "Panna", "Waga", "Skorpion", "Strzelec", "Koziorożec", "Wodnik", "Ryby"],
  en: ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"],
  it: ["Ariete", "Toro", "Gemelli", "Cancro", "Leone", "Vergine", "Bilancia", "Scorpione", "Sagittario", "Capricorno", "Acquario", "Pesci"],
};

/** Gift voucher: amount, from, to, sign and message → a GIFT-XXXXXX code and its card page. */
function GiftForm({ t, loc, pending, onCreate }: { t: (typeof L)["en"]; loc: string; pending: boolean; onCreate: (v: GiftInput) => void }) {
  const empty: GiftInput = { value: 200, from: "", to: "", sign: "", message: "", ends_at: null, note: "" };
  const [v, setV] = useState<GiftInput>(empty);
  const set = <K extends keyof GiftInput>(k: K, x: GiftInput[K]) => setV((s) => ({ ...s, [k]: x }));
  const names = SIGN_NAMES[loc] ?? SIGN_NAMES.en ?? [];
  return (
    <Card title={t.giftTitle}>
      <p className="mb-4 text-xs leading-relaxed text-black/50 dark:text-white/50">{t.giftLead}</p>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onCreate(v); setV(empty); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.gFrom}><input required value={v.from} maxLength={80} onChange={(e) => set("from", e.target.value)} className={inputClass} /></Field>
          <Field label={t.gTo}><input required value={v.to} maxLength={80} onChange={(e) => set("to", e.target.value)} className={inputClass} /></Field>
          <Field label={t.gAmount}><NumInput type="number" min={1} value={v.value} onChange={(e) => set("value", Number(e.target.value))} className={cn(inputClass, "font-mono")} /></Field>
          <Field label={t.gEnds}><input type="date" value={v.ends_at?.slice(0, 10) ?? ""} onChange={(e) => set("ends_at", e.target.value ? `${e.target.value}T23:59:00` : null)} className={inputClass} /></Field>
        </div>
        <Field label={t.gSign}>
          <select value={v.sign} onChange={(e) => set("sign", e.target.value)} className={inputClass}>
            <option value="">{t.gNone}</option>
            {SIGNS.map((s, i) => <option key={s} value={s}>{names[i]}</option>)}
          </select>
        </Field>
        <Field label={t.gCard}>
          <select value={v.card ?? ""} onChange={(e) => set("card", e.target.value)} className={inputClass}>
            <option value="">{t.gNoCard}</option>
            {ARCANA.map((c) => <option key={c.n} value={String(c.n)}>{c.numeral} · {c.title[pickLang(loc)]}</option>)}
          </select>
        </Field>
        <Field label={t.gMsg}><textarea value={v.message} maxLength={600} rows={3} onChange={(e) => set("message", e.target.value)} className={inputClass} /></Field>
        <Field label={t.note}><input value={v.note} maxLength={300} onChange={(e) => set("note", e.target.value)} className={inputClass} /></Field>
        <button type="submit" disabled={pending} className={btnPrimary}><Icon name="heart" className="h-4 w-4" /> {t.gCreate}</button>
      </form>
    </Card>
  );
}
