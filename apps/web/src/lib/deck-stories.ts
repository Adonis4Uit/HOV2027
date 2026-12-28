/** N98: the story of every ready deck, for the page «The decks» (/tarot/decks). No imports. A deck made in the dashboard has no story: its description is shown. */
type T3 = { pl: string; en: string; it: string };
export type DeckStory = { /** When it was made. */ year: string; /** Who and where. */ by: T3; story: T3; /** What its cards look like. */ look: T3; /** For whom and for which questions. */ good: T3; /** An old deck: public domain. */ old?: boolean };
const t = (pl: string, en: string, it: string): T3 => ({ pl, en, it });

export const DECK_STORIES: Record<string, DeckStory> = {
  venus: {
    year: "2026", by: t("House of Venus, Warszawa", "House of Venus, Warsaw", "House of Venus, Varsavia"),
    story: t("Nasza własna talia. Arcana Większe mają swoje imiona: Atelier, Jedwabny Welon, Para. Każda karta mówi o tym, co nosisz, i o tym, co czujesz.", "Our own deck. The major arcana have names of their own: the Atelier, the Silk Veil, the Couple. Every card speaks of what you wear and of what you feel.", "Il nostro mazzo. Gli arcani maggiori hanno nomi propri: l'Atelier, il Velo di Seta, la Coppia. Ogni carta parla di quello che indossi e di quello che senti."),
    look: t("Miękkie światło, tkaniny, kobiety z charakterem.", "Soft light, fabrics, women with character.", "Luce morbida, tessuti, donne con carattere."),
    good: t("Do pytań o siebie, o miłość i o styl.", "For questions about yourself, love and style.", "Per domande su di te, sull'amore e sullo stile."),
  },
  rws: {
    year: "1909", old: true, by: t("Pamela Colman Smith i Arthur Edward Waite, Londyn", "Pamela Colman Smith and Arthur Edward Waite, London", "Pamela Colman Smith e Arthur Edward Waite, Londra"),
    story: t("Najbardziej znana talia świata. Pamela Colman Smith narysowała 78 scen w kilka miesięcy. Także małe arcana opowiadają tu historie: wcześniej prawie zawsze pokazywały tylko znaki. Prawie każda współczesna talia pochodzi od niej.", "The best known deck in the world. Pamela Colman Smith drew 78 scenes in a few months. Here the minor cards tell stories too: before, they almost always showed only the signs. Almost every modern deck descends from hers.", "Il mazzo più famoso del mondo. Pamela Colman Smith disegnò 78 scene in pochi mesi. Qui anche gli arcani minori raccontano una storia: prima mostravano quasi sempre solo i segni. Quasi tutti i mazzi moderni vengono dal suo."),
    look: t("Czarny kontur, płaskie kolory, wyraźne gesty.", "Black outlines, flat colours, clear gestures.", "Contorno nero, colori piatti, gesti chiari."),
    good: t("Do nauki i do każdego pytania: obrazy mówią same.", "For learning and for any question: the pictures speak for themselves.", "Per imparare e per ogni domanda: le immagini parlano da sole."),
  },
  marseille: {
    year: "1701–1715", old: true, by: t("Jean Dodal, Lyon", "Jean Dodal, Lyon", "Jean Dodal, Lione"),
    story: t("Jedna z najstarszych zachowanych talii marsylskich, wycięta w drewnie i malowana przez szablon. Oryginał jest w Bibliothèque nationale de France. Śmierć nie ma tu podpisu, a Głupiec nie ma numeru.", "One of the oldest surviving Marseille decks, cut in wood and coloured through stencils. The original is in the Bibliothèque nationale de France. Death carries no name here, and the Fool has no number.", "Uno dei più antichi mazzi marsigliesi arrivati fino a noi, inciso nel legno e colorato con le mascherine. L'originale è alla Bibliothèque nationale de France. Qui la Morte non ha nome e il Matto non ha numero."),
    look: t("Czerwień, granat, żółć i zieleń na surowym papierze. Małe arcana pokazują tylko znaki: kielichy, buławy, monety i miecze.", "Red, dark blue, yellow and green on rough paper. The minor cards show only the signs: cups, wands, coins and swords.", "Rosso, blu scuro, giallo e verde su carta grezza. Gli arcani minori mostrano solo i segni: coppe, bastoni, denari e spade."),
    good: t("Do pytań konkretnych, gdy chcesz odpowiedzi bez ozdób.", "For practical questions, when you want an answer without ornaments.", "Per domande concrete, quando vuoi una risposta senza ornamenti."),
  },
  "sola-busca": {
    year: "1491", old: true, by: t("Przypisywana Nicoli di maestro Antonio z Ankony", "Attributed to Nicola di maestro Antonio of Ancona", "Attribuito a Nicola di maestro Antonio d'Ancona"),
    story: t("Najstarsza zachowana w całości talia 78 kart. Miedzioryty z renesansowych Włoch, dziś w Pinacoteca di Brera w Mediolanie. Zamiast zwykłych arcanów większych idą tu wojownicy i bohaterowie starożytności. Fotografie tych kart były w British Museum od 1907 roku i kilka scen z talii z 1909 roku jest do nich bardzo podobnych.", "The oldest complete deck of 78 cards. Engravings from Renaissance Italy, today in the Pinacoteca di Brera in Milan. Instead of the usual major arcana, warriors and heroes of antiquity walk here. Photographs of these cards were in the British Museum from 1907, and some scenes of the 1909 deck look very much like them.", "Il più antico mazzo completo di 78 carte. Incisioni dell'Italia del Rinascimento, oggi alla Pinacoteca di Brera, a Milano. Al posto dei soliti arcani maggiori sfilano guerrieri ed eroi dell'antichità. Le fotografie di queste carte erano al British Museum dal 1907, e alcune scene del mazzo del 1909 somigliano molto a loro."),
    look: t("Drobna kreska miedziorytu, farby roślinne, niebo jak z fresku.", "The fine line of engraving, plant colours, a sky like a fresco.", "Il segno sottile dell'incisione, colori vegetali, un cielo da affresco."),
    good: t("Do pytań o odwagę, o walkę i o to, co powtarza się od pokoleń.", "For questions about courage, about struggle and about what repeats over generations.", "Per domande sul coraggio, sulla lotta e su ciò che si ripete di generazione in generazione."),
  },
  "noir-deco": {
    year: "2026", by: t("House of Venus", "House of Venus", "House of Venus"),
    story: t("Wieczór, orkiestra i czarna laka. Talia pełna długich sukien ze złotego lamé, wachlarzy i luster.", "An evening, an orchestra and black lacquer. A deck full of long gold lamé gowns, fans and mirrors.", "Una sera, un'orchestra e lacca nera. Un mazzo pieno di lunghi abiti in lamé dorato, ventagli e specchi."),
    look: t("Czerń, złoto i bakłażan, geometria art déco.", "Black, gold and aubergine, art déco geometry.", "Nero, oro e melanzana, geometrie art déco."),
    good: t("Do pytań o ambicję, uwodzenie i ważne wieczory.", "For questions about ambition, seduction and evenings that matter.", "Per domande su ambizione, seduzione e serate importanti."),
  },
  celeste: {
    year: "2026", by: t("House of Venus", "House of Venus", "House of Venus"),
    story: t("Noc, w której wszystko jest spokojniejsze. Na każdej karcie widać gwiazdozbiór i Księżyc.", "The night in which everything is calmer. Every card has a constellation and a Moon.", "La notte in cui tutto è più calmo. Su ogni carta ci sono una costellazione e la Luna."),
    look: t("Granat, barwinek i srebro, welony z gwiazd.", "Midnight blue, periwinkle and silver, veils of stars.", "Blu notte, pervinca e argento, veli di stelle."),
    good: t("Do snów, przeczuć i pytań zadawanych przed snem.", "For dreams, hunches and the questions asked before sleep.", "Per i sogni, i presentimenti e le domande che si fanno prima di dormire."),
  },
  angels: {
    year: "2026", by: t("House of Venus", "House of Venus", "House of Venus"),
    story: t("Te same karty, ale opowiedziane łagodnie: każdą postacią jest anioł, który nie ocenia.", "The same cards, told gently: every figure is an angel, and none of them judges.", "Le stesse carte, raccontate con dolcezza: ogni figura è un angelo, e nessuno giudica."),
    look: t("Perłowa biel, pudrowy róż i złoto, wszędzie pióra.", "Pearl white, powder pink and gold, feathers everywhere.", "Bianco perla, rosa cipria e oro, piume ovunque."),
    good: t("Na trudniejsze dni i dla kogoś, kto boi się kart.", "For harder days, and for somebody who is afraid of the cards.", "Per i giorni difficili e per chi ha paura delle carte."),
  },
  "rose-baroque": {
    year: "2026", by: t("House of Venus", "House of Venus", "House of Venus"),
    story: t("Ogród różany, koronki i światło popołudnia. Talia dla kogoś, kto lubi, gdy jest za dużo piękna.", "A rose garden, lace and afternoon light. A deck for anyone who likes a little too much beauty.", "Un giardino di rose, pizzi e luce del pomeriggio. Un mazzo per chi ama un po' troppa bellezza."),
    look: t("Stary róż, kość słoniowa i złote ramy z muszlami.", "Old rose, ivory and golden frames with shells.", "Rosa antico, avorio e cornici dorate con conchiglie."),
    good: t("Do pytań o miłość, przyjemność i o to, co sobie dajesz.", "For questions about love, pleasure and what you give yourself.", "Per domande su amore, piacere e su quello che ti concedi."),
  },
  "atelier-sketch": {
    year: "2026", by: t("House of Venus", "House of Venus", "House of Venus"),
    story: t("Szkicownik z pracowni krawieckiej: parę kresek tuszem, trochę akwareli i już widać suknię.", "The sketchbook of a dressmaker's studio: a few strokes of ink, some watercolour, and the dress is already there.", "Il quaderno di una sartoria: pochi tratti d'inchiostro, un po' d'acquerello, e l'abito si vede già."),
    look: t("Kremowy papier, brązowy tusz, róż i szałwia.", "Cream paper, brown ink, rose and sage.", "Carta crema, inchiostro bruno, rosa e salvia."),
    good: t("Do nowych pomysłów i do tego, co dopiero powstaje.", "For new ideas and for what is only just beginning.", "Per le idee nuove e per ciò che sta appena nascendo."),
  },
  liberty: {
    year: "2026", by: t("House of Venus", "House of Venus", "House of Venus"),
    story: t("Długie linie, włosy jak rzeka i kwiaty, które stają się ramą. Hołd dla plakatów secesji.", "Long lines, hair like a river and flowers that turn into a frame. A homage to the posters of Art Nouveau.", "Linee lunghe, capelli come un fiume e fiori che diventano cornice. Un omaggio ai manifesti liberty."),
    look: t("Szałwia, miód, pudrowy róż i ciemny kontur.", "Sage, honey, powder pink and a dark outline.", "Salvia, miele, rosa cipria e contorno scuro."),
    good: t("Do pytań o rozkwit, twórczość i cierpliwość.", "For questions about blooming, creativity and patience.", "Per domande su fioritura, creatività e pazienza."),
  },
  porcelain: {
    year: "2026", by: t("House of Venus", "House of Venus", "House of Venus"),
    story: t("Cała talia malowana jednym kolorem, jak stary serwis z kredensu. Złote jest tylko to, co naprawdę ważne.", "A whole deck painted in one colour, like an old service from the sideboard. Only what truly matters is gold.", "Un mazzo intero dipinto con un solo colore, come un vecchio servizio della credenza. D'oro c'è solo ciò che conta davvero."),
    look: t("Kobalt na białej porcelanie, cienka złota linia.", "Cobalt on white porcelain, a thin gold line.", "Cobalto su porcellana bianca, un filo d'oro."),
    good: t("Do pytań o dom, rodzinę i o rzeczy kruche.", "For questions about home, family and fragile things.", "Per domande su casa, famiglia e cose fragili."),
  },
  editorial: {
    year: "2026", by: t("House of Venus", "House of Venus", "House of Venus"),
    story: t("Tarot jak sesja zdjęciowa: prawdziwe tkaniny, malowane tło i jedno światło z boku.", "Tarot as a photo shoot: real fabrics, a painted backdrop and a single light from the side.", "I tarocchi come un servizio fotografico: tessuti veri, un fondale dipinto e una sola luce di lato."),
    look: t("Fotografia, śliwka, bordo i piasek na jasnym marginesie.", "Photography, plum, burgundy and sand on a pale margin.", "Fotografia, prugna, bordeaux e sabbia su un margine chiaro."),
    good: t("Do pytań o wizerunek, pracę i o to, jak widzą cię inni.", "For questions about image, work and how others see you.", "Per domande su immagine, lavoro e su come ti vedono gli altri."),
  },
};
