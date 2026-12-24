/**
 * Vintage near you (idea 44 of N48, switch «vintageNear»): shops, markets and menders in Poland. The addresses were gathered in December 2026 from
 * the pages of the places, of their cities and of magazines. Admin › Journal hides one, corrects it or adds others (setting «vintage_places»).
 */
export type L3 = { pl: string; en: string; it: string };
export const V_KINDS = ["market", "shop", "repair"] as const;
export type VKind = (typeof V_KINDS)[number];
/** Days of the week (0 = Sunday), which one of the month (−1 = the last), from which month to which one. */
export type When = { d: number[]; nth?: number; m?: [number, number] };
export type VPlace = { id: string; kind: VKind; city: string; name: string; addr: string; open?: Partial<L3>; what?: Partial<L3>; when?: When; url?: string };
export type VintagePlaces = { off: string[]; own: VPlace[] };
export const CHECKED = "2026-12-24";
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });

export const V_CITIES: { id: string; name: L3; at: [number, number] }[] = [
  { id: "warszawa", name: l("Warszawa", "Warsaw", "Varsavia"), at: [52.2297, 21.0122] }, { id: "krakow", name: l("Kraków", "Kraków", "Cracovia"), at: [50.0614, 19.9366] },
  { id: "wroclaw", name: l("Wrocław", "Wrocław", "Breslavia"), at: [51.1079, 17.0385] }, { id: "poznan", name: l("Poznań", "Poznań", "Poznań"), at: [52.4064, 16.9252] },
  { id: "gdansk", name: l("Gdańsk", "Gdańsk", "Danzica"), at: [54.352, 18.6466] }, { id: "lodz", name: l("Łódź", "Łódź", "Łódź"), at: [51.7592, 19.456] },
  { id: "slask", name: l("Katowice i Bytom", "Katowice and Bytom", "Katowice e Bytom"), at: [50.2849, 18.9718] }, { id: "lublin", name: l("Lublin", "Lublin", "Lublino"), at: [51.2465, 22.5684] },
  { id: "rzeszow", name: l("Rzeszów", "Rzeszów", "Rzeszów"), at: [50.0412, 21.9991] },
];

