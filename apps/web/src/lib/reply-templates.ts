// Ready answers for the clients (idea 3 of the dashboard, 22/12). Setting `reply_templates`; without it, these. Words in braces are filled
// in from the order or the profile: {name} {number} {total} {tracking}. One text for each language of the client.
export type ReplyLang = "pl" | "en" | "it";
export type ReplyText = { subject: string; body: string };
export type ReplyTemplate = { id: string; /** Only for the house, in the languages of the dashboard. */ title: Record<ReplyLang, string>; text: Record<ReplyLang, ReplyText> };

const T = (id: string, title: [string, string, string], pl: [string, string], en: [string, string], it: [string, string]): ReplyTemplate => ({ id, title: { pl: title[0], en: title[1], it: title[2] }, text: { pl: { subject: pl[0], body: pl[1] }, en: { subject: en[0], body: en[1] }, it: { subject: it[0], body: it[1] } } });

export const REPLY_DEFAULT: ReplyTemplate[] = [
  T("pay", ["Płatność jeszcze nie dotarła", "Payment not arrived yet", "Pagamento non ancora arrivato"],
    ["Zamówienie {number}: czekamy na płatność", "Dzień dobry {name},\n\ndziękujemy za zamówienie {number}. Płatność ({total}) jeszcze do nas nie dotarła, a chcemy zatrzymać dla Ciebie te rzeczy, bo każda jest jedyna.\n\nJeśli przelew jest już w drodze, nic nie trzeba robić. Jeśli coś przeszkodziło, odpisz: znajdziemy rozwiązanie."],
    ["Order {number}: we are waiting for the payment", "Hello {name},\n\nthank you for your order {number}. The payment ({total}) has not reached us yet, and we would like to keep these pieces for you, as each one is unique.\n\nIf the transfer is on its way, there is nothing to do. If something got in the way, just reply and we will find a solution."],
    ["Ordine {number}: aspettiamo il pagamento", "Ciao {name},\n\ngrazie per l'ordine {number}. Il pagamento ({total}) non è ancora arrivato e vorremmo tenere questi capi per te, perché ognuno è unico.\n\nSe il bonifico è già partito, non serve fare niente. Se c'è stato un intoppo, rispondi pure: troviamo una soluzione."]),
  T("sent", ["Paczka wysłana", "Parcel sent", "Pacco spedito"],
    ["Zamówienie {number} jest w drodze", "Dzień dobry {name},\n\npaczka z zamówieniem {number} właśnie do Ciebie wyruszyła. Numer przesyłki: {tracking}.\n\nPo otwarciu daj ubraniom godzinę na wieszaku: po podróży tkanina odpoczywa i wraca do formy."],
    ["Order {number} is on its way", "Hello {name},\n\nyour order {number} has just left for you. Tracking number: {tracking}.\n\nOnce opened, give the clothes an hour on a hanger: after the journey the fabric rests and falls back into shape."],
    ["L'ordine {number} è in viaggio", "Ciao {name},\n\nil pacco con l'ordine {number} è appena partito. Numero di spedizione: {tracking}.\n\nQuando lo apri, lascia i capi un'ora su una gruccia: dopo il viaggio il tessuto si riposa e torna in forma."]),
  T("late", ["Opóźniona wysyłka", "Late shipping", "Spedizione in ritardo"],
    ["Zamówienie {number}: małe opóźnienie", "Dzień dobry {name},\n\nzamówienie {number} wyjdzie od nas później, niż obiecaliśmy. Przepraszamy: wiemy, że na nie czekasz.\n\nNapiszemy w dniu wysyłki. Jeśli ubranie jest potrzebne na konkretną datę, daj nam znać, a sprawdzimy, co da się zrobić."],
    ["Order {number}: a small delay", "Hello {name},\n\nyour order {number} will leave us later than we promised. We are sorry: we know you are waiting for it.\n\nWe will write on the day it ships. If you need it for a certain date, tell us and we will see what can be done."],
    ["Ordine {number}: un piccolo ritardo", "Ciao {name},\n\nl'ordine {number} partirà più tardi di quanto promesso. Ci dispiace: sappiamo che lo stai aspettando.\n\nTi scriviamo il giorno della spedizione. Se ti serve per una data precisa, dillo e vediamo che cosa si può fare."]),
  T("size", ["Pytanie o rozmiar", "Question about the size", "Dubbio sulla taglia"],
    ["Miary i rozmiar", "Dzień dobry {name},\n\nrozmiary na metkach ubrań z drugiej ręki bywają mylące, dlatego lepiej porównać miary. Połóż na płasko rzecz, która dobrze na Tobie leży, i zmierz ją od szwu do szwu.\n\nWyślij nam te liczby, a powiemy, czy ten model będzie pasował."],
    ["Measurements and size", "Hello {name},\n\nthe sizes on the labels of pre-owned clothes can mislead, so it is better to compare measurements. Lay flat a piece that fits you well and measure it from seam to seam.\n\nSend us the numbers and we will tell you whether this one fits."],
    ["Misure e taglia", "Ciao {name},\n\nle taglie sulle etichette dei capi di seconda mano ingannano, quindi conviene confrontare le misure. Stendi un capo che ti sta bene e misuralo da cucitura a cucitura.\n\nMandaci i numeri e ti diciamo se questo può andare."]),
  T("return", ["Zwrot przyjęty", "Return accepted", "Reso accettato"],
    ["Zwrot zamówienia {number}", "Dzień dobry {name},\n\nprzyjmujemy zwrot z zamówienia {number}. Zapakuj ubrania tak, jak do Ciebie dotarły, i odeślij je na adres ze strony «Zwroty».\n\nPieniądze ({total}) wrócą tą samą drogą, kiedy tylko paczka do nas dotrze."],
    ["Return of order {number}", "Hello {name},\n\nwe accept the return of order {number}. Pack the clothes as they reached you and send them to the address on the «Returns» page.\n\nThe money ({total}) goes back the same way as soon as the parcel is with us."],
    ["Reso dell'ordine {number}", "Ciao {name},\n\naccettiamo il reso dell'ordine {number}. Rimetti i capi nel pacco come ti sono arrivati e spediscili all'indirizzo della pagina «Resi».\n\nIl denaro ({total}) torna indietro allo stesso modo appena il pacco è da noi."]),
  T("refund", ["Pieniądze zwrócone", "Refund sent", "Rimborso fatto"],
    ["Zwrot pieniędzy za zamówienie {number}", "Dzień dobry {name},\n\nwysłaliśmy zwrot pieniędzy za zamówienie {number}. W zależności od banku pojawi się na koncie w ciągu kilku dni.\n\nSzkoda, że tym razem się nie udało. Jeśli szukasz czegoś konkretnego, napisz, a popatrzymy w archiwum."],
    ["Refund for order {number}", "Hello {name},\n\nwe have sent the refund for order {number}. Depending on the bank it will show in your account within a few days.\n\nWe are sorry it did not work out this time. If you are looking for something in particular, write to us and we will look in the archive."],
    ["Rimborso dell'ordine {number}", "Ciao {name},\n\nabbiamo inviato il rimborso dell'ordine {number}. A seconda della banca lo vedrai sul conto entro qualche giorno.\n\nCi dispiace che questa volta non sia andata. Se cerchi qualcosa di preciso, scrivici e guardiamo in archivio."]),
  T("ready", ["Czytanie lub raport gotowe", "Reading or report ready", "Lettura o report pronto"],
    ["Twoje czytanie czeka", "Dzień dobry {name},\n\nTwoje czytanie jest gotowe i czeka na Twoim koncie. Możesz je przeczytać na stronie albo pobrać w PDF.\n\nJeśli któryś fragment nie jest jasny, odpisz: chętnie wyjaśnimy."],
    ["Your reading is waiting", "Hello {name},\n\nyour reading is ready and waiting in your account. You can read it on the site or download it as a PDF.\n\nIf any part is not clear, just reply: we are glad to explain."],
    ["La tua lettura ti aspetta", "Ciao {name},\n\nla tua lettura è pronta e ti aspetta nell'account. Puoi leggerla sul sito o scaricarla in PDF.\n\nSe qualche passaggio non è chiaro, rispondi pure: lo spieghiamo volentieri."]),
  T("thanks", ["Podziękowanie po dostawie", "Thanks after delivery", "Grazie dopo la consegna"],
    ["Jak się nosi?", "Dzień dobry {name},\n\nmamy nadzieję, że rzeczy z zamówienia {number} znalazły już swoje miejsce w szafie. Każda miała przed Tobą własną historię i cieszymy się, że teraz trwa dalej.\n\nJeśli masz ochotę, opowiedz nam, jak się nosi: kilka słów opinii bardzo pomaga małej marce."],
    ["How does it wear?", "Hello {name},\n\nwe hope the pieces of order {number} have already found their place in your wardrobe. Each had a story before you, and we are happy that it goes on.\n\nIf you feel like it, tell us how they wear: a few words of review help a small house a lot."],
    ["Come si porta?", "Ciao {name},\n\nsperiamo che i capi dell'ordine {number} abbiano già trovato posto nell'armadio. Ognuno aveva una storia prima di te, e siamo felici che continui.\n\nSe ti va, raccontaci come si portano: due righe di recensione aiutano molto una piccola maison."]),
];

const s = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
export function normalizeReplies(v: unknown): ReplyTemplate[] {
  if (!Array.isArray(v) || !v.length) return REPLY_DEFAULT;
  return v.slice(0, 40).map((x, i) => {
    const o = (x ?? {}) as Partial<ReplyTemplate>, t = (l: ReplyLang): ReplyText => ({ subject: s(o.text?.[l]?.subject, 200), body: s(o.text?.[l]?.body, 4000) });
    return { id: s(o.id, 40) || `t${i}`, title: { pl: s(o.title?.pl, 80), en: s(o.title?.en, 80), it: s(o.title?.it, 80) }, text: { pl: t("pl"), en: t("en"), it: t("it") } };
  });
}
export const replyTitle = (x: ReplyTemplate, l: string) => x.title[l as ReplyLang] || x.title.it || x.title.en || x.title.pl || x.id;
/** Fills the words in braces. A missing name disappears with the space before it; any other missing word leaves a line to fill in by hand. */
export const fillReply = (text: string, v: Record<string, string>) => text.replace(/( ?)\{(name|number|total|tracking)\}/g, (_, sp: string, k: string) => (v[k] ? sp + v[k] : k === "name" ? "" : `${sp}____`));
