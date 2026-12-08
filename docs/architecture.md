# Architektura (E2)

| Pole | Wartość |
|---|---|
| Etap | E2 – Architekt |
| Źródło | `SPEC.md` (wersja 1.1 z 08.12.2026), [`requirements.md`](requirements.md) |
| Status | Do akceptacji właściciela (G1) |
| Dokumenty powiązane | [`test-plan.md`](test-plan.md), [`tasks.md`](tasks.md), [`open-questions.md`](open-questions.md) |

Ten dokument utrwala decyzje architektoniczne, diagramy i **kontrakty modułów**,
na których można budować T2/T3/T4 równolegle (`SPEC.md` §11). Nie zawiera kodu
aplikacji — tylko sygnatury i zachowania.

---

## 1. Zasady naczelne

1. **Czysta logika oddzielona od efektów ubocznych** (ADR-02). `state.js`,
   `words.js`, `timer.js` nie dotykają DOM, `sessionStorage`, `Date.now()`,
   `Math.random()` ani `fetch` — zależności te są **wstrzykiwane**. Dzięki temu
   testy jednostkowe (`node --test`) działają bez przeglądarki.
2. **Stan niemutowalny na granicy akcji.** Akcje w `state.js` przyjmują stan
   i zwracają **nowy** stan; nie modyfikują wejścia w miejscu. Upraszcza to
   zapis/odczyt i cofanie.
3. **Jeden kierunek przepływu** (`SPEC.md` §5.2):
   `zdarzenie UI → akcja w state.js → nowy stan → storage.save → ui.render`.
4. **Ścieżki względne** (NFR-01) — brak odwołań z korzenia domeny.
5. **Bez `innerHTML`** (NFR-05) — tekst zawsze przez `textContent`.

## 2. Diagram komponentów

```mermaid
flowchart LR
    subgraph Publikowane [site/ - publikowane]
        HTML[index.html]
        CSS[styles.css]
        TXT[(data/hasla.txt)]
        subgraph JS [js/]
            MAIN[main.js<br/>spięcie modułów]
            UI[ui.js<br/>render + zdarzenia]
            STATE[state.js<br/>czysta logika]
            WORDS[words.js<br/>parsowanie + losowanie]
            TIMER[timer.js<br/>odliczanie z endsAt]
            STORAGE[storage.js<br/>sessionStorage]
        end
    end

    HTML --> MAIN
    MAIN --> UI
    MAIN --> WORDS
    MAIN --> STORAGE
    MAIN --> TIMER
    UI -->|akcje| STATE
    UI -->|render czyta| STATE
    MAIN -->|save/load| STORAGE
    WORDS -->|fetch tekst| TXT
    STATE -. bez efektów ubocznych .- WORDS

    classDef pure fill:#e6f7e6,stroke:#2e7d32;
    classDef sideeffect fill:#fdeaea,stroke:#c62828;
    class STATE,WORDS,TIMER pure;
    class UI,STORAGE,MAIN sideeffect;
```

**Legenda:** zielone moduły są czyste (testowalne bez przeglądarki), czerwone
mają efekty uboczne (DOM, storage, fetch, czas).

## 3. Przepływ danych (jedno zdarzenie)

```mermaid
sequenceDiagram
    participant U as Użytkownik
    participant UI as ui.js
    participant S as state.js (czysty)
    participant ST as storage.js
    participant R as ui.render

    U->>UI: klik / Enter / wybór
    UI->>S: action(prevState, payload, deps)
    S-->>UI: newState (nowy obiekt)
    UI->>ST: save(newState)
    UI->>R: render(newState)
    R-->>U: zaktualizowany widok
```

`deps` to wstrzykiwane zależności niedeterministyczne: `{ now, random }`
(i w losowaniu — źródło słów). Pozwala to testom podać sterowany zegar i generator.

## 4. Maszyna stanów rundy

