# WIELKIMIXGIERPL – gry imprezowe przed telewizorem

Telewizor pokazuje grę, a telefony dołączają kodem. W zestawie: Plansza, Czytanie w myślach, Ankieta, Quiz, Państwa-Miasta Party, Karty bez cenzury (18+ albo z cenzurą) i No przecież to Ty! (Kalambury, Kto z nas? i Targ są jeszcze zablokowane). Nie trzeba się logować ani być w jednej sieci Wi-Fi.
Strona działa na GitHub Pages, a telefony łączą się przez darmową bazę Firebase Realtime Database.
Jest też gra **Szczury w kanale** dla 3–10 osób, z trybem klasycznym i Chaosem.

## Jak grać
1. Na telewizorze otwórz link i wybierz **Ekran TV**. Pojawi się kod gry.
2. Każdy na telefonie otwiera ten sam link, wybiera **Dołącz do gry** i wpisuje kod.
3. Pierwsza osoba, która dołączy, zostaje gospodarzem: ustawia grę i ją uruchamia. Przed startem telefon pyta, czy pokazać samouczek, czyli planszę z zasadami na telewizorze. Grać może od 3 do 10 osób.

## Wdrożenie synchronizacji v2

**Przed wdrożeniem na GitHub Pages** uzupełnij publiczny `apiKey` aplikacji WWW w `firebase-config.js`, sprawdź `databaseURL` i `projectId` oraz włącz **Authentication → Sign-in method → Anonymous** w tym samym projekcie. Konta powstają w tle, bez formularza logowania. Pusty klucz pozostawia tylko grę w oknach tej samej przeglądarki. Moduł Auth 8.10.1 jest pobierany z www.gstatic.com.

Przetestuj reguły na emulatorze i najpierw sprawdź wdrożenie na projekcie testowym. Wybierz przerwę między rozgrywkami. Reguły z tego repozytorium obsługują wyłącznie `wmg/v2`. Opublikowanie ich w miejsce reguł v1 odetnie stare karty. Jeśli baza obsługuje również inne aplikacje, zachowaj ich reguły. Opublikuj stronę z nową konfiguracją i odśwież TV oraz telefony. Sesje v1 nie są przenoszone. W razie wycofania przywróć razem starą stronę i jej reguły.

### Jak działa pokój

- Klient subskrybuje wyłącznie `wmg/v2/rooms/<kod>`. Znajomość kodu pozwala dołączyć. Kod nie jest hasłem. Każda karta dostaje własny anonimowy UID. Stan gry mogą odczytać uczestnicy. Odpowiedzi i kopię rozgrywki może odczytać gospodarz, a skrzynkę prywatną wyłącznie jej adresat.
- Gospodarz odnawia prawo zapisu co 4 s. Po 14 s bez odnowienia inny uczestnik może je przejąć transakcją. Wybór może trwać dłużej, gdy karta została uśpiona. Aktywna gra wznawia się z ostatniego zapisu, z pozostałym czasem z chwili zapisu. Niepotwierdzone ruchy mogą zginąć. Zapis obejmuje stan silnika i identyfikatory akcji. Lokalne pliki, zdjęcia oraz własne biblioteki treści pozostają na urządzeniach.
- Zmiany stanu są wysyłane od razu. Przy niezmienionym stanie lub równomiernym odliczaniu klient synchronizuje ekran co około 3 s. Limit wiadomości wynosi 64 KiB. Telewizor pozostaje w pokoju wyświetlonym na ekranie.
- Po 6 godzinach gra ignoruje starą kopię. GitHub Actions uruchamia `tools/sweep.mjs` co godzinę o 17. minucie UTC, również gdy strona jest zamknięta. Zadanie działa na standardowym runnerze publicznego repozytorium i nie wymaga klucza administratora ani zmiany planu Spark. W razie wyłączenia harmonogramu w GitHub Actions włącz ponownie **Clean up expired game rooms**. Uruchomienie ręczne jest dostępne w **Run workflow**.
- Aplikacja zapisuje czas połączenia, odświeża go co 30 minut i rejestruje zapis czasu rozłączenia na serwerze. Zadanie loguje się anonimowo, pobiera do 100 kodów ze znacznikami starszymi niż 6 godzin względem początku godziny i usuwa swoje tymczasowe konto po zakończeniu. Reguły bazy przy usuwaniu wymagają braku uczestników i TV oraz co najmniej 6 godzin od ostatniego znacznika, zapisu, stanu i odnowienia uprawnień gospodarza. Nowe połączenie blokuje usunięcie. Pokoje sprzed wdrożenia bez znacznika są pomijane do ponownego połączenia.

