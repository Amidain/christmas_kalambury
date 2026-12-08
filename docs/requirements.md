# Analiza wymagań (E1)

| Pole | Wartość |
|---|---|
| Etap | E1 – Analityk |
| Źródło | `SPEC.md` (wersja 1.1 z 08.12.2026) |
| Status | Do akceptacji właściciela (G1) |
| Dokumenty powiązane | [`use-cases.md`](use-cases.md), [`open-questions.md`](open-questions.md), [`architecture.md`](architecture.md), [`test-plan.md`](test-plan.md) |

Ten dokument porządkuje wymagania ze `SPEC.md`, nadaje im jednolitą strukturę
i sprawdza ich spójność. **Nie rozszerza zakresu** — gdy coś było niejasne lub
sprzeczne, trafiło do [`open-questions.md`](open-questions.md), a nie do nowego
wymagania. Identyfikatory (`FR-xx`, `NFR-xx`, `AC-xx`, `EC-xx`) są zgodne ze `SPEC.md`.

---

## 1. Kontekst i aktor

- **Produkt:** statyczna aplikacja webowa wspierająca grę w kalambury na żywo,
  na **jednym współdzielonym urządzeniu**.
- **Aktor:** prowadzący — dowolny gracz obsługujący urządzenie. Brak kont i ról.
- **Zakres aplikacji:** losowanie hasła, odliczanie czasu rundy, liczenie punktów
  drużyn. Pokazywanie i zgadywanie odbywa się poza aplikacją.
- **Miara sukcesu:** grupa rozgrywa pełną grę (drużyny → kilka rund → wynik)
  bez instrukcji i bez błędów.

## 2. Granice zakresu

