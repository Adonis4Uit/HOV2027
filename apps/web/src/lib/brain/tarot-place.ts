/** The «brain» of the tarot: what it means that a bright, a mixed or a hard card falls in a certain kind of place. Two ways of saying it, so that a long spread never repeats itself. */
type T = { pl: string; en: string; it: string };
export type Place = "past" | "now" | "block" | "advice" | "future" | "other" | "self";
const s = (pl: string, en: string, it: string): T => ({ pl, en, it });

/** The kind of a place, read from its English name and hint. */
export function placeOf(name: string, hint: string): Place {
  const x = name.toLowerCase(), y = hint.toLowerCase();
  if (/hopes|talent|dream|\bmind\b|\bbody\b|^heart$|what i feel|^you\b|crown/.test(x)) return "self";
  if (/obstacle|challenge|crosses|in the way|holds you back|against|weak spot|avoid|fear|let go|slip away|hidden|don't see/.test(x)) return "block";
  if (/advice|step|sow|protect|opportunity/.test(x)) return "advice";
  if (/past|roots?\b|leaving|come from/.test(x)) return "past";
  if (/other person|others|around/.test(x)) return "other";
  if (/future|outcome|leads|heading|in three|day$|january|february|march|april|^may$|june|july|august|september|october|november|december/.test(x) || /\bmonth\b/.test(y)) return x === "today" ? "now" : "future";
  return "now";
}

/** [bright, mixed, hard], each in two versions. */
export const PLACE: Record<Place, [T, T][]> = {
  past: [
    [s("To dobra podstawa: możesz na niej stanąć bez obaw.", "It is a good foundation: you can stand on it without worry.", "È una buona base: puoi appoggiarti senza timore."), s("Coś z tamtego czasu nadal Ci sprzyja. Przypomnij sobie, co wtedy robiłaś dobrze.", "Something from that time is still on your side. Remember what you were doing well then.", "Qualcosa di quel periodo è ancora dalla tua parte. Ricorda che cosa facevi bene.")],
    [s("Z przeszłości zostało i coś do zachowania, i coś do odłożenia.", "The past has left you something to keep and something to put down.", "Il passato ti ha lasciato qualcosa da tenere e qualcosa da posare."), s("Tamta historia nie jest ani dobra, ani zła. Liczy się, co z niej weźmiesz dalej.", "That story is neither good nor bad. What counts is what you carry on from it.", "Quella storia non è né buona né cattiva. Conta che cosa ne porti con te.")],
    [s("To już się wydarzyło. Nazwij to po imieniu, a zacznie ważyć mniej.", "It has already happened. Call it by its name and it will begin to weigh less.", "È già successo. Chiamalo per nome e comincerà a pesare meno."), s("Stąd bierze się ostrożność, którą czujesz do dziś. Miała sens wtedy, teraz możesz ją sprawdzić na nowo.", "This is where the caution you still feel comes from. It made sense then; now you may test it again.", "Da qui viene la prudenza che senti ancora. Allora aveva senso, adesso puoi rimetterla alla prova.")],
  ],
  now: [
    [s("Teraz masz wiatr w plecy. Skorzystaj, zamiast czekać na lepszy moment.", "You have the wind behind you now. Use it instead of waiting for a better moment.", "Adesso hai il vento a favore. Usalo, invece di aspettare un momento migliore."), s("To, czego potrzebujesz, jest już na miejscu. Trzeba tylko po to sięgnąć.", "What you need is already there. You only have to reach for it.", "Quello che ti serve c'è già. Bisogna solo allungare la mano.")],
    [s("Sprawa jest w ruchu i jeszcze da się ją ułożyć.", "The matter is moving and can still be arranged.", "La faccenda è in movimento e si può ancora sistemare."), s("Obraz nie jest ostry. Daj sobie kilka dni, zanim zdecydujesz.", "The picture is not sharp yet. Give yourself a few days before deciding.", "L'immagine non è ancora nitida. Datti qualche giorno prima di decidere.")],
    [s("To trudniejszy odcinek, nie cała droga. Zwolnij i chroń siły.", "This is a harder stretch, not the whole road. Slow down and keep your strength.", "È un tratto più duro, non tutta la strada. Rallenta e proteggi le forze."), s("Nie musisz rozwiązać wszystkiego dziś. Wybierz jedną rzecz, na którą masz wpływ.", "You don't have to solve everything today. Choose one thing you can influence.", "Non devi risolvere tutto oggi. Scegli una cosa su cui puoi agire.")],
  ],
  block: [
    [s("Dobra karta w trudnym miejscu: przeszkodą bywa nadmiar, zbyt wiele wygody albo pewności.", "A good card in a hard place: the obstacle may be too much of it, too much ease or certainty.", "Una carta buona in un posto difficile: l'ostacolo può essere l'eccesso, troppa comodità o troppa sicurezza."), s("To, co Cię hamuje, może się okazać Twoim sprzymierzeńcem, jeśli użyjesz tego z umiarem.", "What holds you back can become your ally if you use it in measure.", "Quello che ti frena può diventare un alleato, se lo usi con misura.")],
    [s("Przeszkoda jest prawdziwa, ale do obejścia. Szukaj bocznego wejścia.", "The obstacle is real, but there is a way round it. Look for the side door.", "L'ostacolo c'è, ma si aggira. Cerca l'ingresso laterale."), s("Część tego oporu jest w sprawie, a część w Tobie. Tę drugą możesz ruszyć od razu.", "Part of this resistance is in the matter and part is in you. The second you can move at once.", "Una parte di questa resistenza è nella faccenda, l'altra è in te. La seconda puoi muoverla subito.")],
    [s("Tu jest sedno. Dopóki tego nie nazwiesz, reszta kart będzie czekać.", "Here is the crux. Until you name it, the other cards will wait.", "Il nodo è qui. Finché non lo nomini, le altre carte aspettano."), s("Nie walcz z tym siłą. Najpierw zobacz, czego ta trudność od Ciebie chce.", "Don't fight it by force. First see what this difficulty wants from you.", "Non combatterlo di forza. Prima guarda che cosa vuole da te questa difficoltà.")],
  ],
  advice: [
    [s("Rada jest prosta i jasna: zrób więcej tego.", "The advice is simple and clear: do more of this.", "Il consiglio è semplice e chiaro: fanne di più."), s("Zacznij jeszcze w tym tygodniu, póki masz na to ochotę.", "Begin this very week, while you feel like it.", "Comincia già questa settimana, finché ne hai voglia.")],
    [s("Sprawdź na małym, zanim zrobisz to na dużym.", "Try it small before you do it large.", "Provalo in piccolo prima di farlo in grande."), s("Posłuchaj tej karty połową ucha: weź z niej tylko to, co do Ciebie pasuje.", "Listen to this card with half an ear: take from it only what suits you.", "Ascolta questa carta con mezzo orecchio: prendi solo quello che fa per te.")],
    [s("Karta radzi przez przestrogę: pokazuje, czego nie robić.", "This card advises by warning: it shows what not to do.", "La carta consiglia avvertendo: mostra che cosa non fare."), s("Czasem najlepszą radą jest się zatrzymać. To też jest ruch.", "Sometimes the best advice is to stop. That, too, is a move.", "A volte il consiglio migliore è fermarsi. Anche quello è un movimento.")],
  ],
  future: [
    [s("Kierunek jest dobry. Trzymaj się go i nie przyspieszaj na siłę.", "The direction is good. Keep to it and don't force the pace.", "La direzione è buona. Tienila, senza forzare il passo."), s("Zapowiada się lżej, niż dziś myślisz.", "It promises to be lighter than you think today.", "Promette di essere più leggero di quanto pensi oggi.")],
    [s("To jeszcze nie jest zapisane. Zdecyduje to, co zrobisz teraz.", "This is not written yet. What you do now will decide it.", "Non è ancora scritto. Lo decide quello che fai adesso."), s("Spodziewaj się zwrotu, na który dobrze mieć trochę zapasu czasu.", "Expect a turn, and keep a little spare time for it.", "Aspettati una svolta, e tieni un po' di tempo di riserva.")],
    [s("Potraktuj to jak prognozę deszczu: weź parasol, nie odwołuj podróży.", "Take it as a forecast of rain: bring an umbrella, don't cancel the journey.", "Prendila come una previsione di pioggia: porta l'ombrello, non annullare il viaggio."), s("Tak będzie, jeśli nic się nie zmieni. A zmienić możesz już dziś.", "This is how it goes if nothing changes. And you can change something today.", "Andrà così se non cambia niente. E qualcosa puoi cambiarlo già oggi.")],
  ],
  other: [
    [s("Z tej strony możesz liczyć na dobrą wolę.", "From this side you can count on good will.", "Da questa parte puoi contare sulla buona volontà."), s("Ktoś obok sprzyja Ci bardziej, niż to okazuje.", "Someone near you is more on your side than they show.", "Qualcuno vicino a te è dalla tua parte più di quanto mostri.")],
    [s("Nie zgaduj, zapytaj wprost. Część tego obrazu to Twoje domysły.", "Don't guess, ask plainly. Part of this picture is your own supposition.", "Non indovinare, chiedi. Una parte di questa immagine sono tue supposizioni."), s("Druga strona też się waha i ma swoje powody.", "The other side is hesitating too, and has its reasons.", "Anche l'altra parte esita, e ha le sue ragioni.")],
    [s("To ich ciężar, nie Twój. Możesz współczuć i nie brać go na siebie.", "This weight is theirs, not yours. You can feel for them without taking it on.", "È un peso loro, non tuo. Puoi comprendere senza prenderlo addosso."), s("Zachowaj odległość, dopóki nie zobaczysz czynów, a nie tylko słów.", "Keep some distance until you see acts and not only words.", "Tieni un po' di distanza finché non vedi i fatti, e non solo le parole.")],
  ],
  self: [
    [s("Tyle już w Tobie jest. Pokaż to śmielej.", "This much is already in you. Show it more boldly.", "Tutto questo è già in te. Mostralo con più coraggio."), s("Zaufaj temu, co czujesz, zanim zaczniesz to tłumaczyć.", "Trust what you feel before you begin to explain it.", "Fidati di quello che senti, prima di metterti a spiegarlo.")],
    [s("Dwie części Ciebie chcą czego innego. Daj głos każdej po kolei.", "Two parts of you want different things. Let each speak in turn.", "Due parti di te vogliono cose diverse. Dai la parola a una alla volta."), s("Nie musisz mieć zdania na już. Wystarczy, że zauważysz, co się w Tobie dzieje.", "You don't need an opinion at once. It is enough to notice what is going on in you.", "Non devi avere subito un'opinione. Basta accorgerti di quello che ti succede dentro.")],
    [s("Bądź dla siebie taka, jaka byłabyś dla przyjaciółki w tej samej sytuacji.", "Be to yourself as you would be to a friend in the same place.", "Sii con te stessa come saresti con un'amica nella stessa situazione."), s("To zmęczenie, nie wyrok. Odpocznij i przeczytaj tę kartę jeszcze raz jutro.", "This is tiredness, not a verdict. Rest, and read this card again tomorrow.", "È stanchezza, non una sentenza. Riposa e rileggi questa carta domani.")],
  ],
};