Zgodna ze `SPEC.md` §5.4. `round.status` ∈ {IDLE, RUNNING, TIME_UP};
`gameStatus` ∈ {PLAYING, FINISHED}.

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> RUNNING: Wygeneruj hasło<br/>(≥2 druż., pula niepusta)
    RUNNING --> RUNNING: Wygeneruj hasło<br/>(po 10 s, pula niepusta)<br/>= pominięcie, bez punktu
    TIME_UP --> RUNNING: Wygeneruj hasło<br/>(pula niepusta)
    RUNNING --> TIME_UP: czas ≤ 0<br/>(komunikat, dźwięk)
    RUNNING --> IDLE: wybór drużyny (+1)<br/>lub Nikt nie zgadł
    TIME_UP --> IDLE: wybór drużyny (+1)<br/>lub Nikt nie zgadł

    note right of IDLE
        word/drawnAt/endsAt = null
        Blokada 10 s nie obowiązuje
    end note
```

**Przekrojowo — fazy gry (`gameStatus` + `gameStarted`):**

Decyzja OQ-02 (BR-08) wprowadza **fazę przygotowania**, w której edytuje się
skład drużyn. Fazę rozróżnia flaga `gameStarted` przy `gameStatus = PLAYING`.

```mermaid
stateDiagram-v2
    [*] --> Setup
    state "PLAYING · gameStarted=false<br/>(przygotowanie: edycja drużyn)" as Setup
    state "PLAYING · gameStarted=true<br/>(gra trwa: skład zablokowany)" as InProgress
    state "FINISHED<br/>(podsumowanie)" as Finished

    Setup --> InProgress: Wygeneruj hasło<br/>(pierwszy raz = START GRY)<br/>gameStarted:=true
    Setup --> Finished: Zakończ grę (≥2 druż.)
    InProgress --> Finished: Zakończ grę<br/>round→IDLE, bez punktu
    Finished --> Setup: Nowa gra<br/>punkty=0, lastAward=null,<br/>round→IDLE, gameStarted:=false
```

- W fazie przygotowania (`gameStarted=false`) dozwolone są `addTeam` / `removeTeam`
  (BR-08); runda jest zawsze IDLE, punkty = 0.
- Pierwsze `drawWord` w grze ustawia `gameStarted=true` (start gry); od tej chwili
  skład jest zablokowany aż do „Nowej gry".

**Reguły dodatkowe:**

- Każda kombinacja spoza tabeli jest **ignorowana** (no-op).
- Po odświeżeniu: jeśli `RUNNING` i `endsAt` minął → `TIME_UP` bez dźwięku.
- Blokada 10 s wynika z `drawnAt` (nie z osobnego licznika): aktywna gdy
  `status = RUNNING` i `now - drawnAt < 10000`; znika też po rozstrzygnięciu rundy.
- Ponieważ min. runda = 120 s > 10 s, blokada zawsze wygasa w RUNNING i nigdy
  nie nakłada się na TIME_UP (BR-05).

## 5. Model danych

Klucz `sessionStorage`: `kalambury.state`. Kształt wg `SPEC.md` §5.3:

```jsonc
{
  "schemaVersion": 1,
  "gameStatus": "PLAYING",                 // PLAYING | FINISHED
  "gameStarted": false,                    // BR-08: true po 1. losowaniu w grze
  "teams": [{ "id": "t1", "name": "Renifery", "score": 0 }],
  "durationSec": 120,                       // 120 | 180 | 240
  "usedWords": ["bałwan"],                  // tekst znormalizowany, nie numer linii
  "round": {
    "status": "RUNNING",                    // IDLE | RUNNING | TIME_UP
    "word": "bałwan",                        // null w IDLE
    "drawnAt": 1796999880000,                // null w IDLE
    "endsAt": 1797000000000,                 // null w IDLE
    "wordHidden": false
  },
  "lastAward": null,                         // { "teamId": "t1" } | null
  "soundEnabled": true
}
```

> **Uwaga:** pole `gameStarted` to **rozszerzenie modelu z `SPEC.md` §5.3**,
> wprowadzone decyzją właściciela OQ-02 (BR-08). `schemaVersion` pozostaje `1`
> (schemat nie był jeszcze wdrożony); starsze/niekompletne zapisy bez tego pola
> i tak odrzuca `storage.load` (NFR-08), więc brak ryzyka migracji.

**Niezmienniki:**

- `teams.length` ∈ [0, 8]; `name` unikalna po normalizacji; `id` nigdy
  powtórnie nieużyty (BR-07).
- W `IDLE`: `word = drawnAt = endsAt = null`.
- `usedWords` zawiera znormalizowany tekst (BR-01) — zmiana pliku nie psuje sesji.
- `lastAward.teamId` zawsze wskazuje istniejącą drużynę — usuwać drużyny można
  tylko w fazie przygotowania, gdy `lastAward == null`, więc EC-06 nie wymaga
  obsługi (decyzja OQ-08).
- `durationSec` ∈ {120, 180, 240}.
- **`gameStarted = false` ⇒ `round.status = IDLE` i wszystkie `score = 0`** (faza
  przygotowania). Edycja składu (`addTeam`/`removeTeam`) dozwolona **tylko** gdy
  `gameStarted = false` (BR-08).

## 6. Kontrakty modułów

Sygnatury są wiążące dla T2/T3/T4. Wszystkie funkcje logiki są **czyste**
(bez efektów ubocznych). Składnia: ES modules.

### 6.1 `words.js` (czysty) — T3

Parsowanie i losowanie haseł. Nie wykonuje `fetch` (robi to `main.js`), dostaje
surowy tekst pliku.

```
parseWords(rawText: string) -> string[]
  // Dzieli po liniach; pomija puste i zaczynające się od '#'.
  // Normalizuje KAŻDE hasło przez normalizeWord i usuwa duplikaty (pierwsze wystąpienie).
  // Zwraca listę unikalnych, znormalizowanych haseł (kolejność z pliku).
  // Źródło: FR-05, 5.5, BR-01, BR-02.

