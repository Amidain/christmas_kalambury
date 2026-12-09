// T6: responsywność i dostępność (NFR-02, NFR-06, EC-07) + brak błędów konsoli (DoD).
import { test, expect } from '@playwright/test';

const LONG = 'superkalifradalistodekspialidoksusmegadlugiewyrazenie';

async function stubWords(page, words = `${LONG}\nbeta`) {
  await page.route('**/data/hasla.txt', (route) =>
    route.fulfill({ contentType: 'text/plain; charset=utf-8', body: words }));
}

test.use({ viewport: { width: 360, height: 740 } });

test('360 px: brak przewijania poziomego z długą nazwą i hasłem (NFR-02, EC-07)', async ({ page }) => {
  await stubWords(page);
  await page.goto('/');
  await page.fill('#team-name', LONG);
  await page.click('#add-team');
  await page.fill('#team-name', 'Renifery');
  await page.click('#add-team');
  await page.click('#draw-word');

  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1); // brak scrolla poziomego (tolerancja 1 px)
});

test('cele dotykowe ≥ 44 px (NFR-02)', async ({ page }) => {
  await stubWords(page);
  await page.goto('/');
  for (const sel of ['#add-team', '#draw-word', '#finish-game']) {
    const box = await page.locator(sel).boundingBox();
    expect(box.height, `${sel} wysokość`).toBeGreaterThanOrEqual(44);
  }
});

test('brak błędów w konsoli podczas wczytania i rundy (DoD)', async ({ page }) => {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  await stubWords(page);
  await page.goto('/');
  await page.fill('#team-name', 'Elfy');
  await page.click('#add-team');
  await page.fill('#team-name', 'Renifery');
  await page.click('#add-team');
  await page.click('#draw-word');
  await page.locator('#guess-buttons .guess-btn').first().click();

  expect(errors).toEqual([]);
});
