// storage.js (efekt uboczny) — T2. Jedyny punkt dostępu do sessionStorage (FR-20, NFR-08).
// Kontrakt: architecture.md §6.4. Odczytuje globalThis.sessionStorage leniwie,
// by działać także, gdy pamięć jest niedostępna (tryb pamięciowy w main.js).

const KEY = 'kalambury.state';
const SCHEMA_VERSION = 1;

function store() {
  return globalThis.sessionStorage;
}

export function isAvailable() {
  try {
    const s = store();
    if (!s) return false;
    const probe = '__kalambury_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function save(state) {
  if (!isAvailable()) return; // NFR-08: brak pamięci → no-op
  try {
    store().setItem(KEY, JSON.stringify(state));
  } catch {
    /* np. QuotaExceeded — zapis pomijany, gra działa dalej */
  }
}

export function load() {
  if (!isAvailable()) return null;
  const raw = store().getItem(KEY);
  if (raw == null) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION) return null; // NFR-08: inna wersja → czysty start
    return parsed;
  } catch {
    return null; // NFR-08: uszkodzone dane → czysty start
  }
}

export function clear() {
  if (!isAvailable()) return;
  try {
    store().removeItem(KEY);
  } catch {
    /* ignorujemy */
  }
}
