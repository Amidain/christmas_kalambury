# Przypadki użycia (E1)

| Pole | Wartość |
|---|---|
| Etap | E1 – Analityk |
| Źródło | `SPEC.md` (wersja 1.1 z 08.12.2026) |
| Aktor | Prowadzący (dowolny gracz obsługujący urządzenie) |
| Dokumenty powiązane | [`requirements.md`](requirements.md), [`architecture.md`](architecture.md) |

Jeden aktor, jedno urządzenie, brak kont i ról. Przypadki użycia opisują
zachowanie obserwowalne, nie implementację. Każdy wskazuje pokrywane wymagania.

## Mapa przypadków użycia

```mermaid
flowchart TD
    Start([Otwarcie strony]) --> UC00[UC-00 Wczytanie i przywrócenie sesji]
    UC00 --> UC01[UC-01 Zarządzanie drużynami]
    UC01 --> UC02[UC-02 Rozpoczęcie rundy]
    UC02 --> UC03[UC-03 Prowadzenie rundy]
    UC03 --> UC04[UC-04 Rozstrzygnięcie rundy]
    UC03 --> UC05[UC-05 Pominięcie hasła]
    UC05 --> UC03
    UC04 --> UC06{Grać dalej?}
    UC06 -->|tak| UC02
    UC06 -->|koniec| UC07[UC-07 Zakończenie gry i podsumowanie]
    UC07 --> UC08[UC-08 Nowa gra]
    UC08 --> UC02
    UC03 -.wyczerpana pula.-> UC09[UC-09 Wyczerpanie puli haseł]
```

---

## UC-00 — Wczytanie aplikacji i przywrócenie sesji

- **Cel:** uruchomić aplikację w gotowym do gry stanie.
- **Wyzwalacz:** otwarcie adresu strony.
- **Warunek wstępny:** przeglądarka z aktualną wersją (NFR-03).
- **Przebieg główny:**
  1. Aplikacja wczytuje hasła z `data/hasla.txt` (FR-05).
  2. Odczytuje stan z `sessionStorage` (FR-20).
  3. Jeśli stan istnieje i jest poprawny — przywraca drużyny, punkty, wykorzystane
     hasła, wybrany czas i trwającą rundę z właściwym pozostałym czasem (FR-21).
  4. Jeśli trwała runda, a `endsAt` już minął — przechodzi w TIME_UP bez dźwięku (5.4).
- **Przebiegi alternatywne:**
  - *A1 — brak/uszkodzony stan lub inna wersja schematu:* czysty start bez błędu (NFR-08).
  - *A2 — niedostępny `sessionStorage`:* gra działa w pamięci + ostrzeżenie o utracie po odświeżeniu (NFR-08).
  - *A3 — błąd wczytania lub pusty plik haseł:* czytelny komunikat + możliwość ponowienia (NFR-09).
- **Pokrywa:** FR-05, FR-20, FR-21, NFR-08, NFR-09. **Kryteria:** AC-10 (częściowo), AC-11.

## UC-01 — Zarządzanie drużynami

- **Cel:** przygotować listę drużyn (2–8).
- **Warunek wstępny:** **faza przygotowania** — gra jeszcze nie wystartowała
  (w bieżącej grze nie wylosowano hasła), `gameStarted = false` (BR-08).
- **Przebieg główny:**
  1. Prowadzący wpisuje nazwę i klika „Dodaj drużynę" lub naciska Enter (FR-01).
  2. Aplikacja waliduje nazwę: po `trim` 1–30 znaków, unikalna bez względu na
     wielkość liter (FR-02).
  3. Drużyna pojawia się na tablicy wyników z 0 pkt i przyciskiem w „Kto zgadł?" (FR-18, FR-15).
- **Przebiegi alternatywne:**
  - *A1 — nazwa pusta / za długa / zajęta:* błąd przy polu, drużyna nie powstaje (FR-02, AC-02).
  - *A2 — usunięcie drużyny (SHOULD):* z potwierdzeniem, tylko w fazie przygotowania (FR-04, BR-08).
  - *A3 — próba dodania 9. drużyny:* zablokowane (FR-03, Q1).
  - *A4 — gra już wystartowała:* pole dodawania i „✕" nieaktywne; zmiana składu
    dopiero po „Nowej grze" (BR-08). Przypadek EC-06 (usunięcie drużyny z punktem)
    nie występuje i nie jest obsługiwany — patrz [`open-questions.md`](open-questions.md) OQ-08.
