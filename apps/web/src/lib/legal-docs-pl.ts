/** Polish text of the legal documents (the binding version). {{…}} are filled from Admin › Settings › Contact. */
export const PL: Record<string, { title: string; body: string }> = {
  privacy: {
    title: "Polityka prywatności",
    body: `^ Szanujemy Twoją prywatność. Poniżej wyjaśniamy prostym językiem, jakie dane zbieramy, po co, jak długo je przechowujemy i jakie masz prawa. Dokument spełnia wymogi RODO (Rozporządzenie UE 2016/679).

## 1. Kto jest administratorem danych

Administratorem Twoich danych osobowych jest **{{company}}**, {{address}}, NIP {{nip}}{{regon_line}}, prowadzący serwis {{site}} oraz aplikację HOV APP (dalej: „my”, „House of Venus”).

W sprawach danych osobowych napisz do nas: {{email}}{{phone_line}}. Nie wyznaczyliśmy inspektora ochrony danych, bo nie mamy takiego obowiązku; na każde pytanie odpowiadamy sami.

## 2. Jakie dane zbieramy

- **Konto**: adres e-mail, hasło (zapisane w formie zaszyfrowanej, nie znamy go), imię lub pseudonim, zdjęcie profilowe, jeśli je dodasz, język i ustawienia.
- **Zamówienia**: imię i nazwisko, adres dostawy, telefon, historia zamówień, dane do faktury (jeśli o nią poprosisz), informacja o płatności (samych danych karty nie widzimy: obsługuje je operator płatności).
- **Odczyty i raporty**: dane, które podajesz, by przygotować odczyt astrologiczny, tarota, numerologii lub raport AI, np. data, godzina i miejsce urodzenia, imię, pytanie lub temat.
- **Konsultacje stylu**: ankieta, zdjęcia Twoich ubrań i Twoje, punkty Twojego nieba i Matrycy, terminy spotkań oraz wiadomości ze stylistką. Zdjęcia leżą w prywatnym miejscu: widzisz je Ty i zespół, który pracuje nad zamówieniem.
- **Społeczność (Salon)**: wpisy, komentarze, zdjęcia, oceny i wiadomości, które publikujesz.
- **Zdjęcia Twoich ubrań i skaner** (tylko jeśli z nich korzystasz): kolory odczytujemy na Twoim urządzeniu. Gdy prosisz o rozpoznanie ubrania albo swojej pory kolorystycznej, zdjęcie trafia raz do dostawcy modelu czytającego obrazy i nie przechowujemy go; w szafie zostaje tylko mała miniatura, którą zapisujesz.
- **Kontakt**: treść wiadomości, które do nas wysyłasz, i nasze odpowiedzi.
- **Newsletter**: adres e-mail i informacja o zgodzie.
- **Powiadomienia na telefonie** (tylko jeśli je włączysz): adres techniczny przeglądarki, nazwa urządzenia i godziny Twoich przypomnień.
- **Głos i kamera przy stole na żywo** (tylko jeśli je włączysz): dźwięk i obraz idą prosto między urządzeniami obu osób, zaszyfrowane. Nie przechodzą przez nasz serwer, nie nagrywamy ich ani nie przechowujemy; do połączenia każde urządzenie poznaje adres IP drugiego.
- **Głos zamieniany na tekst** (napisy przy stole na żywo i notatki dyktowane, tylko jeśli je włączysz): robi to usługa mowy Twojej przeglądarki, na przykład Google lub Apple, która może otrzymać dźwięk na własnych zasadach. Do nas trafia tylko tekst; napisów nie przechowujemy.
- **Dane techniczne**: adres IP i informacje o przeglądarce w dziennikach serwera (bezpieczeństwo), a za Twoją zgodą także anonimowe statystyki odwiedzin. Szczegóły w [Polityce cookies](/cookies).

Podanie danych jest dobrowolne, ale bez niektórych nie możemy zawrzeć ani wykonać umowy (np. bez adresu nie wyślemy paczki).

## 3. Po co i na jakiej podstawie

- **Konto i usługi serwisu** (w tym HOV APP, Salon, ulubione, szafa): wykonanie umowy, art. 6 ust. 1 lit. b RODO.
- **Sprzedaż i dostawa rzeczy, odczyty, raporty, płatności**: wykonanie umowy, art. 6 ust. 1 lit. b RODO.
- **Faktury, księgowość, reklamacje i odstąpienia**: obowiązek prawny, art. 6 ust. 1 lit. c RODO.
- **Bezpieczeństwo, zapobieganie nadużyciom, dochodzenie roszczeń, moderacja Salonu**: nasz uzasadniony interes, art. 6 ust. 1 lit. f RODO.
- **Newsletter, statystyki, treści zewnętrzne (Instagram, TikTok), marketing**: Twoja zgoda, art. 6 ust. 1 lit. a RODO. Zgodę możesz wycofać w każdej chwili; nie wpływa to na to, co zrobiliśmy wcześniej.
- **Odpowiedzi na wiadomości**: uzasadniony interes (art. 6 ust. 1 lit. f) albo działania przed zawarciem umowy (art. 6 ust. 1 lit. b).

Dane o urodzeniu nie są danymi szczególnej kategorii. Nie prosimy o dane o zdrowiu, poglądach ani wyznaniu: nie wpisuj ich w pytaniach do odczytu, jeśli nie chcesz, by je przetwarzano.

## 4. Sztuczna inteligencja

Część funkcji (raporty AI, generatory tekstów) korzysta z modeli sztucznej inteligencji. Dane potrzebne do odpowiedzi (np. data urodzenia i pytanie) przekazujemy wtedy dostawcy modelu, wyłącznie po to, by przygotować tekst. Nie używamy Twoich danych do trenowania modeli. Treści wygenerowane przez AI są oznaczone. Nie podejmujemy wobec Ciebie decyzji opartych wyłącznie na zautomatyzowanym przetwarzaniu, które wywoływałyby skutki prawne (art. 22 RODO).

## 5. Komu przekazujemy dane

Tylko tym, którzy pomagają nam prowadzić serwis, na podstawie umów powierzenia, i tylko w potrzebnym zakresie:

- dostawca bazy danych i logowania (Supabase), dostawca hostingu (Hostinger), wysyłka e-maili (Resend);
- usługa powiadomień Twojej przeglądarki (Google, Apple, Mozilla lub Microsoft), jeśli włączysz powiadomienia: dostarcza zaszyfrowaną wiadomość, której nie może przeczytać;
- operatorzy płatności (np. Stripe, Przelewy24) i firmy kurierskie, gdy kupujesz i wysyłamy paczkę;
- dostawcy modeli AI, gdy korzystasz z funkcji AI;
- Meta (Instagram) i TikTok, wyłącznie gdy wyrazisz zgodę na treści zewnętrzne;
- biuro rachunkowe, prawnicy i organy publiczne, gdy wymaga tego prawo.

Nie sprzedajemy Twoich danych.

## 6. Przekazywanie poza Europejski Obszar Gospodarczy

Niektórzy dostawcy mają siedzibę lub serwery poza EOG (np. w USA). Wtedy dane są chronione decyzją Komisji Europejskiej o odpowiednim stopniu ochrony (np. EU-US Data Privacy Framework) albo standardowymi klauzulami umownymi (art. 46 RODO). Kopię zabezpieczeń możesz otrzymać, pisząc do nas.

## 7. Jak długo przechowujemy dane

- konto: do czasu jego usunięcia, a potem do 30 dni (kopie zapasowe);
- zamówienia i faktury: 5 lat od końca roku, w którym powstał obowiązek podatkowy;
- reklamacje i odstąpienia: do upływu terminów przedawnienia roszczeń;
- odczyty i raporty: dopóki masz konto lub do czasu, gdy je usuniesz;
- konsultacje stylu ze zdjęciami i wiadomościami: dopóki masz konto; zdjęcia możesz usunąć przed wysłaniem ankiety, a później napisz do nas;
- pogłębione odczyty z pytaniami: kopia odczytu i pytań jest dostępna dla naszego zespołu przez najwyżej 60 dni, do kontroli jakości i błędów, potem usuwa się sama;
- newsletter i inne zgody: do wycofania zgody;
- powiadomienia na telefonie: do ich wyłączenia lub gdy przeglądarka przestanie odpowiadać;
- dowód Twojej decyzji o cookies: do 3 lat;
- dzienniki serwera: do 90 dni.

## 8. Twoje prawa

Masz prawo do: dostępu do danych i kopii (art. 15), sprostowania (art. 16), usunięcia (art. 17), ograniczenia przetwarzania (art. 18), przeniesienia danych (art. 20), sprzeciwu wobec przetwarzania opartego na uzasadnionym interesie (art. 21) i wycofania zgody w dowolnym momencie (art. 7 ust. 3).

Większość możesz zrobić sama w ustawieniach konta (pobranie danych, usunięcie konta, newsletter). W pozostałych sprawach napisz na {{email}}. Odpowiemy w ciągu miesiąca.

Masz też prawo wnieść skargę do **Prezesa Urzędu Ochrony Danych Osobowych**, ul. Stawki 2, 00-193 Warszawa, [uodo.gov.pl](https://uodo.gov.pl).

## 9. Dzieci

Serwis nie jest przeznaczony dla osób poniżej 16 lat. Konto i zakupy są dla osób pełnoletnich lub za zgodą opiekuna.

## 10. Bezpieczeństwo

Połączenie jest szyfrowane (HTTPS), hasła są przechowywane jako skróty, dostęp do danych ma tylko upoważniony zespół, a uprawnienia są przydzielane według ról.

## 11. Zmiany

Gdy zmienimy politykę, zaktualizujemy datę na górze strony, a o istotnych zmianach poinformujemy na stronie lub e-mailem.`,
  },

  cookies: {
    title: "Polityka cookies",
    body: `^ Pliki cookies to małe pliki zapisywane w przeglądarce. Podobnie działa pamięć przeglądarki (localStorage). Używamy tylko tych, które są potrzebne, a pozostałych wyłącznie za Twoją zgodą (art. 399 Prawa komunikacji elektronicznej, RODO).

## Jak wyrażasz i zmieniasz zgodę

Przy pierwszej wizycie zobaczysz okno z wyborem: „Akceptuję wszystkie”, „Odrzucam wszystkie” albo „Wybieram sama”. Oba przyciski są tak samo widoczne i nic nie jest zaznaczone z góry. Swój wybór możesz zmienić w każdej chwili: okrągły przycisk w rogu ekranu albo link „Ustawienia cookies” w stopce.

Twoją decyzję zapisujemy w pliku hov_consent na 12 miesięcy, a anonimowy dowód zgody (losowy identyfikator, wersja, wybór, data) przechowujemy do 3 lat. Gdy zmienimy listę plików, zapytamy ponownie. Jeśli Twoja przeglądarka wysyła sygnał Global Privacy Control, traktujemy go jak odmowę.

## Rodzaje plików

- **Niezbędne**: logowanie, koszyk, język, motyw, zapis Twojej decyzji. Bez nich serwis nie działa, dlatego nie wymagają zgody.
- **Preferencje**: pamiętamy Twój kraj, by od razu pokazać ceny w odpowiedniej walucie.
- **Statystyki**: własne statystyki House of Venus, bez Google i bez identyfikatora osoby; serwer zapisuje tylko dzienne sumy, a dla każdej strony także średni czas otwierania.
- **Treści zewnętrzne**: posty i filmy z Instagrama i TikToka. Ładują się dopiero po zgodzie; wtedy te serwisy zapisują własne pliki zgodnie ze swoimi zasadami.
- **Marketing**: obecnie nie używamy plików reklamowych.

## Lista plików

{{cookie_table}}

## Jak usunąć pliki w przeglądarce

Pliki możesz też usunąć lub zablokować w ustawieniach przeglądarki (Chrome, Safari, Firefox, Edge). Zablokowanie plików niezbędnych może sprawić, że logowanie lub koszyk przestaną działać.

## Kontakt

Pytania: {{email}}. Więcej o danych osobowych w [Polityce prywatności](/privacy).`,
  },

  terms: {
    title: "Regulamin",
    body: `^ Regulamin określa zasady korzystania z serwisu {{site}} i aplikacji HOV APP oraz zasady sprzedaży rzeczy, odczytów i treści cyfrowych. Jest regulaminem świadczenia usług drogą elektroniczną w rozumieniu ustawy z 18 lipca 2002 r.

## 1. Kim jesteśmy

Serwis prowadzi **{{company}}**, {{address}}, NIP {{nip}}{{regon_line}}, e-mail {{email}}{{phone_line}} (dalej: „Sprzedawca”). Z nami możesz kontaktować się e-mailem, przez formularz kontaktowy i, jeśli podany, telefonicznie.

## 2. Słownik

- **Konsument**: osoba fizyczna kupująca poza działalnością gospodarczą. Te same prawa co konsument (odstąpienie, niezgodność z umową) ma przedsiębiorca jednoosobowy, dla którego zakup nie ma charakteru zawodowego.
- **Rzeczy**: odzież i dodatki, w większości **używane (z drugiej ręki)**, czasem nowe. Stan każdej rzeczy opisujemy na karcie produktu.
- **Odczyty**: indywidualne odczyty astrologiczne, tarota i numerologii przygotowywane przez osobę z naszego zespołu.
- **Konsultacje stylu i Pełna Matryca**: opinia stylistki o Twojej szafie, online, u Ciebie w domu albo w sklepach, razem z lookbookiem; oraz pakiet cyfrowy ze wszystkimi treściami Matrycy.
- **Raporty AI i treści cyfrowe**: teksty i pliki PDF przygotowywane automatycznie przez modele sztucznej inteligencji na podstawie podanych danych.
- **Konto**, **HOV APP**, **Salon**: darmowe konto użytkownika, aplikacja i przestrzeń społeczności.

## 3. Wymagania techniczne

Wystarczy urządzenie z aktualną przeglądarką (Chrome, Safari, Firefox, Edge), włączoną obsługą JavaScript i plików niezbędnych oraz adres e-mail. Korzystanie z internetu wiąże się z typowymi zagrożeniami (np. złośliwe oprogramowanie); dbaj o aktualne oprogramowanie i bezpieczne hasło.

## 4. Konto i usługi bezpłatne

Konto jest bezpłatne i zakładasz je na czas nieokreślony. Możesz je usunąć w każdej chwili w ustawieniach konta albo pisząc do nas: to oznacza rozwiązanie umowy o świadczenie usług drogą elektroniczną. Bezpłatne są też: przeglądanie serwisu, newsletter (za zgodą), ulubione, wyszukiwarka, kalkulatory i część narzędzi astrologicznych. Nie wolno wprowadzać treści bezprawnych ani podszywać się pod inne osoby.

## 5. Faza testów

Gdy na stronie sklepu, odczytów lub raportów widzisz informację o **fazie testów**, oferty nie są jeszcze prawdziwą sprzedażą: zamówienia nie są realizowane ani obciążane, a ewentualne płatności testowe nie są pobierane. Umowa sprzedaży nie zostaje wtedy zawarta.

## 6. Zamówienia i zawarcie umowy

1. Ceny są podane w złotych (PLN) i zawierają podatki. Ceny w euro są przeliczane według kursu NBP, chyba że przy rzeczy podano osobną cenę w euro. Koszt dostawy widzisz przed złożeniem zamówienia.
2. Przy obniżce podajemy też najniższą cenę z 30 dni przed obniżką.
3. Zamówienie składasz, dodając rzeczy do koszyka i klikając przycisk „Zamawiam i płacę”. Potwierdzenie przyjęcia zamówienia wysyłamy e-mailem: z tą chwilą umowa zostaje zawarta.
4. Większość rzeczy występuje w jednym egzemplarzu. Jeśli rzecz sprzedała się w tej samej chwili, poinformujemy Cię i zwrócimy pieniądze od razu.
5. Treść umowy (regulamin, potwierdzenie zamówienia) otrzymujesz e-mailem i możesz pobrać ją w PDF.

## 7. Płatności

Płacisz online przez operatora płatności (np. karta, BLIK, przelew), za pobraniem, jeśli jest dostępne, lub kartą podarunkową. Płatność trzeba wykonać w ciągu 3 dni od zamówienia, inaczej zamówienie zostaje anulowane.

## 8. Dostawa

Wysyłamy na adresy w Polsce i w Unii Europejskiej. Czas, sposoby i koszty dostawy opisuje strona [Dostawa i zwroty](/shipping). Rzecz przechodzi na Ciebie z chwilą wydania jej Tobie lub osobie przez Ciebie wskazanej.

## 9. Odczyty i raporty AI

1. Odczyty i raporty mają charakter **rozrywkowy i refleksyjny**. Nie są poradą medyczną, psychologiczną, prawną ani finansową i nie zastępują specjalisty.
2. Raporty AI oraz inne treści oznaczone jako tworzone przez AI powstają automatycznie: mogą zawierać nieścisłości. Odczyty przygotowuje człowiek, czasem z pomocą narzędzi.
3. Termin przygotowania podajemy przy ofercie. Gotowy odczyt lub raport znajdziesz na koncie i w e-mailu (także w PDF).
4. Musisz mieć co najmniej 16 lat; zamawiając odczyt dla innej osoby, upewnij się, że zgadza się na podanie jej danych.
5. Konsultacja stylu zaczyna się, gdy wyślesz ankietę. Termin i miejsce ustalamy na Twoim koncie. Opinia o stylu jest poradą: to Ty decydujesz, co zostawić, sprzedać lub kupić, a sklepy odwiedzane wspólnie sprzedają we własnym imieniu.
6. Pełna Matryca to treść cyfrowa: otwiera się na koncie zaraz po płatności, za Twoją zgodą.

## 10. Prawo odstąpienia od umowy (14 dni)

1. Konsument może odstąpić od umowy zawartej na odległość **bez podania przyczyny w ciągu 14 dni**. Termin liczy się: dla rzeczy od dnia, w którym ją otrzymasz; dla usług i treści cyfrowych od dnia zawarcia umowy.
2. Wystarczy wysłać oświadczenie przed upływem terminu: najprościej przyciskiem **„Odstąp od umowy tutaj”** na stronie [Odstąpienie od umowy](/withdrawal) lub na koncie, albo e-mailem na {{email}}, także na wzorze formularza z tej strony. Od razu potwierdzimy otrzymanie na trwałym nośniku (e-mail).
3. Rzecz odeślij w ciągu 14 dni od odstąpienia na adres: {{address}}. Koszt odesłania ponosisz Ty, chyba że napiszemy inaczej. Odpowiadasz za zmniejszenie wartości rzeczy wynikające z korzystania z niej w sposób wykraczający poza konieczny do stwierdzenia jej charakteru (przymierzenie tak, noszenie nie).
4. Zwrot pieniędzy, także najtańszego oferowanego kosztu dostawy, nastąpi w ciągu 14 dni od otrzymania oświadczenia, tą samą metodą płatności. Możemy wstrzymać zwrot do chwili otrzymania rzeczy lub dowodu jej odesłania.
5. **Prawo odstąpienia nie przysługuje** (art. 38 ustawy o prawach konsumenta), gdy:

- usługa (np. odczyt) została w pełni wykonana za Twoją wyraźną zgodą, a przed rozpoczęciem przyjęłaś do wiadomości, że po wykonaniu stracisz prawo odstąpienia;
- treść cyfrowa niedostarczana na nośniku (np. raport AI) została dostarczona za Twoją wyraźną zgodą przed upływem terminu, po poinformowaniu o utracie prawa i po potwierdzeniu tego przez nas;
- rzecz została wykonana według Twojej specyfikacji (np. przeróbka na wymiar).

6. Jeśli zażądasz rozpoczęcia usługi przed upływem 14 dni i odstąpisz, zapłacisz za to, co zostało wykonane do chwili odstąpienia.

## 11. Niezgodność z umową (reklamacje)

1. Odpowiadamy za zgodność rzeczy, usług i treści cyfrowych z umową przez **2 lata** od wydania rzeczy lub dostarczenia treści.
2. Rzeczy używane mają ślady noszenia, które opisujemy na karcie produktu i na zdjęciach: opisany stan nie jest niezgodnością z umową.
3. W razie niezgodności możesz żądać naprawy lub wymiany (dla rzeczy w jednym egzemplarzu zwykle niemożliwej), a gdy to niemożliwe lub nieskuteczne: obniżenia ceny albo odstąpienia od umowy, jeśli niezgodność nie jest nieistotna.
4. Reklamację wyślij e-mailem na {{email}} lub przez konto: opisz problem, dodaj zdjęcia i numer zamówienia. **Odpowiemy w ciągu 14 dni**; brak odpowiedzi w tym terminie oznacza, że reklamację uznaliśmy.
5. Przedsiębiorcom (poza przypadkiem z pkt 2 słownika) odpowiedzialność z tytułu rękojmi jest wyłączona w granicach prawa.

## 12. Salon i treści użytkowników

1. Odpowiadasz za treści, które publikujesz. Zabronione są treści bezprawne, obraźliwe, naruszające prawa innych (w tym wizerunek i prawa autorskie), spam i reklama bez naszej zgody.
2. Publikując treść, udzielasz nam bezpłatnej, niewyłącznej licencji na jej wyświetlanie w serwisie i aplikacji, na czas jej publikacji.
3. **Zgłaszanie treści (Akt o usługach cyfrowych, DSA)**: każdy może zgłosić treść, którą uważa za nielegalną, przyciskiem „Zgłoś” przy treści albo na {{email}}, podając adres treści, uzasadnienie i dane kontaktowe. Rozpatrujemy zgłoszenia bez zbędnej zwłoki, informujemy zgłaszającego i autora o decyzji i jej powodach; od decyzji można się odwołać tym samym kanałem.
4. Punkt kontaktowy dla organów i użytkowników: {{email}} (języki: polski, angielski, włoski).
5. Za poważne lub powtarzające się naruszenia możemy ukryć treść, zawiesić lub zamknąć konto, z podaniem przyczyny.

## 13. Prawa autorskie

Teksty, zdjęcia, grafiki, emblematy, karty i oprogramowanie serwisu są chronione. Możesz z nich korzystać na własny użytek; inne wykorzystanie wymaga naszej zgody. Odczyty i raporty kupione przez Ciebie możesz zachować i udostępniać prywatnie.

## 14. Pozasądowe rozwiązywanie sporów

Możesz skorzystać z pomocy miejskiego lub powiatowego rzecznika konsumentów, Wojewódzkiego Inspektoratu Inspekcji Handlowej lub organizacji konsumenckich. Informacje: [uokik.gov.pl](https://uokik.gov.pl). Unijna platforma ODR została zamknięta 20 lipca 2025 r., dlatego nie podajemy do niej linku. Skargi najpierw kieruj do nas: {{email}}.

## 15. Postanowienia końcowe

1. Prawem właściwym jest prawo polskie; nie pozbawia to konsumenta ochrony, jaką dają mu bezwzględnie obowiązujące przepisy państwa, w którym mieszka.
2. Regulamin możemy zmienić z ważnych powodów (zmiana prawa, nowe funkcje, bezpieczeństwo). O zmianie poinformujemy co najmniej 14 dni wcześniej; zamówienia złożone wcześniej realizujemy według dotychczasowych zasad. Jeśli nie zgadzasz się na zmianę, możesz usunąć konto.
3. Wersja polska jest wiążąca; wersje angielska i włoska są tłumaczeniami.`,
  },

  withdrawal: {
    title: "Odstąpienie od umowy",
    body: `^ Kupiłaś coś i zmieniłaś zdanie? Jako konsument masz 14 dni na odstąpienie od umowy bez podawania przyczyny. Najprościej skorzystać z przycisku poniżej.

## Jak to zrobić

1. Kliknij **„Odstąp od umowy tutaj”**, wpisz numer zamówienia i swoje dane, a potem potwierdź przyciskiem **„Potwierdzam odstąpienie od umowy”**.
2. Od razu wyślemy Ci e-mail z potwierdzeniem otrzymania oświadczenia.
3. Odeślij rzecz w ciągu 14 dni na adres: {{address}}. Pieniądze zwrócimy w ciągu 14 dni od otrzymania oświadczenia (możemy poczekać do otrzymania paczki lub dowodu nadania).

Możesz też po prostu napisać na {{email}} albo skorzystać z wzoru formularza poniżej. Zasady i wyjątki (np. odczyty już wykonane, raporty AI już dostarczone) opisuje [Regulamin](/terms).

## Wzór formularza odstąpienia od umowy

(formularz ten należy wypełnić i odesłać tylko w przypadku chęci odstąpienia od umowy)

- Adresat: {{company}}, {{address}}, {{email}}
- Ja/My (*) niniejszym informuję/informujemy (*) o moim/naszym odstąpieniu od umowy sprzedaży następujących rzeczy (*) / umowy o świadczenie następującej usługi (*):
- Data zawarcia umowy (*) / odbioru (*):
- Imię i nazwisko konsumenta(-ów):
- Adres konsumenta(-ów):
- Podpis konsumenta(-ów) (tylko jeżeli formularz jest przesyłany w wersji papierowej):
- Data:

(*) Niepotrzebne skreślić.`,
  },

  shipping: {
    title: "Dostawa i zwroty",
    body: `^ Każdą rzecz sprawdzamy, czyścimy i pakujemy ręcznie, bez zbędnego plastiku.

## Dostawa

- **Polska**: kurier lub paczkomat, zwykle 1–3 dni robocze od wysłania.
- **Unia Europejska**: kurier, zwykle 3–7 dni roboczych.
- Wysyłamy w ciągu 1–3 dni roboczych od zaksięgowania płatności.
- Koszt dostawy widzisz w koszyku przed zamówieniem; od określonej kwoty dostawa może być darmowa.
- Numer przesyłki dostajesz e-mailem, a status widzisz na koncie.

## Zwroty

Masz **14 dni** na odstąpienie od umowy bez podania przyczyny. Skorzystaj z przycisku na stronie [Odstąpienie od umowy](/withdrawal) albo napisz na {{email}}. Rzecz odeślij nienoszoną, z metką, jeśli była, w ciągu 14 dni na adres: {{address}}. Koszt odesłania ponosisz Ty. Zwrot pieniędzy w ciągu 14 dni.

## Reklamacje

Jeśli rzecz nie zgadza się z opisem, napisz do nas z numerem zamówienia i zdjęciami. Odpowiemy w ciągu 14 dni. Szczegóły w [Regulaminie](/terms).

## Bezpieczeństwo produktów

Odzież używana jest sprzedawana w stanie opisanym na karcie produktu. Informacje o producencie, składzie i pielęgnacji podajemy, gdy są znane (np. z metki).`,
  },

  accessibility: {
    title: "Deklaracja dostępności",
    body: `^ Chcemy, by z House of Venus mógł korzystać każdy, także osoby z niepełnosprawnościami i używające technologii wspomagających.

## Stan dostępności

Serwis {{site}} jest **częściowo zgodny** ze standardem WCAG 2.1 na poziomie AA. Pracujemy nad pełną zgodnością.

## Co już działa

- obsługa klawiaturą i widoczny fokus;
- teksty alternatywne obrazów i opisy przycisków;
- powiększanie do 200% bez utraty treści, tryb jasny i ciemny;
- ograniczenie animacji, gdy w systemie włączysz „mniej ruchu”;
- struktura nagłówków i języki strony oznaczone w kodzie.

## Znane ograniczenia

- część zdjęć z drugiej ręki może mieć krótkie opisy;
- treści zewnętrzne (Instagram, TikTok) i niektóre animacje mogą nie spełniać wszystkich wymagań;
- pliki PDF raportów są przygotowywane automatycznie i mogą mieć uproszczoną strukturę.

## Zgłoś problem

Napisz na {{email}}: opisz problem i podaj adres strony. Odpowiemy w ciągu 14 dni i, jeśli to możliwe, przygotujemy treść w innej formie.

Data sporządzenia deklaracji: zgodnie z datą na górze strony. Deklarację sporządziliśmy na podstawie samooceny.`,
  },

  legal: {
    title: "Informacje prawne",
    body: `## Operator serwisu

**{{company}}**
{{address}}
NIP {{nip}}{{regon_line}}
E-mail: {{email}}{{phone_line}}

## Prawa autorskie

Treści, zdjęcia, grafiki, emblematy, karty, logo i oprogramowanie House of Venus są chronione prawem autorskim. Ich kopiowanie i rozpowszechnianie bez zgody jest zabronione, poza dozwolonym użytkiem. Nazwy marek odzieżowych pojawiające się przy rzeczach z drugiej ręki należą do ich właścicieli i służą wyłącznie opisowi produktu; nie jesteśmy z nimi powiązani.

## Treści generowane przez AI

Część tekstów i obrazów w serwisie powstaje z pomocą sztucznej inteligencji; takie treści oznaczamy (art. 50 Aktu w sprawie sztucznej inteligencji).

## Odpowiedzialność

Dokładamy starań, by informacje były aktualne i poprawne. Treści astrologiczne, tarota i numerologii mają charakter rozrywkowy i refleksyjny. Za strony zewnętrzne, do których prowadzą linki, odpowiadają ich właściciele.

## Dokumenty

[Regulamin](/terms) · [Polityka prywatności](/privacy) · [Polityka cookies](/cookies) · [Odstąpienie od umowy](/withdrawal) · [Dostawa i zwroty](/shipping) · [Deklaracja dostępności](/accessibility) · [Sztuczna inteligencja](/ai)`,
  },
  ai: {
    title: 'Korzystanie ze sztucznej inteligencji',
    body: `^ Niektóre części House of Venus powstają z pomocą sztucznej inteligencji. Tu wyjaśniamy gdzie, jak to oznaczamy i co to dla Ciebie znaczy (art. 50 unijnego aktu w sprawie sztucznej inteligencji, rozporządzenie 2024/1689).

## Gdzie używamy AI

- **Raporty HOV** (astrologia, Matryca Wenus, numerologia, tarot i inne zamawiane raporty): tekst pisze model językowy na podstawie Twoich danych urodzenia i zasad pisania House of Venus.
- **Venus Mini i wyrocznia**: odpowiedzi na czacie pisze model językowy.
- **Odczyt zdjęć**: gdy prosisz o rozpoznanie ubrania albo swoich kolorów, zdjęcie czyta model obrazów. Opisuje tylko kolory, rodzaj i tkaninę: nie rozpoznaje osób.
- **Obrazy**: część zdjęć redakcyjnych, kart tarota, emblematów i banerów powstaje z pomocą modeli graficznych. Zdjęcia rzeczy na sprzedaż to prawdziwe zdjęcia ubrania.
- **Pomoc w panelu**: zespół może używać AI do przygotowania opisów, tłumaczeń i tekstów, które przed publikacją sprawdza człowiek.

Odczyty zamówione u astrolożki pisze człowiek, chyba że strona odczytu mówi inaczej.

## Jak to oznaczamy

Każdy tekst przygotowany przez AI ma obok krótką notę, a PDF raportu zawiera tę samą notę. Rozmawiając z Venus Mini wiesz, że rozmawiasz z AI, a nie z człowiekiem.

## Co to dla Ciebie znaczy

- Treści astrologiczne, tarota i numerologii służą rozrywce i refleksji: nie są poradą medyczną, prawną, finansową ani psychologiczną.
- Tekst AI może zawierać błędy lub nieścisłości. Jeśli coś się nie zgadza, napisz do nas, a sprawdzimy to.
- Jeśli płatnego raportu nie uda się napisać, system próbuje ponownie, a jeśli dalej się nie uda, zwraca Punkty Wenus lub płatność (widać to na stronie raportu).

## Twoje dane

Aby napisać raport, wysyłamy do usługi AI tylko to, czego raport potrzebuje (na przykład datę, godzinę i miejsce urodzenia oraz wybrane imię). Nie używamy Twoich danych do trenowania modeli. Usługi, z których korzystamy, i ich rolę opisuje [Polityka prywatności](/privacy).

## Kontakt

Pytania lub tekst do sprawdzenia: {{email}}.`,
  },
};