normalizeWord(word: string) -> string
  // trim, scalenie wielokrotnych spacji w jedną, Unicode NFC, małe litery pl-PL.
  // Źródło: 5.5, BR-01.

pickWord(allWords: string[], usedWords: string[], random: () => number) -> string | null
  // Zwraca losowe hasło z allWords \ usedWords z równym prawdopodobieństwem.
  // random() wstrzykiwane (domyślnie Math.random w main.js).
  // Zwraca null, gdy brak dostępnych haseł (pula wyczerpana).
  // Źródło: FR-06, FR-07, FR-08.

remainingCount(allWords: string[], usedWords: string[]) -> number
  // Liczba haseł pozostałych do wylosowania (do blokady przycisku, FR-08).
```

### 6.2 `state.js` (czysty) — T2

Stan i akcje. Każda akcja: `(state, payload, deps) -> newState`. `deps`
zawiera `now: () => number` i w razie potrzeby `random`/pulę słów — wstrzykiwane.
Akcje nie zapisują stanu; robi to warstwa wywołująca (`ui.js`/`main.js`).

```
createInitialState() -> State
  // Pusty, poprawny stan: brak drużyn, durationSec=120, round IDLE,
  // gameStatus=PLAYING, gameStarted=false, soundEnabled=true, usedWords=[],
  // lastAward=null.

// --- Drużyny ---
addTeam(state, { name }) -> { state, error? }
  // Waliduje (FR-02, FR-03: max 8). Zwraca nowy stan lub kod/komunikat błędu.
  // Dozwolone TYLKO w fazie przygotowania: odrzuca, gdy gameStarted==true
  // (FR-04, BR-08) -> error 'GAME_STARTED'.
removeTeam(state, { teamId }) -> State
  // Usuwa drużynę. Dozwolone TYLKO gdy gameStarted==false (FR-04, BR-08);
  // inaczej no-op. W fazie przygotowania lastAward zawsze == null, więc EC-06
  // nie wymaga osobnej obsługi (decyzja OQ-08).

// --- Czas rundy ---
setDuration(state, { durationSec }) -> State
  // Tylko gdy round.status == IDLE (FR-10). durationSec ∈ {120,180,240}.

// --- Runda ---
canDraw(state, { remaining }) -> boolean
  // true, gdy można losować: ≥2 drużyny, pula niepusta, nie trwa blokada 10 s
  // w RUNNING. Uwzględnia FR-03, FR-08, FR-23.
