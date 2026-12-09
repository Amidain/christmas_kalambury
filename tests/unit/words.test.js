// Testy jednostkowe words.js (T3). Mapowanie U-W1..U-W8 wg test-plan.md §2.1.
// BR-02: liczba haseł nie jest zaszyta — pule budujemy w locie.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseWords, normalizeWord, pickWord, remainingCount } from '../../site/js/words.js';

test('U-W1: parseWords pomija puste linie i linie z # (FR-05, 5.5)', () => {
  const raw = 'bałwan\n\n# komentarz\nchoinka\n   \n#inny';
  assert.deepEqual(parseWords(raw), ['bałwan', 'choinka']);
});

test('U-W2: parseWords normalizuje — trim, scalanie spacji, NFC, małe litery (5.5, BR-01)', () => {
  assert.deepEqual(parseWords('  Święty   Mikołaj  '), ['święty mikołaj']);
});

test('U-W2: normalizeWord — trim/spacje/małe litery', () => {
  assert.equal(normalizeWord('  Lepienie   Pierogów '), 'lepienie pierogów');
});

test('U-W2: normalizeWord — NFC (forma zdekomponowana = skomponowana)', () => {
  assert.equal(normalizeWord('é'), normalizeWord('é'));
});

test('U-W3: parseWords usuwa duplikaty po normalizacji — liczą się raz (5.5)', () => {
  assert.deepEqual(parseWords('Bałwan\nbałwan\n  BAŁWAN  '), ['bałwan']);
});

test('U-W4: pickWord zwraca tylko hasła spoza usedWords (FR-07)', () => {
  const all = ['a', 'b', 'c'];
  for (let r = 0; r < 1; r += 0.1) {
    const w = pickWord(all, ['a', 'b'], () => r);
    assert.equal(w, 'c');
  }
});

test('U-W5: pickWord z wstrzykniętym random — każdy dostępny osiągalny (FR-06)', () => {
  const all = ['a', 'b', 'c', 'd'];
  const used = ['b'];
  // dostępne: [a, c, d]; index = floor(random * 3)
  assert.equal(pickWord(all, used, () => 0), 'a');
  assert.equal(pickWord(all, used, () => 0.4), 'c');
  assert.equal(pickWord(all, used, () => 0.99), 'd');
});

test('U-W6: pickWord zwraca null, gdy brak dostępnych (FR-08)', () => {
  assert.equal(pickWord(['a', 'b'], ['a', 'b'], () => 0), null);
  assert.equal(pickWord([], [], () => 0), null);
});

test('U-W7: remainingCount zwraca poprawną liczbę pozostałych (FR-08)', () => {
  assert.equal(remainingCount(['a', 'b', 'c'], ['a']), 2);
  assert.equal(remainingCount(['a', 'b', 'c'], []), 3);
  assert.equal(remainingCount(['a', 'b'], ['a', 'b']), 0);
});

test('U-W8: parseWords z pustego / samych komentarzy → [] (NFR-09)', () => {
  assert.deepEqual(parseWords(''), []);
  assert.deepEqual(parseWords('# tylko\n#komentarze\n\n   '), []);
});
