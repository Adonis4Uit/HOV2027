"use client";
/** Admin › Theme Site: which skins and typefaces a member may choose for herself (idea 40). The switch is in Options › Client account. */
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { Link } from "@/i18n/navigation";
import { MEMBER_LOOK, type MemberLook, MY_FONTS } from "@/lib/my-look";
import { setSetting } from "@/lib/save-setting";
import { SKINS } from "@/lib/site-themes";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card } from "./ui";

const L = {
  it: { title: "Tema e carattere di ogni cliente", lead: "Chi ha un account sceglie per sé una skin e un carattere (Account › Impostazioni; nella HOV APP il carattere, in Profilo). Cambia solo quello che vede lei. Qui decidi cosa può scegliere.", sw: "Apri l'interruttore", skins: "Skin da scegliere", fonts: "Caratteri da scegliere", save: "Salva", reset: "Torna al predefinito (tutti)", saved: "Salvato" },
  en: { title: "Theme and typeface of each client", lead: "Whoever has an account picks a skin and a typeface for herself (Account › Settings; in the HOV APP the typeface, in Profile). Only what she sees changes. Here you decide what she may choose.", sw: "Open the switch", skins: "Skins to choose from", fonts: "Typefaces to choose from", save: "Save", reset: "Back to default (all)", saved: "Saved" },
  pl: { title: "Motyw i krój pisma każdej klientki", lead: "Kto ma konto, wybiera dla siebie skórkę i krój pisma (Konto › Ustawienia; w HOV APP krój pisma, w Profilu). Zmienia się tylko to, co widzi ona. Tutaj decydujesz, co może wybrać.", sw: "Otwórz przełącznik", skins: "Skórki do wyboru", fonts: "Kroje pisma do wyboru", save: "Zapisz", reset: "Przywróć domyślne (wszystkie)", saved: "Zapisano" },
};

export function MemberLookCard({ initial }: { initial: MemberLook }) {
  const loc = useLocale(), k = (loc in L ? loc : "en") as keyof typeof L, t = L[k], toast = useToast(), [v, setV] = useState(initial), [pending, start] = useTransition();
  const save = (n: MemberLook) => start(async () => { const r = await setSetting("member_look", n); r.ok ? toast(t.saved) : toast(r.error, "error"); });
  const group = (key: "skins" | "fonts", all: { id: string; name: string; dot?: string }[]) => {
    const on = v[key] ?? all.map((x) => x.id);
    return (
      <fieldset className="mt-6"><legend className="text-[16px] font-medium">{t[key]}</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {all.map((x) => (
            <label key={x.id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-black/[0.08] px-4 py-2 text-[15px] dark:border-white/10">
              <input type="checkbox" className="h-5 w-5 shrink-0" checked={on.includes(x.id)} onChange={(e) => { const n = e.target.checked ? [...on, x.id] : on.filter((y) => y !== x.id); setV({ ...v, [key]: n.length === all.length ? null : n }); }} />
              {x.dot && <i aria-hidden className="h-5 w-5 shrink-0 rounded-full border border-black/10" style={{ background: x.dot }} />}<span className="min-w-0 leading-snug">{x.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  };
  return (
    <Card title={t.title} className="mt-8">
      <p className="max-w-3xl text-[14px] leading-relaxed text-black/60 dark:text-white/60">{t.lead} <Link href="/admin/options#t-account" className="border-b border-current">{t.sw}</Link></p>
      {group("skins", SKINS.map((s) => ({ id: s.id, name: s.name[k], dot: `linear-gradient(135deg, ${s.light.bg} 50%, ${s.dark.bg} 50%)` })))}
      {group("fonts", MY_FONTS.map((f) => ({ id: f.id, name: `${f.name[k]} (${f.faces})` })))}
      <div className="mt-6 flex flex-wrap gap-2"><button type="button" disabled={pending} className={btnPrimary} onClick={() => save(v)}>{t.save}</button><button type="button" disabled={pending} className={btnGhost} onClick={() => { setV(MEMBER_LOOK); save(MEMBER_LOOK); }}>{t.reset}</button></div>
    </Card>
  );
}
