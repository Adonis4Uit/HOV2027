// The features of the twelve Venus signs: colours and patterns, colour mixes, fabrics and silhouette.
// GUIDE = the owner's wardrobe sheets of 22/12/2026 (colours read from the sheets), model 1.
// SOFT = the review of 24/12/2026 (model 2, the default): the same characters, no colour at full blast; Gemini is new.
// ORIGIN = what the site showed until that day (three colours and three fabrics per sign), kept to go back to.
import type { Sign } from "@hov/astro/zodiac";
import type { FabExtra, FabKind, FabricPart, Fab, L3, PalettePart, Swatch } from "./venus-traits";

const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const c = (hex: string, pl: string, en: string, it: string, x: Partial<Swatch> = {}): Swatch => ({ hex, name: l(pl, en, it), ...x });
const pat = (f: string) => ({ img: `/media/patterns/${f}.webp` });
const f = (sign: Sign) => (n: number, kind: FabKind, hex: string, pl: string, en: string, it: string, extra?: FabExtra): Fab => ({ name: l(pl, en, it), kind, hex, ...(extra ? { extra } : {}), img: `/media/fabrics/${sign}-${n}.webp` });

const ar = f("aries"), ta = f("taurus"), ge = f("gemini"), ca = f("cancer"), le = f("leo"), vi = f("virgo"), li = f("libra"), sc = f("scorpio"), sa = f("sagittarius"), cp = f("capricorn"), aq = f("aquarius"), pi = f("pisces");