drawWord(state, { word, now }) -> State
  // IDLE/RUNNING/TIME_UP -> RUNNING. Dopisuje word do usedWords, ustawia
  // round.word/drawnAt(now)/endsAt(now+durationSec*1000), wordHidden=false,
  // lastAward=null. Przy pierwszym losowaniu w grze ustawia gameStarted=true
  // (START GRY, BR-08 — od tej chwili skład zablokowany).
  // Z RUNNING = pominięcie bez punktu (FR-13).
  // Hasło losuje warstwa wywołująca (words.pickWord) i podaje jako payload.
timeUp(state) -> State
  // RUNNING -> TIME_UP, gdy czas <= 0 (wywoływane przez timer.js). No-op indziej.
awardPoint(state, { teamId }) -> State
  // RUNNING/TIME_UP -> IDLE. +1 pkt drużynie, lastAward={teamId},
  // czyści round.word/drawnAt/endsAt. No-op, jeśli runda już IDLE (EC-02, FR-16).
noOneGuessed(state) -> State
  // RUNNING/TIME_UP -> IDLE bez punktu, lastAward=null (FR-17).
undoLastAward(state) -> State
  // Cofanie tylko gdy round.status==IDLE i lastAward!=null (FR-19).
  // Odejmuje punkt, lastAward=null.
toggleWordHidden(state) -> State        // FR-09
toggleSound(state) -> State             // FR-14

// --- Gra ---
finishGame(state) -> State
  // Dowolny stan -> gameStatus=FINISHED, round.status=IDLE (runda przerwana bez
  // punktu). Dozwolone tylko przy >=2 drużynach (FR-24). No-op przy <2.
newGame(state) -> State
  // FINISHED -> PLAYING. score=0 wszystkim, lastAward=null, round IDLE,
  // gameStarted=false (powrót do fazy przygotowania, skład znów edytowalny — BR-08).
  // teams i usedWords bez zmian (FR-22, Q3).

// --- Ranking (do podsumowania) ---
getRanking(state) -> Array<{ team, place, isWinner }>
  // Sortuje malejąco wg score; miejsca 1,1,3 (BR-03); isWinner=true dla
  // najwyższego score, ale false dla wszystkich gdy max score==0 (BR-04/OQ-01).
```

**Kształt błędu `addTeam`:** `{ error: { code: 'EMPTY'|'TOO_LONG'|'DUPLICATE'|'MAX_TEAMS'|'GAME_STARTED' } }`.
Tekst komunikatu dobiera `ui.js` z listy tekstów (OQ-06).

### 6.3 `timer.js` (czysty rdzeń + cienki sterownik) — T4

Liczy czas z `endsAt` (NFR-07), nie dekrementacją.

```
remainingMs(endsAt: number, now: number) -> number
  // max(0, endsAt - now). Czysta funkcja.
formatClock(ms: number) -> string
  // "M:SS" (np. 90000 -> "1:30"). Czysta funkcja.
createTicker({ onTick, onExpire, now, schedule }) -> { start(endsAt), stop() }
  // Cienki sterownik: co ~250 ms wywołuje onTick(remainingMs); gdy <=0 -> onExpire()
  // raz i stop(). now/schedule (setInterval/clearInterval) wstrzykiwane dla testów.
  // Nie trzyma logiki gry — tylko tyka i zgłasza.
```

### 6.4 `storage.js` (efekt uboczny) — T2

Pojedyncze miejsce dostępu do `sessionStorage` (FR-20, NFR-08).

```
isAvailable() -> boolean
  // Wykrywa dostępność sessionStorage (try/catch na zapis-odczyt-usuń).
save(state) -> void
  // Serializuje do klucza "kalambury.state". No-op jeśli !isAvailable().
load() -> State | null
  // Odczyt + parse + walidacja schematu. Zwraca null, gdy brak danych,
  // błąd parsowania lub schemaVersion != 1 (NFR-08: czysty start bez błędu).
clear() -> void
```

Po `load()` zwracającym poprawny stan, `main.js` uzgadnia runtime:
`RUNNING` z minionym `endsAt` → `timeUp` (5.4).

### 6.5 `ui.js` (efekt uboczny) — T5

Render i obsługa zdarzeń. Jedyny moduł dotykający DOM. Tekst zawsze przez
`textContent` (NFR-05).

```
render(state, { remainingMs }) -> void
  // Rysuje widok gry lub podsumowania wg gameStatus. Zarządza stanami
  // disabled przycisków (FR-03,08,10,15,23,24), komunikatami i dostępnością.
