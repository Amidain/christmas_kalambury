# Kalambury: specyfikacja projektu dla agentów

| Pole | Wartość |
|---|---|
| Wersja | 1.1 (uwzględnia decyzje właściciela z 08.12.2026) |
| Data | 2026-12-08 |
| Termin | działający serwis przed świętami (cel: przed 24.12.2026) |
| Hosting | GitHub Pages |
| Język UI i dokumentacji | polski |
| Język kodu (nazwy, commity) | angielski |

---

## 0. Instrukcja dla agentów (przeczytaj najpierw)

1. Ten plik jest **jedynym źródłem prawdy** o zakresie. Zapisz go w repozytorium jako `SPEC.md`.
2. Praca przebiega etapami z rozdziału 11. **Nie zaczynaj implementacji przed akceptacją dokumentacji przez właściciela.**
3. Nie dodawaj funkcji spoza zakresu. Pomysły zapisuj w `docs/backlog.md`.
4. Gdy specyfikacja jest niejasna lub sprzeczna, zapisz pytanie w `docs/open-questions.md`, zaproponuj rozwiązanie domyślne i zapytaj właściciela. Nie zgaduj po cichu.
5. Każde zadanie, test i PR wskazuje identyfikatory wymagań (`FR-xx`, `NFR-xx`, `AC-xx`).
6. Priorytety: **MUST** (wymagane w v1), **SHOULD** (jeśli nie zagraża terminowi), **WON'T** (poza zakresem).
7. Serwis https://e-kalambury.pl/ to tylko luźna inspiracja. Nie kopiuj jego kodu, grafik, tekstów ani listy haseł. Autor specyfikacji nie analizował tej strony.

---

## 1. Cel i kontekst

Prosta aplikacja webowa wspierająca grę w kalambury na żywo, na **jednym współdzielonym urządzeniu** (telefon, tablet, laptop). Aplikacja losuje hasło, odlicza czas rundy i liczy punkty drużyn. Samo pokazywanie i zgadywanie odbywa się poza aplikacją.

**Aktor:** prowadzący (dowolny gracz obsługujący urządzenie). Brak kont i ról.

**Miara sukcesu:** grupa rozgrywa pełną grę (dodanie drużyn, kilka rund, wynik) bez instrukcji i bez błędów.

## 2. Zakres

**W zakresie:** drużyny, losowanie haseł bez powtórzeń, timer, przyznawanie punktów, tablica wyników, podsumowanie gry, zapis stanu w `sessionStorage`, publikacja na GitHub Pages.