export const GUIDE_PALETTE: Record<Sign, PalettePart> = {
  aries: {
    colours: [c("#C8162C", "Czerwień", "Red", "Rosso"), c("#FFFFFF", "Czysta biel", "Pure white", "Bianco puro"), c("#0B0B0C", "Głęboka czerń", "Deep black", "Nero profondo"), c("#C49466", "Ciepły kamel", "Warm camel", "Cammello caldo"), c("#3A3A3A", "Wzory zwierzęce", "Animal print", "Stampa animalier", pat("zebra")), c("#193EB1", "Kobalt", "Cobalt", "Cobalto")],
    core: [2, 0, 3], mixes: [[0, 2, 1], [5, 1, 3], [2, 4, 0], [3, 1, 5]],
    quote: l("Te barwy nie są obowiązkiem. Są Twoim magnesem.", "These colours are not a rule. They are your magnet.", "Questi colori non sono un obbligo. Sono la tua calamita."),
    text: l("Ogień i mocne kontrasty: czerwień, czerń i biel, a do nich kobalt, kamel i drapieżny wzór. Kolory, które wchodzą do pokoju pierwsze.", "Fire and sharp contrast: red, black and white, with cobalt, camel and a wild print. Colours that walk into the room first.", "Fuoco e contrasti netti: rosso, nero e bianco, con cobalto, cammello e una stampa selvaggia. Colori che entrano per primi nella stanza."),
  },
  taurus: {
    colours: [c("#425134", "Leśna zieleń", "Forest green", "Verde bosco"), c("#6E432B", "Ciepły brąz", "Warm brown", "Marrone caldo"), c("#9AA182", "Szałwia", "Sage", "Salvia"), c("#CDB89B", "Ciepły beż", "Warm beige", "Beige caldo"), c("#C9B79A", "Wzory botaniczne", "Botanical print", "Stampa botanica", pat("botanic")), c("#CF9284", "Brudny róż", "Dusty rose", "Rosa antico")],
    core: [1, 0, 3], mixes: [[0, 3, 5], [1, 2, 3], [0, 1, 4], [5, 3, 2]],
    quote: l("Ziemia, obfitość i spokój, który widać.", "Earth, abundance and a calm you can see.", "Terra, abbondanza e una calma che si vede."),
    text: l("Barwy ogrodu po deszczu: zieleń lasu, brąz, szałwia i beż, z odrobiną różu. Nie krzyczą, a zostają w pamięci.", "The colours of a garden after rain: forest green, brown, sage and beige with a touch of rose. They never shout, and they stay with you.", "I colori di un giardino dopo la pioggia: verde bosco, marrone, salvia e beige, con un tocco di rosa. Non gridano, eppure restano."),
  },
  gemini: {
    colours: [c("#E21691", "Magenta", "Magenta", "Magenta"), c("#F95822", "Oranż", "Orange", "Arancio"), c("#DBDF32", "Cytrynowy", "Citron", "Giallo cedro"), c("#4A78B0", "Kolorowe paski", "Coloured stripes", "Righe colorate", pat("stripes")), c("#1E2D4A", "Grochy", "Polka dots", "Pois", { fx: "dots", hex2: "#F6F1E6" }), c("#183FB8", "Kobalt", "Cobalt", "Cobalto")],
    core: [5, 0, 2], mixes: [[0, 1, 2], [5, 2, 4], [0, 5, 3], [1, 4, 5]],
    quote: l("Wszystkie naraz? Oczywiście.", "All of them at once? Of course.", "Tutti insieme? Certo."),
    text: l("Najbardziej ruchliwa paleta ze wszystkich: neonowe tony, paski i grochy w jednym stroju. Zabawa jest tu zasadą.", "The liveliest palette of all: bright tones, stripes and dots in one outfit. Here play is the rule.", "La palette più mossa di tutte: toni accesi, righe e pois nello stesso look. Qui il gioco è la regola."),
  },
  cancer: {
    colours: [c("#CD98A2", "Brudny róż", "Dusty rose", "Rosa antico"), c("#F4F1EA", "Perłowa biel", "Pearl white", "Bianco perla"), c("#ABA0CA", "Lawenda", "Lavender", "Lavanda"), c("#97AA96", "Szałwia", "Sage", "Salvia"), c("#97AA96", "Grochy", "Polka dots", "Pois", { fx: "dots", hex2: "#FCFDFB" }), c("#AC9A8C", "Ciepłe taupe", "Warm taupe", "Tortora caldo")],
    core: [5, 0, 1], mixes: [[0, 1, 5], [2, 1, 3], [3, 4, 5], [0, 2, 1]],
    quote: l("Każdy kolor jest jak wspomnienie.", "Every colour feels like a memory.", "Ogni colore sa di ricordo."),
    text: l("Miękkie, przyciszone tony, które koją: róż, lawenda, szałwia i perła. Paleta do przytulania.", "Soft, hushed tones that soothe: rose, lavender, sage and pearl. A palette to be held by.", "Toni morbidi e sommessi che calmano: rosa, lavanda, salvia e perla. Una palette che abbraccia."),
  },
  leo: {
    colours: [c("#E6C369", "Złoto", "Gold", "Oro"), c("#DA6726", "Palony pomarańcz", "Burnt orange", "Arancio bruciato"), c("#A51A34", "Karmazyn", "Crimson", "Cremisi"), c("#B31C6D", "Magenta", "Magenta", "Magenta"), c("#0E8590", "Turkus", "Turquoise", "Turchese"), c("#F6EEDB", "Ciepły krem", "Warm cream", "Crema caldo")],
    core: [2, 0, 5], mixes: [[2, 0, 5], [3, 1, 0], [4, 0, 5], [2, 3, 0]],
    quote: l("Tu nie ma cichych barw, są tylko te, które czekają na scenę.", "No quiet colours here, only ones waiting for the stage.", "Qui nessun colore è timido: aspetta solo la scena."),
    text: l("Najbardziej nasycona paleta przewodnika: klejnoty, złoto i ciepło. Każdy odcień chce być zauważony i ma do tego prawo.", "The richest palette of the guide: jewels, gold and warmth. Every shade wants to be seen, and has the right to be.", "La palette più intensa della guida: gioielli, oro e calore. Ogni tono vuole farsi notare, e ne ha il diritto."),
  },
  virgo: {
    colours: [c("#81835C", "Oliwka", "Olive", "Oliva"), c("#D1BC9F", "Piaskowy beż", "Sand beige", "Beige sabbia"), c("#1E2D4A", "Granat", "Navy", "Blu navy"), c("#FFFFFF", "Czysta biel", "Pure white", "Bianco puro"), c("#827A70", "Kratka i pepitka", "Check and houndstooth", "Quadretti e pied-de-poule", pat("houndstooth")), c("#734F37", "Ciepły brąz", "Warm brown", "Marrone caldo")],
    core: [2, 0, 1], mixes: [[2, 3, 1], [0, 1, 5], [4, 3, 2], [5, 3, 0]],
    quote: l("Dyskretna elegancja i idealna proporcja.", "Quiet elegance, perfect proportion.", "Eleganza discreta, proporzione perfetta."),
    text: l("Naturalne odcienie, które łączą się ze sobą bez zastanowienia. Nic przypadkowego: luksus, który rozpoznaje się z bliska.", "Natural shades that go together without a second thought. Nothing by chance: the kind of luxury you notice up close.", "Tinte naturali che si abbinano da sole. Niente a caso: un lusso che si riconosce da vicino."),
  },
  libra: {
    colours: [c("#D8B0B0", "Brudny róż", "Dusty rose", "Rosa antico"), c("#D0C2DB", "Lawenda", "Lavender", "Lavanda"), c("#E3D3B4", "Szampan", "Champagne", "Champagne", { fx: "sheen", hex2: "#FBF6EA" }), c("#F8F7F2", "Ciepła biel", "Warm white", "Bianco caldo"), c("#E3B9AE", "Delikatne kropki", "Tiny dots", "Micro pois", { fx: "dots-fine", hex2: "#F7EDE6" }), c("#ACBAA3", "Szałwia", "Sage", "Salvia")],
    core: [0, 1, 3], mixes: [[0, 3, 2], [1, 5, 3], [5, 0, 3], [4, 1, 2]],
    quote: l("Kolory, które ze sobą rozmawiają.", "Colours that talk to one another.", "Colori che si parlano."),
    text: l("Romantyczna i zrównoważona: pastele skomponowane jak bukiet. Każdy ton zostawia miejsce drugiemu.", "Romantic and balanced: pastels arranged like a bouquet. Every tone leaves room for the next.", "Romantica ed equilibrata: pastelli composti come un bouquet. Ogni tono lascia spazio all'altro."),
  },
  scorpio: {
    colours: [c("#0B0A0C", "Głęboka czerń", "Deep black", "Nero profondo"), c("#621424", "Burgund", "Burgundy", "Bordeaux"), c("#392040", "Śliwka", "Plum", "Prugna"), c("#11473A", "Szmaragd", "Emerald", "Smeraldo"), c("#3C3535", "Czarna koronka", "Black lace", "Pizzo nero", pat("lace")), c("#9A151A", "Krwista czerwień", "Blood red", "Rosso sangue")],
    core: [0, 1, 5], mixes: [[0, 1, 5], [2, 0, 4], [3, 0, 1], [4, 5, 0]],
    quote: l("Głęboka, magnetyczna, nigdy do końca odkryta.", "Deep, magnetic, never fully revealed.", "Profonda, magnetica, mai svelata del tutto."),
    text: l("Ciemne, nasycone barwy pełne napięcia. Przyciągają wzrok bez wysiłku i zostawiają pytanie.", "Dark, saturated colours full of tension. They draw the eye without effort and leave a question behind.", "Colori scuri e saturi, pieni di tensione. Attirano lo sguardo senza sforzo e lasciano una domanda."),
  },
  sagittarius: {
    colours: [c("#3A2E6E", "Indygo", "Indigo", "Indaco"), c("#D59638", "Ochra", "Ochre", "Ocra"), c("#6F7253", "Khaki", "Khaki", "Kaki"), c("#B15232", "Terakota", "Terracotta", "Terracotta"), c("#9A5A3E", "Wzory etno", "Folk pattern", "Fantasia etnica", pat("ethno")), c("#C1946A", "Kamel", "Camel", "Cammello")],
    core: [0, 3, 5], mixes: [[0, 1, 5], [2, 5, 3], [4, 0, 5], [3, 1, 0]],
    quote: l("Świat jest za duży na nudne kolory.", "The world is too big for dull colours.", "Il mondo è troppo grande per colori noiosi."),
    text: l("Barwy z drogi: indygo wieczoru, ochra, terakota i khaki. Ciepłe, słoneczne, zawsze gotowe do wyjazdu.", "Colours from the road: evening indigo, ochre, terracotta and khaki. Warm, sunny, always ready to leave.", "Colori di viaggio: indaco della sera, ocra, terracotta e kaki. Caldi, solari, sempre pronti a partire."),
  },
  capricorn: {
    colours: [c("#686C71", "Stalowy", "Steel", "Acciaio"), c("#3D3D3D", "Antracyt", "Anthracite", "Antracite"), c("#F2EEE2", "Kość słoniowa", "Ivory", "Avorio"), c("#BC9166", "Ciepły kamel", "Warm camel", "Cammello caldo"), c("#78726B", "Klasyczna krata", "Classic check", "Quadro classico", pat("check")), c("#464B35", "Głęboka zieleń", "Deep green", "Verde profondo")],
    core: [1, 5, 3], mixes: [[1, 2, 3], [5, 3, 2], [4, 1, 2], [0, 2, 5]],
    quote: l("Budzą szacunek, nie proszą o uwagę.", "They earn respect without asking for attention.", "Impongono rispetto senza chiedere attenzione."),
    text: l("Powściągliwa paleta najwyższej klasy: stal, antracyt, kość słoniowa i kamel. Odporna na kaprysy sezonu.", "A restrained palette of the highest order: steel, anthracite, ivory and camel. Immune to the whims of a season.", "Una palette misurata e di gran classe: acciaio, antracite, avorio e cammello. Immune ai capricci della stagione."),
  },
  aquarius: {
    colours: [c("#0C2AEF", "Elektryczny błękit", "Electric blue", "Blu elettrico"), c("#A9A9AE", "Srebrny metalik", "Metallic silver", "Argento metallico", { fx: "sheen", hex2: "#F4F4F6" }), c("#2B2B2B", "Wzory geometryczne", "Geometric print", "Stampa geometrica", pat("geometric")), c("#D6F92B", "Neonowy akcent", "Neon accent", "Accento neon"), c("#172645", "Głęboki granat", "Deep navy", "Blu notte"), c("#F1F6F9", "Lodowa biel", "Icy white", "Bianco ghiaccio")],
    core: [4, 0, 5], mixes: [[0, 1, 5], [4, 3, 5], [2, 0, 1], [4, 1, 3]],
    quote: l("Ubranie jako deklaracja wolności.", "Clothes as a declaration of freedom.", "L'abito come dichiarazione di libertà."),
    text: l("Srebro, elektryczny błękit i błysk neonu na głębokiej bazie. Eksperyment, który wyprzedza swój czas.", "Silver, electric blue and a flash of neon on a deep base. An experiment ahead of its time.", "Argento, blu elettrico e un lampo di neon su una base profonda. Un esperimento in anticipo sul suo tempo."),
  },
  pisces: {
    colours: [c("#B4DAD2", "Morska piana", "Sea foam", "Schiuma di mare"), c("#CAC0DB", "Lawenda", "Lavender", "Lavanda"), c("#94C6D3", "Akwamaryna", "Aquamarine", "Acquamarina"), c("#EDD9E2", "Perłowy róż", "Pearl pink", "Rosa perla", { fx: "pearl", hex2: "#DDF0EC" }), c("#C9B8DC", "Akwarela i tie-dye", "Watercolour and tie-dye", "Acquerello e tie-dye", pat("watercolour")), c("#1A3F76", "Morska głębia", "Ocean deep", "Profondo oceano")],
    core: [5, 2, 1], mixes: [[0, 1, 3], [5, 2, 3], [4, 1, 0], [2, 3, 5]],
    quote: l("Kolory ze snu i z dna oceanu.", "Colours from a dream and the ocean floor.", "Colori di sogno e di fondale."),
    text: l("Mgliste, płynne barwy, które przechodzą jedna w drugą jak akwarela. Paleta artystki i marzycielki.", "Misty, flowing colours that run into each other like watercolour. The palette of an artist and a dreamer.", "Colori nebbiosi e fluidi che sfumano l'uno nell'altro come acquerello. La palette di un'artista e sognatrice."),
  },
};

