"use client";
// Dashboard › a piece › its story in four photos (H35, 29/12): how it arrived, how it is made, the detail, worn.
import { useLocale } from "next-intl";
import type { ProductInput } from "@/lib/actions/admin";
import { adminLang } from "@/lib/admin-print-text";
import { sampleTale, TALE, type Tale, type TaleKey } from "@/lib/tale";
import { ImageUploader } from "./ImageUploader";
import { L3Field } from "./L3Field";
import { btnGhost, Card } from "./ui";

const T = {
  pl: { title: "Historia w czterech zdjęciach", lead: "Widać ją na stronie rzeczy, gdy są przynajmniej dwa zdjęcia. Kolejność jest zawsze taka sama.", k: { arrived: "Jak przyjechała", made: "Jak jest zrobiona", detail: "Szczegół", worn: "Na sobie" }, ph: { arrived: "Złożona w bibułce, z zapachem cedrowej szafy.", made: "Szwy robione ręcznie, bez podszewki.", detail: "Guziki z prawdziwego rogu.", worn: "Na wysokości 172 cm kończy się za kolanem." }, text: "Dwa zdania", photo: "Zdjęcie", up: "Wgraj", busy: "Wgrywanie…", help: "Jedno zdjęcie, najlepiej pionowe 4:5", drop: "Upuść tutaj", ex: "Teraz na stronie widać przykład. Gdy wgrasz własne zdjęcie, przykład zniknie.", copy: "Zacznij od przykładu", clear: "Usuń całą historię" },
  en: { title: "A story in four photos", lead: "It shows on the page of the piece when there are at least two photos. The order is always the same.", k: { arrived: "How it arrived", made: "How it is made", detail: "The detail", worn: "Worn" }, ph: { arrived: "Folded in tissue paper, smelling of a cedar wardrobe.", made: "Seams sewn by hand, no lining.", detail: "Real horn buttons.", worn: "At 172 cm tall it ends below the knee." }, text: "Two sentences", photo: "Photo", up: "Upload", busy: "Uploading…", help: "One photo, best upright 4:5", drop: "Drop here", ex: "Now the page shows an example. When you upload your own photo the example goes away.", copy: "Start from the example", clear: "Delete the whole story" },
  it: { title: "Una storia in quattro foto", lead: "Si vede nella pagina del capo quando ci sono almeno due foto. L'ordine è sempre lo stesso.", k: { arrived: "Come è arrivato", made: "Come è fatto", detail: "Il dettaglio", worn: "Indossato" }, ph: { arrived: "Piegato nella velina, con il profumo di un armadio di cedro.", made: "Cuciture a mano, senza fodera.", detail: "Bottoni in vero corno.", worn: "Su un'altezza di 172 cm arriva sotto il ginocchio." }, text: "Due frasi", photo: "Foto", up: "Carica", busy: "Caricamento…", help: "Una foto, meglio verticale 4:5", drop: "Trascina qui", ex: "Adesso nella pagina si vede un esempio. Quando carichi una tua foto l'esempio sparisce.", copy: "Parti dall'esempio", clear: "Togli tutta la storia" },
} as const;

export function TaleCard({ p, set, ai }: { p: ProductInput; set: (v: Tale[]) => void; ai: boolean }) {
  const t = T[adminLang(useLocale())], list = p.tale ?? [], sample = sampleTale(p.slug ?? "");
  const put = (k: TaleKey, x: Partial<Tale>) => set(TALE.flatMap((y) => { const o = list.find((z) => z.k === y); if (y !== k) return o ? [o] : []; const n = { k, img: "", text: {}, ...o, ...x }; return n.img || Object.keys(n.text).length ? [n] : []; }));
  return (
    <Card title={t.title}>
      <p className="text-[15px] leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      {!list.length && sample && <p className="mt-3 text-[15px] leading-relaxed">{t.ex} <button type="button" onClick={() => set(sample)} className="min-h-11 underline underline-offset-4">{t.copy}</button></p>}
      <ul className="mt-5 grid gap-6 lg:grid-cols-2">{TALE.map((k) => { const x = list.find((y) => y.k === k); return (
        <li key={k} className="rounded-xl border border-black/10 p-4 dark:border-white/12"><h3 className="mb-3 font-display text-xl">{t.k[k]}</h3><ImageUploader value={x?.img ? [x.img] : []} onChange={(v) => put(k, { img: v[0] ?? "" })} folder="products" max={1} labels={{ upload: t.up, uploading: t.busy, help: t.help, dropHere: t.drop }} /><div className="mt-4"><L3Field label={t.text} value={x?.text ?? {}} onChange={(text) => put(k, { text })} about="a caption in the story of a second-hand garment" rows={2} max={320} placeholder={{ pl: T.pl.ph[k], en: T.en.ph[k], it: T.it.ph[k] }} ai={ai} /></div></li>); })}</ul>
      {!!list.length && <button type="button" onClick={() => set([])} className={`${btnGhost} mt-5`}>{t.clear}</button>}
    </Card>
  );
}
