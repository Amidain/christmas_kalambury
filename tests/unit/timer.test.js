// Testy jednostkowe timer.js (T4). Mapowanie U-T1..U-T5 wg test-plan.md §2.3.
// now i schedule (set/clear) wstrzykiwane — testy deterministyczne (ADR-07, NFR-07).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { remainingMs, formatClock, createTicker } from '../../site/js/timer.js';

function fakeSchedule() {
  let fn = null;
  let cleared = false;
  return {
    set: (f) => { fn = f; cleared = false; return 1; },
    clear: () => { cleared = true; fn = null; },
    fire: () => { if (fn) fn(); },
    isCleared: () => cleared,
  };
}

test('U-T1: remainingMs = max(0, endsAt-now) (NFR-07)', () => {
  assert.equal(remainingMs(1000, 400), 600);
  assert.equal(remainingMs(1000, 1000), 0);
  assert.equal(remainingMs(1000, 5000), 0); // nie schodzi poniżej 0
});

test('U-T2: formatClock → M:SS (FR-11)', () => {
  assert.equal(formatClock(0), '0:00');
  assert.equal(formatClock(59_000), '0:59');
  assert.equal(formatClock(90_000), '1:30');
  assert.equal(formatClock(240_000), '4:00');
});

test('U-T3: createTicker woła onTick z malejącym czasem (NFR-07)', () => {
  let t = 0;
  const ticks = [];
  const sch = fakeSchedule();
  const ticker = createTicker({ onTick: (ms) => ticks.push(ms), onExpire: () => {}, now: () => t, schedule: sch });
  ticker.start(1000); // natychmiastowy tick przy t=0 → 1000
  t = 250; sch.fire(); // 750
  t = 500; sch.fire(); // 500
  assert.deepEqual(ticks, [1000, 750, 500]);
});

test('U-T4: createTicker woła onExpire dokładnie raz przy <=0 i zatrzymuje się (FR-12)', () => {
  let t = 0;
  let expires = 0;
  const sch = fakeSchedule();
  const ticker = createTicker({ onTick: () => {}, onExpire: () => { expires += 1; }, now: () => t, schedule: sch });
  ticker.start(1000);
  t = 1000; sch.fire(); // ms=0 → onExpire + stop
  t = 1250; sch.fire(); // już zatrzymany → bez kolejnego onExpire
  assert.equal(expires, 1);
  assert.equal(sch.isCleared(), true);
});

test('U-T5: po przeskoku czasu (uśpiona karta) remainingMs/onTick od razu poprawne (EC-03, NFR-07)', () => {
  let t = 100;
  const ticks = [];
  let expires = 0;
  const sch = fakeSchedule();
  const ticker = createTicker({ onTick: (ms) => ticks.push(ms), onExpire: () => { expires += 1; }, now: () => t, schedule: sch });
  ticker.start(2000); // t=100 → 1900
  t = 10_000; sch.fire(); // skok daleko za endsAt → 0 i wygaśnięcie
  assert.equal(ticks.at(-1), 0);
  assert.equal(expires, 1);
});

test('stop() zatrzymuje tykanie', () => {
  let t = 0;
  const ticks = [];
  const sch = fakeSchedule();
  const ticker = createTicker({ onTick: (ms) => ticks.push(ms), onExpire: () => {}, now: () => t, schedule: sch });
  ticker.start(5000);
  ticker.stop();
  t = 250; sch.fire(); // nic już nie zrobi
  assert.deepEqual(ticks, [5000]);
});