export const GUIDE_FABRIC: Record<Sign, FabricPart> = {
  aries: {
    fabrics: [ar(1, "leather", "#1A1A1C", "Skóra", "Leather", "Pelle"), ar(2, "denim", "#2C4E7E", "Denim", "Denim", "Denim"), ar(3, "crisp", "#F2F3F5", "Sztywna bawełna", "Crisp cotton", "Cotone croccante"), ar(4, "print", "#E9E0D2", "Dziki wzór", "Wild print", "Stampa selvaggia"), ar(5, "sheer", "#2A2A2C", "Prześwity", "Sheer mesh", "Trasparenze"), ar(6, "scales", "#B5202B", "Wzór wężowy", "Snake print", "Stampa serpente")],
    text: l("Tkaniny z charakterem, które czuć na ciele: skóra, denim, bawełna trzymająca formę. Nic wiotkiego.", "Fabrics with character that you feel on the body: leather, denim, cotton that keeps its shape. Nothing limp.", "Tessuti di carattere che si sentono addosso: pelle, denim, cotone che tiene la forma. Niente di molle."),
    silhouette: l("Mocne ramiona · Zwężane spodnie · Krótkie kroje", "Strong shoulders · Tapered trousers · Cropped cuts", "Spalle forti · Pantaloni affusolati · Tagli corti"),
    silText: l("Blisko ciała, z jednym odważnym elementem: ramoneską, asymetrią albo surowym wykończeniem. Pół dopasowana, pół oversize.", "Close to the body with one bold element: a biker jacket, an asymmetric cut, a raw edge. Half fitted, half oversize.", "Vicina al corpo, con un elemento audace: un chiodo, un'asimmetria, un bordo grezzo. Metà aderente, metà oversize."),
  },
  taurus: {
    fabrics: [ta(1, "suede", "#8A5A2E", "Zamsz", "Suede", "Suede"), ta(2, "knit", "#C6B09A", "Kaszmir", "Cashmere", "Cashmere"), ta(3, "crisp", "#CFC3B2", "Naturalny len", "Natural linen", "Lino naturale"), ta(4, "satin", "#8C9670", "Jedwab", "Silk", "Seta"), ta(5, "cord", "#7E5230", "Sztruks", "Corduroy", "Velluto a coste"), ta(6, "brocade", "#D8CBB2", "Żakard w kwiaty", "Floral jacquard", "Jacquard a fiori")],
    text: l("Najpierw dotyk, potem wzrok. Miękkie, naturalne materiały, które z latami stają się piękniejsze.", "Touch first, look later. Soft, natural materials that grow more beautiful with the years.", "Prima il tatto, poi lo sguardo. Materiali morbidi e naturali, più belli con gli anni."),
    silhouette: l("Opływowe linie · Midi o linii A · Luksusowy komfort", "Flowing lines · A-line midi · Luxurious comfort", "Linee fluide · Midi ad A · Comfort di lusso"),
    silText: l("Płaszcz o swobodnej formie, miękki sweter, spódnica midi i odsłonięta szyja. Wygoda, która wygląda na luksus.", "An easy coat, a soft jumper, a midi skirt and a bare neckline. Comfort that looks like luxury.", "Un cappotto morbido, un maglione soffice, una gonna midi e il collo scoperto. Una comodità che sembra lusso."),
  },
  gemini: {
    fabrics: [ge(1, "sequin", "#1FA9B5", "Cekiny", "Sequins", "Paillettes"), ge(2, "denim", "#8FA4C2", "Jeans vintage", "Vintage jeans", "Jeans vintage"), ge(3, "print", "#E57A3A", "Mocne wzory", "Bold prints", "Stampe forti"), ge(4, "velvet", "#0C5A50", "Aksamit", "Velvet", "Velluto"), ge(5, "sheer", "#D6E03A", "Prześwity", "Sheer layers", "Trasparenze"), ge(6, "wool", "#EC6A2C", "Color blocking", "Colour blocking", "Color blocking")],
    text: l("Tkaniny, które nadążą za Tobą. Cekiny do starych jeansów, siateczka na koszulkę: im mniej oczywiste, tym lepiej.", "Fabrics that keep up with you. Sequins with old jeans, mesh over a T-shirt: the less obvious, the better.", "Tessuti che ti stanno dietro. Paillettes con i vecchi jeans, tulle sulla T-shirt: meno è ovvio, meglio è."),
    silhouette: l("Gra proporcji · Oversize i mini · Zaskoczenie", "Play of proportions · Oversize and mini · Surprise", "Gioco di proporzioni · Oversize e mini · Sorpresa"),
    silText: l("Wielka marynarka do mikro mini, szerokie spodnie do małego topu. Zmienia się codziennie, jak Twój nastrój.", "A huge blazer with a micro mini, wide trousers with a tiny top. It changes every day, like your mood.", "Una giacca enorme con la mini, pantaloni larghi con un top minuscolo. Cambia ogni giorno, come il tuo umore."),
  },
  cancer: {
    fabrics: [ca(1, "satin", "#E8D8CC", "Jedwab i perły", "Silk and pearls", "Seta e perle", "pearls"), ca(2, "knit", "#B3A294", "Kaszmir", "Cashmere", "Cashmere"), ca(3, "lace", "#EDE4D3", "Koronka vintage", "Vintage lace", "Pizzo vintage"), ca(4, "sheer", "#E9BFB0", "Woal bawełniany", "Cotton voile", "Voile di cotone"), ca(5, "print", "#EFE3D2", "Kwiaty vintage", "Vintage florals", "Fiori vintage"), ca(6, "embroidery", "#F4F1EA", "Haft ręczny", "Hand embroidery", "Ricamo a mano")],
    text: l("Delikatne, z historią i przyjemne dla skóry. Jeśli coś drapie albo jest zimne, nie jest Twoje.", "Gentle, storied, kind to the skin. If it scratches or feels cold, it is not yours.", "Delicati, con una storia, gentili sulla pelle. Se punge o è freddo, non è tuo."),
    silhouette: l("Podkreślona talia · Miękkie linie · Romantyczne midi", "Defined waist · Soft lines · Romantic midi", "Vita segnata · Linee morbide · Midi romantico"),
    silText: l("Sukienka kopertowa, spódnica, która faluje, i sweter jak objęcie. Otulona, nigdy ściśnięta.", "A wrap dress, a skirt that sways, a jumper like a hug. Held, never squeezed.", "Un abito a portafoglio, una gonna che ondeggia, un maglione come un abbraccio. Avvolta, mai stretta."),
  },
  leo: {
    fabrics: [le(1, "velvet", "#7A0F2A", "Aksamit", "Velvet", "Velluto"), le(2, "sequin", "#D39A80", "Cekiny i metalik", "Sequins and metallics", "Paillettes e metallici"), le(3, "satin", "#D9A441", "Jedwab", "Silk", "Seta"), le(4, "brocade", "#9A2430", "Brokat", "Brocade", "Broccato"), le(5, "fur", "#8A6038", "Futro i skóra", "Fur and leather", "Pelliccia e pelle", "furleather"), le(6, "feather", "#B01E5E", "Pióra", "Feathers", "Piume")],
    text: l("Wszystko, co łapie światło, gdy się poruszasz. Aksamit daje dostojność, jedwab lekkość, cekiny całą salę.", "Everything that catches the light as you move. Velvet brings dignity, silk ease, sequins the whole room.", "Tutto ciò che cattura la luce mentre ti muovi. Il velluto dà nobiltà, la seta leggerezza, le paillettes tutta la sala."),
    silhouette: l("Wyrazista · Architektoniczna · Pełna rozmachu", "Bold · Architectural · Sweeping", "Decisa · Architettonica · Grandiosa"),
    silText: l("Mocne ramiona, dekolt, który mówi sam za siebie, i dół, który żyje w ruchu. Stworzona, by ją widziano.", "Strong shoulders, a neckline that speaks for itself, a hem that lives in motion. Made to be seen.", "Spalle importanti, una scollatura che parla da sola e un orlo che vive nel movimento. Fatta per essere vista."),
  },
  virgo: {
    fabrics: [vi(1, "crisp", "#CFC4B2", "Len", "Linen", "Lino"), vi(2, "wool", "#8E7F70", "Wełna", "Wool", "Lana"), vi(3, "crisp", "#F5F6F8", "Bawełna", "Cotton", "Cotone"), vi(4, "satin", "#EFE6D6", "Jedwab", "Silk", "Seta"), vi(5, "knit", "#C9B198", "Drobny splot", "Fine knit", "Maglia fine"), vi(6, "crisp", "#BF9C6E", "Gabardyna", "Gabardine", "Gabardina")],
    text: l("Jakość przed ilością. Zauważasz każdy krzywy ścieg, więc wybierasz naturalne włókna i czyste wykończenia.", "Quality before quantity. You spot every crooked stitch, so you choose natural fibres and clean finishes.", "Qualità prima della quantità. Noti ogni punto storto, quindi scegli fibre naturali e finiture pulite."),
    silhouette: l("Dopracowana · Strukturalna · Ponadczasowa", "Refined · Structured · Timeless", "Curata · Strutturata · Senza tempo"),
    silText: l("Idealna koszula, spodnie w kant, trencz bez zarzutu. Nic za duże, nic przypadkowe: prostota doprowadzona do końca.", "The perfect shirt, pressed trousers, a flawless trench. Nothing too big, nothing by chance: simplicity taken all the way.", "La camicia perfetta, pantaloni con la piega, un trench impeccabile. Niente di troppo, niente a caso: semplicità portata fino in fondo."),
  },
  libra: {
    fabrics: [li(1, "satin", "#EFE9DC", "Jedwab i satyna", "Silk and satin", "Seta e raso"), li(2, "sheer", "#EAC8C6", "Szyfon", "Chiffon", "Chiffon"), li(3, "lace", "#E9DCCB", "Detale gorsetu", "Corset details", "Dettagli bustier"), li(4, "lace", "#EDE4D6", "Koronka", "Lace", "Pizzo"), li(5, "embroidery", "#F1E7DB", "Kwiatowe hafty", "Floral embroidery", "Ricami floreali"), li(6, "knit", "#B8A18C", "Kaszmir", "Cashmere", "Cashmere")],
    text: l("Materiały, które pięknie się poruszają i pięknie kończą: podszewka tak samo dopracowana jak to, co widać.", "Materials that move beautifully and finish beautifully: a lining as cared for as the outside.", "Materiali che si muovono bene e sono rifiniti bene: la fodera curata quanto ciò che si vede."),
    silhouette: l("Romantyczna · Zrównoważona · Kobieca z charakterem", "Romantic · Balanced · Feminine with character", "Romantica · Equilibrata · Femminile con carattere"),
    silText: l("Kopertowa sukienka, midi, które tańczy, i świetnie skrojona marynarka. Coś miękkiego zawsze w parze z czymś mocnym.", "A wrap dress, a midi that dances, a beautifully cut blazer. Something soft always paired with something strong.", "Un abito a portafoglio, una midi che danza, una giacca ben tagliata. Qualcosa di morbido sempre con qualcosa di forte."),
  },
  scorpio: {
    fabrics: [sc(1, "leather", "#18181A", "Skóra", "Leather", "Pelle"), sc(2, "velvet", "#4A0F1E", "Ciemny aksamit", "Dark velvet", "Velluto scuro"), sc(3, "lace", "#17161A", "Koronka", "Lace", "Pizzo"), sc(4, "satin", "#1C1C22", "Satyna i jedwab", "Satin and silk", "Raso e seta"), sc(5, "sheer", "#2B2A2E", "Prześwity", "Sheer tulle", "Trasparenze"), sc(6, "scales", "#2B1E1A", "Wężowy wzór", "Snake texture", "Effetto serpente")],
    text: l("Druga skóra i zbroja jednocześnie. Tkaniny ciężkie, zmysłowe, z detalem widocznym dopiero z bliska.", "A second skin and an armour at once. Heavy, sensual fabrics with details seen only up close.", "Seconda pelle e armatura insieme. Tessuti pesanti, sensuali, con dettagli che si vedono solo da vicino."),
    silhouette: l("Zmysłowa · Dopasowana · Pełna napięcia", "Sensual · Fitted · Full of tension", "Sensuale · Aderente · Piena di tensione"),
    silText: l("Czarny płaszcz z mocnym ramieniem, odkryte plecy, rozcięcie widoczne tylko w ruchu. Nigdy wszystko naraz.", "A black coat with a strong shoulder, a bare back, a slit seen only in motion. Never everything at once.", "Un cappotto nero dalla spalla forte, la schiena scoperta, uno spacco che si vede solo in movimento. Mai tutto insieme."),
  },
  sagittarius: {
    fabrics: [sa(1, "suede", "#A5713C", "Zamsz", "Suede", "Suede"), sa(2, "crisp", "#D6CBB9", "Len", "Linen", "Lino"), sa(3, "knit", "#9C7858", "Wełna", "Wool", "Lana"), sa(4, "denim", "#2A4C74", "Denim", "Denim", "Denim"), sa(5, "brocade", "#9A5140", "Żakard etno", "Folk jacquard", "Jacquard etnico"), sa(6, "satin", "#E6D3C4", "Wzorzysty jedwab", "Printed silk", "Seta stampata")],
    text: l("Materiały z drogi: oddychają, znoszą podróż i mają historię do opowiedzenia.", "Materials from the road: they breathe, they travel well and they have a story to tell.", "Materiali di viaggio: respirano, reggono la strada e hanno una storia da raccontare."),
    silhouette: l("Swobodna · Warstwowa · Bez granic", "Free · Layered · Without borders", "Libera · A strati · Senza confini"),
    silText: l("Lniana koszula na topie, szerokie spodnie, długi kardigan albo zamszowy płaszcz. Gotowa ruszyć w każdej chwili.", "A linen shirt over a top, wide trousers, a long cardigan or a suede coat. Ready to leave at any moment.", "Una camicia di lino sul top, pantaloni ampi, un lungo cardigan o un cappotto in suede. Pronta a partire in ogni momento."),
  },
  capricorn: {
    fabrics: [cp(1, "wool", "#46484E", "Wełna garniturowa", "Suiting wool", "Lana da abito"), cp(2, "crisp", "#A8946C", "Strukturalna bawełna", "Structured cotton", "Cotone strutturato"), cp(3, "knit", "#C9A987", "Kaszmir", "Cashmere", "Cashmere"), cp(4, "leather", "#4A2A1E", "Skóra", "Leather", "Pelle"), cp(5, "satin", "#1B1B1E", "Jedwab", "Silk", "Seta"), cp(6, "leather", "#5A3A26", "Detale i sprzączki", "Details and buckles", "Dettagli e fibbie", "buckle")],
    text: l("Liczysz koszt jednego założenia, nie cenę. Szlachetne materiały, które starzeją się z godnością.", "You count the cost per wear, not the price. Noble materials that age with dignity.", "Conti il costo per ogni volta che la indossi, non il prezzo. Materiali nobili che invecchiano con dignità."),
    silhouette: l("Strukturalna · Skrojona na miarę · Bez zbędnych detali", "Structured · Tailored · Nothing superfluous", "Strutturata · Sartoriale · Niente di superfluo"),
    silText: l("Garnitur noszony z przekonaniem, mocny płaszcz, spodnie w kant i stabilny but. Klasyka, która rządzi pokojem.", "A suit worn with conviction, a strong coat, pressed trousers and a steady shoe. A classic that runs the room.", "Un completo portato con convinzione, un cappotto deciso, pantaloni con la piega e una scarpa solida. Un classico che comanda la stanza."),
  },
  aquarius: {
    fabrics: [aq(1, "metal", "#B9BCC2", "Metalik i nylon", "Metallic and nylon", "Metallico e nylon"), aq(2, "denim", "#5E7FA6", "Denim reworked", "Reworked denim", "Denim rilavorato"), aq(3, "sheer", "#3E3F45", "Prześwitująca siatka", "Sheer mesh", "Rete trasparente"), aq(4, "leather", "#1B1C20", "Wegańska skóra", "Vegan leather", "Pelle vegana"), aq(5, "knit", "#B4B3AF", "Asymetryczny splot", "Asymmetric knit", "Maglia asimmetrica"), aq(6, "print", "#D9D9D9", "Wzory optyczne", "Op-art prints", "Stampe optical")],
    text: l("Tkanina jako medium: technika, odzysk i dekonstrukcja. Nowe łączysz ze starym, jak nikt inny.", "Fabric as a medium: technical, reclaimed, deconstructed. You mix new and old like no one else.", "Il tessuto come mezzo espressivo: tecnico, recuperato, decostruito. Unisci nuovo e vecchio come nessun'altra."),
    silhouette: l("Awangardowa · Dekonstruowana · Jedyna", "Avant-garde · Deconstructed · One of a kind", "D'avanguardia · Decostruita · Unica"),
    silText: l("Asymetria, nieoczywiste warstwy, szerokie spodnie cargo z futurystycznym topem. Zawsze krok przed wszystkimi.", "Asymmetry, unexpected layers, wide cargo trousers with a futuristic top. Always one step ahead.", "Asimmetrie, strati inattesi, cargo ampi con un top futurista. Sempre un passo avanti a tutti."),
  },
  pisces: {
    fabrics: [pi(1, "sheer", "#A9D6D4", "Szyfon jak mgiełka", "Chiffon like mist", "Chiffon come nebbia"), pi(2, "satin", "#C9C3E0", "Płynny jedwab", "Liquid silk", "Seta liquida"), pi(3, "lace", "#E9DEC8", "Koronka i szydełko", "Lace and crochet", "Pizzo e uncinetto"), pi(4, "sequin", "#E3D7E0", "Opalizujące cekiny", "Iridescent sequins", "Paillettes iridescenti"), pi(5, "fur", "#A8CDD2", "Miękki moher", "Soft mohair", "Mohair morbido", "mohair"), pi(6, "print", "#D2C6DE", "Rozmyte wzory", "Blurred prints", "Stampe sfumate")],
    text: l("Lekkie, półprzezroczyste, reagujące na najmniejszy podmuch. Ubrania, które zacierają granice.", "Light, half see-through, answering the slightest breeze. Clothes that blur the edges.", "Leggeri, semitrasparenti, sensibili al minimo soffio. Abiti che sfumano i confini."),
    silhouette: l("Eteryczna · Płynna · Bohemijska", "Ethereal · Flowing · Bohemian", "Eterea · Fluida · Bohémien"),
    silText: l("Długie, falujące sukienki, warstwy, bufiaste rękawy i sweter zsuwający się z ramienia. Jak z baśni o świcie.", "Long, floating dresses, layers, full sleeves and a jumper slipping off one shoulder. Like a fairy tale at dawn.", "Abiti lunghi che fluttuano, strati, maniche ampie e un maglione che scivola da una spalla. Come una fiaba all'alba."),
  },
};

