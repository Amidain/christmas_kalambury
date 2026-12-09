// Testy jednostkowe storage.js (T2). Mapowanie U-ST1..U-ST4 wg test-plan.md §2.4.
// storage.js używa globalThis.sessionStorage; tu podstawiamy atrapę (brak przeglądarki).
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../../site/js/state.js';
import { isAvailable, save, load, clear } from '../../site/js/storage.js';

const KEY = 'kalambury.state';

function fakeStorage() {
  const m = new Map();
  return {
    _m: m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
  };
}
const throwingStorage = {
  getItem() { throw new Error('nope'); },
  setItem() { throw new Error('nope'); },
  removeItem() { throw new Error('nope'); },
};

afterEach(() => { delete globalThis.sessionStorage; });

test('U-ST1: save+load round-trip zachowuje stan (FR-20, FR-21)', () => {
  globalThis.sessionStorage = fakeStorage();
  const s = createInitialState();
  s.teams = [{ id: 't1', name: 'Elfy', score: 3 }];
  save(s);
  assert.deepEqual(load(), s);
});

test('U-ST2: load z uszkodzonym JSON → null, bez wyjątku (NFR-08)', () => {
  const fake = fakeStorage();
  fake.setItem(KEY, '{nie-json');
  globalThis.sessionStorage = fake;
  assert.equal(load(), null);
});

test('U-ST3: load z schemaVersion != 1 → null (NFR-08)', () => {
  const fake = fakeStorage();
  fake.setItem(KEY, JSON.stringify({ ...createInitialState(), schemaVersion: 2 }));
  globalThis.sessionStorage = fake;
  assert.equal(load(), null);
});

test('U-ST3b: load gdy brak danych → null (NFR-08)', () => {
  globalThis.sessionStorage = fakeStorage();
  assert.equal(load(), null);
});

test('U-ST4: isAvailable false → save/clear to no-op bez wyjątku (NFR-08)', () => {
  globalThis.sessionStorage = throwingStorage;
  assert.equal(isAvailable(), false);
  assert.doesNotThrow(() => save(createInitialState()));
  assert.doesNotThrow(() => clear());
  assert.equal(load(), null);
});

test('U-ST4b: brak sessionStorage → isAvailable false, load null (NFR-08)', () => {
  delete globalThis.sessionStorage;
  assert.equal(isAvailable(), false);
  assert.equal(load(), null);
});

test('clear usuwa zapis (FR-20)', () => {
  globalThis.sessionStorage = fakeStorage();
  save(createInitialState());
  clear();
  assert.equal(load(), null);
});
