"use client";
import { Icon } from "@/components/icons/Icon";
import { NumInput } from "@/components/ui/NumInput";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { UMLink, UserMenuPanel, umLabel } from "@/components/layout/UserMenuPanel";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { USER_MENU_DEFAULT, UM_STYLES, type UL, type UMItem, type UMStyle, type UserMenu } from "@/lib/user-menu";
import { IconPicker } from "./IconPicker";
import { IconUpload } from "./IconUpload";
import { useToast } from "./Toaster";
import { OwnInput } from "./OwnInput";
import { btnPrimary, Card } from "./ui";

const T = {
  it: {
    title: "Menu utente (avatar)", lead: "La tendina che si apre toccando l'avatar in alto a destra e le voci account del menu del telefono. Ogni voce: ordine, testo nelle 3 lingue, icona (di House of Venus o tua), stile, chi la vede, se compare anche nel menu del telefono.",
    save: "Salva il menu utente", reset: "Torna all'origine", resetSure: "Tocca di nuovo per confermare", saved: "Salvato", error: "Errore",
    add: "Aggiungi una voce", addLabel: "Nuova voce", href: "Indirizzo (es. /shop o https://…)", up: "Su", down: "Giù", del: "Elimina", custom: "personalizzata",
    styles: { list: "Riga semplice", dark: "Barra scura (come Admin)", soft: "Barra tenue in risalto", pill: "Pillola dorata" } as Record<UMStyle, string>,
    staff: "Solo staff", mobile: "Anche nel menu del telefono", newTab: "Nuova scheda", icon: "Icona",
    head: "Intestazione", showHead: "Nome e avatar in alto", showRole: "Ruolo", showSign: "Segno di Venere", width: "Larghezza (px)", size: "Testo (px)",
    adminBar: "Barra Admin dashboard (solo staff)", adminShow: "Mostra", adminMobile: "Anche nel menu del telefono", style: "Stile",
    logout: "Esci", logoutShow: "Mostra «Esci»", labels: "Testo",
    preview: "Anteprima", previewStaff: "Vista come staff", previewMember: "Vista come utente", phone: "Menu del telefono (parte account)",
    sample: "Antonio Gagliardi", role: "Amministratore", hovNote: "Compare solo se l'HOV APP è collegata dal menu account (Admin › HOV APP).",
  },
  en: {
    title: "Member menu (avatar)", lead: "The drop-down that opens from the avatar at the top right and the account entries of the phone menu. For each entry: order, text in 3 languages, icon (those of House of Venus or your own), style, who sees it, whether it also shows in the phone menu.",
    save: "Save the member menu", reset: "Back to the original", resetSure: "Tap again to confirm", saved: "Saved", error: "Error",
    add: "Add an entry", addLabel: "New entry", href: "Address (e.g. /shop or https://…)", up: "Up", down: "Down", del: "Delete", custom: "custom",
    styles: { list: "Plain line", dark: "Dark bar (like Admin)", soft: "Pale highlighted bar", pill: "Gold pill" } as Record<UMStyle, string>,
    staff: "Staff only", mobile: "Also in the phone menu", newTab: "New tab", icon: "Icon",
    head: "Header", showHead: "Name and avatar at the top", showRole: "Role", showSign: "Venus sign", width: "Width (px)", size: "Text (px)",
    adminBar: "Admin dashboard bar (staff only)", adminShow: "Show", adminMobile: "Also in the phone menu", style: "Style",
    logout: "Sign out", logoutShow: "Show “Sign out”", labels: "Text",
    preview: "Preview", previewStaff: "Seen as staff", previewMember: "Seen as a member", phone: "Phone menu (account part)",
    sample: "Antonio Gagliardi", role: "Administrator", hovNote: "Shows only when the HOV APP is linked from the account menu (Admin › HOV APP).",
  },
  pl: {
    title: "Menu użytkownika (awatar)", lead: "Lista rozwijana otwierana z awatara w prawym górnym rogu oraz pozycje konta w menu telefonu. Dla każdej pozycji: kolejność, tekst w 3 językach, ikona (House of Venus lub własna), styl, kto ją widzi, czy pojawia się też w menu telefonu.",
    save: "Zapisz menu użytkownika", reset: "Wróć do oryginału", resetSure: "Dotknij ponownie, aby potwierdzić", saved: "Zapisano", error: "Błąd",
    add: "Dodaj pozycję", addLabel: "Nowa pozycja", href: "Adres (np. /shop lub https://…)", up: "W górę", down: "W dół", del: "Usuń", custom: "własna",
    styles: { list: "Zwykła linia", dark: "Ciemny pasek (jak Admin)", soft: "Delikatny wyróżniony pasek", pill: "Złota pigułka" } as Record<UMStyle, string>,
    staff: "Tylko zespół", mobile: "Też w menu telefonu", newTab: "Nowa karta", icon: "Ikona",
    head: "Nagłówek", showHead: "Imię i awatar u góry", showRole: "Rola", showSign: "Znak Wenus", width: "Szerokość (px)", size: "Tekst (px)",
    adminBar: "Pasek Panel admina (tylko zespół)", adminShow: "Pokaż", adminMobile: "Też w menu telefonu", style: "Styl",
    logout: "Wyloguj", logoutShow: "Pokaż „Wyloguj”", labels: "Tekst",
    preview: "Podgląd", previewStaff: "Widok zespołu", previewMember: "Widok użytkownika", phone: "Menu telefonu (część konta)",
    sample: "Antonio Gagliardi", role: "Administrator", hovNote: "Widoczne tylko, gdy HOV APP jest podlinkowana z menu konta (Admin › HOV APP).",
  },
};