export const V_PLACES: VPlace[] = [
  // Warsaw
  { id: "kolo", kind: "market", city: "warszawa", name: "Bazar na Kole", addr: "ul. Obozowa 99", when: { d: [6, 0] }, open: l("w soboty i niedziele, od świtu; najlepiej być między 8 a 11", "Saturdays and Sundays from dawn; the best hours are 8 to 11", "sabato e domenica dall'alba; le ore migliori sono dalle 8 alle 11"), what: l("Najbardziej znany targ staroci w mieście: biżuteria, porcelana, meble. Oryginały leżą obok kopii.", "The best known flea market in town: jewellery, porcelain, furniture. Originals lie next to copies.", "Il mercato delle pulci più noto della città: gioielli, porcellane, mobili. Gli originali stanno accanto alle copie.") },
  { id: "olimpia", kind: "market", city: "warszawa", name: "Bazar Olimpia", addr: "ul. Górczewska 56/60", when: { d: [0] }, open: l("w niedziele rano", "Sunday mornings", "la domenica mattina"), what: l("Wszystko naraz, także ubrania i płyty. Trzeba szperać.", "A bit of everything, clothes and records too. You have to dig.", "Un po' di tutto, anche vestiti e dischi. Bisogna frugare.") },
  { id: "falenica", kind: "market", city: "warszawa", name: "Falenicka Giełda Staroci", addr: "ul. Trocinowa 1", when: { d: [0], nth: 2 }, open: l("druga niedziela miesiąca, 8–15", "second Sunday of the month, 8–15", "seconda domenica del mese, 8–15"), what: l("Około 150 stoisk: starocie, bibeloty, biżuteria.", "About 150 stalls: antiques, small things, jewellery.", "Circa 150 banchi: anticaglie, piccoli oggetti, gioielli.") },
  { id: "vintage-store", kind: "shop", city: "warszawa", name: "Vintage Store", addr: "ul. Dobra 56/66, budynek BUW", what: l("Lata 70., 80. i 90. w budynku Biblioteki Uniwersyteckiej: wełna, trencze, jedwabne bombery.", "The seventies, eighties and nineties in the University Library: wool, trench coats, silk bombers.", "Anni Settanta, Ottanta e Novanta nella Biblioteca Universitaria: lana, trench, bomber di seta.") },
  { id: "baza", kind: "shop", city: "warszawa", name: "Baza Vintage", addr: "ul. Polna 30A, wejście od al. Armii Ludowej", url: "https://www.bazavintage.pl", open: l("pon.–pt. 12–19, sob. 12–18", "Mon–Fri 12–19, Sat 12–18", "lun–ven 12–19, sab 12–18"), what: l("Dżins, marynarki i skóry z lat 80. i 90.", "Denim, blazers and leather from the eighties and nineties.", "Denim, giacche e pelle degli anni Ottanta e Novanta.") },
  { id: "pracownia", kind: "shop", city: "warszawa", name: "Pracownia Vintage", addr: "pl. Konstytucji 5 i ul. Mickiewicza 24", what: l("Dwa adresy z ubraniami i dodatkami na każdą okazję.", "Two addresses with clothes and accessories for every occasion.", "Due indirizzi con vestiti e accessori per ogni occasione.") },
  { id: "crush", kind: "shop", city: "warszawa", name: "Crush", addr: "ul. Dąbrowskiego 20", what: l("Na Mokotowie: pojedyncze, starannie wybrane sztuki.", "In Mokotów: single pieces, carefully chosen.", "A Mokotów: capi unici, scelti con cura.") },
  { id: "dunka", kind: "shop", city: "warszawa", name: "Dunka", addr: "ul. Elektryczna 2/2a, wejście od ul. Zajęczej", what: l("Mały wybór skandynawskich marek: marynarki, swetry, koszule.", "A small choice of Scandinavian labels: blazers, jumpers, shirts.", "Una piccola scelta di marchi scandinavi: giacche, maglioni, camicie.") },
  { id: "avalonia", kind: "shop", city: "warszawa", name: "Avalonia Vintage", addr: "Elektrownia Powiśle, ul. Dobra 42, poziom 1", what: l("Kurtki dla kolekcjonerów i rzeczy znanych projektantów.", "Collectors' jackets and pieces by well-known designers.", "Giacche da collezione e capi di stilisti famosi.") },
  { id: "retrospekcja", kind: "shop", city: "warszawa", name: "Retrospekcja", addr: "ul. Bitwy Warszawskiej 1920 r. 4", what: l("Ubrania między książkami i szkłem z PRL-u.", "Clothes among books and glass from the Polish People's Republic.", "Vestiti tra libri e vetri della Polonia di una volta.") },
  { id: "centrum-szycia", kind: "repair", city: "warszawa", name: "Pracownia Barbary Fiszer", addr: "ul. Marszałkowska 111A/604", url: "https://centrumszycia.pl", open: l("pon.–pt. 12–18", "Mon–Fri 12–18", "lun–ven 12–18"), what: l("Od 1985 roku: cerowanie artystyczne, zamki, przeróbki skór i futer.", "Since 1985: invisible darning, zips, leather and fur altered.", "Dal 1985: rammendo invisibile, cerniere, modifiche a pelle e pellicce.") },
  { id: "ana-tailor", kind: "repair", city: "warszawa", name: "Ana Tailor", addr: "ul. Leszno 9", url: "http://www.anatailor.pl", what: l("Przetarcia, rozdarcia i dziury w swetrach, poprawki krawieckie.", "Worn spots, tears and holes in jumpers, alterations.", "Tessuti consumati, strappi e buchi nei maglioni, modifiche sartoriali.") },
  { id: "woshwosh", kind: "repair", city: "warszawa", name: "WoshWosh", addr: "ul. Solec 81B lok. P60 i ul. Międzyborska 65", url: "https://woshwosh.com", what: l("Czyszczenie i renowacja butów; można je też wysłać z innego miasta.", "Shoes cleaned and restored; they can also be sent from another town.", "Scarpe pulite e rimesse a nuovo; si possono anche spedire da un'altra città.") },
  // Kraków
  { id: "hala-targowa", kind: "market", city: "krakow", name: "Giełda staroci pod Halą Targową", addr: "ul. Grzegórzecka 3", when: { d: [0] }, open: l("w niedziele, od świtu do ok. 13", "Sundays, from dawn to about 13", "la domenica, dall'alba alle 13 circa"), what: l("Najważniejszy targ w Krakowie: biżuteria, książki, monety, pamiątki z PRL-u.", "The main market of Kraków: jewellery, books, coins, keepsakes of the old days.", "Il mercato più importante di Cracovia: gioielli, libri, monete, ricordi di una volta.") },
  { id: "plac-nowy", kind: "market", city: "krakow", name: "Plac Nowy", addr: "Kazimierz", when: { d: [0] }, open: l("ubrania w niedziele rano, starocie w soboty", "clothes on Sunday morning, antiques on Saturday", "vestiti la domenica mattina, anticaglie il sabato"), what: l("Stragany z ubraniami w sercu Kazimierza.", "Clothes stalls in the heart of Kazimierz.", "Banchi di vestiti nel cuore di Kazimierz.") },
  { id: "balicka", kind: "market", city: "krakow", name: "Giełda Staroci Balicka", addr: "ul. Balicka 56", when: { d: [6, 0] }, open: l("sob. 9–14, niedz. 7–14", "Sat 9–14, Sun 7–14", "sab 9–14, dom 7–14"), what: l("Meble, obrazy, ceramika.", "Furniture, paintings, ceramics.", "Mobili, quadri, ceramica.") },
  { id: "kex", kind: "shop", city: "krakow", name: "Kex Vintage Store", addr: "ul. Starowiślna 43", what: l("Skóry, dżins, wzorzyste sukienki, garnitury. Krakowski klasyk.", "Leather, denim, printed dresses, suits. A Kraków classic.", "Pelle, denim, abiti fantasia, completi. Un classico di Cracovia.") },
  { id: "flaming", kind: "shop", city: "krakow", name: "Flaming Vintage Shop", addr: "ul. Starowiślna 16", what: l("Kilka kroków od Kexu: oba sklepy na jeden spacer.", "A few steps from Kex: both shops in one walk.", "A pochi passi da Kex: due negozi in una passeggiata.") },
  { id: "flyin", kind: "shop", city: "krakow", name: "Flyin' Vintage", addr: "ul. Grodzka 61", what: l("Pod samym Wawelem.", "Right below Wawel castle.", "Proprio sotto il castello del Wawel.") },
  { id: "pavilon", kind: "shop", city: "krakow", name: "Pavilon Vintage Classics", addr: "ul. Stradomska 11, w podwórzu", open: l("pon.–sob. 11–18", "Mon–Sat 11–18", "lun–sab 11–18"), what: l("Od lat 30. do 80.: sukienki, kapelusze, sztuczna biżuteria.", "From the thirties to the eighties: dresses, hats, costume jewellery.", "Dagli anni Trenta agli Ottanta: abiti, cappelli, bigiotteria.") },
  { id: "tatar", kind: "repair", city: "krakow", name: "Pracownia Moniki Tatar", addr: "al. Słowackiego 38", what: l("Poprawki, haft i cerowanie kaszmiru.", "Alterations, embroidery and darned cashmere.", "Modifiche, ricamo e rammendo del cashmere.") },
  { id: "mini-pay", kind: "repair", city: "krakow", name: "Mini-Pay", addr: "ul. Zwierzyniecka 8", what: l("Cerowanie wełny i kaszmiru, naprawa ubrań.", "Wool and cashmere darned, clothes mended.", "Rammendo di lana e cashmere, riparazione di vestiti.") },
  // Wrocław
  { id: "iglica", kind: "market", city: "wroclaw", name: "Targ Staroci pod Iglicą", addr: "ul. Wystawowa 1, przy Hali Stulecia", url: "https://halastulecia.pl", open: l("w wybrane weekendy, 8–16; daty w kalendarzu Hali Stulecia", "on chosen weekends, 8–16; the dates are in the calendar of the Centennial Hall", "in alcuni fine settimana, 8–16; le date sono nel calendario della Sala del Centenario"), what: l("Duży targ pod gołym niebem, wstęp wolny.", "A large open-air market, free entry.", "Un grande mercato all'aperto, ingresso libero.") },
  { id: "cindy", kind: "shop", city: "wroclaw", name: "Cindy Vintage", addr: "ul. Pomorska 15", what: l("Garnitury, sukienki i dodatki z lat 80. i 90.", "Suits, dresses and accessories from the eighties and nineties.", "Completi, abiti e accessori degli anni Ottanta e Novanta.") },
  { id: "rudy-biznes", kind: "shop", city: "wroclaw", name: "Rudy Biznes Vintage Shop", addr: "ul. Wita Stwosza 12A", what: l("Sklep vintage tuż przy Rynku.", "A vintage shop just off the main square.", "Un negozio vintage a due passi dalla piazza.") },
  { id: "straganik", kind: "shop", city: "wroclaw", name: "Vintage Straganik", addr: "ul. Chrobrego 6", what: l("Na Nadodrzu, dzielnicy małych pracowni.", "In Nadodrze, the district of small workshops.", "A Nadodrze, il quartiere delle piccole botteghe.") },
  { id: "bazar-miejski", kind: "shop", city: "wroclaw", name: "Bazar Miejski", addr: "ul. Brodatego 11", what: l("Wieszaki, które wynajmują mieszkańcy: każdy sprzedaje swoje.", "Rails rented by the people of the city: everyone sells her own.", "Stand affittati dagli abitanti: ognuno vende le proprie cose.") },
  // Poznań
  { id: "m1", kind: "market", city: "poznan", name: "Pchli Targ przy M1", addr: "ul. Szwajcarska 14, parking", when: { d: [0] }, open: l("w niedziele, 6–14", "Sundays, 6–14", "la domenica, 6–14"), what: l("Drugi adres tego samego targu: Komorniki, ul. Głogowska 432.", "The same market has a second address: Komorniki, ul. Głogowska 432.", "Lo stesso mercato ha un secondo indirizzo: Komorniki, ul. Głogowska 432.") },
  { id: "antyki-komorniki", kind: "market", city: "poznan", name: "Giełda Antyków", addr: "Komorniki, ul. Głogowska 432, parking Auchan", when: { d: [6], nth: 2 }, open: l("druga sobota miesiąca, 6–14", "second Saturday of the month, 6–14", "secondo sabato del mese, 6–14"), what: l("Antyki i drobiazgi od kolekcjonerów.", "Antiques and small things from collectors.", "Antichità e piccoli oggetti dei collezionisti.") },
  { id: "archiwum", kind: "shop", city: "poznan", name: "Archiwum Vintage", addr: "ul. Polna 23", url: "https://www.archiwumvintage.com", what: l("Butik z wybranymi rzeczami z różnych stron świata.", "A boutique with chosen pieces from around the world.", "Una boutique con capi scelti da varie parti del mondo.") },
  { id: "loo", kind: "shop", city: "poznan", name: "Laboratorium Loo", addr: "al. Marcinkowskiego 20", url: "https://www.laboratorium-loo.pl", what: l("Second hand i vintage w samym centrum.", "Second hand and vintage in the very centre.", "Seconda mano e vintage in pieno centro.") },
  { id: "street90", kind: "shop", city: "poznan", name: "90 Street Vintage Shop", addr: "ul. Rybaki 13", open: l("śr.–pt. 13–18, sob. 13–17", "Wed–Fri 13–18, Sat 13–17", "mer–ven 13–18, sab 13–17"), what: l("Lata 90., tak jak w nazwie.", "The nineties, as the name says.", "Gli anni Novanta, come dice il nome.") },
  { id: "vfriends", kind: "shop", city: "poznan", name: "Vintage&Friends", addr: "ul. Zwierzyniecka 15", what: l("Na Jeżycach, obok starego zoo.", "In Jeżyce, next to the old zoo.", "A Jeżyce, accanto al vecchio zoo.") },
  // Gdańsk
  { id: "oliwa", kind: "market", city: "gdansk", name: "Pchli Targ w Oliwie", addr: "Rynek w Oliwie, ul. Polanki 1A", when: { d: [0], m: [5, 9] }, open: l("w niedziele od maja do września, 9–15", "Sundays from May to September, 9–15", "la domenica da maggio a settembre, 9–15"), what: l("Letnie niedziele w Oliwie, blisko parku.", "Summer Sundays in Oliwa, near the park.", "Le domeniche d'estate a Oliwa, vicino al parco.") },
  { id: "forever", kind: "shop", city: "gdansk", name: "Vintage For Ever", addr: "ul. Szeroka 44/45", url: "https://www.vintageforever.pl", what: l("Wełna, kaszmir i jedwab z lat 60.–90. na Starym Mieście.", "Wool, cashmere and silk from the sixties to the nineties, in the old town.", "Lana, cashmere e seta dagli anni Sessanta ai Novanta, nel centro storico.") },
  // Łódź
  { id: "ceglana", kind: "market", city: "lodz", name: "Pchli targ Dolna–Ceglana", addr: "Bałuty, między ul. Zgierską a ul. Dolną", when: { d: [6] }, open: l("od wtorku do soboty rano; najwięcej sprzedawców w soboty", "Tuesday to Saturday morning; most sellers on Saturday", "da martedì a sabato mattina; il sabato ci sono più banchi"), what: l("Targ na Bałutach, czynny prawie przez cały tydzień.", "A market in Bałuty, there almost all week.", "Un mercato nel quartiere Bałuty, quasi tutta la settimana.") },
  { id: "wieszak", kind: "shop", city: "lodz", name: "Łódzki Wieszak", addr: "ul. Legionów 38", url: "https://www.lodzkiwieszak.pl", what: l("Sukienki, marynarki, płaszcze; także sklep w sieci.", "Dresses, blazers, coats; also an online shop.", "Abiti, giacche, cappotti; anche negozio online.") },
  { id: "cukier-puder", kind: "shop", city: "lodz", name: "Cukier Puder", addr: "ul. Roosevelta 10C", what: l("Dżins i bombery z lat 80. i 90.", "Denim and bombers from the eighties and nineties.", "Denim e bomber degli anni Ottanta e Novanta.") },
  // Katowice and Bytom
  { id: "bytom", kind: "market", city: "slask", name: "Bytomski Jarmark Staroci", addr: "Bytom, ul. Frycza-Modrzewskiego 3, stadion Szombierki", when: { d: [5, 6], nth: 1 }, open: l("pierwszy piątek i sobota miesiąca, 7–15", "first Friday and Saturday of the month, 7–15", "primo venerdì e sabato del mese, 7–15"), what: l("Jeden z największych targów staroci w kraju.", "One of the largest flea markets in the country.", "Uno dei mercati delle pulci più grandi del Paese.") },
  { id: "second-turn", kind: "shop", city: "slask", name: "Second Turn", addr: "Katowice, ul. Słowackiego 27", what: l("Vintage kilka minut od dworca.", "Vintage a few minutes from the station.", "Vintage a pochi minuti dalla stazione.") },
  // Lublin, Rzeszów
  { id: "plac-zamkowy", kind: "market", city: "lublin", name: "Lubelska Giełda Staroci", addr: "Plac Zamkowy", when: { d: [0], nth: -1 }, open: l("ostatnia niedziela miesiąca, 7–14", "last Sunday of the month, 7–14", "ultima domenica del mese, 7–14"), what: l("Stoiska u stóp zamku.", "Stalls at the foot of the castle.", "Banchi ai piedi del castello.") },
  { id: "boutique-lublin", kind: "shop", city: "lublin", name: "Vintage Boutique", addr: "ul. Narutowicza 18", what: l("Mały butik z drugą ręką w centrum.", "A small second-hand boutique in the centre.", "Una piccola boutique di seconda mano in centro.") },
  { id: "rzeszow", kind: "market", city: "rzeszow", name: "Rzeszowskie Targi Staroci", addr: "ul. Lubelska 46", when: { d: [0], nth: 1 }, open: l("zwykle pierwsza niedziela miesiąca, do 12; wstęp 5 zł", "usually the first Sunday of the month, until 12; entry 5 zł", "di solito la prima domenica del mese, fino alle 12; ingresso 5 zł"), what: l("Starocie i rzeczy od kolekcjonerów.", "Antiques and collectors' things.", "Anticaglie e oggetti dei collezionisti.") },
];