/** Model 2. The strongest colours of the sheets brought down to a medium saturation (rest for the eyes); the others stay as they are. */
const soften = (s: Sign, change: Record<number, Swatch>, x: Partial<PalettePart> = {}): PalettePart => ({ ...GUIDE_PALETTE[s], colours: GUIDE_PALETTE[s].colours.map((v, i) => change[i] ?? v), ...x });
export const SOFT_PALETTE: Record<Sign, PalettePart> = {
  ...GUIDE_PALETTE,
  aries: soften("aries", { 0: c("#BC2F38", "Czerwień", "Red", "Rosso"), 5: c("#3A5BA0", "Kobalt", "Cobalt", "Cobalto") }),
  gemini: {
    colours: [c("#8FB5DA", "Błękit nieba", "Sky blue", "Azzurro cielo"), c("#F2DF96", "Żółty maślany", "Butter yellow", "Giallo burro"), c("#C65A7E", "Malina", "Raspberry", "Lampone"), c("#2B4470", "Kolorowe paski", "Coloured stripes", "Righe colorate", pat("stripes-soft")), c("#2B4470", "Grochy", "Polka dots", "Pois", { fx: "dots", hex2: "#F6F1E6" }), c("#2B4470", "Atramentowy granat", "Ink blue", "Blu inchiostro")],
    core: [5, 0, 1], mixes: [[5, 0, 1], [0, 1, 2], [5, 3, 1], [1, 4, 2]],
    quote: l("Dwie myśli naraz, obie lekkie.", "Two thoughts at once, both of them light.", "Due pensieri insieme, tutti e due leggeri."),
    text: l("Powietrze i atrament: błękit nieba i maślana żółć na granatowej bazie, a malina tylko jako mrugnięcie okiem. Paski i grochy robią resztę.", "Air and ink: sky blue and butter yellow on an ink base, with raspberry only as a wink. Stripes and dots do the rest.", "Aria e inchiostro: azzurro cielo e giallo burro su una base blu, con il lampone solo come una strizzata d'occhio. Righe e pois fanno il resto."),
  },
  leo: soften("leo", { 1: c("#C97B44", "Palony pomarańcz", "Burnt orange", "Arancio bruciato"), 2: c("#9C2F42", "Karmazyn", "Crimson", "Cremisi"), 3: c("#A84A74", "Fuksja", "Fuchsia", "Fucsia"), 4: c("#3F868C", "Turkus", "Turquoise", "Turchese") }),
  scorpio: soften("scorpio", { 5: c("#8B2A2C", "Krwista czerwień", "Blood red", "Rosso sangue") }),
  sagittarius: soften("sagittarius", { 0: c("#443B70", "Indygo", "Indigo", "Indaco"), 1: c("#D0A052", "Ochra", "Ochre", "Ocra") }),
  aquarius: soften("aquarius", { 0: c("#4A66C4", "Błękit elektryczny, przygaszony", "Soft electric blue", "Blu elettrico morbido"), 3: c("#DDE79A", "Blada limonka", "Pale lime", "Lime chiaro") }, {
    text: l("Srebro, błękit i blada limonka na głębokiej bazie. Eksperyment, który wyprzedza swój czas i nie męczy oczu.", "Silver, blue and a touch of pale lime on a deep base. An experiment ahead of its time that never tires the eyes.", "Argento, blu e un tocco di lime chiaro su una base profonda. Un esperimento in anticipo sul suo tempo, che non stanca gli occhi."),
  }),
};

