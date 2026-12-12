// Integracja T5 (ui.js + main.js). Weryfikuje spięcie pętli UI→akcja→render.
// Pełna macierz E2E-1..E2E-17 powstaje w E4. Hasła stubowane dla determinizmu.
import { test, expect } from '@playwright/test';

const WORDS = 'alfa\nbeta\ngamma';

async function stubWords(page, words = WORDS) {
  await page.route('**/data/hasla.txt', (route) =>
    route.fulfill({ contentType: 'text/plain; charset=utf-8', body: words }));
}

async function addTeam(page, name) {
  await page.fill('#team-name', name);
  await page.click('#add-team');
}

test('pełny przepływ: 2 drużyny → losowanie → punkt → podsumowanie ze zwycięzcą (AC-01,08,16)', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await stubWords(page);
  await page.goto('/');

  await addTeam(page, 'Elfy');
  await addTeam(page, 'Renifery');
  await expect(page.locator('#scoreboard li')).toHaveCount(2);

  await page.click('#draw-word');
  await expect(page.locator('#word')).not.toBeEmpty();

  await page.locator('#guess-buttons .guess-btn', { hasText: 'Elfy' }).click();
  await expect(page.locator('#scoreboard li', { hasText: 'Elfy' }).locator('.team-score')).toHaveText('1');

  await page.click('#finish-game');
  await expect(page.locator('#summary-view')).toBeVisible();
  await expect(page.locator('#ranking li').first()).toContainText('Elfy');
  await expect(page.locator('#ranking li').first()).toContainText('★');
});

test('cofnięcie punktu przywraca rundę i pozwala przypisać właściwej drużynie (FR-19)', async ({ page }) => {
  await stubWords(page);
  await page.goto('/');
  await addTeam(page, 'Elfy');
  await addTeam(page, 'Renifery');

  await page.click('#draw-word');
  const word = await page.locator('#word').textContent();

  // pomyłka: punkt dla Elfów
  await page.locator('#guess-buttons .guess-btn', { hasText: 'Elfy' }).click();
  await expect(page.locator('#scoreboard li', { hasText: 'Elfy' }).locator('.team-score')).toHaveText('1');
  await expect(page.locator('#guess-buttons .guess-btn').first()).toBeDisabled();

  // cofnięcie: punkt wraca, hasło i przyciski drużyn znów aktywne
  await page.click('#undo-award');
  await expect(page.locator('#scoreboard li', { hasText: 'Elfy' }).locator('.team-score')).toHaveText('0');
  await expect(page.locator('#word')).toHaveText(word);
  await expect(page.locator('#guess-buttons .guess-btn').first()).toBeEnabled();
  await expect(page.locator('#undo-award')).toBeDisabled();

  // ponowne przypisanie właściwej drużynie
  await page.locator('#guess-buttons .guess-btn', { hasText: 'Renifery' }).click();
  await expect(page.locator('#scoreboard li', { hasText: 'Renifery' }).locator('.team-score')).toHaveText('1');
  await expect(page.locator('#scoreboard li', { hasText: 'Elfy' }).locator('.team-score')).toHaveText('0');
});

test('1 drużyna: przycisk losowania nieaktywny z powodem (AC-03)', async ({ page }) => {
  await stubWords(page);
  await page.goto('/');
  await addTeam(page, 'Sami');
  await expect(page.locator('#draw-word')).toBeDisabled();
  await expect(page.locator('#pool-message')).toBeVisible();
  await expect(page.locator('#pool-message')).toContainText('2 drużyny');
});

test('blokada 10 s z odliczaniem, potem aktywny (AC-13)', async ({ page }) => {
  await stubWords(page);
  await page.clock.install();
  await page.goto('/');
  await addTeam(page, 'Elfy');
  await addTeam(page, 'Renifery');

  await page.click('#draw-word');
  await expect(page.locator('#draw-word')).toBeDisabled();
  await expect(page.locator('#draw-word')).toContainText(/\(\d+\)/);

  await page.clock.fastForward('00:10');
  await expect(page.locator('#draw-word')).toBeEnabled();
  await expect(page.locator('#draw-word')).toHaveText('Wygeneruj nowe hasło');
});

test('nazwa z HTML wyświetlana jako tekst (EC-04, NFR-05)', async ({ page }) => {
  await stubWords(page);
  await page.goto('/');
  await addTeam(page, '<img src=x onerror=alert(1)>');
  const name = page.locator('#scoreboard .team-name');
  await expect(name).toHaveText('<img src=x onerror=alert(1)>');
  await expect(page.locator('#scoreboard img')).toHaveCount(0);
});

test('wyczerpanie puli: przycisk nieaktywny + komunikat (AC-04)', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await stubWords(page, 'jedyne');
  await page.clock.install();
  await page.goto('/');
  await addTeam(page, 'Elfy');
  await addTeam(page, 'Renifery');

  await page.click('#draw-word'); // jedyne hasło
  await page.clock.fastForward('00:11');
  await page.locator('#no-one-guessed').click(); // runda IDLE, pula pusta

  await expect(page.locator('#draw-word')).toBeDisabled();
  await expect(page.locator('#pool-message')).toContainText('Wykorzystano wszystkie hasła');
});
