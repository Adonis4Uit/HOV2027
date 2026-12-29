/**
 * Admin › 3D and interactive (owner, 24/12/2026): every 3D scene, game, tool and effect of the site and of the HOV APP, with what it does,
 * how it is used, every place where it is met and its switch. The same thing in several places has one general switch and one for each place.
 * A new 3D or interactive thing gets ONE line in FEATURES below (title and text come from its switch in lib/features.ts and from What's new).
 * scripts/check-interactive.ts checks that the lines and the code say the same.
 */
import type { IconName } from "@/components/icons/Icon";
import { FEATURE_DEFS } from "./features";
import { PLACE_BY_ID } from "./places";
import { NEWS } from "./whats-new";

type L3 = { pl: string; en: string; it: string };
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });

export const KINDS = {
  "3d": l("3D", "3D", "3D"), game: l("Gra", "Game", "Gioco"), tool: l("Narzędzie", "Tool", "Strumento"), motion: l("Animacja", "Animation", "Animazione"),
} as const;
export type Kind = keyof typeof KINDS;
export const HOW = {
  drag: l("Obracasz albo przesuwasz palcem lub myszą.", "You turn or move it with a finger or the mouse.", "Si gira o si sposta con il dito o con il mouse."),
  tap: l("Dotykasz, a każda część odpowiada.", "You tap it and every part answers.", "Si tocca e ogni parte risponde."),
  choose: l("Wybierasz jedną lub kilka opcji i czytasz wynik.", "You choose one or more options and read the result.", "Si scelgono una o più opzioni e si legge il risultato."),
  auto: l("Rusza sama, gdy pojawi się na ekranie.", "It starts by itself when it comes on screen.", "Parte da sola quando arriva sullo schermo."),
  scroll: l("Porusza się razem z przewijaniem strony.", "It moves as the page scrolls.", "Si muove mentre si scorre la pagina."),
  birth: l("Potrzebuje daty urodzenia (z profilu albo wpisanej).", "It needs the birth date (from the profile or typed in).", "Serve la data di nascita (dal profilo o scritta lì)."),
  type: l("Wpisujesz imię, liczbę lub pytanie; nic nie jest wysyłane.", "You type a name, a number or a question; nothing is sent.", "Si scrive un nome, un numero o una domanda; non viene inviato niente."),
  draw: l("Rysujesz albo prowadzisz palcem.", "You draw or guide it with a finger.", "Si disegna o si guida con il dito."),
  camera: l("Używa aparatu, tylko za zgodą; obraz zostaje na urządzeniu.", "It uses the camera, only if allowed; the picture stays on the device.", "Usa la fotocamera, solo con il permesso; l'immagine resta sul dispositivo."),
  mic: l("Używa mikrofonu, tylko za zgodą.", "It uses the microphone, only if allowed.", "Usa il microfono, solo con il permesso."),
  tilt: l("Reaguje na przechylenie telefonu lub ruch myszy.", "It follows the tilt of the phone or the mouse.", "Segue l'inclinazione del telefono o il mouse."),
  sound: l("Ma dźwięk, który rusza dopiero po dotknięciu.", "It has sound, which starts only at a tap.", "Ha un suono, che parte solo con un tocco."),
  save: l("Wynik można zapisać jako obraz.", "The result can be saved as a picture.", "Il risultato si salva come immagine."),
  live: l("Pokazuje prawdziwe niebo lub czas w tej chwili.", "It shows the real sky or time at this moment.", "Mostra il cielo o il tempo vero di adesso."),
  login: l("Widać je tylko po zalogowaniu.", "Seen only when signed in.", "Si vede solo dopo l'accesso."),
} as const;
export type How = keyof typeof HOW;
export const THEMES: Record<string, { icon: IconName; name: L3 }> = {
  venus: { icon: "venus", name: l("Wenus i styl", "Venus and style", "Venere e stile") },
  sky: { icon: "moon", name: l("Niebo i planety", "Sky and planets", "Cielo e pianeti") },
  tarot: { icon: "tarot", name: l("Tarot i karty", "Tarot and cards", "Tarocchi e carte") },
  matrix: { icon: "matrix", name: l("Matryca", "Matrix", "Matrice") },
  numbers: { icon: "numerology", name: l("Numerologia", "Numerology", "Numerologia") },
  shop: { icon: "shop", name: l("Sklep i ubrania", "Shop and clothes", "Negozio e vestiti") },
  account: { icon: "account", name: l("Konto i raporty", "Account and reports", "Account e report") },
  journal: { icon: "journal", name: l("Journal i Salon", "Journal and Salon", "Journal e Salotto") },
  look: { icon: "eye", name: l("Cała strona", "The whole site", "Tutto il sito") },
};

