# Zadania implementacyjne (E2)

| Pole | Wartość |
|---|---|
| Etap | E2 – Architekt |
| Źródło | `SPEC.md` §11; [`architecture.md`](architecture.md), [`test-plan.md`](test-plan.md) |
| Status | Do akceptacji właściciela (G1); realizacja w E3 po bramie G1 |

Rozbicie etapu E3 na zadania T1–T6 ze `SPEC.md`, uzupełnione o kontrakty z
[`architecture.md`](architecture.md) §6 i testy z [`test-plan.md`](test-plan.md).
**Kod aplikacji powstaje dopiero w E3**, po akceptacji dokumentacji (G1).

## Graf zależności

```mermaid
flowchart LR
    T1[T1 Szkielet repo + testy] --> T2[T2 state.js + storage.js]
    T1 --> T3[T3 words.js + hasla.txt]
    T1 --> T4[T4 timer.js]
    T2 --> T5[T5 ui.js + main.js integracja]
    T3 --> T5
    T4 --> T5
    T5 --> T6[T6 Responsywność + dostępność + szlif]
```

T2, T3, T4 można realizować **równolegle** po uzgodnieniu kontraktów (zrobione w E2 §6).

---

## T1 — Szkielet repozytorium, układ strony, skrypty testów

- **Zależy od:** —
- **Zakres:** NFR-01, NFR-04
- **Zakończone, gdy:**
  - Struktura katalogów zgodna ze `SPEC.md` §5.2 (`site/`, `tests/{unit,e2e}/`, `docs/`, `.github/workflows/`).
  - `site/index.html` z pustym układem widoku gry i podsumowania (sekcje z §6), ścieżki **względne** (NFR-01).
  - `site/styles.css` — baza mobile-first (szczegóły w T6).
  - Puste moduły `site/js/{main,state,words,timer,storage,ui}.js` z eksportami wg kontraktów §6.
  - `package.json` tylko ze skryptami i devDependencies (NFR-04): `test:unit` (`node --test`), `test:e2e` (Playwright).
  - Lokalne uruchomienie przez serwer HTTP udokumentowane (`npx serve site`).
