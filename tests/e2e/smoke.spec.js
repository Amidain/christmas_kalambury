// Smoke test E2E (T1): strona ładuje się i pokazuje widok gry. Pełne scenariusze: E4.
import { test, expect } from '@playwright/test';

test('smoke: strona ładuje widok gry', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#game-view')).toBeVisible();
  await expect(page.locator('.app-title').first()).toHaveText('Świąteczne Kalambury');
});
