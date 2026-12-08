# Plan testów (E2)

| Pole | Wartość |
|---|---|
| Etap | E2 – Architekt |
| Źródło | `SPEC.md` §8, §9; [`architecture.md`](architecture.md) |
| Status | Do akceptacji właściciela (G1) |
| Narzędzia | `node --test` (jednostkowe), Playwright (E2E) — ADR-04 |

Plan opisuje, **co** testujemy i **gdzie** (poziom), z mapą na wymagania.
Właściwe testy powstają w E3 (jednostkowe przy modułach) i E4 (E2E + raport).

---

## 1. Strategia i poziomy

| Poziom | Zakres | Narzędzie | Kiedy |
|---|---|---|---|
| Jednostkowe | Czysta logika: `state.js`, `words.js`, `timer.js` | `node --test` | E3, przy każdym module |
| E2E | Pełne scenariusze w przeglądarce | Playwright | E4 |
| Ręczne | To, czego nie da się zautomatyzować (dźwięk, czytelność, realne urządzenia) | — | E4 + G2 |

**Zasady (ADR-02, ADR-07):** niedeterminizm (`now`, `random`, zawartość pliku)
jest wstrzykiwany, więc testy jednostkowe są deterministyczne i nie czekają na
upływ minut. Liczba haseł **nie jest zaszyta** w testach (BR-02) — testy tworzą
własne pule w locie.

---

## 2. Testy jednostkowe

### 2.1 `words.js`

| TC | Co sprawdza | Pokrywa |
|---|---|---|
| U-W1 | `parseWords` pomija puste linie i linie z `#` | FR-05, 5.5 |
| U-W2 | `parseWords` normalizuje (trim, spacje, NFC, małe litery pl-PL) | 5.5, BR-01 |
| U-W3 | `parseWords` usuwa duplikaty po normalizacji (liczą się raz) | 5.5 |
| U-W4 | `pickWord` zwraca tylko hasła spoza `usedWords` | FR-07 |
| U-W5 | `pickWord` z wstrzykniętym `random` — rozkład równomierny po dostępnych | FR-06 |
| U-W6 | `pickWord` zwraca `null`, gdy brak dostępnych | FR-08 |
| U-W7 | `remainingCount` zwraca poprawną liczbę pozostałych | FR-08 |
| U-W8 | `parseWords` z pustego/same komentarze → `[]` | NFR-09 |

### 2.2 `state.js`

| TC | Co sprawdza | Pokrywa |
|---|---|---|
| U-S1 | `addTeam` dodaje drużynę z 0 pkt | FR-01, FR-18 |
| U-S2 | `addTeam` odrzuca nazwę pustą/>30/zajętą (case-insensitive, po trim) | FR-02 |
| U-S3 | `addTeam` odrzuca 9. drużynę | FR-03, Q1 |
| U-S4 | `addTeam`/`removeTeam` dozwolone gdy `gameStarted=false`; po starcie zablokowane (`addTeam`→`GAME_STARTED`, `removeTeam`→no-op) | FR-04, BR-08 |
| U-S4b | pierwsze `drawWord` ustawia `gameStarted=true`; kolejne go nie zmieniają | BR-08 |
| U-S6 | `setDuration` tylko w IDLE; wartości {120,180,240} | FR-10 |
| U-S7 | `drawWord` IDLE→RUNNING: dopisuje do `usedWords`, ustawia `drawnAt/endsAt`, `lastAward=null` | FR-06, FR-07, FR-11 |
| U-S8 | `drawWord` RUNNING→RUNNING (pominięcie): bez punktu, nowy czas, hasło nie wraca | FR-13 |
| U-S9 | `canDraw` false przy <2 drużynach | FR-03 |
| U-S10 | `canDraw` false w blokadzie 10 s (RUNNING, `now-drawnAt<10000`) | FR-23, EC-01 |
| U-S11 | `canDraw` false przy pustej puli | FR-08 |
| U-S12 | `timeUp` RUNNING→TIME_UP; no-op w innych stanach | FR-12 |
| U-S13 | `awardPoint` +1, →IDLE, zapis `lastAward`; drugi raz no-op | FR-16, EC-02 |
| U-S14 | `awardPoint` działa też z TIME_UP | FR-12, Q4 |
| U-S15 | `noOneGuessed` →IDLE bez punktu, `lastAward=null` | FR-17 |
| U-S16 | `undoLastAward` cofa punkt tylko w IDLE z `lastAward` | FR-19 |
| U-S17 | `finishGame` →FINISHED, round→IDLE, tylko przy ≥2 drużynach | FR-24 |
| U-S18 | `newGame` →PLAYING, score=0, `lastAward=null`, `gameStarted=false`, `usedWords` bez zmian | FR-22, Q3, BR-08 |
| U-S19 | `getRanking` sortuje malejąco, miejsca 1,1,3 | FR-25, BR-03 |
| U-S20 | `getRanking` przy samych zerach: wszyscy 1. miejsce, brak `isWinner` | EC-08, BR-04, OQ-01 |
| U-S21 | `toggleWordHidden` / `toggleSound` przełączają flagi | FR-09, FR-14 |
| U-S22 | Przejścia spoza tabeli 5.4 są no-op | 5.4 |

