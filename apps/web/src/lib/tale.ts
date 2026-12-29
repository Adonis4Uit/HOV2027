import { cleanL3, type L3p, sayL3 } from "./l3";
/** H35 (N102): the story of a piece in four photos: how it arrived, how it is made, the detail, worn. Column products.tale. */
export const TALE = ["arrived", "made", "detail", "worn"] as const;
export type TaleKey = (typeof TALE)[number];
export type Tale = { k: TaleKey; img: string; text: L3p };
export function cleanTale(v: unknown): Tale[] {
  const a = (Array.isArray(v) ? v : []) as Record<string, unknown>[];
  return TALE.flatMap((k) => { const o = a.find((x) => x?.k === k), img = typeof o?.img === "string" && /^(\/media\/|\/gen\/|\/files\/|https:\/\/)/.test(o.img) ? o.img.slice(0, 600) : ""; return img ? [{ k, img, text: cleanL3(o!.text, 320) }] : []; });
}
const s = (k: TaleKey, f: string, pl: string, en: string, it: string): Tale => ({ k, img: `/gen/tale/${f}-${k}.jpg`, text: { pl, en, it } });
/** Examples on two of the sample pieces, so that the owner sees how it looks; they go away together with the samples. */
const SAMPLES: Record<string, Tale[]> = {
  "1978-camel-cashmere-coat": [
    s("arrived", "coat", "Przyjechał złożony w bibułce, z zapachem cedrowej szafy. Trzy dni wietrzenia, potem miękka szczotka.", "It arrived folded in tissue paper, smelling of a cedar wardrobe. Three days of air, then a soft brush.", "È arrivato piegato nella velina, con il profumo di un armadio di cedro. Tre giorni all'aria, poi una spazzola morbida."),
    s("made", "coat", "Dwie warstwy kaszmiru połączone ręcznie, bez podszewki. Od środka jest równie ładny jak z zewnątrz.", "Two layers of cashmere joined by hand, with no lining. The inside is as beautiful as the outside.", "Due strati di cashmere uniti a mano, senza fodera. Dentro è bello quanto fuori."),
    s("detail", "coat", "Guziki z prawdziwego rogu: każdy ma inny rysunek. Dziurki obszyte ręcznie, wszystkie całe.", "Real horn buttons: each has its own pattern. Buttonholes finished by hand, all of them whole.", "Bottoni in vero corno: ognuno ha un disegno diverso. Asole rifinite a mano, tutte intatte."),
    s("worn", "coat", "Na wysokości 172 cm kończy się za kolanem. Rękaw zostawia miejsce na gruby sweter.", "At 172 cm tall it ends below the knee. The sleeve leaves room for a heavy sweater.", "Su un'altezza di 172 cm arriva sotto il ginocchio. La manica lascia posto a un maglione pesante."),
  ],
  "1987-silk-corset-gown": [
    s("arrived", "gown", "Leżała w swoim pudełku, w bibułce, założona najwyżej dwa razy.", "It was lying in its own box, in tissue paper, worn twice at the most.", "Era nella sua scatola, nella velina, indossato al massimo due volte."),
    s("made", "gown", "W środku jest druga suknia: bawełna, fiszbiny w tunelach i szwy robione ręcznie. To one trzymają kształt.", "Inside there is a second dress: cotton, boning in its channels, seams sewn by hand. They are what holds the shape.", "Dentro c'è un secondo abito: cotone, stecche nei loro canali e cuciture a mano. Sono loro a tenere la forma."),
    s("detail", "gown", "Koronka naszyta na satynę liść po liściu. Z bliska widać dwa odcienie śliwki.", "Lace laid on the satin leaf by leaf. From close up you see two shades of plum.", "Il pizzo è applicato sul raso foglia per foglia. Da vicino si vedono due toni di prugna."),
    s("worn", "gown", "Nie potrzebuje niczego więcej. Z tyłu zamyka się na haftki, najlepiej z czyjąś pomocą.", "It needs nothing else. It closes at the back with hooks, best with somebody's help.", "Non ha bisogno d'altro. Si chiude dietro con i gancetti, meglio con l'aiuto di qualcuno."),
  ],
};
/** What is written in the piece; for the two samples, the example as long as nothing is written. */
export const taleOf = (slug: string, tale: Tale[] | undefined): Tale[] => (tale?.length ? tale : (SAMPLES[slug] ?? []));
export const sampleTale = (slug: string) => SAMPLES[slug] ?? null;
export const sayTale = (x: Tale, locale: string) => sayL3(x.text, locale);