- **Pokrywa:** FR-01, FR-02, FR-03, FR-04, FR-18; BR-08. **Kryteria:** AC-01, AC-02, AC-03.

## UC-02 — Rozpoczęcie rundy

- **Cel:** wylosować hasło i wystartować odliczanie.
- **Warunek wstępny:** ≥2 drużyny (FR-03), niepusta pula haseł, runda w IDLE.
- **Przebieg główny:**
  1. (Opcjonalnie) prowadzący wybiera czas rundy 2/3/4 min (domyślnie 2) (FR-10).
  2. Klika „Wygeneruj nowe hasło".
  3. Aplikacja losuje hasło z równym prawdopodobieństwem spośród niewykorzystanych,
     dopisuje je do `usedWords` (FR-06, FR-07).
  4. Hasło jest widoczne (FR-09), timer `M:SS` startuje natychmiast od pełnego czasu (FR-11).
  5. Przycisk losowania blokuje się na 10 s z odliczaniem (FR-23).
- **Przebiegi alternatywne:**
  - *A1 — <2 drużyny:* przycisk nieaktywny, UI wyjaśnia powód (FR-03, AC-03).
  - *A2 — pula wyczerpana:* patrz UC-09 (FR-08).
  - *A3 — szybki podwójny klik:* powstaje jedno hasło i jedna runda (EC-01, blokada FR-23).
- **Pokrywa:** FR-06, FR-07, FR-10, FR-11, FR-23. **Kryteria:** AC-04, AC-05, AC-13.

## UC-03 — Prowadzenie rundy

- **Cel:** odliczyć czas rundy.
- **Warunek wstępny:** runda w RUNNING.
- **Przebieg główny:**
  1. Timer odlicza z `endsAt - Date.now()` (NFR-07).
  2. Prowadzący może ukryć/pokazać hasło (FR-09).
  3. Po dojściu do 0:00 — komunikat „Koniec czasu!", opcjonalny dźwięk, stan TIME_UP
     (FR-12, FR-14).
- **Przebiegi alternatywne:**
  - *A1 — karta w tle / telefon zablokowany:* po powrocie czas jest poprawny (EC-03, NFR-07).
  - *A2 — odświeżenie strony w trakcie:* to samo hasło, poprawny pozostały czas, te same wyniki, trwająca blokada 10 s (FR-21, AC-10, AC-15).
- **Pokrywa:** FR-09, FR-11, FR-12, FR-14, FR-21, NFR-07. **Kryteria:** AC-06, AC-10, AC-15.

## UC-04 — Rozstrzygnięcie rundy

- **Cel:** przyznać punkt lub zakończyć rundę bez punktu.
- **Warunek wstępny:** runda w RUNNING lub TIME_UP.
- **Przebieg główny (zgadnięto):**
  1. Prowadzący klika przycisk drużyny w „Kto zgadł?" (FR-15).
  2. Drużyna dostaje dokładnie 1 pkt, timer się zatrzymuje, runda kończy (IDLE) (FR-16).
  3. Kolejne kliknięcia nie dodają punktów (FR-16, EC-02).
- **Przebieg alternatywny (nikt nie zgadł):**
  - Prowadzący klika „Nikt nie zgadł" — runda kończy się bez punktu (FR-17, AC-09).
- **Przebieg alternatywny (pomyłka):**
  - „Cofnij ostatni punkt" przed startem kolejnej rundy przywraca punkt (FR-19).
- **Pokrywa:** FR-15, FR-16, FR-17, FR-19. **Kryteria:** AC-08, AC-09.

## UC-05 — Pominięcie hasła w trakcie rundy

- **Cel:** zmienić hasło, gdy jest zbyt trudne.
- **Warunek wstępny:** runda w RUNNING, minęła blokada 10 s (FR-23), pula niepusta.
- **Przebieg główny:**
  1. Prowadzący klika „Wygeneruj nowe hasło".
  2. Nikt nie dostaje punktu; losowane jest nowe hasło; timer startuje od pełnego czasu (FR-13).
  3. Pominięte hasło nie wraca do puli (FR-07, FR-13).