const rec = (x: unknown): Record<string, unknown> => (x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const words = (x: unknown, max: number): Partial<L3> | undefined => { const o = rec(x), r: Partial<L3> = {}; for (const k of ["pl", "en", "it"] as const) if (typeof o[k] === "string" && o[k].trim()) r[k] = o[k].trim().slice(0, max); return Object.keys(r).length ? r : undefined; };
const str = (x: unknown, max: number) => (typeof x === "string" ? x.trim().slice(0, max) : "");
function whenOf(x: unknown): When | undefined {
  const o = rec(x), d = Array.isArray(o.d) ? [...new Set(o.d.filter((n): n is number => Number.isInteger(n) && n >= 0 && n <= 6))] : [], nth = Number(o.nth), m = Array.isArray(o.m) && o.m.length === 2 && o.m.every((n) => Number.isInteger(n) && n >= 1 && n <= 12) ? (o.m as [number, number]) : undefined;
  return d.length ? { d, ...(o.nth !== undefined && [1, 2, 3, 4, -1].includes(nth) ? { nth } : {}), ...(m ? { m } : {}) } : undefined;
}
export function normalizeVintage(x: unknown): VintagePlaces {
  const o = rec(x), own: VPlace[] = [];
  for (const r of Array.isArray(o.own) ? o.own.slice(0, 200) : []) {
    const p = rec(r), kind = V_KINDS.find((k) => k === p.kind), id = str(p.id, 40), city = str(p.city, 40), name = str(p.name, 80);
    if (!kind || !id || !city || !name || own.some((q) => q.id === id)) continue;
    const url = str(p.url, 300), open = words(p.open, 200), what = words(p.what, 300), when = whenOf(p.when);
    own.push({ id, kind, city, name, addr: str(p.addr, 160), ...(open ? { open } : {}), ...(what ? { what } : {}), ...(when ? { when } : {}), ...(/^https?:\/\//.test(url) ? { url } : {}) });
  }
  return { off: Array.isArray(o.off) ? o.off.filter((k): k is string => typeof k === "string").slice(0, 200) : [], own };
}
/** Everything the page shows: the places of the house (corrected when an own one has the same id) and the ones added in the dashboard. */
export const placesOf = (s: VintagePlaces): VPlace[] => [...V_PLACES.map((p) => s.own.find((o) => o.id === p.id) ?? p), ...s.own.filter((o) => !V_PLACES.some((p) => p.id === o.id))].filter((p) => !s.off.includes(p.id));

/** Days when a market usually rests: New Year, Easter, All Saints, Christmas. */
function rest(d: Date) {
  const y = d.getFullYear(), md = (d.getMonth() + 1) * 100 + d.getDate(); if ([101, 1101, 1225, 1226].includes(md)) return true;
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, k = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * k) / 451), n = h + k - 7 * m + 114;
  return md === Math.floor(n / 31) * 100 + (n % 31) + 1;
}
/** The next day a market is there, today included. Null when it has no fixed days. */
export function nextDay(w: When | undefined, from: Date): Date | null {
  if (!w) return null;
  for (let i = 0; i < 400; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 12), month = d.getMonth() + 1, day = d.getDate();
    if (!w.d.includes(d.getDay()) || rest(d) || (w.m && (w.m[0] <= w.m[1] ? month < w.m[0] || month > w.m[1] : month < w.m[0] && month > w.m[1]))) continue;
    if (w.nth === undefined) return d;
    if (w.nth > 0 ? Math.ceil(day / 7) === w.nth : new Date(d.getFullYear(), d.getMonth(), day + 7).getMonth() !== d.getMonth()) return d;
  }
  return null;
}
/** The city of the guide nearest to a point (km as the crow flies). */
export function nearestCity(lat: number, lon: number, ids: string[]) {
  const rad = Math.PI / 180; let best: { id: string; km: number } | null = null;
  for (const c of V_CITIES) { if (!ids.includes(c.id)) continue; const a = Math.sin(((c.at[0] - lat) * rad) / 2) ** 2 + Math.cos(lat * rad) * Math.cos(c.at[0] * rad) * Math.sin(((c.at[1] - lon) * rad) / 2) ** 2, km = 12742 * Math.asin(Math.sqrt(a)); if (!best || km < best.km) best = { id: c.id, km }; }
  return best;
}
