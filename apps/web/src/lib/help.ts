export type L3 = { pl: string; en: string; it: string };
export type HelpItem = { id: string; on: boolean; q: L3; a: L3 };
export type HelpCat = { id: string; on: boolean; icon: string; title: L3; items: HelpItem[] };
/** The help centre (/help): questions and answers in groups. Settings key `help`, edited in Admin › Help centre. */
export type HelpSettings = { intro: L3; contact: boolean; cats: HelpCat[] };

const W = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const I = (id: string, q: L3, a: L3): HelpItem => ({ id, on: true, q, a });

export const HELP_ICONS = ["shop", "truck", "shield", "star", "venus", "account", "mail", "gift", "heart", "reading", "lock", "users"] as const;

export const HELP_DEFAULT: HelpSettings = {
  intro: W(
    "Wszystko, o co zwykle pytacie: zakupy, wysyłka, rozmiary, astrologia i konto. Nie ma odpowiedzi? Napisz do nas.",
    "Everything you usually ask about: buying, shipping, sizes, astrology and your account. No answer here? Write to us.",
    "Tutto quello che di solito chiedete: acquisti, spedizioni, taglie, astrologia e account. Non trovi la risposta? Scrivici.",
  ),
  contact: true,
  cats: [
    {
      id: "pieces", on: true, icon: "shop", title: W("Rzeczy i zakupy", "Pieces and buying", "Capi e acquisti"),
      items: [
        I("one", W("Czy rzeczy są jedyne w swoim rodzaju?", "Are the pieces one of a kind?", "I capi sono pezzi unici?"), W("Tak. Każda rzecz vintage istnieje tylko raz: po sprzedaży trafia do Archiwum sprzedanych.", "Yes. Each vintage piece exists only once: once sold, it moves to the Sold archive.", "Sì. Ogni capo vintage esiste una volta sola: una volta venduto passa all'Archivio dei venduti.")),
        I("cond", W("Jak oceniacie stan rzeczy?", "How do you describe the condition?", "Come descrivete lo stato dei capi?"), W("Każda karta pokazuje stan, wymiary i zdjęcia z bliska. Drobne ślady czasu opisujemy otwarcie.", "Every listing shows the condition, the measurements and close-up pictures. Small signs of age are described openly.", "Ogni scheda mostra lo stato, le misure e foto da vicino. I piccoli segni del tempo sono descritti apertamente.")),
        I("hold", W("Czy mogę zarezerwować rzecz?", "Can I hold a piece?", "Posso tenere un capo da parte?"), W("Jeśli rezerwacja jest włączona, na karcie rzeczy zobaczysz przycisk Cosmic Hold: rzecz czeka na ciebie przez kilka godzin.", "When holds are on, the piece page shows the Cosmic Hold button: the piece waits for you for a few hours.", "Se le prenotazioni sono attive, nella scheda trovi il pulsante Cosmic Hold: il capo ti aspetta per qualche ora.")),
        I("wish", W("Jak zapisać ulubione?", "How do I save favourites?", "Come salvo i preferiti?"), W("Dotknij serca na karcie rzeczy. Lista czeka na ciebie w koncie.", "Tap the heart on a piece. Your list waits in your account.", "Tocca il cuore sulla scheda. La lista ti aspetta nel tuo account.")),
      ],
    },
    {
      id: "ship", on: true, icon: "truck", title: W("Wysyłka i zwroty", "Shipping and returns", "Spedizioni e resi"),
      items: [
        I("where", W("Dokąd wysyłacie?", "Where do you ship?", "Dove spedite?"), W("Do Polski i do Unii Europejskiej. Koszty i terminy są na stronie wysyłki i przy zamówieniu.", "To Poland and the European Union. Costs and times are on the shipping page and at checkout.", "In Polonia e nell'Unione europea. Costi e tempi sono nella pagina spedizioni e al checkout.")),
        I("track", W("Jak śledzić paczkę?", "How do I track my parcel?", "Come seguo il pacco?"), W("Gdy paczka wyjdzie, dostaniesz e-mail z numerem przesyłki. Status zamówienia widzisz też w koncie.", "When the parcel leaves you get an e-mail with the tracking number. You also see the order status in your account.", "Quando il pacco parte ricevi un'e-mail con il numero di tracciamento. Lo stato dell'ordine è anche nel tuo account.")),
        I("ret", W("Czy mogę zwrócić rzecz?", "Can I return a piece?", "Posso restituire un capo?"), W("Tak, zgodnie z zasadami na stronie wysyłki i zwrotów. Napisz do nas, zanim odeślesz paczkę.", "Yes, following the rules on the shipping and returns page. Write to us before you send the parcel back.", "Sì, secondo le regole della pagina spedizioni e resi. Scrivici prima di rispedire il pacco.")),
      ],
    },
    {
      id: "size", on: true, icon: "heart", title: W("Rozmiary i dopasowanie", "Sizes and fit", "Taglie e vestibilità"),
      items: [
        I("label", W("Rozmiar na metce się zgadza?", "Can I trust the size on the label?", "Posso fidarmi della taglia in etichetta?"), W("Bardziej wierz wymiarom niż metce: dawne rozmiary są zwykle mniejsze. Przewodnik po rozmiarach jest na każdej karcie.", "Trust the measurements more than the label: older sizes usually run small. The size guide is on every piece.", "Fidati più delle misure che dell'etichetta: le taglie di una volta sono di solito più piccole. La guida alle taglie è su ogni scheda.")),
        I("meas", W("Jak się zmierzyć?", "How do I measure myself?", "Come prendo le misure?"), W("Zapisz swoje wymiary w koncie: przy każdej rzeczy zobaczysz, jak pasuje do ciebie.", "Save your measurements in your account: each piece will tell you how it compares to you.", "Salva le tue misure nell'account: ogni capo ti dirà come ti sta rispetto a te.")),
        I("fit", W("Co to jest przymierzalnia 3D?", "What is the 3D fitting room?", "Cos'è il camerino 3D?"), W("Manekin z twoimi wymiarami, na który zakładasz rzeczy z butiku, aby zobaczyć sylwetkę.", "A mannequin with your measurements that wears pieces from the boutique, so you can see the silhouette.", "Un manichino con le tue misure che indossa i capi della boutique, per vedere la silhouette.")),
      ],
    },
    {
      id: "astro", on: true, icon: "venus", title: W("Astrologia", "Astrology", "Astrologia"),
      items: [
        I("venus", W("Co to jest mój znak Wenus?", "What is my Venus sign?", "Cos'è il mio segno di Venere?"), W("Znak, w którym była Wenus, gdy się urodziłaś lub urodziłeś. Darmowy paszport liczy go z daty, godziny i miasta urodzenia.", "The sign Venus was in when you were born. The free passport calculates it from your date, time and city of birth.", "Il segno in cui si trovava Venere quando sei nato. Il passaporto gratuito lo calcola da data, ora e città di nascita.")),
        I("time", W("Nie znam godziny urodzenia. Co wtedy?", "I don't know my birth time. What then?", "Non conosco l'ora di nascita. E allora?"), W("Wenus zwykle nie zmienia znaku w ciągu dnia, więc wynik jest prawie zawsze poprawny. Ascendent wymaga godziny.", "Venus rarely changes sign within a day, so the result is almost always right. The ascendant needs the time.", "Venere raramente cambia segno nello stesso giorno, quindi il risultato è quasi sempre giusto. L'ascendente richiede l'ora.")),
        I("read", W("Jak działają płatne odczyty?", "How do paid readings work?", "Come funzionano le letture a pagamento?"), W("Wybierasz odczyt, podajesz dane urodzenia i płacisz. Gotowy odczyt pojawia się w koncie i przychodzi e-mailem.", "You choose a reading, give your birth details and pay. The finished reading appears in your account and arrives by e-mail.", "Scegli la lettura, inserisci i dati di nascita e paghi. La lettura pronta appare nell'account e arriva per e-mail.")),
      ],
    },
    {
      id: "pay", on: true, icon: "shield", title: W("Płatności", "Payments", "Pagamenti"),
      items: [
        I("how", W("Jak mogę zapłacić?", "How can I pay?", "Come posso pagare?"), W("Metodami pokazanymi przy zamówieniu. Przy przelewie dane widzisz na ekranie i w e-mailu.", "With the methods offered at checkout. For a bank transfer the details are on screen and in the e-mail.", "Con i metodi offerti al checkout. Per il bonifico i dati sono sullo schermo e nell'e-mail.")),
        I("cur", W("W jakiej walucie są ceny?", "Which currency are the prices in?", "In che valuta sono i prezzi?"), W("W złotych; ceny w euro liczymy po kursie NBP, chyba że rzecz ma własną cenę w euro.", "In złoty; euro prices follow the NBP rate unless a piece has its own euro price.", "In złoty; i prezzi in euro seguono il cambio NBP, salvo che il capo abbia un prezzo in euro proprio.")),
      ],
    },
    {
      id: "acc", on: true, icon: "account", title: W("Konto i prywatność", "Account and privacy", "Account e privacy"),
      items: [
        I("data", W("Jak pobrać lub usunąć moje dane?", "How do I download or delete my data?", "Come scarico o cancello i miei dati?"), W("W koncie, w Ustawieniach, sekcja Twoje dane: pobierzesz wszystko w jednym pliku albo wyślesz prośbę o usunięcie.", "In your account, under Settings › Your data: download everything in one file or send a request to delete it.", "Nel tuo account, in Impostazioni › I tuoi dati: scarica tutto in un file oppure invia una richiesta di cancellazione.")),
        I("mail", W("Jak wypisać się z newslettera?", "How do I leave the newsletter?", "Come mi disiscrivo dalla newsletter?"), W("Link do wypisania jest na dole każdego e-maila.", "The unsubscribe link is at the bottom of every e-mail.", "Il link per disiscriverti è in fondo a ogni e-mail.")),
      ],
    },
  ],
};

const s = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const l3 = (v: unknown): L3 => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { pl: s(o.pl), en: s(o.en), it: s(o.it) };
};
export function normalizeHelp(v: unknown): HelpSettings {
  if (!v || typeof v !== "object") return HELP_DEFAULT;
  const o = v as Record<string, unknown>;
  const cats = Array.isArray(o.cats)
    ? o.cats.slice(0, 30).map((c, i) => {
        const x = (c ?? {}) as Record<string, unknown>;
        return {
          id: s(x.id, `c${i}`),
          on: x.on !== false,
          icon: s(x.icon, "star"),
          title: l3(x.title),
          items: Array.isArray(x.items) ? x.items.slice(0, 60).map((it, j) => { const y = (it ?? {}) as Record<string, unknown>; return { id: s(y.id, `q${j}`), on: y.on !== false, q: l3(y.q), a: l3(y.a) }; }) : [],
        };
      })
    : HELP_DEFAULT.cats;
  return { intro: l3(o.intro ?? HELP_DEFAULT.intro), contact: o.contact !== false, cats };
}
export const say = (v: L3, locale: string) => v[locale as keyof L3] || v.en || v.pl || "";
