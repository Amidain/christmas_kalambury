// state.js (czysty) — T2. Stan i akcje gry. Kontrakt: architecture.md §6.2, model §5.
// Akcje: (state, payload) -> newState (lub { state, error } dla addTeam).
// Niemutujące (ADR-06); niedeterminizm (now) wstrzykiwany w payloadzie (ADR-07).

const MIN_TEAMS = 2;
const MAX_TEAMS = 8;
const MAX_NAME = 30;
const DURATIONS = [120, 180, 240];
const LOCK_MS = 10_000;

const nameKey = (name) => name.trim().toLocaleLowerCase('pl-PL');
const idleRound = () => ({ status: 'IDLE', word: null, drawnAt: null, endsAt: null, wordHidden: false });
const isLive = (status) => status === 'RUNNING' || status === 'TIME_UP';

export function createInitialState() {
  return {
    schemaVersion: 1,
    gameStatus: 'PLAYING',
    gameStarted: false,
    teams: [],
    durationSec: 120,
    usedWords: [],
    round: idleRound(),
    lastAward: null,
    soundEnabled: true,
    nextTeamNo: 1, // ADR-11: rosnący licznik id (BR-07 — id nigdy nie reużyte)
  };
}

// --- Drużyny ---
export function addTeam(state, { name } = {}) {
  if (state.gameStarted) return { state, error: { code: 'GAME_STARTED' } }; // BR-08
  const trimmed = String(name ?? '').trim();
  if (trimmed.length === 0) return { state, error: { code: 'EMPTY' } };
  if (trimmed.length > MAX_NAME) return { state, error: { code: 'TOO_LONG' } };
  if (state.teams.length >= MAX_TEAMS) return { state, error: { code: 'MAX_TEAMS' } };
  if (state.teams.some((t) => nameKey(t.name) === nameKey(trimmed))) {
    return { state, error: { code: 'DUPLICATE' } };
  }
  const team = { id: `t${state.nextTeamNo}`, name: trimmed, score: 0 };
  return {
    state: { ...state, teams: [...state.teams, team], nextTeamNo: state.nextTeamNo + 1 },
    error: null,
  };
}

export function removeTeam(state, { teamId } = {}) {
  if (state.gameStarted) return state; // BR-08: skład zablokowany po starcie
  return { ...state, teams: state.teams.filter((t) => t.id !== teamId) };
}

// --- Czas rundy ---
export function setDuration(state, { durationSec } = {}) {
  if (state.round.status !== 'IDLE') return state; // FR-10: zmiana tylko poza rundą
  if (!DURATIONS.includes(durationSec)) return state;
  return { ...state, durationSec };
}

// --- Runda ---
export function canDraw(state, { remaining, now } = {}) {
  if (state.gameStatus !== 'PLAYING') return false;
  if (state.teams.length < MIN_TEAMS) return false; // FR-03
  if (!(remaining > 0)) return false; // FR-08
  if (state.round.status === 'RUNNING' && now - state.round.drawnAt < LOCK_MS) return false; // FR-23
  return true;
}

export function drawWord(state, { word, now } = {}) {
  if (state.gameStatus !== 'PLAYING' || word == null) return state;
  const usedWords = state.usedWords.includes(word)
    ? state.usedWords
    : [...state.usedWords, word];
  return {
    ...state,
    gameStarted: true, // BR-08: pierwsze losowanie = START GRY
    usedWords,
    round: { status: 'RUNNING', word, drawnAt: now, endsAt: now + state.durationSec * 1000, wordHidden: false },
    lastAward: null,
  };
}

export function timeUp(state) {
  if (state.round.status !== 'RUNNING') return state; // §5.4: tylko RUNNING→TIME_UP
  return { ...state, round: { ...state.round, status: 'TIME_UP' } };
}

export function awardPoint(state, { teamId } = {}) {
  if (!isLive(state.round.status)) return state; // EC-02: no-op gdy runda już IDLE
  if (!state.teams.some((t) => t.id === teamId)) return state;
  return {
    ...state,
    teams: state.teams.map((t) => (t.id === teamId ? { ...t, score: t.score + 1 } : t)),
    round: idleRound(),
    // Zapamiętaj rundę sprzed przyznania, by cofnięcie przywróciło hasło i pozwoliło
    // wskazać właściwą drużynę zamiast tracić punkt bezpowrotnie (FR-19 — „na wypadek pomyłki").
    lastAward: { teamId, round: state.round },
  };
}

export function noOneGuessed(state) {
  if (!isLive(state.round.status)) return state;
  return { ...state, round: idleRound(), lastAward: null };
}

export function undoLastAward(state) {
  if (state.round.status !== 'IDLE' || state.lastAward == null) return state; // FR-19
  const { teamId, round } = state.lastAward;
  return {
    ...state,
    teams: state.teams.map((t) => (t.id === teamId ? { ...t, score: Math.max(0, t.score - 1) } : t)),
    round: round ?? state.round, // przywróć rundę „na żywo" (stan zapisany sprzed upgrade'u: brak → bez zmian)
    lastAward: null,
  };
}

export function toggleWordHidden(state) {
  return { ...state, round: { ...state.round, wordHidden: !state.round.wordHidden } };
}

export function toggleSound(state) {
  return { ...state, soundEnabled: !state.soundEnabled };
}

// --- Gra ---
export function finishGame(state) {
  if (state.teams.length < MIN_TEAMS) return state; // FR-24
  return { ...state, gameStatus: 'FINISHED', round: idleRound() };
}

export function newGame(state) {
  if (state.gameStatus !== 'FINISHED') return state;
  return {
    ...state,
    gameStatus: 'PLAYING',
    gameStarted: false, // BR-08: powrót do fazy przygotowania
    teams: state.teams.map((t) => ({ ...t, score: 0 })),
    round: idleRound(),
    lastAward: null,
    // teams i usedWords (poza wyzerowaniem punktów) bez zmian — FR-22, Q3
  };
}

// --- Ranking (do podsumowania) ---
export function getRanking(state) {
  const sorted = [...state.teams].sort((a, b) => b.score - a.score);
  const maxScore = sorted.length ? sorted[0].score : 0;
  const ranking = [];
  sorted.forEach((team, i) => {
    const place = i > 0 && sorted[i - 1].score === team.score ? ranking[i - 1].place : i + 1; // BR-03
    ranking.push({ team, place, isWinner: maxScore > 0 && team.score === maxScore }); // BR-04/OQ-01
  });
  return ranking;
}
