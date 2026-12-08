# Pytania otwarte i decyzje do akceptacji (E1)

| Pole | Wartość |
|---|---|
| Etap | E1 – Analityk |
| Źródło | `SPEC.md` (wersja 1.1 z 08.12.2026) |
| Status | **Decyzje podjęte (08.12.2026) — wdrożone w dokumentacji E1/E2** |

Zgodnie ze `SPEC.md` §0 pkt 4: luki i sprzeczności są tu zapisane wraz
z **propozycją rozwiązania domyślnego**. Jeśli nie wskażesz inaczej, prace E3
pójdą zgodnie z propozycją domyślną — żadna z nich nie blokuje startu E2/E3.

> **Status rozstrzygnięć:** właściciel odpowiedział na wszystkie pytania (linie
> `ODP:` niżej). OQ-01, 03, 04, 05, 06, 07 — zgodnie z propozycją domyślną.
> **OQ-02 — decyzja inna niż domyślna**; jej skutki wprowadzono do
> [`requirements.md`](requirements.md) (BR-08), [`use-cases.md`](use-cases.md),
> [`architecture.md`](architecture.md) (pole `gameStarted`, ADR-12) oraz
> [`test-plan.md`](test-plan.md).

**Legenda wpływu:** 🔴 blokuje poprawność jednego z AC/EC · 🟡 wpływa na UX lub
zakres SHOULD · 🟢 doprecyzowanie / kosmetyka.

---

## OQ-01 — Wyróżnienie zwycięzcy przy samych zerach 🔴

- **Kontekst:** FR-25 mówi „wyróżnia zwycięzcę" oraz „przy remisie wszyscy
  liderzy są wyróżnieni". EC-08 mówi, że gdy wszyscy mają 0 pkt, jest remis na
  1. miejscu „bez wyróżniania zwycięzcy".
- **Napięcie:** literalne FR-25 wyróżniłoby wszystkich liderów (tu: wszystkich
  z 0 pkt), co przeczy EC-08.
- **Propozycja domyślna:** traktować EC-08 jako doprecyzowanie — **gdy najwyższy
  wynik wynosi 0, nie wyróżniamy nikogo gwiazdką**; w pozostałych przypadkach
  wyróżniamy wszystkich liderów z najwyższym (dodatnim) wynikiem. Ujęte jako
  reguła BR-04 w [`requirements.md`](requirements.md).
- **Pytanie:** akceptujesz regułę „zero punktów = brak wyróżnionego zwycięzcy"?
- ODP: Tak akceptuje

## OQ-02 — Liczba drużyn <2 między rundami 🟡

- **Kontekst:** FR-04 pozwala usuwać drużyny poza rundą; FR-03 blokuje start
  rundy przy <2; FR-24 wymaga ≥2 drużyn, by zakończyć grę (zobaczyć podsumowanie).
- **Luka:** jeśli poza rundą usuniesz drużyny do 1 (lub 0), nie da się ani
  rozpocząć rundy, ani (przy <2) zakończyć gry przez podsumowanie.
- **Propozycja domyślna:** zezwolić na usunięcie do 0 drużyn poza rundą; przy <2
  przycisk losowania i „Zakończ grę" są nieaktywne z czytelnym powodem; wyjście
  to dodanie drużyn lub zamknięcie karty. Spójne z FR-03/FR-24, nie wprowadza
  nowej logiki.