const gs = (n: number, kind: FabKind, hex: string, pl: string, en: string, it: string): Fab => ({ name: l(pl, en, it), kind, hex, img: `/media/fabrics/gemini-soft-${n}.webp` });
/** Model 2: the fabrics of Gemini in the new colours (our photos, recoloured); the other signs as in model 1. */
export const SOFT_FABRIC: Record<Sign, FabricPart> = {
  ...GUIDE_FABRIC,
  gemini: { ...GUIDE_FABRIC.gemini, fabrics: [gs(1, "sequin", "#7FA9D2", "Cekiny", "Sequins", "Paillettes"), ge(2, "denim", "#8FA4C2", "Jeans vintage", "Vintage jeans", "Jeans vintage"), gs(3, "print", "#D77C88", "Duże wzory", "Bold prints", "Stampe grandi"), gs(4, "velvet", "#2F4A7D", "Aksamit", "Velvet", "Velluto"), gs(5, "sheer", "#E8DA9C", "Prześwity", "Sheer layers", "Trasparenze"), gs(6, "wool", "#7FAAD4", "Color blocking", "Colour blocking", "Color blocking")] },
};

/** Until 22/12/2026: three colours per sign and three fabrics, in words. */
export const ORIGIN_PALETTE: Record<Sign, PalettePart> = {
  aries: { colours: [c("#141113", "", "", ""), c("#8E1B1B", "", "", ""), c("#C9A46A", "", "", "")], core: [0, 1, 2], mixes: [[0, 1, 2]], quote: l("", "", ""), text: l("", "", "") },
  taurus: { colours: [c("#5C4632", "", "", ""), c("#B08A5B", "", "", ""), c("#E8DCC6", "", "", "")], core: [0, 1, 2], mixes: [[0, 1, 2]], quote: l("", "", ""), text: l("", "", "") },
  gemini: { colours: [c("#1F1F24", "", "", ""), c("#D8B24A", "", "", ""), c("#F2EBDD", "", "", "")], core: [0, 1, 2], mixes: [[0, 1, 2]], quote: l("", "", ""), text: l("", "", "") },
  cancer: { colours: [c("#6E7A86", "", "", ""), c("#C9C6C0", "", "", ""), c("#E9E2D5", "", "", "")], core: [0, 1, 2], mixes: [[0, 1, 2]], quote: l("", "", ""), text: l("", "", "") },
  leo: { colours: [c("#7A3E1D", "", "", ""), c("#C9A46A", "", "", ""), c("#F1E3C2", "", "", "")], core: [0, 1, 2], mixes: [[0, 1, 2]], quote: l("", "", ""), text: l("", "", "") },
  virgo: { colours: [c("#6F665C", "", "", ""), c("#B9AE9A", "", "", ""), c("#EDE6DA", "", "", "")], core: [0, 1, 2], mixes: [[0, 1, 2]], quote: l("", "", ""), text: l("", "", "") },
  libra: { colours: [c("#5E3F52", "", "", ""), c("#C4A09A", "", "", ""), c("#E7D3CC", "", "", "")], core: [0, 1, 2], mixes: [[0, 1, 2]], quote: l("", "", ""), text: l("", "", "") },
  scorpio: { colours: [c("#0C0B0D", "", "", ""), c("#3A1F2B", "", "", ""), c("#5E3F52", "", "", "")], core: [0, 1, 2], mixes: [[0, 1, 2]], quote: l("", "", ""), text: l("", "", "") },
  sagittarius: { colours: [c("#5B6B3C", "", "", ""), c("#A8794E", "", "", ""), c("#E2CDA8", "", "", "")], core: [0, 1, 2], mixes: [[0, 1, 2]], quote: l("", "", ""), text: l("", "", "") },
  capricorn: { colours: [c("#1E2A3A", "", "", ""), c("#3A3A3C", "", "", ""), c("#6B5B4B", "", "", "")], core: [0, 1, 2], mixes: [[0, 1, 2]], quote: l("", "", ""), text: l("", "", "") },
  aquarius: { colours: [c("#5D6A78", "", "", ""), c("#9DB0C3", "", "", ""), c("#E3E8EE", "", "", "")], core: [0, 1, 2], mixes: [[0, 1, 2]], quote: l("", "", ""), text: l("", "", "") },
  pisces: { colours: [c("#6C7FA0", "", "", ""), c("#B7A7C9", "", "", ""), c("#E3E6EE", "", "", "")], core: [0, 1, 2], mixes: [[0, 1, 2]], quote: l("", "", ""), text: l("", "", "") },
};
export const ORIGIN_FABRIC: Record<Sign, FabricPart> = {
  aries: { fabrics: [{ name: l("Gabardyna wełniana", "Wool gabardine", "Gabardine di lana"), kind: "wool", hex: "#141113" }, { name: l("Lakierowana skóra", "Patent leather", "Vernice"), kind: "metal", hex: "#8E1B1B" }, { name: l("Sztywna bawełna", "Crisp cotton", "Cotone croccante"), kind: "crisp", hex: "#C9A46A" }], text: l("", "", ""), silhouette: l("Mocne ramiona · Proste spodnie · Krótkie marynarki", "Sharp shoulders · Straight trousers · Short jackets", "Spalle decise · Pantaloni dritti · Giacche corte"), silText: l("", "", "") },
  taurus: { fabrics: [{ name: l("Kaszmir", "Cashmere", "Cashmere"), kind: "knit", hex: "#5C4632" }, { name: l("Wielbłądzia wełna", "Camel hair", "Cammello"), kind: "knit", hex: "#B08A5B" }, { name: l("Ciężki jedwab", "Heavy silk", "Seta pesante"), kind: "satin", hex: "#E8DCC6" }], text: l("", "", ""), silhouette: l("Długie płaszcze · Miękka objętość · Kopertowe dzianiny", "Long coats · Soft volume · Wrapped knits", "Cappotti lunghi · Volumi morbidi · Maglie avvolgenti"), silText: l("", "", "") },
  gemini: { fabrics: [{ name: l("Drukowany jedwab", "Printed silk", "Seta stampata"), kind: "satin", hex: "#1F1F24" }, { name: l("Cienka dzianina", "Fine knit", "Maglia fine"), kind: "knit", hex: "#D8B24A" }, { name: l("Popelina", "Cotton poplin", "Popeline"), kind: "crisp", hex: "#F2EBDD" }], text: l("", "", ""), silhouette: l("Sukienki koszulowe · Krótkie żakiety · Warstwy apaszek", "Shirt dresses · Cropped jackets · Layered scarves", "Chemisier · Giacche corte · Foulard a strati"), silText: l("", "", "") },
  cancer: { fabrics: [{ name: l("Jedwab charmeuse", "Silk charmeuse", "Charmeuse di seta"), kind: "satin", hex: "#6E7A86" }, { name: l("Kaszmir", "Cashmere", "Cashmere"), kind: "knit", hex: "#C9C6C0" }, { name: l("Koronka", "Lace", "Pizzo"), kind: "lace", hex: "#E9E2D5" }], text: l("", "", ""), silhouette: l("Bluzki kopertowe · Sukienki halkowe · Miękkie kardigany", "Wrap tops · Slip dresses · Soft cardigans", "Bluse a portafoglio · Slip dress · Cardigan morbidi"), silText: l("", "", "") },
  leo: { fabrics: [{ name: l("Lamé", "Lamé", "Lamé"), kind: "metal", hex: "#7A3E1D" }, { name: l("Aksamit", "Velvet", "Velluto"), kind: "velvet", hex: "#C9A46A" }, { name: l("Sztuczne futro", "Faux fur", "Ecopelliccia"), kind: "fur", hex: "#F1E3C2" }], text: l("", "", ""), silhouette: l("Suknie z trenem · Peleryny · Wyraziste kołnierze", "Gowns with trains · Capes · Statement collars", "Abiti con strascico · Mantelle · Colli importanti"), silText: l("", "", "") },
  virgo: { fabrics: [{ name: l("Len", "Linen", "Lino"), kind: "crisp", hex: "#6F665C" }, { name: l("Popelina", "Poplin", "Popeline"), kind: "crisp", hex: "#B9AE9A" }, { name: l("Cienka wełna", "Fine wool", "Lana fine"), kind: "wool", hex: "#EDE6DA" }], text: l("", "", ""), silhouette: l("Sukienki koszulowe · Proste garnitury · Plisowane spódnice", "Shirt dresses · Straight suits · Pleated skirts", "Chemisier · Completi dritti · Gonne plissé"), silText: l("", "", "") },
  libra: { fabrics: [{ name: l("Jedwabna tafta", "Silk taffeta", "Taffetà di seta"), kind: "satin", hex: "#5E3F52" }, { name: l("Satyna", "Satin", "Raso"), kind: "satin", hex: "#C4A09A" }, { name: l("Organza", "Organza", "Organza"), kind: "sheer", hex: "#E7D3CC" }], text: l("", "", ""), silhouette: l("Dopasowane gorsety · Rozkloszowane spódnice · Długie rękawiczki", "Fitted bodices · Full skirts · Opera gloves", "Corpetti aderenti · Gonne ampie · Guanti lunghi"), silText: l("", "", "") },
  scorpio: { fabrics: [{ name: l("Skóra", "Leather", "Pelle"), kind: "leather", hex: "#0C0B0D" }, { name: l("Koronka", "Lace", "Pizzo"), kind: "lace", hex: "#3A1F2B" }, { name: l("Aksamit", "Velvet", "Velluto"), kind: "velvet", hex: "#5E3F52" }], text: l("", "", ""), silhouette: l("Gorsety · Długie skórzane płaszcze · Wysokie kołnierze", "Corsets · Long leather coats · High necks", "Corsetti · Lunghi cappotti in pelle · Colli alti"), silText: l("", "", "") },
  sagittarius: { fabrics: [{ name: l("Zamsz", "Suede", "Suede"), kind: "suede", hex: "#5B6B3C" }, { name: l("Jedwabny twill", "Silk twill", "Twill di seta"), kind: "satin", hex: "#A8794E" }, { name: l("Prana bawełna", "Washed cotton", "Cotone lavato"), kind: "crisp", hex: "#E2CDA8" }], text: l("", "", ""), silhouette: l("Kurtki safari · Szerokie spodnie · Oficerki", "Safari jackets · Wide trousers · Riding boots", "Sahariane · Pantaloni ampi · Stivali da equitazione"), silText: l("", "", "") },
  capricorn: { fabrics: [{ name: l("Wełna gotowana", "Boiled wool", "Lana cotta"), kind: "wool", hex: "#1E2A3A" }, { name: l("Tweed", "Tweed", "Tweed"), kind: "wool", hex: "#3A3A3C" }, { name: l("Cienka skóra", "Fine leather", "Pelle fine"), kind: "leather", hex: "#6B5B4B" }], text: l("", "", ""), silhouette: l("Strukturalne płaszcze · Ołówkowe spódnice · Rękawiczki", "Structured coats · Pencil skirts · Gloves", "Cappotti strutturati · Gonne a tubino · Guanti"), silText: l("", "", "") },
  aquarius: { fabrics: [{ name: l("Metaliczny dżersej", "Metallic jersey", "Jersey metallico"), kind: "metal", hex: "#5D6A78" }, { name: l("Winyl", "Vinyl", "Vinile"), kind: "metal", hex: "#9DB0C3" }, { name: l("Jedwab techniczny", "Technical silk", "Seta tecnica"), kind: "satin", hex: "#E3E8EE" }], text: l("", "", ""), silhouette: l("Sukienki trapezowe · Geometryczne płaszcze · Białe kozaki", "Shift dresses · Geometric coats · White boots", "Abiti a trapezio · Cappotti geometrici · Stivali bianchi"), silText: l("", "", "") },
  pisces: { fabrics: [{ name: l("Szyfon", "Chiffon", "Chiffon"), kind: "sheer", hex: "#6C7FA0" }, { name: l("Żorżeta", "Georgette", "Georgette"), kind: "sheer", hex: "#B7A7C9" }, { name: l("Satyna", "Satin", "Raso"), kind: "satin", hex: "#E3E6EE" }], text: l("", "", ""), silhouette: l("Warstwowe suknie · Halki ze skosu · Zwiewne rękawy", "Layered gowns · Bias-cut slips · Floating sleeves", "Abiti a strati · Slip in sbieco · Maniche fluttuanti"), silText: l("", "", "") },
};
