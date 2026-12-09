// words.js (czysty) — T3. Parsowanie i losowanie haseł. Kontrakt: architecture.md §6.1.
// Nie wykonuje fetch (robi to main.js); dostaje surowy tekst pliku.

export function normalizeWord(word) {
  // NFC, scalenie białych znaków w jedną spację, trim, małe litery pl-PL (5.5, BR-01).
  return String(word)
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('pl-PL');
}

export function parseWords(rawText) {
  const seen = new Set();
  const result = [];
  for (const line of String(rawText).split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue; // 5.5: puste i komentarze
    const word = normalizeWord(trimmed);
    if (word === '' || seen.has(word)) continue; // dedup po normalizacji
    seen.add(word);
    result.push(word);
  }
  return result;
}

export function pickWord(allWords, usedWords, random) {
  const used = new Set(usedWords);
  const available = allWords.filter((w) => !used.has(w));
  if (available.length === 0) return null; // FR-08: pula wyczerpana
  const index = Math.floor(random() * available.length); // równy rozkład (FR-06)
  return available[index];
}

export function remainingCount(allWords, usedWords) {
  const used = new Set(usedWords);
  return allWords.filter((w) => !used.has(w)).length;
}