/** key | kinds | how | theme | places (id, or id#anchor). «!» after the kinds = a real 3D scene drawn by the graphics card. */
const FEATURES = `
zodiacRing|3d!|drag tap|venus|venus#ring
signWardrobe|3d|auto tap|venus|venus-sign#pieces
signTapestry|motion|tap|venus|venus-sign
venusLooks|tool|drag tap|venus|venus-looks venus-sign-looks app-looks app-sign-looks
lookMachine|3d tool|drag tap|venus|venus-machine app-machine
venusLookbook|tool|tap drag|venus|venus-lookbook venus-sign-looks app-lookbook app-sign-looks
venusBeauty|3d!|drag tap|venus|venus-beauty venus-sign-beauty app-beauty app-sign-beauty
venusSchool|tool game|choose tap birth|venus|venus-school venus-lesson app-school app-lesson
portrait|tool|birth choose|venus|portrait app-portrait
styleSheet|tool|choose save|venus|home venus#sheet venus-style venus-sign#style app-sheet
paletteLab|tool|tap|venus|venus-sign#lab
magicMirror|tool|camera|venus|venus-sign#mirror
fabricAtelier|3d|tap|venus|venus-sign calculator
fabric3d|3d!|drag|venus|venus-sign calculator care piece app-sign
signGem|3d!|drag tap|venus|venus-sign app-sign
perfume|tool|tap|venus|venus#scent venus-sign app app-venus
perfume3d|3d!|auto|venus|venus#scent venus-sign app app-venus
popUpBook|3d|drag tap|venus|venus#book venus-sign#book app-venus app-play#book
kaleidoscope|3d|drag save|venus|venus-sign#kaleidoscope app-sky
pigments|3d! game|drag tap save|venus|venus#pigments astrology#pigments app-play#pigments
paletteFan|3d|drag tap|venus|astrology#fan app-play#fan
colourGame|game|choose|venus|astrology#colours app-play#colours
outfitCompass|game|tap|venus|app-play#compass
coupleCompat|tool|choose|venus|venus#compat app-venus#compat
affinityWheel|tool|tap|venus|venus-sign
mirrorRoom|3d!|auto|venus|together
elementSpheres|3d|birth|venus|calculator app-sky
elementQuiz|game|choose|venus|home astrology#quiz
quiz|game|choose|venus|quiz venus#compat
iconGallery|3d|scroll drag|venus|icons
venusAtlas|3d!|drag live|sky|astrology#atlas
venusRose|3d|drag|sky|planet
venusYear|tool|tap live|sky|calendar
venusStar|tool|drag live|sky|astrology#venus-star venus#star app-venus app-sky
weekRing|3d|drag live|sky|home
astralClock|3d!|live|sky|astrology#clock app-sky
skyDome|3d!|drag live sound|sky|astrology#sky app-sky
orbits3d|3d|drag live|sky|astrology calculator
armillary|3d|drag live|sky|astrology app-venus
seasonOrbit|3d|drag live|sky|astrology#seasons app-sky
retroLoop|motion|tap|sky|astrology#retro app-sky
moon3d|3d!|drag live|sky|astrology#moon app-venus
eclipse3d|3d!|tap|sky|astrology#eclipses
moonTide|3d|drag live|sky|astrology#tide app-play#tide
astrolabe|tool|choose live|sky|astrology#astrolabe app-play#astrolabe
stainedChart|3d|birth save|sky|astrology#glass app-sky
skyMusic|game|birth sound|sky|astrology#music app-play#music
skyDice|3d! game|drag|sky|astrology#dice app-oracle#dice
signMemory|game|tap|sky|astrology#memory app-sky
constellation|game|draw|sky|venus-sign#stars app-sky
houseWheel|tool|tap|sky|houses house
houseRooms|3d!|tap birth|sky|houses#rooms app-sky
planet3d|3d!|drag live|sky|planet
planetChandelier|3d!|drag birth|sky|planets#chandelier app-play#chandelier
planetBoard|game|tap|sky|planets#game app-sky
planetNecklace|3d|birth login|sky|profile
planetRecords|game|sound tap|sky|app-play#records
natalWheel|tool|tap birth|sky|app-wheel
askCard|tool|type tap|tarot|tarot#ask app-oracle#ask
learnCard|game|tap|tarot|tarot-library#learn app-play#learn
tarotSchools|tool|tap|tarot|tarot-library#schools app-library#schools
cardSymbols|tool|tap|tarot|tarot-library app-library tarot app-oracle
tarotSituations|tool|type tap|tarot|tarot-library#situations app-library#situations
cardDome|3d|drag tap|tarot|tarot-library#dome app-library#dome
scratchMoon|game|draw|tarot|tarot#scratch app-oracle#scratch
yesNo|tool|type tap|tarot|tarot#yesno app-oracle#yesno
oracleLantern|3d|type|tarot|tarot#yesno app-oracle#yesno
labyrinth|game|draw|tarot|tarot#labyrinth app-play#labyrinth
themeSpreads|tool|tap|tarot|tarot-couture#themes app-couture#themes
twoCards|tool|choose|tarot|tarot-couture#two app-couture#two
cross78|tool|tap|tarot|tarot-couture#celtic-cross app-couture#celtic-cross
nightSpread|tool|tap|tarot|tarot-couture#night app-play#night
cardPuzzle|game|tap|tarot|tarot-library#puzzle app-play#puzzle
deckCompare|tool|tap|tarot|tarot-library#compare app-play#compare
wishCandle|game|mic|tarot|app-play#candle
cards3d|3d|tap sound|tarot|app app-diary app-sos
diaryBook|3d|drag login|tarot|app-diary
matrix3d|3d|drag tap birth|matrix|matrix#pro app-oracle#pro
matrixTree|3d!|drag tap birth|matrix|matrix#tree app-play#tree
matrixLesson|tool|tap birth|matrix|matrix#lesson app-oracle#lesson
matrixDiary|tool|tap birth|matrix|matrix#questions app-oracle#questions
matrixPoster|tool|birth save|matrix|matrix#poster app-oracle#poster
kindMatrix|tool|birth|matrix|matrix#kind app-oracle#kind
loveYear|tool|birth|matrix|matrix#love
shadowCard|game|birth|matrix|matrix#shadow app-play#shadow
digitsFall|motion|auto birth|numbers|numerology#numbers app-oracle#numbers
nineSteps|3d!|birth drag|numbers|numerology#steps app-oracle#steps
lifePeaks|3d!|birth drag|numbers|numerology#peaks app-oracle#peaks
nameNumber|tool|type|numbers|numerology#name
numbersCourse|tool game|type choose birth|numbers|numbers-course app-numbers-course numerology app-oracle
nameChange|tool|type|numbers|numerology#change app-oracle#change
nameStars|game|type save|numbers|numerology#stars app-play#stars
sigilMaker|game|type save|numbers|numerology#sigil app-play#sigil
missingNumbers|game|type|numbers|numerology#missing app-play#missing
aroundNumbers|tool|type|numbers|numerology#around app-oracle#around
goodDates|tool|choose|numbers|numerology#dates app-oracle#dates
coupleNumbers|tool|type|numbers|numerology#couple
shopWindow|3d|auto drag|shop|shop
homeTwin|tool|type|shop|piece
sheetMeasure|tool|camera drag|shop|piece
wishBalance|3d|tap|shop|piece
quickLook|tool|tap|shop|shop
buyBar|tool|tap|shop|piece
pricePerWear|tool|drag|shop|piece
sentenceSearch|tool|type|shop|shop
goldThread|3d!|scroll|shop|piece
giftBox|3d|tap|shop|birthday#capsule
neonSign|motion|live|shop|auctions
hourglass|3d!|live|shop|auction drops
suitcase|3d|choose|shop|wardrobe#suitcase app-suitcase
loom|3d|choose|shop|care#loom
fabricGlobe|3d!|drag|shop|care#globe app-play#globe
trueFalse|game|choose|shop|care#quiz app-play#fabrics
waxSeal|3d|type save|shop|gifts#seal app-play#seal
cardVoucher|tool|choose|shop|gifts/voucher
scanLive|tool|camera|shop|app-scan
scanCouple|tool|camera|shop|app-scan
closet|tool|login choose|account|acc-closet app-closet
closetSnap|tool|login camera choose save|account|acc-closet app-closet
myStylePage|tool|login choose type save|account|acc-style app-my-style
colourDrawer|tool|tap choose save|account|acc-colours app-colours
handOff|tool|tap choose|account|continue app-continue
readLevel|tool|choose|account|app-more
easyReading|tool|tap|account|app-more
holdMenu|tool|tap|shop|*
privateNotes|tool|type save|account|*
pauseMe|tool|login choose|account|acc-settings
mondayLetter|tool|login choose|account|acc-settings
aura|motion|auto login|account|account-area app-me
venusPortal|3d|auto login|account|account
passportBook|3d|drag login|account|acc-passports app app-me
memoryBox|3d|tap login|account|acc-readings
reportShelf|3d|tap login|account|acc-reports
reportCurtain|3d|auto login|account|acc-report app-report
medals3d|3d!|drag login|account|app-me
skyLine|tool|drag login|account|acc-sky
playRoom|game|tap|look|app-play
timeSpiral|3d|scroll|look|journal
birthdayStars|motion|auto birth|look|birthday
valueCards|3d|tap|look|about#values
stainAid|tool|choose tap|journal|care care-stains app-stains
weekQuestion|tool|type|journal|salon week-question app-question app
vintageNear|tool|choose live|journal|journal vintage-near app-vintage
readingPaths|tool|tap|journal|journal article reading-paths app-paths
wordWhy|tool|tap|journal|journal fashion-words app-words
houseStories|tool|tap audio|journal|journal fashion-houses app-houses
readerLetters|tool|type|journal|journal reader-letters app-letters
labelBook|tool|type choose|journal|journal-labels app-labels
askEditors|tool|type mic|journal|journal-ask app-ask
bookClub|tool|choose type|journal|salon-books app-books
rereadLater|tool|type|tarot|reading-after#again app-after#again
liveCheck|tool|tap mic|tarot|live app-live
liveSubs|tool|mic|tarot|live app-live
liveTable|tool|tap choose mic type|tarot|live app-live tarot
liveAsk|tool|choose type|tarot|live app-live
fourHands|tool|tap choose type|tarot|live app-live
cameTrue|tool|choose type|tarot|reading-after app-after tarot-couture#table app-couture#table
mySides|tool|tap choose|account|acc-matrix app-my-matrix
tarotLog|tool|tap type save|tarot|acc-tarot app-tarot
rightQuestion|tool|type live|tarot|tarot#question app-oracle#question
seasonSpread|3d tool|tap type|tarot|season-spread app-season
numberDiary|tool|type tap|numbers|number-diary app-numbers numerology#angel app-oracle#angel
twelveMonths|tool|birth save|matrix|matrix#months app-months
moonSign|tool|birth tap save|sky|moon moon-sign app-moon
tonightSky|tool|tap type live|sky|tonight app-tonight
jupiterYear|tool|birth live|sky|jupiter app-jupiter
birthChart|tool|birth choose|sky|astrology-chart app-chart
chartCouture|tool|birth choose|sky|astrology-chart-couture app-chart-couture
chartRuler|tool|birth|sky|ruler app-ruler
hourFinder|tool|birth choose|sky|hour-finder app-hour-finder
sunDegree|tool|birth tap|sky|sun-degree app-degree
peopleMoons|tool|birth type tap|sky|people-moons app-people-moons
retroPages|tool|birth choose|sky|retrograde app-retrograde
skyMonth|tool|birth|sky|sky-month app-sky-month
eveningPage|tool|type save|sky|evening app-evening
generations|tool|birth tap|sky|generations app-generations
homeAway|tool|birth|sky|home-away app-home-away
yearHouse|tool|birth tap choose|sky|year-house app-year-house
moonReturn|tool|birth tap|sky|moon-return app-moon-return
worldMap|tool|type choose|sky|world app-world
planetHours|tool|live choose|sky|hours app-hours
emptyHouses|tool|birth tap|sky|empty-houses app-empty
siderealVenus|tool|birth|sky|sidereal app-sidereal
transitDiary|tool|birth tap type save|sky|transit-diary app-transits
venusChapter|tool|birth tap|venus|venus-chapter app-chapter
venusGoddesses|tool|tap birth|venus|venus-goddesses app-goddesses
seasonChange|tool|tap type save live|venus|venus-season app-change
sunRising|tool|birth choose|sky|astrology-sun-rising app-sun-rising
numbersCouture|tool|birth choose|numbers|numbers-couture app-numbers-couture
matrixCouture|tool|birth choose|matrix|matrix-couture app-matrix-couture
matrixFive|tool|birth save|matrix|matrix-five app-five
styleConsult|tool|birth choose|matrix|consultations app-stylist
matrixPrograms|tool|birth choose|matrix|matrix-programs app-programs
yearCode|tool|birth choose|matrix|matrix-year-code app-year-code
matrixPack|tool|tap|matrix|matrix-style app-arc-style
matrixPoints|tool|tap|matrix|matrix-style app-arc-style
arcStyle|tool|birth tap|matrix|matrix-style app-arc-style
deckMatch|tool|choose|tarot|tarot-match app-deck-match
deskCard|tool|choose type|tarot|tarot-desk-card app-desk-card
weekSpread|tool|tap type|tarot|tarot-week app-week-spread
threeAges|tool|tap|tarot|tarot-ages app-ages
pairPages|tool|tap type|tarot|tarot-pairs app-pairs
arcLetter|tool|birth tap type|matrix|matrix-letter app-arc-letter
matrixAloud|tool|birth tap|matrix|matrix-aloud app-matrix-aloud
nineRibbon|tool|birth drag|numbers|numerology-nine app-nine
deckPage|tool|choose|tarot|tarot-decks app-decks
cardPhotos|tool|upload tap save|tarot|tarot-memories app-memories
plainPortrait|tool|birth choose|matrix|matrix-plain app-plain-portrait
arcPeople|tool|choose type|matrix|matrix-people app-arc-people
birthHour|tool|type|numbers|numerology-hour app-birth-hour
missingWear|tool|type tap|numbers|numerology-missing app-missing-number
yearAgenda|tool|birth choose download print|numbers|numerology-agenda app-year-agenda
numberTwo|tool|type|numbers|numerology-two app-number-two
numberPast|tool|choose type save|numbers|numerology-past app-number-past
numberWeek|tool|tap choose|numbers|numerology-week app-number-week
matrixRobe|tool|choose|matrix|matrix-deep app-matrix-deep
matrixTwoRoads|tool|type choose|matrix|matrix-deep app-matrix-deep
matrixFrom|tool|tap|matrix|matrix app-oracle
matrixWear|tool|choose type|matrix|matrix-wear app-matrix-wear
matrixProject|tool|type save|matrix|matrix-project app-matrix-project
threeTongues|tool|birth tap|matrix|matrix-three app-matrix-three
numberDreams|tool|type choose tap save|numbers|numerology-dreams app-number-dreams
numberFamily|tool|type choose tap|numbers|numerology-family app-number-family
numberBaby|tool|type choose tap|numbers|numerology-baby app-number-baby
numberChart|tool|birth type choose tap|numbers|numerology-chart app-number-chart
numberForms|tool|type|numbers|numerology-chart app-number-chart
numberElements|tool|tap|numbers|numerology-chart app-number-chart
numberAgain|tool|tap|numbers|numerology-chart app-number-chart
matrixThen|tool|type save|matrix|matrix-days app-matrix-days
matrixAloud|tool|live type save|matrix|matrix-days app-matrix-days
matrixDays|tool|choose type tap save|matrix|matrix-days app-matrix-days
dayPoint|tool|live|matrix|matrix app-my-matrix
matrixColour|tool|choose tap save|matrix|matrix-deep app-matrix-deep
matrixCoupleYears|tool|type choose|matrix|matrix-deep app-matrix-deep
matrixAsk|tool|type choose|matrix|matrix-deep app-matrix-deep
matrixDeep|tool|birth choose tap save|matrix|matrix-deep app-matrix-deep
dayWhen|tool|choose type|numbers|numerology-day-when app-day
tripMode|tool|type choose tap save|venus|venus-travel app-travel
answerDeck|tool|type choose save|tarot|tarot-answers app-answers
imageSpread|tool|choose|tarot|tarot-images app-images
familyMatrix|tool|type choose|matrix|matrix-family app-family
homeNumber|tool|type live|numbers|numerology-home app-homeNumber
tarotCouture|3d tool|tap type drag sound|tarot|tarot-couture app-couture
tarotLibrary|tool|choose tap|tarot|tarot-library app-library
courtPeople|tool|choose tap type|tarot|tarot-court app-court
cardNotebook|tool|tap type choose|tarot|tarot-notebook app-notebook
monthNew|tool|tap|look|month-new app-new
unclear|tool|select tap type|look|*
senseLinks|tool|tap|look|article planet house
cardsYear|chart|tap|tarot|acc-tarot app-tarot
drawnSpreads|tool|choose|tarot|tarot tarot-couture app-oracle
otherQuestion|tool|choose|tarot|tarot tarot-couture app-oracle
foolRoad|tool|tap type choose|tarot|tarot-fool app-fool
foundAll|tool|choose type|account|acc-found app-found
searchMine|tool|type|account|account
weekStrip|tool|tap|account|account app
speakNote|tool|mic|account|account
myBookAccount|tool|choose|account|my-book app-my-book
myBook|tool|birth choose|account|my-book app-my-book
giftPage|tool|birth type|matrix|for-you app-for-you
startHome|tool|choose|look|home
startHere|tool|choose|look|start app-start
youCards|tool|choose type|tarot|tarot-you app-you
yearCards|3d tool|tap type live|tarot|tarot-year app-year-cards
buyOrNot|3d tool|tap type|tarot|tarot-buy app-buy
skyOneLine|tool|auto choose live|sky|astrology-one-line app-line
signFeast|tool|auto live|venus|venus-feast app-feast
venusMars|tool|birth choose live|venus|venus-mars app-venus-mars
lifeLine|tool|birth live|sky|astrology-life-line app-life
mercuryWrites|tool|birth choose live|sky|astrology-mercury app-mercury
marsAnger|tool|birth choose drag live|sky|astrology-mars app-mars
venusUniform|tool|choose live|venus|venus-uniform app-uniform
hardDays|tool|tap choose|venus|venus-occasions app-occasions
venusBedroom|tool|tap choose|venus|venus-bedroom app-bedroom
dressFor|tool|tap choose|venus|venus-dress-for app-dress-for
faceLines|tool|tap choose|venus|venus-necklines app-necklines
fivePieces|tool|tap choose|venus|venus-five-pieces app-five-pieces
mendVenus|tool|choose|venus|venus-mending app-mending
venusDetail|tool|live|venus|venus app-venus
venusTouch|tool|choose tap|venus|venus-fabrics app-fabrics
venusPairings|tool|choose live|venus|venus-pairings app-pairings
venusWork|tool|choose tap live|venus|venus-work app-work
venusScent|tool|choose tap live|venus|venus-secret-scent app-secret-scent
venusJewels|tool|choose live|venus|venus-secret-jewels app-secret-jewels
venusWeather|tool|choose live|venus|venus-secret-weather app-secret-weather
forbiddenColour|tool|choose live|venus|venus-secret-forbidden app-secret-forbidden
venusFifty|tool|choose live|venus|venus-secret-fifty app-secret-fifty
venusWedding|tool|choose live|venus|venus-secret-wedding app-secret-wedding
venusMother|tool|birth live|venus|venus-mother app-mother
venusCabin|tool|choose tap save live|venus|venus-cabin app-cabin
venusGuest|tool|choose live|venus|venus-guest app-guest
styleBook|tool|type choose live|venus|venus-styles app-styles
planetReturns|tool|birth live|sky|returns app-returns
lilithChiron|tool|birth tap|sky|lilith app-lilith
chineseVenus|tool|birth tap|sky|chinese app-animal
petChart|tool|type choose save|sky|pet app-pet
starMap|tool|choose type save|sky|star-map app-starmap
birthFlower|tool|birth tap save|sky|flower birthday app-flower
voidMoon|tool|live|sky|astrology calendar app-sky
myVoice|tool|choose save|sky|horoscope-sign acc-settings#voice app-me#voice app account
yearStories|tool|auto save|account|acc-year#stories app-year#stories
yearBook|tool|choose save|account|acc-year#book app-year#book
pointGift|tool|choose type|account|acc-club#gift app-me
accountJoin|tool|type choose|account|acc-settings#join app-me
addressBook|tool|type save|account|acc-addresses checkout app-me
savedAll|tool|choose save|account|acc-saved app-saved app
horoscopeThree|tool|birth choose|sky|horoscope horoscope-sign app-horoscope
coupleWeek|tool|birth live|sky|together
tiltCards|3d|tilt|look|venus-sign#icons icons acc-passports birthday gift journal
heroTilt|3d|tilt|look|*
`;

