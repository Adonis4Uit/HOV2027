/** Names of fabrics, patterns and cuts for the dashboard's piece editor (the site's own texts live in the messages). */
type L3 = { it: string; en: string; pl: string };
const o = (it: string, en: string, pl: string): L3 => ({ it, en, pl });

export const FABRIC_LABELS: Record<string, L3> = {
  matte: o("Opaco (cotone)", "Matte (cotton)", "Mat (bawełna)"), cotton: o("Cotone", "Cotton", "Bawełna"), linen: o("Lino", "Linen", "Len"), silk: o("Seta", "Silk", "Jedwab"),
  satin: o("Raso", "Satin", "Satyna"), velvet: o("Velluto", "Velvet", "Aksamit"), wool: o("Lana", "Wool", "Wełna"), tweed: o("Tweed", "Tweed", "Tweed"),
  herringbone: o("Spigato", "Herringbone", "Jodełka"), denim: o("Denim", "Denim", "Dżins"), knit: o("Maglia", "Knit", "Dzianina"), leather: o("Pelle", "Leather", "Skóra"),
  patent: o("Vernice", "Patent leather", "Lakier"), chiffon: o("Chiffon (trasparente)", "Chiffon (sheer)", "Szyfon (przezroczysty)"), sequin: o("Paillettes", "Sequins", "Cekiny"),
  metal: o("Metallo", "Metal", "Metal"), pearl: o("Perla", "Pearl", "Perła"),
};
export const PATTERN_LABELS: Record<string, L3> = {
  none: o("Nessuna", "None", "Brak"), pinstripe: o("Gessato", "Pinstripe", "Prążek"), stripe: o("Righe", "Stripes", "Paski"), check: o("Quadri", "Check", "Krata"),
  houndstooth: o("Pied-de-poule", "Houndstooth", "Pepitka"), polka: o("Pois", "Polka dots", "Grochy"),
};
export const CUT_LABELS: Record<string, { label: L3; options: Record<string, L3> }> = {
  fit: { label: o("Vestibilità", "Fit", "Dopasowanie"), options: { slim: o("Aderente", "Slim", "Dopasowany"), regular: o("Regolare", "Regular", "Regularny"), loose: o("Morbido", "Loose", "Luźny"), oversized: o("Oversize", "Oversized", "Oversize") } },
  length: { label: o("Lunghezza", "Length", "Długość"), options: { crop: o("Corto (sopra la vita)", "Cropped", "Krótki (nad talią)"), waist: o("Alla vita", "To the waist", "Do talii"), hip: o("Ai fianchi", "To the hip", "Do bioder"), mini: o("Mini", "Mini", "Mini"), knee: o("Al ginocchio", "To the knee", "Do kolan"), midi: o("Midi", "Midi", "Midi"), maxi: o("Lungo", "Maxi", "Maxi") } },
  sleeve: { label: o("Manica", "Sleeve", "Rękaw"), options: { none: o("Senza maniche", "Sleeveless", "Bez rękawów"), short: o("Corta", "Short", "Krótki"), elbow: o("Al gomito", "To the elbow", "Do łokcia"), long: o("Lunga", "Long", "Długi") } },
  neck: { label: o("Scollo", "Neckline", "Dekolt"), options: { crew: o("Girocollo", "Crew", "Okrągły"), scoop: o("Scollo tondo", "Scoop", "Głęboki okrągły"), v: o("Scollo a V", "V-neck", "W serek"), turtle: o("Dolcevita", "Turtleneck", "Golf"), strapless: o("Senza spalline", "Strapless", "Bez ramiączek"), straps: o("Spalline sottili", "Thin straps", "Ramiączka"), lapel: o("Revers", "Lapels", "Klapy") } },
  leg: { label: o("Gamba", "Leg", "Nogawka"), options: { skinny: o("Skinny", "Skinny", "Rurki"), straight: o("Dritta", "Straight", "Prosta"), wide: o("Ampia (palazzo)", "Wide", "Szeroka"), flare: o("A zampa", "Flared", "Dzwony"), shorts: o("Shorts", "Shorts", "Szorty") } },
  buttons: { label: o("Bottoni", "Buttons", "Guziki"), options: { none: o("Nessuno", "None", "Brak"), single: o("Monopetto", "Single-breasted", "Jednorzędowe"), double: o("Doppiopetto", "Double-breasted", "Dwurzędowe") } },
};
/** Which cut options make sense for each kind of piece. */
export const CUT_FIELDS: Record<string, readonly string[]> = {
  dress: ["fit", "length", "sleeve", "neck"], top: ["fit", "length", "sleeve", "neck"], jacket: ["fit", "length", "sleeve", "neck", "buttons"], coat: ["fit", "length", "sleeve", "neck", "buttons"],
  trousers: ["fit", "leg"], skirt: ["fit", "length"],
};
export const FLARE_ON = ["dress", "skirt", "coat"];
export const CUT_UI: Record<"it" | "en" | "pl", { title: string; help: string; auto: string; pattern: string; flare: string; reset: string }> = {
  it: { title: "Taglio sul manichino", help: "Come il capo viene tagliato sul corpo del manichino 3D realistico. «Automatico» usa il taglio tipico della categoria.", auto: "Automatico", pattern: "Fantasia (nel secondo colore)", flare: "Svasatura dell'orlo", reset: "Taglio automatico" },
  en: { title: "Cut on the mannequin", help: "How the piece is cut on the body of the realistic 3D mannequin. “Automatic” uses the usual cut of its category.", auto: "Automatic", pattern: "Pattern (in the second colour)", flare: "Flare of the hem", reset: "Automatic cut" },
  pl: { title: "Krój na manekinie", help: "Jak rzecz jest skrojona na ciele realistycznego manekina 3D. „Automatycznie” używa typowego kroju kategorii.", auto: "Automatycznie", pattern: "Wzór (w drugim kolorze)", flare: "Rozszerzenie dołu", reset: "Krój automatyczny" },
};
export const CLOTH_UI: Record<"it" | "en" | "pl", { label: string; help: string }> = {
  it: { label: "Tessuto preso dalla foto", help: "Il manichino realistico veste la trama e la stampa lette dal packshot del capo. Spento: usa il tessuto disegnato scelto nella scheda." },
  en: { label: "Cloth taken from the photo", help: "The realistic mannequin wears the weave and print read from the piece's packshot. Off: it uses the drawn fabric chosen in the sheet." },
  pl: { label: "Tkanina ze zdjęcia", help: "Realistyczny manekin nosi splot i wzór odczytane z packshotu rzeczy. Wyłączone: używa narysowanej tkaniny wybranej w karcie." },
};
export const ADVICE_UI: Record<"it" | "en" | "pl", { label: string; help: string; looks: string; looksHelp: string; auto: string }> = {
  it: { label: "Il consiglio di Venere", help: "Nel camerino: cosa ama e cosa evita ogni segno, il giudizio capo per capo, uno scambio suggerito e il look del segno in un tocco. I testi si cambiano in Admin › Testi › Fitting › advice.", looks: "Look per segno", looksHelp: "Scegli i capi (fino a 8) che il pulsante «Vesti il look» mette sul manichino per ogni segno. Lasciato vuoto, House of Venus compone il look da sola con i capi più affini.", auto: "Automatico" },
  en: { label: "The counsel of Venus", help: "In the fitting room: what each sign loves and avoids, a verdict piece by piece, a suggested swap and the sign's look in one tap. The texts are changed in Admin › Texts › Fitting › advice.", looks: "Looks by sign", looksHelp: "Choose the pieces (up to 8) the “Wear the look” button puts on the mannequin for each sign. Left empty, House of Venus composes the look itself from the pieces closest to the sign.", auto: "Automatic" },
  pl: { label: "Rada Wenus", help: "W przymierzalni: co każdy znak kocha, a czego unika, ocena rzecz po rzeczy, podpowiedź zamiany i stylizacja znaku jednym dotknięciem. Teksty zmienisz w Admin › Teksty › Fitting › advice.", looks: "Stylizacje według znaku", looksHelp: "Wybierz rzeczy (do 8), które przycisk „Załóż stylizację” zakłada na manekina dla każdego znaku. Puste pole: dom sam układa stylizację z rzeczy najbliższych znakowi.", auto: "Automatycznie" },
};