bindEvents({ dispatch }) -> void
  // Podpina zdarzenia DOM do dispatch(actionName, payload). Enter == "Dodaj".
```

### 6.6 `main.js` (kompozycja) — T5

Spina moduły i trzyma jedyny egzemplarz stanu w czasie działania.

```
Odpowiedzialności:
- fetch('data/hasla.txt') (ścieżka WZGLĘDNA, NFR-01) -> words.parseWords
  (błąd/pusty -> komunikat + ponowienie, NFR-09).
- storage.load() lub words... createInitialState(); uzgodnienie RUNNING/TIME_UP.
- dispatch(action, payload): woła state.<action> z deps {now, random},
  następnie storage.save(newState) i ui.render(newState).
- start/stop timer.createTicker na wejściu/wyjściu z RUNNING; onExpire -> dispatch('timeUp').
- Pętla: zdarzenie UI -> akcja -> nowy stan -> save -> render.
```

## 7. Macierz: ADR → wymagania

| ADR | Decyzja | Wspiera |
|---|---|---|
| ADR-01 | Vanilla HTML/CSS/JS, ES modules, bez budowania | NFR-01, NFR-04 |
| ADR-02 | Logika oddzielona od DOM/storage/zegara | §9 testy, NFR-07 |
| ADR-03 | Hasła w pliku tekstowym, jedno na linię | FR-05, 5.5 |
| ADR-04 | `node --test` + Playwright | §9 testy |
| ADR-05 | GitHub Actions → Pages (publikacja po testach) | §10 |

## 8. Decyzje architektoniczne uzupełniające (E2)

| ADR | Decyzja | Uzasadnienie |
|---|---|---|
| ADR-06 | Akcje `state.js` zwracają nowy stan (niemutowalnie) | Prostsze cofanie (FR-19), zapis i testy porównujące stan. |
| ADR-07 | Niedeterminizm (`now`, `random`, źródło słów) wstrzykiwany jako `deps` | Testy z sterowanym zegarem i generatorem (§9), NFR-07. |
| ADR-08 | Blokada 10 s wyliczana z `drawnAt`, bez osobnego pola | Przeżywa odświeżenie bez skracania (FR-23, AC-15). |
| ADR-09 | `timer.js` tyka co ~250 ms, ale czas liczy z `endsAt-now` | Płynny `M:SS` bez dryfu; uśpiona karta nie opóźnia (NFR-07, EC-03). |
| ADR-10 | Jedna lista tekstów UI w `ui.js`/stałej | Spójny polski; łatwa korekta przy G1/G2 (OQ-06). |
| ADR-11 | `id` drużyny z rosnącego licznika w stanie (np. `t{n}`) | Niepowtarzalność po usunięciach (BR-07), bez `Math.random` w logice. |
| ADR-12 | Faza gry przez flagę `gameStarted` (nie przez rozszerzanie `gameStatus`) | Realizuje OQ-02/BR-08 (blokada składu po starcie) minimalnie — zachowuje 2-stanowy `gameStatus` z `SPEC.md` §5.3. |

## 9. Zgodność z wymaganiami niefunkcjonalnymi

| NFR | Jak realizowane architektonicznie |
|---|---|
| NFR-01 | Tylko `site/` publikowane; `fetch` i linki względne; brak ścieżek od `/`. |
| NFR-02 | CSS mobile-first; render dba o cele ≥44 px i duży timer/hasło (T6). |
| NFR-04 | Zero zależności runtime; devDeps (`node:test`, Playwright) tylko lokalnie. |
| NFR-05 | `ui.js` wyłącznie `textContent`; brak `innerHTML`. |
| NFR-06 | Etykiety pól, focus, kontrast, koniec czasu także wizualnie/tekstowo (T6). |
| NFR-07 | `timer.remainingMs(endsAt, now)`; brak dekrementacji licznika. |
| NFR-08 | `storage.isAvailable`/`load` → tryb pamięciowy + ostrzeżenie; zły schemat → `null` → czysty start. |
| NFR-09 | `main.js` obsługuje błąd/pusty `hasla.txt` komunikatem + ponowieniem. |