/** «none»: no switch here, it is set in another part of the dashboard (admin). */
export type Toggle = { set: "feature" | "plus" | "lab" | "section" | "home" | "none"; key: string };
export type Spot = { place: string; name: L3; group: "site" | "account" | "app"; href: string };
export type Interactive = { id: string; kinds: Kind[]; /** Drawn by the graphics card. */ gl: boolean; how: How[]; theme: string; title: L3; what: L3; toggle: Toggle; spots: Spot[]; /** Everywhere: no list of places. */ all?: boolean; date?: string; /** Where it is set, when the switch is not here. */ admin?: string };

const spot = (x: string): Spot => {
  const [id, hash] = x.split("#") as [string, string?], p = PLACE_BY_ID.get(id);
  if (!p) throw new Error(`interactive: unknown place ${id}`);
  return { place: id, name: p.name, group: p.group, href: (p.link ?? p.route) + (hash ? `#${hash}` : "") };
};
const told = new Map(NEWS.filter((n) => n.toggle && "key" in n.toggle).reverse().map((n) => [`${n.toggle!.set}:${(n.toggle as { key: string }).key}`, n]));
/** The fuller of the two texts: the line of What's new (what it does) or the hint of the switch. */
const text = (key: string, hint: L3): L3 => { const n = told.get(`feature:${key}`); return n && n.what.it.length > 40 ? n.what : hint; };
const OWN_TEXT: Record<string, L3> = {
  constellation: l("Dotykasz gwiazd, a złota nić łączy je w gwiazdozbiór znaku. Gwiazdy są na swoich prawdziwych miejscach.", "You tap the stars and a golden thread joins them into the constellation of the sign. The stars are in their true places.", "Tocchi le stelle e un filo d'oro le unisce nella costellazione del segno. Le stelle sono ai loro posti veri."),
  venusRose: l("Róża o pięciu płatkach, którą Wenus rysuje na niebie w 8 lat. Obracasz ją palcem, przesuwasz lata suwakiem i zmieniasz w wieżę czasu.", "The five-petalled rose Venus draws in the sky in 8 years. You turn it with a finger, move the years with a slider and change it into a tower of time.", "La rosa a cinque petali che Venere disegna in cielo in 8 anni. La giri con il dito, sposti gli anni con il cursore e la trasformi in una torre del tempo."),
  wishCandle: l("Myślisz o życzeniu i zdmuchujesz świecę: naprawdę, dmuchając w telefon, albo dotknięciem.", "You think of a wish and blow out the candle: for real, blowing on the phone, or with a tap.", "Pensi a un desiderio e soffi sulla candela: davvero, soffiando sul telefono, oppure con un tocco."),
  outfitCompass: l("Obracasz kompas, a igła wskazuje kierunek stroju na dziś.", "You turn a compass and the needle points to the direction of today's outfit.", "Giri una bussola e l'ago indica la direzione dell'outfit di oggi."),
  planetRecords: l("Gramofon: kładziesz płytę planety i słuchasz jej dźwięku.", "A record player: you put on a planet's record and listen to its sound.", "Un giradischi: metti il disco di un pianeta e ascolti il suo suono."),
  loveYear: l("Karta miłości roku i każdego miesiąca, policzona z daty urodzenia.", "The love card of the year and of every month, worked out from the birth date.", "La carta dell'amore dell'anno e di ogni mese, calcolata dalla data di nascita."),
};
const FEAT: Interactive[] = FEATURES.trim().split("\n").map((row) => {
  const [key, kinds, how, theme, at] = row.split("|") as [string, string, string, string, string];
  const d = FEATURE_DEFS.find((f) => f.key === key);
  if (!d) throw new Error(`interactive: unknown switch ${key}`);
  return { id: key, kinds: kinds.replace("!", "").split(" ") as Kind[], gl: kinds.includes("!"), how: how.split(" ") as How[], theme, title: d.label, what: OWN_TEXT[key] ?? text(key, d.hint), toggle: { set: "feature", key }, spots: at === "*" ? [] : at.split(" ").map(spot), ...(at === "*" && { all: true }), date: told.get(`feature:${key}`)?.date };
});
const own = (id: string, toggle: Toggle, kinds: string, how: string, theme: string, at: string, title: L3, what: L3): Interactive => ({ id, toggle, kinds: kinds.replace("!", "").split(" ") as Kind[], gl: kinds.includes("!"), how: how.split(" ") as How[], theme, title, what, spots: at.split(" ").map(spot) });
/** Those that follow a switch of another part of the dashboard (Venus Plus, Venus Lab, sections, blocks of the Home). */
const OTHERS: Interactive[] = [
  own("fitting", { set: "section", key: "fitting" }, "3d! tool", "drag choose", "shop", "fitting", l("Przymierzalnia 3D z manekinem", "The 3D fitting room with the mannequin", "Il camerino 3D con il manichino"), l("Manekin w 3D zakłada rzeczy ze sklepu i Twoje: pozy, światło, tkaniny, stylizacje znaku i zdjęcie do zapisania.", "A 3D mannequin puts on the shop's pieces and yours: poses, light, fabrics, the looks of the sign and a picture to save.", "Un manichino in 3D indossa i capi del negozio e i tuoi: pose, luce, tessuti, i look del segno e una foto da salvare.")),
  { ...own("appFitting", { set: "none", key: "appFitting" }, "3d! tool", "drag choose", "shop", "app-fitting", l("Przymierzalnia 3D w HOV APP", "The 3D fitting room of the HOV APP", "Il camerino 3D nella HOV APP"), l("Ten sam manekin w telefonie, z Twoim skanem i Twoimi ubraniami. Kto może go otworzyć, ustala się w częściach aplikacji.", "The same mannequin on the phone, with your scan and your clothes. Who may open it is set in the parts of the app.", "Lo stesso manichino sul telefono, con la tua scansione e i tuoi vestiti. Chi può aprirlo si decide nelle aree dell'app.")), admin: "/admin/hovapp" },
  own("sky3d", { set: "plus", key: "sky3d" }, "3d!", "drag live birth", "sky", "astrology#sky profile", l("Niebo 3D na pełnym ekranie", "The 3D sky full screen", "Il cielo in 3D a tutto schermo"), l("Planety na dwunastu znakach w 3D: niebo na dziś albo z dnia urodzin, do obracania i przybliżania.", "The planets on the twelve signs in 3D: the sky of today or of the birth day, to turn and to zoom.", "I pianeti sui dodici segni in 3D: il cielo di oggi o quello di nascita, da girare e ingrandire.")),
  own("seasonsWheel", { set: "plus", key: "seasons" }, "tool", "tap live", "sky", "astrology#seasons", l("Koło pór roku", "The wheel of the seasons", "La ruota delle stagioni"), l("Rok jako koło: dotykasz znaku i widzisz jego daty, kolory i co wtedy nosić.", "The year as a wheel: you tap a sign and see its dates, its colours and what to wear then.", "L'anno come una ruota: tocchi un segno e vedi le date, i colori e che cosa mettersi.")),
  own("hour", { set: "plus", key: "hour" }, "tool", "live choose", "sky", "astrology#hour", l("Godziny Wenus", "The hours of Venus", "Le ore di Venere"), l("Które godziny dnia należą dziś do Wenus w Twoim mieście i do czego się nadają.", "Which hours of today belong to Venus in your city, and what they are good for.", "Quali ore di oggi appartengono a Venere nella tua città, e per che cosa sono buone.")),
  own("wheel", { set: "lab", key: "wheel" }, "tool", "tap birth", "venus", "wardrobe#wheel", l("Koło astralnej garderoby", "The astral wardrobe wheel", "La ruota del guardaroba astrale"), l("Koło, na którym Wenus, Ascendent, Księżyc i Mars ubierają każdy swoją część szafy.", "A wheel where Venus, the Ascendant, the Moon and Mars each dress one part of the wardrobe.", "Una ruota in cui Venere, Ascendente, Luna e Marte vestono ognuno una parte del guardaroba.")),
  own("scent", { set: "lab", key: "scent" }, "tool", "choose", "venus", "wardrobe#scent", l("Astrologia zapachu", "Olfactory astrology", "Astrologia olfattiva"), l("Piramida zapachu dla każdej Wenus: nuty głowy, serca i bazy.", "The perfume pyramid of every Venus: top, heart and base notes.", "La piramide del profumo di ogni Venere: note di testa, di cuore e di fondo.")),
  own("palette", { set: "lab", key: "palette" }, "tool", "choose", "venus", "wardrobe#palette", l("Astro-analiza kolorystyczna", "Astro colour analysis", "Astro-armocromia"), l("Kolory Wenus połączone z porą roku Twojej urody.", "The colours of Venus joined with the season of your colouring.", "I colori di Venere uniti alla stagione della tua armocromia.")),
  own("sound", { set: "lab", key: "sound" }, "tool", "sound tap", "venus", "wardrobe#sound", l("Dźwięk żywiołu", "The element's soundtrack", "La colonna sonora dell'elemento"), l("Dźwięk ognia, ziemi, powietrza lub wody do przymierzania ubrań.", "The sound of fire, earth, air or water, to try clothes on with.", "Il suono di fuoco, terra, aria o acqua, per provarsi i vestiti.")),
  own("light", { set: "lab", key: "light" }, "tool", "drag", "venus", "wardrobe#light", l("Światło dnia i wieczoru", "Day and evening light", "Luce di giorno e di sera"), l("Suwak pokazuje te same kolory w świetle dnia i wieczoru.", "A slider shows the same colours in daylight and in the evening.", "Un cursore mostra gli stessi colori con la luce del giorno e della sera.")),
  own("datenight", { set: "lab", key: "datenight" }, "tool", "choose", "venus", "datenight", l("Wieczór we dwoje", "Date night", "Serata a due"), l("Dwie Wenus i cały wieczór: miejsce, kolory, stroje i prezent.", "Two Venuses and a whole evening: place, colours, outfits and gift.", "Due Veneri e una serata intera: luogo, colori, outfit e regalo.")),
  own("venusSystem", { set: "home", key: "venusSystem" }, "3d", "drag live", "sky", "home", l("Układ Wenus na stronie głównej", "The Venus system on the Home", "Il sistema di Venere nella Home"), l("Słońce, Merkury, Wenus i Ziemia krążą w prawdziwych położeniach; przesuwasz dni i zatrzymujesz czas.", "The Sun, Mercury, Venus and the Earth turn in their true positions; you move the days and stop time.", "Sole, Mercurio, Venere e Terra girano nelle posizioni vere; sposti i giorni e fermi il tempo.")),
  own("oracleTrio", { set: "home", key: "oracleTrio" }, "3d", "tap", "tarot", "home", l("Trzy drzwi wyroczni", "The three doors of the oracle", "Le tre porte dell'oracolo"), l("Tarot, matryca i numerologia jako trzy żywe karty na stronie głównej.", "Tarot, matrix and numerology as three living cards on the Home.", "Tarocchi, matrice e numerologia come tre carte vive nella Home.")),
  own("dailyOracle", { set: "home", key: "dailyOracle" }, "3d", "tap", "tarot", "home", l("Karta dnia do odwrócenia", "The card of the day to turn", "La carta del giorno da girare"), l("Na stronie głównej odwracasz kartę dnia i czytasz, co mówi.", "On the Home you turn the card of the day and read what it says.", "Nella Home giri la carta del giorno e leggi che cosa dice.")),
  own("angelHours", { set: "section", key: "angelHours" }, "tool", "live type", "numbers", "numerology#angel app-oracle#angel", l("Godziny anielskie", "Angel hours", "Le ore doppie"), l("Godziny takie jak 11:11 albo 12:21 i ich znaczenie, z zegarem na żywo.", "Hours such as 11:11 or 12:21 and what they mean, with a live clock.", "Le ore come 11:11 o 12:21 e il loro significato, con l'orologio dal vivo.")),
  own("zine", { set: "section", key: "zine" }, "3d", "drag", "look", "zine", l("Zin z kartkowanymi stronami", "The zine with turning pages", "La zine con le pagine che si girano"), l("Numery zinu przegląda się jak papier: strony odwracają się palcem.", "The issues are leafed through like paper: the pages turn under the finger.", "I numeri si sfogliano come carta: le pagine si girano con il dito.")),
];
export const INTERACTIVE: Interactive[] = [...FEAT, ...OTHERS];
/** Can this one be switched off in a single place? (switches of the sections and of the Home are general.) */
export const splits = (x: Interactive) => x.spots.length > 1 && (x.toggle.set === "feature" || x.toggle.set === "plus" || x.toggle.set === "lab");
/** Effects set elsewhere: they are not on/off things but choices. */
export const ELSEWHERE: { icon: IconName; href: string; name: L3; what: L3 }[] = [
  { icon: "eye", href: "/admin/theme", name: l("Otwarcie, przejścia i kursor", "Opening, page changes and cursor", "Apertura, passaggi tra le pagine e cursore"), what: l("Ekran otwarcia, animacje między stronami, efekty przewijania i dotyku.", "The opening screen, the animations between pages, the scroll and tap effects.", "La schermata d'apertura, le animazioni tra le pagine, gli effetti di scorrimento e di tocco.") },
  { icon: "venus", href: "/admin/hovapp", name: l("Wygląd i kurtyna HOV APP", "Look and curtain of the HOV APP", "Aspetto e sipario della HOV APP"), what: l("Skórki, kurtyna, otwarcie i manekin aplikacji.", "Skins, curtain, opening and mannequin of the app.", "Skin, sipario, apertura e manichino dell'app.") },
  { icon: "dashboard", href: "/admin/labtest", name: l("Lab Test: efekty 3D", "Lab Test: 3D effects", "Lab Test: effetti 3D"), what: l("Tu wypróbujesz efekty i zobaczysz ponownie te, które pojawiają się raz.", "Here you try the effects and see again those that appear only once.", "Qui provi gli effetti e rivedi quelli che compaiono una volta sola.") },
];