const inp = "h-9 w-full rounded-md border border-black/10 bg-transparent px-2 text-sm dark:border-white/15";
const Switch = ({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) => (
  <button type="button" role="switch" aria-checked={on} onClick={onClick} className="flex items-center gap-2 text-xs">
    <span className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}>
      <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", on ? "left-[18px]" : "left-0.5")} />
    </span>
    {label}
  </button>
);

function Labels({ value, onChange, ph }: { value?: Partial<Record<UL, string>>; onChange: (v: Partial<Record<UL, string>> | undefined) => void; ph: Partial<Record<UL, string>> }) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-3">
      {(["pl", "en", "it"] as UL[]).map((l) => (
        <label key={l} className="flex items-center gap-1.5">
          <span className="w-5 font-mono text-[10px] uppercase text-black/45 dark:text-white/45">{l}</span>
          <OwnInput
            value={value?.[l]}
            base={ph[l]}
            onChange={(x) => {
              const n = { ...(value ?? {}), [l]: x };
              if (!x) delete n[l];
              onChange(Object.keys(n).length ? n : undefined);
            }}
            className="h-10 min-w-0 flex-1"
          />
        </label>
      ))}
    </div>
  );
}

/** Admin › Menus › Member menu: every entry of the avatar drop-down, with a live preview. */
export function UserMenuEditor({ initial, locale, texts }: { initial: UserMenu; locale: string; texts: Record<string, Record<UL, string>> }) {
  const t = T[locale as keyof typeof T] ?? T.en;
  const [m, setM] = useState<UserMenu>(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [asStaff, setAsStaff] = useState(true);
  const [sure, setSure] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const tx = (k: string) => texts[k]?.[locale as UL] ?? k;
  const upd = (id: string, p: Partial<UMItem>) => setM((s) => ({ ...s, items: s.items.map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  const move = (i: number, j: number) => setM((s) => { if (j < 0 || j >= s.items.length) return s; const n = [...s.items]; [n[i], n[j]] = [n[j]!, n[i]!]; return { ...s, items: n }; });
  const save = () => start(async () => { const r = await setSetting("user_menu", m); toast(r.ok ? t.saved : `${t.error} (${r.ok ? "" : r.error})`, r.ok ? "ok" : "error"); if (r.ok) router.refresh(); });

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,50rem)_1fr]">
      <div className="space-y-6">
        <Card title={t.title}>
          <p className="text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
          <ul className="mt-4 divide-y divide-black/5 dark:divide-white/10">
            {m.items.map((x, i) => (
              <li key={x.id} className="py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-6 text-center font-mono text-xs text-black/40 dark:text-white/40">{i + 1}</span>
                  <button type="button" onClick={() => setOpen((o) => (o === x.id ? null : x.id))} className={cn("min-w-0 flex-1 truncate text-left text-sm font-medium", !x.visible && "opacity-40")}>
                    {umLabel(x, locale, tx) || x.href} <span className="text-xs font-normal text-black/45 dark:text-white/45">· {t.styles[x.style]}{x.custom ? ` · ${t.custom}` : ""}{x.mobile ? <> · <Icon name="phone" className="inline-block h-3.5 w-3.5 align-[-2px]" /></> : ""}{x.staff ? " · ★" : ""}</span> <span className="text-xs">{open === x.id ? "▴" : "▾"}</span>
                  </button>
                  <button type="button" aria-label={t.up} disabled={i === 0} onClick={() => move(i, i - 1)} className="h-9 w-9 rounded-md border border-black/10 disabled:opacity-30 dark:border-white/15">↑</button>
                  <button type="button" aria-label={t.down} disabled={i === m.items.length - 1} onClick={() => move(i, i + 1)} className="h-9 w-9 rounded-md border border-black/10 disabled:opacity-30 dark:border-white/15">↓</button>
                  <Switch on={x.visible} onClick={() => upd(x.id, { visible: !x.visible })} label="" />
                </div>
                {open === x.id && (
                  <div className="mt-3 space-y-3 rounded-lg bg-black/[0.03] p-3 dark:bg-white/[0.04]">
                    <Labels value={x.label} onChange={(label) => upd(x.id, { label })} ph={x.key ? texts[x.key] ?? {} : {}} />
                    <label className="block text-xs text-black/55 dark:text-white/55">{t.href}<input value={x.href} onChange={(e) => upd(x.id, { href: e.target.value })} className={cn(inp, "mt-1")} /></label>
                    <div className="flex flex-wrap items-center gap-3">
                      <IconPicker value={x.icon} onChange={(v) => upd(x.id, { icon: v as UMItem["icon"] })} label={t.icon} />
                      <IconUpload value={x.iconUrl} onChange={(iconUrl) => upd(x.id, { iconUrl })} locale={locale} />
                      <select value={x.style} onChange={(e) => upd(x.id, { style: e.target.value as UMStyle })} className="h-10 rounded-md border border-black/10 bg-transparent px-2 text-sm dark:border-white/15">
                        {UM_STYLES.map((s) => <option key={s} value={s}>{t.styles[s]}</option>)}
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-4">
                      <Switch on={!!x.mobile} onClick={() => upd(x.id, { mobile: !x.mobile })} label={t.mobile} />
                      <Switch on={!!x.staff} onClick={() => upd(x.id, { staff: !x.staff })} label={t.staff} />
                      <Switch on={!!x.newTab} onClick={() => upd(x.id, { newTab: !x.newTab })} label={t.newTab} />
                    </div>
                    {x.hovapp && <p className="text-xs text-black/50 dark:text-white/50">{t.hovNote}</p>}
                    {x.custom && <button type="button" onClick={() => setM((s) => ({ ...s, items: s.items.filter((y) => y.id !== x.id) }))} className="text-xs text-red-600 underline">{t.del}</button>}
                  </div>
                )}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => { const id = `c${Date.now().toString(36)}`; setM((s) => ({ ...s, items: [...s.items, { id, href: "/", label: { pl: t.addLabel, en: t.addLabel, it: t.addLabel }, icon: "star", visible: true, style: "list", custom: true }] })); setOpen(id); }}
            className="mt-3 rounded-full border border-dashed border-black/25 px-4 py-2 text-sm dark:border-white/25"
          >＋ {t.add}</button>
        </Card>

        <Card title={t.adminBar}>
          <div className="flex flex-wrap gap-4">
            <Switch on={m.admin.visible} onClick={() => setM((s) => ({ ...s, admin: { ...s.admin, visible: !s.admin.visible } }))} label={t.adminShow} />
            <Switch on={m.admin.mobile} onClick={() => setM((s) => ({ ...s, admin: { ...s.admin, mobile: !s.admin.mobile } }))} label={t.adminMobile} />
            <select value={m.admin.style} onChange={(e) => setM((s) => ({ ...s, admin: { ...s.admin, style: e.target.value as "dark" | "soft" } }))} className="h-9 rounded-md border border-black/10 bg-transparent px-2 text-sm dark:border-white/15">
              <option value="dark">{t.styles.dark}</option>
              <option value="soft">{t.styles.soft}</option>
            </select>
          </div>
          <p className="mt-3 mb-1 text-xs text-black/55 dark:text-white/55">{t.labels}</p>
          <Labels value={m.admin.label} onChange={(label) => setM((s) => ({ ...s, admin: { ...s.admin, label } }))} ph={texts.admin ?? {}} />
        </Card>

        <Card title={t.head}>
          <div className="flex flex-wrap gap-4">
            <Switch on={m.head} onClick={() => setM((s) => ({ ...s, head: !s.head }))} label={t.showHead} />
            <Switch on={m.role} onClick={() => setM((s) => ({ ...s, role: !s.role }))} label={t.showRole} />
            <Switch on={m.sign} onClick={() => setM((s) => ({ ...s, sign: !s.sign }))} label={t.showSign} />
            <Switch on={m.logout.visible} onClick={() => setM((s) => ({ ...s, logout: { ...s.logout, visible: !s.logout.visible } }))} label={t.logoutShow} />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-xs">{t.width}: <b>{m.width}</b><NumInput type="range" min={240} max={420} value={m.width} onChange={(e) => setM((s) => ({ ...s, width: +e.target.value }))} className="mt-1 w-full accent-[#B08D57]" /></label>
            <label className="text-xs">{t.size}: <b>{m.size}</b><NumInput type="range" min={11} max={17} value={m.size} onChange={(e) => setM((s) => ({ ...s, size: +e.target.value }))} className="mt-1 w-full accent-[#B08D57]" /></label>
          </div>
          <p className="mt-3 mb-1 text-xs text-black/55 dark:text-white/55">{t.logout} · {t.labels}</p>
          <Labels value={m.logout.label} onChange={(label) => setM((s) => ({ ...s, logout: { ...s.logout, label } }))} ph={texts.logout ?? {}} />
        </Card>

        <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-end gap-3 rounded-full border border-black/10 bg-white/90 p-2 backdrop-blur dark:border-white/15 dark:bg-[#17151A]/90">
          <button type="button" onClick={() => { if (!sure) { setSure(true); setTimeout(() => setSure(false), 3000); return; } setM(structuredClone(USER_MENU_DEFAULT)); setSure(false); }} className="rounded-full border border-black/15 px-3 py-1.5 text-xs dark:border-white/20">↺ {sure ? t.resetSure : t.reset}</button>
          <button type="button" disabled={pending} className={btnPrimary} onClick={save}>{t.save}</button>
        </div>
      </div>

      <div className="xl:sticky xl:top-[calc(var(--admin-top,0px)+5rem)] xl:self-start">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="text-xs tracking-[0.2em] uppercase text-black/50 dark:text-white/50">{t.preview}</p>
          <div className="flex gap-1">
            {[true, false].map((v) => <button key={String(v)} type="button" onClick={() => setAsStaff(v)} className={cn("rounded-full px-3 py-1 text-xs", asStaff === v ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "border border-black/10 dark:border-white/15")}>{v ? t.previewStaff : t.previewMember}</button>)}
          </div>
        </div>
        <div className="bg-bg text-ink rounded-xl p-5" style={{ background: "var(--color-bg)" }}>
          <div className="ml-auto border border-hairline bg-bg shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)]" style={{ width: `min(${m.width}px,100%)` }}>
            <UserMenuPanel menu={m} locale={locale} t={tx} roleLabel={asStaff ? t.role : "Venus User"} name={t.sample} initial="A" venus="libra" staff={asStaff} hovAppAccount preview />
          </div>
          <p className="mt-6 mb-2 text-xs tracking-[0.2em] uppercase text-muted">{t.phone}</p>
          <div className="hov-um-m flex max-w-[22rem] flex-col gap-2">
            {asStaff && m.admin.visible && m.admin.mobile && <UMLink it={{ icon: "shield" }} style={m.admin.style} label={umLabel({ key: "admin", label: m.admin.label }, locale, tx)} href="/admin" preview />}
            {m.items.filter((x) => x.visible && x.mobile && (!x.staff || asStaff)).map((x) => <UMLink key={x.id} it={x} style={x.style} label={umLabel(x, locale, tx)} href={x.href} preview />)}
          </div>
        </div>
      </div>
    </div>
  );
}
