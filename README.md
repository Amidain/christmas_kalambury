# Kalambury

Prosta aplikacja webowa wspierająca grę w kalambury na żywo, na **jednym współdzielonym
urządzeniu** (telefon, tablet, laptop). Aplikacja losuje hasło, odlicza czas rundy i liczy
punkty drużyn. Pokazywanie i zgadywanie odbywa się poza aplikacją.

Pełny zakres i wymagania: [`SPEC.md`](SPEC.md). Dokumentacja projektowa: [`docs/`](docs/).

- **Stos:** vanilla HTML + CSS + JavaScript (ES modules), bez frameworka i bez etapu budowania.
- **Hosting:** GitHub Pages (wyłącznie pliki statyczne z katalogu `site/`).
- **Zależności uruchomieniowe:** brak. Zależności deweloperskie służą tylko do testów.

## Struktura

```
site/                  # to i tylko to jest publikowane
├── index.html
├── styles.css
├── data/hasla.txt     # lista haseł (edytowalna bez zmian w kodzie)
└── js/                # main, state, words, timer, storage, ui
tests/{unit,e2e}/      # node --test oraz Playwright
docs/                  # wymagania, architektura, plan testów, zadania
.github/workflows/     # deploy.yml — testy i publikacja na Pages
```

## Uruchomienie lokalne

Moduły ES i `fetch` nie działają z `file://` — potrzebny jest serwer HTTP.

```bash
npm install          # jednorazowo (zależności deweloperskie)
npm run serve        # serwuje site/ na http://localhost:3000
```

## Testy

```bash
npm run test:unit                    # logika: node --test (bez przeglądarki)
npx playwright install chromium      # jednorazowo, przed pierwszym E2E
npm run test:e2e                     # scenariusze E2E (Playwright)
```

Testy jednostkowe są deterministyczne — czas i losowość są wstrzykiwane, więc nie czekają
na upływ minut. Testy E2E same uruchamiają lokalny serwer `site/` (patrz
[`playwright.config.js`](playwright.config.js)).

## Podmiana listy haseł

Hasła są w [`site/data/hasla.txt`](site/data/hasla.txt) — **zmiana nie wymaga dotykania kodu**.

- UTF-8, jedno hasło na linię (może zawierać spacje).
- Puste linie oraz linie zaczynające się od `#` są pomijane.
- Normalizacja do porównań: `trim`, scalenie wielokrotnych spacji, Unicode NFC,
  małe litery (`pl-PL`). Duplikaty liczą się raz.
- Liczba haseł nie jest zaszyta w kodzie — wystarczy podmienić plik i wypchnąć na `main`.

Plik w repozytorium zawiera listę testową. Docelową listę dostarcza właściciel (etap H1).

## Publikacja (GitHub Pages)

Publikacja jest automatyczna: [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)
na każdy push do `main` uruchamia testy (jednostkowe + E2E), a po ich przejściu publikuje
katalog `site/` na GitHub Pages. Pull requesty do `main` uruchamiają same testy (bez publikacji).

Serwis działa pod podścieżką `https://<user>.github.io/<repo>/`, dlatego wszystkie ścieżki
w kodzie są **względne**.

### Kroki ręczne właściciela (jednorazowo)

1. Repozytorium musi być **publiczne** (darmowy plan Pages tego wymaga — plik z hasłami
   również będzie publiczny).
2. **Settings → Pages → Source:** wybierz **GitHub Actions**.
3. Wypchnij zmiany na `main` (lub uruchom workflow ręcznie: zakładka **Actions →
   Deploy to GitHub Pages → Run workflow**). Pierwszy udany przebieg opublikuje serwis.
4. Po publikacji wykonaj **AC-12**: otwórz adres Pages na telefonie — strona działa,
   brak błędów 404 i błędów w konsoli.

## Mapa pracy

Projekt realizowany etapami wg [`SPEC.md` §11](SPEC.md). Kod aplikacji (E3, zadania T1–T6)
jest gotowy i pokryty testami; niniejsza konfiguracja wdrożenia to etap E5.