**Poza zakresem (WON'T):** backend, baza danych, logowanie, historia gier, gra zdalna na wielu urządzeniach, rysowanie na ekranie, analityka, reklamy, edytor haseł w UI, wiele języków, PWA/offline.

---

## 3. Wymagania funkcjonalne

Kolumna „Źródło” to numer założenia właściciela (1–10). `D` oznacza decyzję projektową uzupełniającą założenia, a `Q` decyzję właściciela (rozdz. 13).

Założenia 1 (prosty serwis) i 10 (GitHub Pages) są realizowane przez rozdziały 2, 5 i 10 oraz NFR-01 i NFR-04.

### Drużyny

| ID | Wymaganie | Priorytet | Źródło |
|---|---|---|---|
| FR-01 | Przycisk **„Dodaj drużynę”** i pole nazwy dodają drużynę. Enter działa tak samo jak przycisk. | MUST | 4 |
| FR-02 | Nazwa: po usunięciu spacji z brzegów 1–30 znaków, unikalna bez względu na wielkość liter. Błąd pokazywany przy polu. | MUST | D |
| FR-03 | Od 2 do 8 drużyn. Przy mniej niż 2 nie można rozpocząć rundy, a UI wyjaśnia dlaczego. | MUST | D |
| FR-04 | Drużynę można usunąć (z potwierdzeniem). Dodawanie i usuwanie jest zablokowane w trakcie rundy. | SHOULD | D |

### Hasła

| ID | Wymaganie | Priorytet | Źródło |
|---|---|---|---|
| FR-05 | Hasła są wczytywane z pliku `data/hasla.txt` przygotowanego przed publikacją. | MUST | 2 |
| FR-06 | Przycisk **„Wygeneruj nowe hasło”** losuje hasło z równym prawdopodobieństwem spośród niewykorzystanych. Runda nigdy nie startuje sama. | MUST | 2, 6 |
| FR-07 | Wylosowane hasło nie pojawi się ponownie w tej samej sesji, także po odświeżeniu strony. Dotyczy to również haseł z rund bez zwycięzcy. | MUST | 3 |
| FR-08 | Po wyczerpaniu puli przycisk jest nieaktywny i widać komunikat „Wykorzystano wszystkie hasła”. | MUST | D |
| FR-09 | Przycisk „Ukryj hasło / Pokaż hasło”, aby zgadujący go nie widzieli. Nowe hasło jest domyślnie widoczne. | SHOULD | D |

### Timer i runda

| ID | Wymaganie | Priorytet | Źródło |
|---|---|---|---|
| FR-10 | Wybór czasu rundy: **2, 3 lub 4 minuty**. Domyślnie 2. Zmiana zablokowana w trakcie rundy. | MUST | 5 |
| FR-11 | Odliczanie (format `M:SS`) startuje natychmiast po wylosowaniu hasła. | MUST | 5 |
| FR-12 | Po dojściu do `0:00` widać wyraźny komunikat „Koniec czasu!”. Punkt nadal można przyznać (zgadnięcie w ostatniej sekundzie rozstrzyga prowadzący). | MUST | 5, D |
| FR-13 | „Wygeneruj nowe hasło” w trakcie rundy **pomija hasło**: nikt nie dostaje punktu, losowane jest nowe, a timer startuje od pełnego czasu. Pominięte hasło nie wraca do puli. | MUST | Q2 |
| FR-23 | Po każdym losowaniu przycisk jest zablokowany przez **10 s** i pokazuje odliczanie, np. „Wygeneruj nowe hasło (7)”. Blokada znika wcześniej, gdy runda zostanie rozstrzygnięta. Odświeżenie strony jej nie skraca. | MUST | Q2 |
| FR-14 | Sygnał dźwiękowy na koniec czasu, z możliwością wyciszenia. | SHOULD | D |

### Punktacja

| ID | Wymaganie | Priorytet | Źródło |
|---|---|---|---|
| FR-15 | Pod hasłem sekcja **„Kto zgadł?”** z jednym przyciskiem dla każdej drużyny. Przyciski aktywne tylko, gdy runda trwa lub czas się skończył. | MUST | 7 |
| FR-16 | Wybór drużyny dodaje jej dokładnie 1 punkt, zatrzymuje timer i kończy rundę. Wielokrotne kliknięcie nie dodaje kolejnych punktów. | MUST | 8 |
| FR-17 | Przycisk **„Nikt nie zgadł”** kończy rundę bez punktu. | MUST | D |
| FR-18 | Tablica wyników z aktualnymi punktami wszystkich drużyn jest zawsze widoczna (kolejność dodania). | MUST | 8 |
| FR-19 | „Cofnij ostatni punkt” na wypadek pomyłki (tylko ostatnie przyznanie, przed startem kolejnej rundy). | SHOULD | D |

### Sesja

| ID | Wymaganie | Priorytet | Źródło |
|---|---|---|---|
| FR-20 | Cały stan gry jest zapisywany w `sessionStorage` po każdej zmianie. Nie używa się `localStorage`, cookies ani zewnętrznych usług. | MUST | 9 |
| FR-21 | Odświeżenie strony przywraca drużyny, punkty, wykorzystane hasła, wybrany czas i trwającą rundę z poprawnym pozostałym czasem. | MUST | 9 |
| FR-22 | „Nowa gra” na ekranie podsumowania zeruje punkty i bieżącą rundę. Drużyny i lista wykorzystanych haseł zostają. | MUST | Q3, Q6 |

### Zakończenie gry

| ID | Wymaganie | Priorytet | Źródło |
|---|---|---|---|
| FR-24 | Przycisk **„Zakończ grę”** (z potwierdzeniem, aktywny przy min. 2 drużynach) przerywa bieżącą rundę bez punktu i pokazuje podsumowanie. Nie ma limitu rund ani automatycznego końca gry. | MUST | Q6 |
| FR-25 | Podsumowanie pokazuje drużyny od największej liczby punktów, z miejscem i wynikiem, oraz wyróżnia zwycięzcę. Przy remisie drużyny dzielą miejsce (np. 1, 1, 3), a wszyscy liderzy są wyróżnieni. | MUST | Q6 |

---

## 4. Wymagania niefunkcjonalne

| ID | Wymaganie | Priorytet |
|---|---|---|
| NFR-01 | Wyłącznie statyczne pliki. Działa pod podścieżką `https://<user>.github.io/<repo>/`, więc **wszystkie ścieżki są względne**. | MUST |
| NFR-02 | Mobile first: od 360 px szerokości bez przewijania w poziomie. Cele dotykowe min. 44×44 px. Hasło i timer czytelne z ok. 1 m. | MUST |
| NFR-03 | Aktualne wersje Chrome, Edge, Firefox i Safari (w tym mobilne). | MUST |
| NFR-04 | Brak zależności uruchomieniowych, zasobów z CDN i śledzenia. Zależności deweloperskie tylko do testów. | MUST |
| NFR-05 | Dane od użytkownika i z pliku haseł wstawiane przez `textContent`, nigdy przez `innerHTML`. | MUST |
| NFR-06 | Dostępność: obsługa klawiaturą, etykiety pól, kontrast zgodny z WCAG AA, koniec czasu sygnalizowany nie tylko kolorem. | MUST |
| NFR-07 | Timer liczony z zapisanego czasu końca (`endsAt - Date.now()`), nie przez zmniejszanie licznika. Uśpiona karta nie może go opóźnić. | MUST |
| NFR-08 | Niedostępny `sessionStorage`: gra działa w pamięci i ostrzega o utracie danych po odświeżeniu. Uszkodzone dane lub inna wersja schematu: czysty start bez błędu. | MUST |
| NFR-09 | Błąd wczytania lub pusty plik haseł: czytelny komunikat i możliwość ponowienia. | MUST |

**Uwaga o `sessionStorage`:** dane są związane z jedną kartą. Znikają po jej zamknięciu (nie tylko po zamknięciu przeglądarki). Druga karta to osobna gra. Funkcja przywracania sesji lub zamkniętej karty w przeglądarce może jednak odtworzyć dane. Akceptujemy to zachowanie.

---

## 5. Architektura

### 5.1 Decyzje

| ADR | Decyzja | Uzasadnienie |
|---|---|---|
| ADR-01 | Vanilla HTML + CSS + JavaScript (ES modules), bez frameworka i bez etapu budowania | Jeden ekran i mały stan. Mniej konfiguracji i ryzyka przed terminem. |
| ADR-02 | Czysta logika gry oddzielona od DOM, storage i zegara | Testy jednostkowe bez przeglądarki. |
| ADR-03 | Hasła w pliku tekstowym, jedno na linię | Łatwa edycja bez znajomości JSON. |
| ADR-04 | Testy: `node --test` (logika), Playwright (kilka scenariuszy E2E) | Minimalny zestaw narzędzi. |
| ADR-05 | Wdrożenie przez GitHub Actions do GitHub Pages | Publikacja tylko po przejściu testów. |

### 5.2 Struktura repozytorium

```
/
├── SPEC.md
├── README.md
├── package.json            # tylko skrypty i devDependencies
├── site/                   # to i tylko to jest publikowane
│   ├── index.html
│   ├── styles.css
│   ├── data/hasla.txt
│   └── js/
│       ├── main.js         # start aplikacji, spięcie modułów
│       ├── state.js        # czysta logika: stan + akcje
│       ├── words.js        # parsowanie i losowanie haseł
│       ├── timer.js        # odliczanie na podstawie endsAt
│       ├── storage.js      # odczyt/zapis sessionStorage
│       └── ui.js           # renderowanie i zdarzenia
├── tests/{unit,e2e}/
├── docs/
└── .github/workflows/deploy.yml
```

Przepływ: `zdarzenie UI → akcja w state.js → nowy stan → storage.save → ui.render`.

Do lokalnego uruchomienia potrzebny jest serwer HTTP (np. `npx serve site`), bo moduły ES i `fetch` nie działają z `file://`.

### 5.3 Model danych

Klucz `sessionStorage`: `kalambury.state`

```json
{
  "schemaVersion": 1,
  "gameStatus": "PLAYING",
  "teams": [{ "id": "t1", "name": "Renifery", "score": 0 }],
  "durationSec": 120,
  "usedWords": ["bałwan"],
  "round": {
    "status": "RUNNING",
    "word": "bałwan",
    "drawnAt": 1796999880000,
    "endsAt": 1797000000000,
    "wordHidden": false
  },
  "lastAward": null,
  "soundEnabled": true
}
```

- `round.status`: `IDLE` | `RUNNING` | `TIME_UP`. W `IDLE` pola `word`, `drawnAt` i `endsAt` mają wartość `null`.
- `gameStatus`: `PLAYING` | `FINISHED` (ekran podsumowania, przetrwa odświeżenie).
- Blokada z FR-23 wynika z `drawnAt`: trwa, gdy `status = RUNNING` i `Date.now() - drawnAt < 10000`.
- `lastAward`: `{ "teamId": "t1" }` lub `null`.
- `usedWords` przechowuje znormalizowany tekst hasła (nie numer linii), więc zmiana pliku nie psuje sesji.
- `id` drużyny jest niepowtarzalne, także po usunięciu innej drużyny.

### 5.4 Maszyna stanów rundy

| Z | Zdarzenie | Do | Skutek |
|---|---|---|---|
| IDLE | Wygeneruj nowe hasło (≥ 2 drużyny, pula niepusta) | RUNNING | losowanie, dopisanie do `usedWords`, ustawienie `drawnAt` i `endsAt`, `lastAward = null` |
| RUNNING | Wygeneruj nowe hasło (po 10 s, pula niepusta) | RUNNING | pominięcie: nowe hasło, nowe `drawnAt` i `endsAt`, bez punktu |
| TIME_UP | Wygeneruj nowe hasło (pula niepusta) | RUNNING | jak wyżej |
| RUNNING | czas ≤ 0 | TIME_UP | komunikat, dźwięk |
| RUNNING / TIME_UP | wybór drużyny | IDLE | +1 punkt, zapis `lastAward` |
| RUNNING / TIME_UP | Nikt nie zgadł | IDLE | bez punktu |

Dodatkowo `Zakończ grę` z dowolnego stanu ustawia `round.status = IDLE` i `gameStatus = FINISHED`. `Nowa gra` ustawia `gameStatus = PLAYING`, zeruje punkty i `lastAward`.

Każda inna kombinacja jest ignorowana. Po odświeżeniu: jeśli `RUNNING` i `endsAt` minął, stan przechodzi w `TIME_UP` (bez dźwięku).

### 5.5 Format pliku haseł

- UTF-8, jedno hasło na linię (może zawierać spacje).
- Puste linie i linie zaczynające się od `#` są pomijane.
- Normalizacja do porównań: `trim`, scalenie wielokrotnych spacji, Unicode NFC, małe litery (`pl-PL`). Duplikaty liczą się raz.
- Na czas budowy i testów agent przygotowuje **10–20 różnych haseł**. Docelową listę dostarcza właściciel na końcu i podmienia plik bez zmian w kodzie. Liczba haseł nie może być zaszyta w kodzie ani w testach.

Przykład:

```
# Święta
bałwan
choinka
Święty Mikołaj
lepienie pierogów
pierwsza gwiazdka
# Różne
żyrafa
mycie zębów
jazda na łyżwach
```

---

## 6. Interfejs

Jedna strona bez routingu: widok gry i widok podsumowania. Kolejność na telefonie od góry:

```
┌──────────────────────────────┐
│ KALAMBURY     [Zakończ grę]  │
├──────────────────────────────┤
│ Drużyny: [nazwa____]         │
│          [Dodaj drużynę]     │
│ Renifery 2 ✕ │ Elfy 1 ✕      │
├──────────────────────────────┤
│ Czas: (2) (3) (4) min        │
│           1:47               │
│         BAŁWAN               │
│       [Ukryj hasło]          │
│  [Wygeneruj nowe hasło]      │
├──────────────────────────────┤
│ Kto zgadł?                   │
│ [Renifery] [Elfy]            │
│ [Nikt nie zgadł]             │
└──────────────────────────────┘
```

Widok podsumowania:

```
┌──────────────────────────────┐
│ KONIEC GRY                   │
│ 1. Renifery        5 pkt  ★  │
│ 2. Elfy            3 pkt     │
│          [Nowa gra]          │
└──────────────────────────────┘
```

---

## 7. Przypadki brzegowe

| ID | Sytuacja | Oczekiwane zachowanie |
|---|---|---|
| EC-01 | Szybkie podwójne kliknięcie „Wygeneruj nowe hasło” | Jedno hasło, jedna runda (blokada FR-23) |
| EC-02 | Dwa kliknięcia przycisku drużyny | Jeden punkt |
| EC-03 | Karta w tle lub zablokowany telefon | Po powrocie czas jest poprawny |
| EC-04 | Nazwa `<img src=x onerror=alert(1)>` (do 30 znaków) | Wyświetlona jako zwykły tekst |
| EC-05 | Ostatnie hasło z puli | Runda działa normalnie, pominięcie jest niemożliwe, potem FR-08 |
| EC-06 | Usunięcie drużyny, która ma `lastAward` | `lastAward = null` |
| EC-07 | Długie hasło lub nazwa na ekranie 360 px | Zawijanie, bez rozjechania układu |
| EC-08 | „Zakończ grę”, gdy wszyscy mają 0 pkt | Remis, wszystkie drużyny na 1. miejscu, bez wyróżniania zwycięzcy |

---

## 8. Kryteria akceptacji

| ID | Dane | Gdy | Wtedy | Pokrywa |
|---|---|---|---|---|
| AC-01 | nowa sesja | dodam „Elfy” i „Renifery” | obie mają 0 pkt i przyciski w „Kto zgadł?” | FR-01, 15, 18 |
| AC-02 | jest drużyna „Elfy” | dodam „ elfy ” | widzę błąd, drużyna nie powstaje | FR-02 |
| AC-03 | jest 1 drużyna | patrzę na przycisk losowania | jest nieaktywny, widzę powód | FR-03 |
| AC-04 | pula 5 haseł | rozegram 5 rund, odświeżając po drodze | każde hasło pojawia się raz, potem komunikat o wyczerpaniu | FR-05–08 |
| AC-05 | wybrane 3 min | wygeneruję hasło | timer od razu odlicza od 3:00 | FR-10, 11 |
| AC-06 | trwa runda | czas minie | widzę „Koniec czasu!”, mogę przyznać punkt | FR-12 |
| AC-07 | trwa runda | patrzę na wybór czasu | jest nieaktywny | FR-10 |
| AC-08 | trwa runda | kliknę „Elfy” | Elfy +1, timer stoi, runda zakończona | FR-16 |
| AC-09 | trwa runda | kliknę „Nikt nie zgadł” | punkty bez zmian, runda zakończona | FR-17 |
| AC-10 | trwa runda, upłynęło 30 s z 2 min | odświeżę stronę | to samo hasło, ok. 1:30, te same wyniki | FR-20, 21 |
| AC-11 | rozegrana gra | zamknę kartę i otworzę adres w nowej | pusty stan | FR-20 |
| AC-12 | wdrożony serwis | otworzę adres GitHub Pages na telefonie | działa, brak błędów 404 i błędów w konsoli | NFR-01, 02 |
| AC-13 | właśnie wylosowano hasło | minie mniej niż 10 s, potem 10 s | przycisk jest zablokowany z odliczaniem, potem aktywny | FR-23 |
| AC-14 | trwa runda, minęło 10 s | kliknę „Wygeneruj nowe hasło” | nowe hasło, pełny czas, punkty bez zmian | FR-13, 07 |
| AC-15 | wylosowano przed 4 s | odświeżę stronę | blokada trwa jeszcze ok. 6 s | FR-23 |
| AC-16 | Elfy 3 pkt, Renifery 5 pkt | kliknę „Zakończ grę” i potwierdzę | Renifery na 1. miejscu i wyróżnione, Elfy na 2. | FR-24, 25 |
| AC-17 | dwie drużyny po 2 pkt, trzecia 1 pkt | zakończę grę | miejsca 1, 1, 3 | FR-25 |
| AC-18 | widok podsumowania | kliknę „Nowa gra” | te same drużyny z 0 pkt, wykorzystane hasła nie wracają | FR-22 |

Funkcje SHOULD (FR-04, 09, 14, 19), jeśli powstaną, dostają własne kryteria w dokumentacji.

---

## 9. Testy

- **Jednostkowe:** parsowanie haseł, losowanie bez powtórzeń (z wstrzykiwanym generatorem losowym), przejścia z 5.4, blokada 10 s, ranking z remisami, punktacja, walidacja nazw, uszkodzony zapis, timer (z wstrzykiwanym zegarem).
- **E2E (Playwright):** pełna rozgrywka z podsumowaniem, pominięcie hasła, odświeżenie w trakcie rundy, koniec czasu (sterowany zegar, bez czekania minut), wyczerpanie puli.
- **Ręczne:** telefon z Androidem i iOS (jeśli dostępny), dźwięk, czytelność. Czego agent nie może sprawdzić, to wpisuje na listę dla właściciela.

## 10. Wdrożenie

1. Repozytorium na GitHub (na darmowym planie Pages wymaga repozytorium publicznego, więc plik z hasłami też jest publiczny).
2. Settings → Pages → Source: **GitHub Actions** (krok właściciela).
3. Workflow `deploy.yml` na push do `main`: testy → `actions/configure-pages` → `actions/upload-pages-artifact` (katalog `site/`) → `actions/deploy-pages`. Użyj aktualnych wersji głównych akcji.
4. Uprawnienia workflow: `contents: read`, `pages: write`, `id-token: write`.
5. Po wdrożeniu wykonaj AC-12.

---

## 11. Plan pracy dla agentów

| Etap | Rola | Wynik | Zależy od | Cel |
|---|---|---|---|---|
| E1 | Analityk | `docs/requirements.md`, `docs/use-cases.md`, `docs/open-questions.md` | SPEC | 10.12 |
| E2 | Architekt | `docs/architecture.md` (diagramy Mermaid, ADR, kontrakty modułów), `docs/test-plan.md`, `docs/tasks.md` | E1 | 11.12 |
| **G1** | **Właściciel** | **akceptacja dokumentacji** | E2 | 12.12 |
| E3 | Developer | T1–T6 | G1 | 17.12 |
| E4 | QA | testy E2E, `docs/test-report.md` z mapą AC → wynik | E3 | 19.12 |
| **H1** | **Właściciel** | **docelowa lista `hasla.txt`** | E3 | 20.12 |
| E5 | DevOps | workflow, README, publikacja | E4, H1 | 20.12 |
| **G2** | **Właściciel** | **próbna gra i odbiór** | E5 | 21.12 |

### Zadania implementacyjne

| ID | Zadanie | Zależy od | Zakres |
|---|---|---|---|
| T1 | Szkielet repozytorium, układ strony, skrypty testów | — | NFR-01, 04 |
| T2 | `state.js` i `storage.js` z testami | T1 | FR-01–04, 13, 15–25, NFR-08 |
| T3 | `words.js`, testowy `hasla.txt` (10–20 haseł) z testami | T1 | FR-05–08, NFR-09 |
| T4 | `timer.js` z testami | T1 | FR-10–12, 14, 23, NFR-07 |
| T5 | `ui.js`, `main.js`, integracja | T2, T3, T4 | rozdz. 6, 7 |
| T6 | Responsywność, dostępność, szlif | T5 | NFR-02, 05, 06 |

T2, T3 i T4 można robić równolegle po uzgodnieniu kontraktów modułów w E2.

### Definition of Done

- spełnione powiązane wymagania i kryteria akceptacji,
- testy przechodzą, wynik uruchomienia pokazany (nie tylko zadeklarowany),
- brak błędów w konsoli,
- dokumentacja zgodna z kodem,
- mały, opisany PR z identyfikatorami wymagań.

---

## 12. Gotowe polecenia dla agentów

**Dokumentacja (E1–E2):**

> Przeczytaj SPEC.md. Działaj jako analityk systemowy, a następnie architekt. Wykonaj etapy E1 i E2 z rozdziału 11. Nie pisz kodu aplikacji. Sprawdź spójność wymagań, sprzeczności i luki zapisz w docs/open-questions.md z propozycją rozwiązania. Zakończ krótkim podsumowaniem i listą decyzji do mojej akceptacji.

**Implementacja (E3):**

> Przeczytaj SPEC.md i zaakceptowaną dokumentację w docs/. Zrealizuj zadanie T<nr>. Trzymaj się zakresu i kontraktów modułów. Dodaj testy, uruchom je i pokaż wynik. Otwórz PR z listą spełnionych wymagań.

**Weryfikacja (E4):**

> Działaj jako niezależny QA. Nie zakładaj, że kod jest poprawny. Sprawdź każde AC i EC ze SPEC.md, zapisz wyniki i kroki odtworzenia błędów w docs/test-report.md. Nie zmieniaj kodu aplikacji.

**Publikacja (E5):**

> Przygotuj wdrożenie zgodnie z rozdziałem 10 i README (uruchomienie, testy, podmiana pliku haseł, publikacja). Wypisz kroki, które muszę wykonać ręcznie w ustawieniach GitHub.

---

## 13. Decyzje właściciela (08.12.2026)

| # | Pytanie | Decyzja |
|---|---|---|
| Q1 | Ile drużyn? | Od 2 do 8 |
| Q2 | Czy można pominąć hasło w trakcie rundy? | Tak, kolejne kliknięcie losuje nowe hasło, po blokadzie 10 s |
| Q3 | Czy „Nowa gra” przywraca wykorzystane hasła? | Nie. Pełny reset to zamknięcie karty |
| Q4 | Czy punkt można przyznać po upływie czasu? | Tak |
| Q5 | Czy punkt dostaje też drużyna pokazująca? | Nie. Tylko ta, która zgadła |
| Q6 | Czy gra ma limit rund lub ogłasza zwycięzcę? | Bez limitu. „Zakończ grę” podsumowuje wyniki |
| Q7 | Kto przygotowuje listę haseł? | Właściciel na końcu. Do testów agent przygotowuje 10–20 haseł |