- **Przebieg alternatywny:**
  - *A1 — to było ostatnie hasło:* pominięcie niemożliwe, przycisk pozostaje zablokowany (EC-05).
- **Pokrywa:** FR-13, FR-07. **Kryteria:** AC-14.

## UC-06 — Odświeżenie w trakcie gry (przekrojowy)

- **Cel:** nie stracić postępu po odświeżeniu lub zamknięciu karty.
- **Przebieg główny:** odświeżenie → UC-00 przywraca pełny stan (FR-21, AC-10).
- **Przebieg alternatywny:** zamknięcie i otwarcie adresu w nowej karcie → pusty
  stan (FR-20, AC-11).
- **Pokrywa:** FR-20, FR-21. **Kryteria:** AC-10, AC-11.

## UC-07 — Zakończenie gry i podsumowanie

- **Cel:** zakończyć grę i pokazać wynik.
- **Warunek wstępny:** ≥2 drużyny (FR-24).
- **Przebieg główny:**
  1. Prowadzący klika „Zakończ grę" i potwierdza (FR-24).
  2. Bieżąca runda zostaje przerwana bez punktu; pojawia się podsumowanie (FR-24).
  3. Podsumowanie pokazuje drużyny malejąco wg punktów, z miejscem, wynikiem
     i wyróżnionym zwycięzcą (FR-25).
- **Przebiegi alternatywne:**
  - *A1 — remis:* drużyny dzielą miejsce (np. 1, 1, 3); wszyscy liderzy wyróżnieni (FR-25, AC-17).
  - *A2 — wszyscy mają 0 pkt:* remis na 1. miejscu, bez wyróżniania zwycięzcy (EC-08, BR-04).
- **Pokrywa:** FR-24, FR-25. **Kryteria:** AC-16, AC-17.

## UC-08 — Nowa gra

- **Cel:** zagrać ponownie tym samym składem.
- **Warunek wstępny:** widok podsumowania.
- **Przebieg główny:**
  1. Prowadzący klika „Nowa gra".
  2. Punkty i bieżąca runda są zerowane; drużyny i lista wykorzystanych haseł zostają (FR-22).
  3. Gra wraca do **fazy przygotowania** (`gameStarted = false`): skład drużyn
     znów można edytować przed kolejnym startem (BR-08).
- **Przebieg alternatywny:**
  - *A1 — pula już wyczerpana:* nowa gra startuje, ale losowanie od razu zablokowane (FR-08) — patrz OQ-07.
- **Pokrywa:** FR-22; BR-08. **Kryteria:** AC-18.

## UC-09 — Wyczerpanie puli haseł

- **Cel:** poprawnie obsłużyć brak haseł.
- **Wyzwalacz:** wykorzystano wszystkie hasła.
- **Przebieg główny:** przycisk „Wygeneruj nowe hasło" staje się nieaktywny,
  widać komunikat „Wykorzystano wszystkie hasła" (FR-08).
- **Przebieg alternatywny:** jeśli to było ostatnie hasło w trakcie rundy —
  rundę można dokończyć normalnie, ale nie da się jej pominąć (EC-05).
- **Pokrywa:** FR-08. **Kryteria:** AC-04, EC-05.

---

## Macierz: przypadki użycia → wymagania

| UC | Pokrywane FR/NFR | Kryteria |
|---|---|---|
| UC-00 | FR-05, 20, 21; NFR-08, 09 | AC-10, AC-11 |
| UC-01 | FR-01, 02, 03, 04, 18 | AC-01, 02, 03 |
| UC-02 | FR-06, 07, 10, 11, 23 | AC-04, 05, 13 |
| UC-03 | FR-09, 11, 12, 14, 21; NFR-07 | AC-06, 10, 15 |
| UC-04 | FR-15, 16, 17, 19 | AC-08, 09 |
| UC-05 | FR-07, 13 | AC-14 |
| UC-06 | FR-20, 21 | AC-10, 11 |
| UC-07 | FR-24, 25 | AC-16, 17 |
| UC-08 | FR-22 | AC-18 |
| UC-09 | FR-08 | AC-04 |