- **Testy:** szkielet `node --test` i Playwright startuje (po jednym teście „smoke").
- **Uwagi:** brak zależności runtime i CDN; devDeps tylko do testów.

## T2 — `state.js` i `storage.js` z testami

- **Zależy od:** T1
- **Zakres:** FR-01–04, FR-13, FR-15–25, NFR-08
- **Kontrakt:** [`architecture.md`](architecture.md) §6.2, §6.4
- **Zakończone, gdy:**
  - Zaimplementowane akcje `state.js`: `createInitialState`, `addTeam`,
    `removeTeam`, `setDuration`, `canDraw`, `drawWord`, `timeUp`, `awardPoint`,
    `noOneGuessed`, `undoLastAward`, `toggleWordHidden`, `toggleSound`,
    `finishGame`, `newGame`, `getRanking`.
  - Akcje czyste, niemutujące (ADR-06); niedeterminizm przez `deps` (ADR-07).
  - Pole `gameStarted` i reguła BR-08: `addTeam`/`removeTeam` tylko gdy
    `gameStarted=false`; pierwsze `drawWord` ustawia je na `true`; `newGame`
    resetuje do `false` (ADR-12).
  - `storage.js`: `isAvailable`, `save`, `load` (walidacja `schemaVersion`), `clear`.
  - Przejścia zgodne z maszyną stanów §5.4; kombinacje spoza tabeli = no-op.
- **Testy jednostkowe:** U-S1…U-S22, U-ST1…U-ST4 (patrz [`test-plan.md`](test-plan.md)).
- **Pokrywa AC:** AC-01,02,03,08,09,16,17,18 (logika); EC-02,06,08.

## T3 — `words.js` i testowy `hasla.txt` z testami

- **Zależy od:** T1
- **Zakres:** FR-05–08, NFR-09
- **Kontrakt:** [`architecture.md`](architecture.md) §6.1
- **Zakończone, gdy:**
  - `parseWords`, `normalizeWord`, `pickWord`, `remainingCount` zgodne z kontraktem.
  - `site/data/hasla.txt` z **10–20** różnymi hasłami testowymi (świąteczne + różne),
    UTF-8, z komentarzami `#` i pustymi liniami jako przykładem (format §5.5).
  - **Liczba haseł niezaszyta** w kodzie ani testach (BR-02).
- **Testy jednostkowe:** U-W1…U-W8.
- **Pokrywa AC:** AC-04 (logika); EC-05.

## T4 — `timer.js` z testami

- **Zależy od:** T1
- **Zakres:** FR-10–12, FR-14, FR-23, NFR-07
- **Kontrakt:** [`architecture.md`](architecture.md) §6.3
- **Zakończone, gdy:**
  - `remainingMs`, `formatClock`, `createTicker` zgodne z kontraktem.
  - Czas liczony z `endsAt - now` (NFR-07), nie dekrementacją; `now`/`schedule` wstrzykiwane.
  - `onExpire` wołane dokładnie raz przy `<=0`.
- **Testy jednostkowe:** U-T1…U-T5.
- **Uwaga:** samą blokadę 10 s (FR-23) wylicza `state.canDraw` z `drawnAt` (ADR-08);
  `timer.js` dostarcza tylko odczyt czasu do odświeżania napisu na przycisku.
- **Pokrywa AC:** AC-05,06 (logika); EC-03.

## T5 — `ui.js`, `main.js`, integracja

- **Zależy od:** T2, T3, T4
- **Zakres:** `SPEC.md` §6 (interfejs), §7 (przypadki brzegowe)
- **Kontrakt:** [`architecture.md`](architecture.md) §6.5, §6.6
- **Zakończone, gdy:**
  - `main.js`: `fetch('data/hasla.txt')` (ścieżka względna), parsowanie, `storage.load`
    lub stan początkowy, uzgodnienie RUNNING/TIME_UP po odświeżeniu, pętla
    `dispatch → akcja → save → render`, sterowanie `createTicker`.
  - `ui.js`: render widoku gry i podsumowania (§6), stany `disabled` przycisków
    (FR-03,08,10,15,23,24), komunikaty, odliczanie na przycisku losowania
    „Wygeneruj nowe hasło (7)", Enter == „Dodaj drużynę".
  - Po starcie gry (`gameStarted=true`) pole „Dodaj drużynę" i przyciski „✕" są
    nieaktywne/ukryte aż do „Nowej gry" (BR-08, AC-S1/AC-S2).
  - **Tekst wyłącznie przez `textContent`** (NFR-05).
  - Obsłużone przypadki brzegowe EC-01…EC-08.
  - Błąd/pusty plik haseł → komunikat + ponowienie (NFR-09); brak `sessionStorage`
    → ostrzeżenie (NFR-08).
- **Testy E2E:** E2E-1…E2E-16 (patrz [`test-plan.md`](test-plan.md)) — głównie weryfikowane w E4.
- **Pokrywa AC:** AC-01,04,05,06,07,08,09,10,11,13,14,15,16,17,18; EC-01,04,05,07.

## T6 — Responsywność, dostępność, szlif

- **Zależy od:** T5
- **Zakres:** NFR-02, NFR-05, NFR-06
- **Zakończone, gdy:**
  - Mobile-first od 360 px bez przewijania poziomego; cele dotykowe ≥44×44 px;
    hasło i timer czytelne z ~1 m (NFR-02).
  - Długie hasło/nazwa zawijają się bez rozjechania układu (EC-07).
  - Dostępność: etykiety pól, obsługa klawiaturą, kontrast WCAG AA, koniec czasu
    sygnalizowany nie tylko kolorem (NFR-06).
  - Potwierdzony brak `innerHTML` w całym kodzie (NFR-05).
- **Testy:** ręczne M-1…M-5 (E4/G2); przegląd kodu pod NFR-05.
- **Pokrywa:** EC-07; weryfikacja NFR-02,05,06.

---

## Powiązanie z bramkami i funkcjami SHOULD

- Zadania zakładają realizację funkcji **SHOULD** wg propozycji z
  [`open-questions.md`](open-questions.md) OQ-03: FR-09 i FR-04 pewne (T2/T5),
  FR-19 i FR-14 jeśli pozwoli termin. Jeśli którąś funkcję SHOULD wytniemy,
  odpowiadające AC-S1…AC-S5 nie obowiązują.
- Lista tekstów UI (OQ-06) powstaje w T5 jako jedna stała i jest przedkładana
  do korekty przy G1/G2 (ADR-10).

## Definition of Done (dla każdego Tn)

- Spełnione powiązane FR/NFR i kryteria AC/EC.
- Testy przechodzą, **wynik uruchomienia pokazany** (nie tylko zadeklarowany).
- Brak błędów w konsoli.
- Dokumentacja zgodna z kodem.
- Mały, opisany PR z identyfikatorami wymagań (`FR-xx`, `NFR-xx`, `AC-xx`).