### Testy

Testy logiki, symulowanej sieci, przejęcia quizu i pełnej gry w Karty bez cenzury działają w Node.js 22+ bez zależności.

```sh
node tests/rooms.cjs
node tests/quiz.cjs
node tests/karty.cjs
node tests/samouczek.cjs
```

Szczury w kanale:

```sh
node tests/szczury-silnik.cjs
node tests/szczury-gra.cjs
```

Balans Szczurów w kanale: `node tools/szczury/Balans.cjs all` uruchamia symulator odniesienia, a `node tools/szczury/porownaj.cjs C 3000` (albo `H`, z dopiskiem `alt` drugi profil botów) liczy to samo silnikiem gry.

Test reguł wymaga Javy, Node.js i lokalnego emulatora. Używa wyłącznie projektu demonstracyjnego.

```sh
npm install --no-save firebase firebase-tools @firebase/rules-unit-testing
npx firebase emulators:exec --project demo-wmg --config firebase.emulator.json --only database "node tests/firebase-rules.cjs"
```

Przed publikacją otwórz dwa pokoje na różnych urządzeniach, rozegraj quiz i odłącz telefon gospodarza. Sprawdź przejęcie, wyniki, odliczanie, odpowiedzi i ponowne dołączenie. W drugim pokoju sprawdź, czy nic się nie zmieniło.

## Konfiguracja nowego projektu

### 1. Firebase
1. Wejdź na https://console.firebase.google.com i kliknij **Utwórz projekt**. Nazwa np. `panstwa-miasta`. Google Analytics możesz wyłączyć.
2. W menu po lewej wybierz **Kompilacja → Realtime Database → Utwórz bazę danych**. Jako lokalizację wybierz **Belgia (europe-west1)**, potem **Uruchom w trybie zablokowanym** i **Włącz**.
3. Przejdź do zakładki **Reguły**, zastąp całą treść zawartością pliku `database.rules.json` z tego repo i kliknij **Opublikuj**.
4. Kliknij zębatkę → **Ustawienia projektu** → **Twoje aplikacje** → ikona **`</>`** (aplikacja internetowa). Wpisz dowolną nazwę i kliknij **Zarejestruj aplikację**. Hostingu Firebase nie zaznaczaj.
5. Skopiuj wartości z wyświetlonego `firebaseConfig` do pliku `firebase-config.js`. Uzupełnij `apiKey`, `projectId` i `databaseURL`. Włącz logowanie anonimowe w Authentication. Jeśli go brakuje, znajdziesz go na górze strony Realtime Database (adres zaczyna się od `https://` i kończy na `firebasedatabase.app`).

Dane z `firebase-config.js` nie są tajne: są widoczne w kodzie każdej strony korzystającej z Firebase. Dostęp do bazy ograniczają reguły.

### 2. GitHub Pages
W repo otwórz **Settings → Pages** i w polu **Source** wybierz **GitHub Actions**. Potem w **Actions → Build and publish site** kliknij **Run workflow**. Od tej pory każda zmiana w `main` publikuje się sama, a na stronę trafia tylko zawartość `dist/`.

Przy ustawieniu **Deploy from a branch** GitHub publikuje całe repozytorium: czytelny kod, testy i narzędzia. To także sposób na szybki powrót do poprzedniego działania.

## Wersja do publikacji

```sh
npm ci --prefix tools/publikacja
node tools/publikacja/build.mjs
node tools/publikacja/sprawdz.mjs
```

- Pracuj na zwykłych plikach. `dist/` powstaje od nowa przy każdym budowaniu i nie trafia do repozytorium.
- Kod jest zminifikowany i bez komentarzy. Składnia nie jest nowsza niż w źródle, bo starsze telewizory by jej nie wczytały. Biblioteki innych osób są kopiowane bez zmian.
- Gra z `dist/` rusza tylko pod adresami z listy `DOMENY` w `tools/publikacja/build.mjs`. Nowy adres dopisz tam i w `tools/publikacja/sprawdz.mjs`. `localhost` jest dozwolony, `127.0.0.1` nie, więc można na nim obejrzeć blokadę.
- To utrudnia kopiowanie, ale go nie uniemożliwia: przeglądarka zawsze dostaje kod gry.
- Zasady korzystania i licencje cudzych materiałów są w `LICENSE`. Na stronie to `/licencja.txt`.

### Klucz Firebase tylko dla tej strony
Kolejność ma znaczenie, bo sprzątanie pokojów korzysta z tego samego klucza co strona.