| W zakresie (v1) | Poza zakresem (WON'T) |
|---|---|
| Drużyny (dodawanie, usuwanie, walidacja) | Backend, baza danych |
| Losowanie haseł bez powtórzeń z pliku | Logowanie, konta, role |
| Timer rundy (2/3/4 min) | Historia gier, analityka, reklamy |
| Przyznawanie punktów, tablica wyników | Gra zdalna / wiele urządzeń |
| Podsumowanie gry z rankingiem | Rysowanie na ekranie |
| Zapis stanu w `sessionStorage` | Edytor haseł w UI, wiele języków |
| Publikacja na GitHub Pages | PWA / tryb offline |

## 3. Priorytety

- **MUST** — wymagane w v1.
- **SHOULD** — realizowane, jeśli nie zagraża terminowi (24.12.2026).
- **WON'T** — poza zakresem.

Funkcje SHOULD w zakresie: FR-04 (usuwanie drużyn), FR-09 (ukryj/pokaż hasło),
FR-14 (dźwięk końca czasu), FR-19 (cofnij ostatni punkt).

---

## 4. Wymagania funkcjonalne (wg obszarów)

### 4.1 Drużyny

| ID | Wymaganie | Priorytet | Źródło |
|---|---|---|---|
| FR-01 | Przycisk „Dodaj drużynę” i pole nazwy dodają drużynę; Enter = przycisk. | MUST | 4 |
| FR-02 | Nazwa po `trim` 1–30 znaków, unikalna bez względu na wielkość liter; błąd przy polu. | MUST | D |
| FR-03 | 2–8 drużyn. Przy <2 nie można rozpocząć rundy, UI wyjaśnia dlaczego. | MUST | D / Q1 |
| FR-04 | Usuwanie drużyny z potwierdzeniem; dodawanie i usuwanie zablokowane w trakcie rundy. | SHOULD | D |

### 4.2 Hasła

| ID | Wymaganie | Priorytet | Źródło |
|---|---|---|---|
| FR-05 | Hasła wczytywane z `data/hasla.txt`. | MUST | 2 |
| FR-06 | „Wygeneruj nowe hasło” losuje z równym prawdopodobieństwem spośród niewykorzystanych; runda nigdy nie startuje sama. | MUST | 2, 6 |
| FR-07 | Wylosowane hasło nie wraca w tej samej sesji (także po odświeżeniu i w rundach bez zwycięzcy). | MUST | 3 |
| FR-08 | Po wyczerpaniu puli przycisk nieaktywny + komunikat „Wykorzystano wszystkie hasła”. | MUST | D |
| FR-09 | Przycisk „Ukryj hasło / Pokaż hasło”; nowe hasło domyślnie widoczne. | SHOULD | D |

### 4.3 Timer i runda

| ID | Wymaganie | Priorytet | Źródło |
|---|---|---|---|
| FR-10 | Czas rundy 2/3/4 min, domyślnie 2; zmiana zablokowana w trakcie rundy. | MUST | 5 |
| FR-11 | Odliczanie `M:SS` startuje natychmiast po wylosowaniu hasła. | MUST | 5 |
| FR-12 | Po `0:00` komunikat „Koniec czasu!”; punkt nadal można przyznać. | MUST | 5, D / Q4 |
| FR-13 | „Wygeneruj nowe hasło” w trakcie rundy pomija hasło: bez punktu, nowe hasło, timer od pełnego czasu; pominięte nie wraca do puli. | MUST | Q2 |
| FR-23 | Po losowaniu przycisk zablokowany 10 s z odliczaniem; blokada znika po rozstrzygnięciu rundy; odświeżenie jej nie skraca. | MUST | Q2 |
| FR-14 | Sygnał dźwiękowy na koniec czasu, z wyciszeniem. | SHOULD | D |

### 4.4 Punktacja

| ID | Wymaganie | Priorytet | Źródło |
|---|---|---|---|
| FR-15 | Sekcja „Kto zgadł?” z przyciskiem na drużynę; aktywne tylko w RUNNING lub TIME_UP. | MUST | 7 |
| FR-16 | Wybór drużyny: +1 pkt, zatrzymanie timera, koniec rundy; wielokrotny klik nie dodaje punktów. | MUST | 8 |
| FR-17 | „Nikt nie zgadł” kończy rundę bez punktu. | MUST | D |
| FR-18 | Tablica wyników zawsze widoczna, kolejność dodania drużyn. | MUST | 8 |
| FR-19 | „Cofnij ostatni punkt” (tylko ostatnie przyznanie, przed startem kolejnej rundy). | SHOULD | D |

### 4.5 Sesja

| ID | Wymaganie | Priorytet | Źródło |
|---|---|---|---|
| FR-20 | Cały stan zapisywany w `sessionStorage` po każdej zmianie; bez `localStorage`, cookies i usług zewnętrznych. | MUST | 9 |
| FR-21 | Odświeżenie przywraca drużyny, punkty, wykorzystane hasła, wybrany czas i trwającą rundę z poprawnym pozostałym czasem. | MUST | 9 |
| FR-22 | „Nowa gra” zeruje punkty i bieżącą rundę; drużyny i wykorzystane hasła zostają. | MUST | Q3, Q6 |

### 4.6 Zakończenie gry

| ID | Wymaganie | Priorytet | Źródło |
|---|---|---|---|
| FR-24 | „Zakończ grę” (potwierdzenie, aktywne przy ≥2 drużynach) przerywa rundę bez punktu i pokazuje podsumowanie; brak limitu rund. | MUST | Q6 |
| FR-25 | Podsumowanie: drużyny malejąco wg punktów, z miejscem i wynikiem, wyróżniony zwycięzca; remis dzieli miejsce (np. 1,1,3), wszyscy liderzy wyróżnieni. | MUST | Q6 |

---

## 5. Wymagania niefunkcjonalne

| ID | Kategoria | Wymaganie | Priorytet |
|---|---|---|---|
| NFR-01 | Hosting | Tylko statyczne pliki; działa pod podścieżką → wszystkie ścieżki względne. | MUST |
| NFR-02 | UX / mobile | Mobile first od 360 px bez przewijania poziomego; cele dotykowe ≥44×44 px; hasło i timer czytelne z ~1 m. | MUST |
| NFR-03 | Kompatybilność | Aktualne Chrome, Edge, Firefox, Safari (w tym mobilne). | MUST |
| NFR-04 | Zależności | Brak zależności uruchomieniowych, CDN i śledzenia; devDependencies tylko do testów. | MUST |
| NFR-05 | Bezpieczeństwo | Dane użytkownika i z pliku przez `textContent`, nigdy `innerHTML`. | MUST |
| NFR-06 | Dostępność | Klawiatura, etykiety pól, kontrast WCAG AA, koniec czasu sygnalizowany nie tylko kolorem. | MUST |
| NFR-07 | Poprawność timera | Liczony z `endsAt - Date.now()`, nie dekrementacją; uśpiona karta go nie opóźnia. | MUST |
| NFR-08 | Odporność | Brak `sessionStorage` → gra w pamięci + ostrzeżenie; uszkodzone dane / inny schemat → czysty start bez błędu. | MUST |
| NFR-09 | Odporność | Błąd wczytania lub pusty plik haseł → czytelny komunikat + ponowienie. | MUST |

---

## 6. Reguły biznesowe (wywiedzione, bez rozszerzania zakresu)

- **BR-01 (normalizacja hasła):** porównania robi się na tekście znormalizowanym
  — `trim`, scalenie wielokrotnych spacji, Unicode NFC, małe litery `pl-PL`.
  Duplikaty w pliku liczą się raz. `usedWords` przechowuje tekst znormalizowany,
  nie numer linii (źródło: 5.5, 5.3).
- **BR-02 (liczba haseł nieznana z góry):** liczba haseł nie może być zaszyta
  w kodzie ani testach; pula jest wczytywana z pliku (źródło: 5.5).
- **BR-03 (ranking z remisami):** sortowanie malejąco wg punktów; miejsca metodą
  „standard competition ranking" (1, 1, 3); wyróżnieni wszyscy liderzy
  (źródło: FR-25, AC-17).
- **BR-04 (zwycięzca przy samych zerach):** gdy najwyższy wynik to 0 pkt — remis
  wszystkich na 1. miejscu, **bez wyróżniania zwycięzcy** (źródło: EC-08). To
  doprecyzowanie FR-25 — patrz [`open-questions.md`](open-questions.md) OQ-01.
- **BR-05 (blokada 10 s vs koniec czasu):** minimalna runda to 120 s, więc
  blokada 10 s zawsze wygasa w stanie RUNNING, na długo przed TIME_UP; oba
  mechanizmy nigdy się nie nakładają (źródło: FR-10, FR-23).
- **BR-06 (hasło trafia do puli użytych w chwili losowania):** zarówno runda
  rozstrzygnięta, pominięta, jak i przerwana przez „Zakończ grę" pozostawia
  hasło jako wykorzystane (źródło: FR-07, FR-13, 5.4).
- **BR-07 (identyfikatory drużyn):** `id` drużyny jest niepowtarzalne także po
  usunięciu innej drużyny; kolejność tablicy wyników = kolejność dodania
  (źródło: 5.3, FR-18).
- **BR-08 (fazy edycji składu drużyn):** drużyny można dodawać i usuwać **tylko
  w fazie przygotowania** — zanim w bieżącej grze wylosowano pierwsze hasło
  („start gry"). Po starcie skład jest zablokowany aż do „Nowej gry", która
  wraca do fazy przygotowania (punkty wyzerowane, skład znów edytowalny;
  wykorzystane hasła zostają). „Start gry" = pierwsze wylosowanie hasła
  (`drawWord` przy `gameStarted = false`). Źródło: decyzja właściciela OQ-02;
  **doprecyzowuje FR-04**, które mówiło jedynie o blokadzie „w trakcie rundy".

---

## 7. Macierz identyfikowalności: FR → AC/EC

| Wymaganie | Kryteria akceptacji | Przypadki brzegowe |
|---|---|---|
| FR-01 | AC-01 | — |
| FR-02 | AC-02 | EC-04 |
| FR-03 | AC-03 | — |
| FR-04 | AC-S1, AC-S2 (§9) | EC-06 (nieobsł. — OQ-08) |
| FR-05 | AC-04 | EC-05 |
| FR-06 | AC-04 | EC-01 |
| FR-07 | AC-04, AC-14 | EC-05 |
| FR-08 | AC-04 | EC-05 |
| FR-09 | AC-S3 (§9) | — |
| FR-10 | AC-05, AC-07 | — |
| FR-11 | AC-05 | — |
| FR-12 | AC-06 | — |
| FR-13 | AC-14 | EC-05 |
| FR-14 | AC-S4 (§9) | — |
| FR-15 | AC-01 | EC-02 |
| FR-16 | AC-08 | EC-02 |
| FR-17 | AC-09 | — |
| FR-18 | AC-01 | — |
| FR-19 | AC-S5 (§9) | EC-06 (nieobsł. — OQ-08) |
| FR-20 | AC-10, AC-11 | — |
| FR-21 | AC-10 | EC-03 |
| FR-22 | AC-18 | — |
| FR-23 | AC-13, AC-15 | EC-01 |
| FR-24 | AC-16 | EC-08 |
| FR-25 | AC-16, AC-17 | EC-08 |

Pokrycie NFR: NFR-01/02 → AC-12; NFR-07 → EC-03; NFR-08 → AC-11 + testy
jednostkowe (uszkodzony zapis); NFR-09 → testy jednostkowe/E2E (pusty plik).
NFR-03/04/05/06 weryfikowane przeglądem i testami ręcznymi (patrz
[`test-plan.md`](test-plan.md)).

---

## 8. Wynik kontroli spójności

Sprawdzono zgodność FR ↔ maszyna stanów (5.4) ↔ model danych (5.3) ↔ AC/EC.

**Spójne i potwierdzone:**

- Wszystkie 25 FR mają pokrycie w AC lub są oznaczone SHOULD z planem uzupełnienia AC.
- Maszyna stanów (IDLE/RUNNING/TIME_UP) pokrywa wszystkie przejścia z FR-06,
  FR-12, FR-13, FR-16, FR-17, FR-24.
- Model danych (5.3) zawiera pola dla każdego trwałego fragmentu stanu z FR-20/21.
- Blokada 10 s (FR-23) wyprowadzona deterministycznie z `drawnAt`, przeżywa
  odświeżenie (AC-15) — brak potrzeby osobnego licznika.

**Wykryte luki / napięcia (przeniesione do `open-questions.md`):**

| # | Krótki opis | Pozycja |
|---|---|---|
| 1 | Napięcie FR-25 („wyróżnij zwycięzcę") vs EC-08 (same zera → bez wyróżnienia) | OQ-01 ✔ |
| 2 | Edycja składu drużyn vs faza gry (FR-04 „w trakcie rundy" vs FR-24 „≥2") | OQ-02 ✔ (zmiana) |
| 3 | Zakres v1 funkcji SHOULD (FR-04, 09, 14, 19) do potwierdzenia | OQ-03 ✔ |
| 4 | Odblokowanie dźwięku na mobile wymaga gestu użytkownika (polityka autoplay) | OQ-04 ✔ |
| 5 | Stan „Ukryj hasło" po końcu czasu — czy odsłaniać automatycznie | OQ-05 ✔ |
| 6 | Brak zatwierdzonej listy tekstów UI (komunikaty po polsku) | OQ-06 ✔ |
| 7 | Zachowanie „Nowej gry", gdy pula haseł już wyczerpana | OQ-07 ✔ |
| 8 | EC-06 nieosiągalne po BR-08 — obsługa usunięta | OQ-08 ✔ |

Wszystkie rozstrzygnięte (✔) — decyzje właściciela z 08.12.2026 wprowadzono do
dokumentacji. **OQ-02 zmieniło regułę edycji drużyn** (BR-08): skład jest
zablokowany po starcie gry (= pierwszym wylosowaniu hasła), nie tylko w trakcie
rundy. **Skutek:** przypadek brzegowy **EC-06 jest nieosiągalny** po BR-08, więc
— decyzją **OQ-08** — rezygnujemy z jego obsługi i testu (w fazie przygotowania
`lastAward` zawsze jest pusty). Żadna luka nie blokuje E3.

---

## 9. Kryteria akceptacji dla funkcji SHOULD (propozycja)

Zgodnie ze `SPEC.md` §8: „Funkcje SHOULD, jeśli powstaną, dostają własne
kryteria w dokumentacji." Propozycja do akceptacji w ramach OQ-03:

| ID | Dane | Gdy | Wtedy | Pokrywa |
|---|---|---|---|---|
| AC-S1 | są 3 drużyny, gra nie wystartowała | usunę jedną z potwierdzeniem | zostają 2 drużyny, skład można dalej edytować | FR-04, BR-08 |
| AC-S2 | gra wystartowała (wylosowano hasło) | patrzę na „✕" przy drużynie i pole dodawania | są nieaktywne do „Nowej gry" | FR-04, BR-08 |
| AC-S3 | wylosowano hasło (widoczne) | kliknę „Ukryj hasło" | hasło znika, przycisk zmienia się na „Pokaż hasło" | FR-09 |
| AC-S4 | dźwięk włączony, trwa runda | czas dojdzie do 0:00 | słyszę sygnał, mogę go wyciszyć na przyszłość | FR-14 |
| AC-S5 | drużyna właśnie dostała punkt, nie zaczęto rundy | kliknę „Cofnij ostatni punkt" | punkt wraca, przycisk cofania znika | FR-19 |

---

## 10. Założenia i ograniczenia

- **sessionStorage** wiąże dane z jedną kartą; znikają po jej zamknięciu, druga
  karta to osobna gra. Funkcja przywracania sesji przeglądarki może odtworzyć
  dane — zachowanie zaakceptowane (`SPEC.md` §4).
- Darmowy GitHub Pages wymaga repozytorium publicznego → plik `hasla.txt` jest
  publiczny (`SPEC.md` §10).
- Docelową listę haseł dostarcza właściciel na końcu (H1); do prac agent używa
  10–20 haseł testowych.