- **Pytanie:** OK, czy wolisz blokować usunięcie poniżej 2 drużyn (wtedy „Zakończ
  grę" zawsze dostępne)?
- ODP: Po starcie gry nie ma możliwości zmiany ilości drużyn, przed startem gry mozna swobodnie dodawac i usuwać drużyny, a po starcie gry dopiero w nowej grze można ustawić drużyny na nowo
- **Rozstrzygnięcie (wdrożone):** wprowadzono fazę **przygotowania**. Skład drużyn
  (dodawanie i usuwanie) jest edytowalny **tylko przed startem gry** oraz po
  „Nowej grze"; po starcie jest zablokowany do końca gry. **„Start gry"
  = pierwsze wylosowanie hasła w bieżącej grze** (potwierdzone przez właściciela;
  w UI nie ma osobnego przycisku „Start"). Reguła ujęta jako **BR-08**
  w `requirements.md`; technicznie realizowana polem `gameStarted` (ADR-12
  w `architecture.md`). Doprecyzowuje FR-04, które mówiło tylko o blokadzie
  „w trakcie rundy".
- **Skutek uboczny — EC-06:** usunięcie drużyny mającej `lastAward` nie jest już
  osiągalne przez UI (usuwać można tylko w fazie przygotowania, gdy nie ma jeszcze
  przyznanych punktów). Decyzja o jego obsłudze — patrz OQ-08.

## OQ-08 — EC-06 nieosiągalne po decyzji OQ-02 🟢

- **Kontekst:** po OQ-02 drużyn nie da się usunąć po starcie gry, więc przypadek
  brzegowy EC-06 (usunięcie drużyny z `lastAward`) nie wystąpi przez interfejs.
- **Propozycja domyślna:** zostawić w `state.js` obronne zerowanie `lastAward`
  przy usuwaniu drużyny (tani bezpiecznik, testowany jednostkowo), ale
  potraktować EC-06 jako nieaktywny w testach E2E/ręcznych.
- **Pytanie:** OK, czy wolisz całkiem pominąć obsługę EC-06?
- ODP: Usuń obsługę EC-06 całkowicie.
- **Rozstrzygnięcie (wdrożone):** **obsługa EC-06 usunięta** — brak bezpiecznika
  `lastAward→null` i brak testu jednostkowego (U-S5 skreślony). W fazie
  przygotowania `lastAward` zawsze jest pusty, więc scenariusz nie wystąpi. EC-06
  oznaczony jako nieobsługiwany w `requirements.md` §7/§8 i `test-plan.md`.

## OQ-03 — Zakres funkcji SHOULD w v1 🟡

- **Kontekst:** FR-04 (usuwanie drużyn), FR-09 (ukryj/pokaż hasło), FR-14
  (dźwięk), FR-19 (cofnij punkt) są SHOULD „jeśli nie zagrażają terminowi".
- **Propozycja domyślna (kolejność wg wartość/koszt):**
  1. **FR-09** — tanie i realnie potrzebne (zgadujący nie powinni widzieć hasła). **Zrobić.**
  2. **FR-04** — potrzebne do korekty składu; umiarkowany koszt. **Zrobić.**
  3. **FR-19** — korekta pomyłki; niski koszt. **Zrobić, jeśli czas.**
  4. **FR-14** — dźwięk; ograniczenia autoplay na mobile (OQ-04). **Zrobić na końcu.**
  - Proponowane AC dla tych funkcji: AC-S1…AC-S5 w [`requirements.md`](requirements.md) §9.
- **Pytanie:** zatwierdzasz tę kolejność i proponowane AC-S1…AC-S5?
- ODP: Tak zatwierdzam

## OQ-04 — Polityka dźwięku na urządzeniach mobilnych 🟡

- **Kontekst:** FR-14 (dźwięk na koniec czasu). Przeglądarki mobilne blokują
  automatyczne odtwarzanie dźwięku bez wcześniejszego gestu użytkownika.
- **Propozycja domyślna:** „odblokować" audio przy pierwszej interakcji
  użytkownika (np. przy pierwszym losowaniu hasła); jeśli przeglądarka i tak
  zablokuje dźwięk, sygnał końca czasu pozostaje wizualny (zgodnie z NFR-06,
  który i tak wymaga sygnału nie tylko dźwiękowego).
- **Pytanie:** akceptujesz? (To decyzja techniczna, nie zmienia zakresu.)
- ODP: Akceptuje

## OQ-05 — Ukryte hasło po końcu czasu 🟢

- **Kontekst:** FR-09 pozwala ukryć hasło; FR-12 mówi, że po czasie można jeszcze
  przyznać punkt. Nie określono, czy hasło ukryte ma się odsłonić po 0:00.
- **Propozycja domyślna:** **nie odsłaniać automatycznie** — stan widoczności
  zostaje taki, jaki ustawił prowadzący; może odsłonić ręcznie. Mniej zaskoczeń.
- **Pytanie:** OK?
- ODP: tak dokladnie, niech bedzie domyslnie zgodnie z decyzja uzytkownika (jesli ukryl po wylosowaniu to zostaje ukryte, jesli bylo widoczne jest widoczne)

## OQ-06 — Zatwierdzenie tekstów UI (po polsku) 🟢

- **Kontekst:** `SPEC.md` podaje część komunikatów dosłownie („Koniec czasu!",
  „Wykorzystano wszystkie hasła", „Nikt nie zgadł"), ale nie wszystkie (błędy
  walidacji nazw, potwierdzenia usunięcia/zakończenia, ostrzeżenie o braku
  `sessionStorage`, błąd wczytania haseł).
- **Propozycja domyślna:** przygotować w E3 jedną listę tekstów (plik/stała)
  w spójnym, zwięzłym języku polskim i przedłożyć do korekty przy G1/G2.
  Przykłady do zatwierdzenia:
  - Nazwa pusta: „Podaj nazwę drużyny."
  - Nazwa za długa: „Nazwa może mieć maksymalnie 30 znaków."
  - Nazwa zajęta: „Taka drużyna już istnieje."
  - Za mało drużyn: „Dodaj co najmniej 2 drużyny, aby rozpocząć."
  - Potwierdzenie usunięcia: „Usunąć drużynę „{nazwa}"?"
  - Potwierdzenie zakończenia: „Zakończyć grę i pokazać wyniki?"
  - Brak `sessionStorage`: „Postęp nie zostanie zapisany po odświeżeniu."
  - Błąd haseł: „Nie udało się wczytać haseł. Spróbuj ponownie."
- **Pytanie:** akceptujesz powyższe brzmienia (z możliwością drobnych korekt)?
- ODP: Akceptuje

## OQ-07 — „Nowa gra" przy wyczerpanej puli haseł 🟢

- **Kontekst:** FR-22 + Q3: „Nowa gra" zachowuje wykorzystane hasła; pełny reset
  to zamknięcie karty. Jeśli pula była już wyczerpana, nowa gra nie ma czym losować.
- **Propozycja domyślna:** zachowanie zgodne z Q3 — „Nowa gra" zeruje punkty, ale
  pula pozostaje wyczerpana; przycisk losowania od razu nieaktywny z komunikatem
  FR-08. Pełen reset puli = zamknięcie karty. (To nie błąd, lecz konsekwencja Q3.)
- **Pytanie:** potwierdzasz, że to pożądane zachowanie?
- ODP: Tak akceptuje
---

## Podsumowanie decyzji właściciela

| # | Temat | Wpływ | Decyzja (08.12.2026) |
|---|---|---|---|
| OQ-01 | Zwycięzca przy samych zerach | 🔴 | **Zaakceptowana** — zero pkt → brak wyróżnienia (BR-04) |
| OQ-02 | Edycja składu drużyn | 🟡 | **Zmiana:** skład edytowalny tylko przed startem gry i po „Nowej grze"; po starcie zablokowany (BR-08) |
| OQ-03 | Zakres SHOULD | 🟡 | **Zaakceptowana** — kolejność FR-09→04→19→14, AC-S1…S5 |
| OQ-04 | Dźwięk na mobile | 🟡 | **Zaakceptowana** — odblokować przy 1. geście; sygnał wizualny zawsze |
| OQ-05 | Ukryte hasło po 0:00 | 🟢 | **Zaakceptowana** — zgodnie z wyborem użytkownika, bez auto-odsłaniania |
| OQ-06 | Teksty UI | 🟢 | **Zaakceptowana** — lista z propozycjami wyżej |
| OQ-07 | „Nowa gra" + pusta pula | 🟢 | **Zaakceptowana** — zgodnie z Q3, pula zostaje wyczerpana |
| OQ-08 | EC-06 nieosiągalne | 🟢 | **Zdecydowane** — obsługa EC-06 usunięta całkowicie |

Wszystkie pytania (OQ-01…OQ-08) rozstrzygnięte i wdrożone w dokumentacji E1/E2.
Interpretacja „startu gry" (pierwsze wylosowanie hasła) potwierdzona. Dokumentacja
gotowa do bramy **G1**.