### 2.3 `timer.js`

| TC | Co sprawdza | Pokrywa |
|---|---|---|
| U-T1 | `remainingMs(endsAt, now)` = max(0, endsAt-now) | NFR-07 |
| U-T2 | `formatClock` formatuje do `M:SS` (np. 0, 59 s, 1:30, 4:00) | FR-11 |
| U-T3 | `createTicker` z wstrzykniętym `schedule` woła `onTick` z malejącym czasem | NFR-07 |
| U-T4 | `createTicker` woła `onExpire` dokładnie raz przy `<=0` i zatrzymuje się | FR-12 |
| U-T5 | Po „przeskoku" czasu (uśpiona karta) `remainingMs` od razu poprawny | EC-03, NFR-07 |

### 2.4 `storage.js`

| TC | Co sprawdza | Pokrywa |
|---|---|---|
| U-ST1 | `save`+`load` round-trip zachowuje stan | FR-20, FR-21 |
| U-ST2 | `load` z uszkodzonym JSON → `null` (bez wyjątku) | NFR-08 |
| U-ST3 | `load` z `schemaVersion != 1` → `null` | NFR-08 |
| U-ST4 | `isAvailable` false → `save` to no-op, bez wyjątku | NFR-08 |

---

## 3. Testy E2E (Playwright)

Sterowany zegar i stub pliku haseł, by nie czekać minut i mieć deterministyczną pulę.

| TC | Scenariusz | Pokrywa | AC |
|---|---|---|---|
| E2E-1 | Pełna rozgrywka: 2 drużyny → kilka rund → „Zakończ grę" → podsumowanie ze zwycięzcą | FR-01,06,11,16,24,25 | AC-01,08,16 |
| E2E-2 | Pominięcie hasła po 10 s: nowe hasło, pełny czas, punkty bez zmian, hasło nie wraca | FR-13, FR-07 | AC-14 |
| E2E-3 | Odświeżenie w trakcie rundy: to samo hasło, poprawny pozostały czas, te same wyniki | FR-20,21 | AC-10 |
| E2E-4 | Koniec czasu (sterowany zegar): „Koniec czasu!", punkt nadal przyznawalny | FR-12 | AC-06 |
| E2E-5 | Wyczerpanie puli: po ostatnim haśle przycisk nieaktywny + komunikat | FR-05–08 | AC-04 |
| E2E-6 | Blokada 10 s z odliczaniem na przycisku; potem aktywny | FR-23 | AC-13 |
| E2E-7 | Odświeżenie w blokadzie: pozostaje ~6 s po 4 s od losowania | FR-23 | AC-15 |
| E2E-8 | Walidacja nazwy „ elfy " przy istniejącej „Elfy": błąd, brak nowej drużyny | FR-02 | AC-02 |
| E2E-9 | 1 drużyna: przycisk losowania nieaktywny z powodem | FR-03 | AC-03 |
| E2E-10 | Wybór 3 min → timer od 3:00; wybór czasu nieaktywny w trakcie rundy | FR-10,11 | AC-05,07 |
| E2E-11 | „Nikt nie zgadł": punkty bez zmian, runda zakończona | FR-17 | AC-09 |
| E2E-12 | Nowa karta/ponowne otwarcie adresu: pusty stan | FR-20 | AC-11 |
| E2E-13 | Remis 2+2+1 → miejsca 1,1,3 | FR-25 | AC-17 |
| E2E-14 | „Nowa gra": te same drużyny z 0 pkt, wykorzystane hasła nie wracają | FR-22 | AC-18 |
| E2E-15 | XSS w nazwie `<img src=x onerror=...>` wyświetlone jako tekst | NFR-05 | EC-04 |
| E2E-16 | Podwójny szybki klik losowania → jedno hasło/jedna runda | FR-23 | EC-01 |
| E2E-17 | Po 1. wylosowaniu hasła pole „Dodaj drużynę" i „✕" nieaktywne; po „Nowej grze" znów aktywne | FR-04, BR-08 | AC-S1, AC-S2 |

