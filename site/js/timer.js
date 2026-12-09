// timer.js (czysty rdzeń + cienki sterownik) — T4. Kontrakt: architecture.md §6.3.
// Czas liczony z endsAt-now (NFR-07), nie dekrementacją; uśpiona karta nie opóźnia.

export function remainingMs(endsAt, now) {
  return Math.max(0, endsAt - now);
}

export function formatClock(ms) {
  const totalSec = Math.ceil(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// Cienki sterownik: tyka co ~250 ms, zgłasza onTick(remainingMs); przy <=0 woła
// onExpire() raz i zatrzymuje się. now/schedule wstrzykiwane (set/clear) dla testów.
export function createTicker({ onTick, onExpire, now, schedule }) {
  let timerId = null;
  let expired = false;

  function stop() {
    if (timerId !== null) {
      schedule.clear(timerId);
      timerId = null;
    }
  }

  function tick(endsAt) {
    const ms = remainingMs(endsAt, now());
    onTick(ms);
    if (ms <= 0 && !expired) {
      expired = true;
      onExpire();
      stop();
    }
  }

  function start(endsAt) {
    stop();
    expired = false;
    tick(endsAt); // natychmiastowy pierwszy odczyt
    if (!expired) {
      timerId = schedule.set(() => tick(endsAt), 250);
    }
  }

  return { start, stop };
}
