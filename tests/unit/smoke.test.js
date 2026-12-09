// Smoke test (T1): szkielet node --test działa i moduły gry się importują.
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('smoke: node --test działa', () => {
  assert.equal(1 + 1, 2);
});

test('smoke: moduły gry dają się zaimportować', async () => {
  const state = await import('../../site/js/state.js');
  const words = await import('../../site/js/words.js');
  const timer = await import('../../site/js/timer.js');
  const storage = await import('../../site/js/storage.js');

  assert.equal(typeof state.createInitialState, 'function');
  assert.equal(typeof words.parseWords, 'function');
  assert.equal(typeof timer.remainingMs, 'function');
  assert.equal(typeof storage.load, 'function');
});