## 4. Testy ręczne (dla właściciela / E4+G2)

| TC | Co | Pokrywa |
|---|---|---|
| M-1 | Android (Chrome) i iOS Safari, jeśli dostępny: pełna gra bez błędów | NFR-02,03 |
| M-2 | Czytelność hasła i timera z ~1 m | NFR-02 |
| M-3 | Dźwięk końca czasu i wyciszenie (uwzględnia OQ-04) | FR-14 |
| M-4 | Brak przewijania poziomego od 360 px; długie hasło/nazwa się zawijają | NFR-02, EC-07 |
| M-5 | Obsługa klawiaturą, kontrast, focus (przegląd dostępności) | NFR-06 |
| M-6 | AC-12: wdrożony serwis na telefonie — brak 404 i błędów w konsoli | NFR-01,02 |
| M-7 | Karta w tle / blokada ekranu — po powrocie czas poprawny | EC-03 |

> Czego agent nie może sprawdzić (realne urządzenia, słuch, percepcja), trafia
> na listę dla właściciela w `docs/test-report.md` (E4).

---

## 5. Pełna mapa pokrycia AC → test

| AC | Pokryte przez |
|---|---|
| AC-01 | E2E-1 (+ U-S1) |
| AC-02 | E2E-8 (+ U-S2) |
| AC-03 | E2E-9 (+ U-S9) |
| AC-04 | E2E-5 (+ U-W4,6,7) |
| AC-05 | E2E-10 (+ U-T2) |
| AC-06 | E2E-4 (+ U-S12,14) |
| AC-07 | E2E-10 (+ U-S6) |
| AC-08 | E2E-1 (+ U-S13) |
| AC-09 | E2E-11 (+ U-S15) |
| AC-10 | E2E-3 (+ U-ST1, U-T1) |
| AC-11 | E2E-12 (+ U-ST1) |
| AC-12 | M-6 (ręczny, po wdrożeniu) |
| AC-13 | E2E-6 (+ U-S10) |
| AC-14 | E2E-2 (+ U-S8) |
| AC-15 | E2E-7 (+ U-S10) |
| AC-16 | E2E-1 (+ U-S17,19) |
| AC-17 | E2E-13 (+ U-S19) |
| AC-18 | E2E-14 (+ U-S18) |

## 6. Mapa pokrycia EC → test

| EC | Pokryte przez |
|---|---|
| EC-01 | E2E-16, U-S10 |
| EC-02 | U-S13 (+ E2E-1) |
| EC-03 | M-7, U-T5 |
| EC-04 | E2E-15 |
| EC-05 | E2E-5, U-W6 |
| EC-06 | Nieobsługiwane — nieosiągalne po BR-08 (decyzja OQ-08) |
| EC-07 | M-4 (ręczny) |
| EC-08 | U-S20 (+ E2E dla samych zer, opcjonalnie) |

## 7. Bramki jakości (Definition of Done)

- Wszystkie testy jednostkowe i E2E przechodzą; **wynik uruchomienia pokazany**, nie zadeklarowany.
- Brak błędów w konsoli przeglądarki.
- Każdy test wskazuje identyfikatory wymagań (FR/NFR/AC/EC).
- Raport E4 (`docs/test-report.md`) zawiera mapę **AC → wynik** i kroki
  odtworzenia dla ewentualnych błędów.