1. W Google Cloud Console tego projektu otwórz **APIs & Services → Credentials** i utwórz drugi klucz API, ograniczony do **Identity Toolkit API**.
2. W repo dodaj go w **Settings → Secrets and variables → Actions** jako sekret `WMG_SWEEP_KEY`. Uruchom ręcznie **Clean up expired game rooms** i sprawdź, czy przeszło.
3. Klucz z `firebase-config.js` ogranicz do stron (**Websites**): `https://www.wielkimixgier.pl/*` i `https://wielkimixgier.pl/*`. Do pracy lokalnej dodaj `http://localhost:*/*`.
4. Sprawdź grę na telewizorze, przez Chromecast i na telefonie.

## Chromecast
W Chrome na komputerze otwórz https://www.wielkimixgier.pl/ i wybierz **Połącz z TV**. Wybierz urządzenie w tej samej sieci. Zeskanuj telefonem kod QR z telewizora. Przycisk **Zakończ Cast** kończy sesję odbiornika.

Odbiornik Google Cast `14F39425` otwiera `https://www.wielkimixgier.pl/?cast=1` i sam uruchamia widok TV. Kod pokoju generuje odbiornik, który pobiera stan gry z Firebase. Do czasu publikacji w konsoli Cast działają tylko zarejestrowane urządzenia testowe.

Przy ręcznym przesyłaniu karty lub AirPlay wybierz **Ekran TV**, a potem **Przesyłam przez Google Cast / AirPlay**.

Instrukcja dla graczy jest na stronie startowej pod przyciskiem **Jak wyświetlić grę?**. Jej treść to lista `WAYS` w `openScreensGuide()` w `index.html`.

## Limity darmowego planu Firebase
- Jednocześnie może być połączonych do 100 urządzeń.
- Miesięcznie można pobrać do 10 GB danych.

Zużycie transferu dla v2 sprawdź w konsoli Firebase podczas rzeczywistej rozgrywki.

## Ankieta (zgłoszenia na maila)
Przycisk **Zgłoś błąd lub pomysł** na stronie startowej wysyła zgłoszenia na maila przez https://web3forms.com. Wpisz tam adres, na który mają przychodzić, i wklej otrzymany klucz do `FEEDBACK_KEY` w `index.html`. Klucz jest publiczny. Dopóki jest pusty, przycisk się nie pokazuje.

## Pliki
- `index.html`: cała gra.
- `net-firebase.js`: połączenie telefonów i telewizora przez Firebase.
- `firebase-config.js`: ustawienia Twojej bazy.
- `database.rules.json`: reguły bezpieczeństwa bazy, do wklejenia w konsoli Firebase.
- `firebase/`: biblioteka Firebase JS SDK 8.10.1 (Apache-2.0).
- `audio/`, `sfx/`, `pm/`, `mx/`: dźwięki, hasła i grafiki.
- `gz/karty.json`: talia Kart bez cenzury. `czarne` to pytania albo zdania z jedną lub dwiema lukami `___`, `biale` to odpowiedzi w mianowniku (co najmniej 200). `czarneLagodne` i `bialeLagodne` to talia z cenzurą, używana po wyłączeniu „Treści 18+” w ustawieniach gry. Tylko własne teksty, karty z gier ze sklepu są chronione prawem autorskim.

## Samouczek
Treść plansz jest w `tutText()`, a obrazki i ikony punktacji w `tutSvg()` w `index.html`. Po zmianie zasad gry popraw też jej planszę. Strona mieści najwyżej cztery karty, opis ma do 90 znaków, a `*gwiazdki*` wyróżniają w nim najważniejsze słowa. Po stronach z zasadami zawsze jest osobny ekran „Kto wygrywa”. Gospodarz przełącza strony na telefonie.

Wszystkie gry korzystają z tych samych elementów: `InstructionLayout` (plansza na TV), `InstructionCard`, `InstructionCardMobile`, `InstructionIllustration`, `InstructionNumberBadge`, `InstructionProgress` i `InstructionScoreCard`. Kolor karty ustawia `TUT_AC`, a tło obrazka w klimacie gry `TUT_BG`. Ruch obrazków działa tylko na telewizorze i wyłącza się na słabszych urządzeniach oraz przy ustawieniu „ogranicz ruch”. `tests/samouczek.cjs` sprawdza treść, przechodzenie stron i start gry.

## Zdjęcia do Planszy
- `mx/kategorie.js` i `mx/<kategoria>/`: kategorie obrazkowe.
- `tools/plansza_import.py`: dodaje kolejne paczki zdjęć. Bez `--zapisz` tylko pokazuje, co by zrobił.
