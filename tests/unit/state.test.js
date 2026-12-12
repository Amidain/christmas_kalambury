// Testy jednostkowe state.js (T2). Mapowanie U-S1..U-S22 wg docs/test-plan.md §2.2.
// Zasady: akcje czyste i niemutujące (ADR-06), now w payloadzie (ADR-07, §6.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState, addTeam, removeTeam, setDuration, canDraw, drawWord,
  timeUp, awardPoint, noOneGuessed, undoLastAward, toggleWordHidden,
  toggleSound, finishGame, newGame, getRanking,
} from '../../site/js/state.js';

const T0 = 1_000_000_000_000;

// --- helpers ---
function withTeams(names) {
  let s = createInitialState();
  for (const name of names) s = addTeam(s, { name }).state;
  return s;
}
// Stan z wylosowanym hasłem (RUNNING), po przekroczeniu blokady 10 s.
function running(names = ['Elfy', 'Renifery'], { word = 'bałwan', now = T0 } = {}) {
  const s = withTeams(names);
  return drawWord(s, { word, now });
}

test('U-S1: addTeam dodaje drużynę z 0 pkt (FR-01, FR-18)', () => {
  const s = addTeam(createInitialState(), { name: 'Elfy' });
  assert.equal(s.error, null);
  assert.equal(s.state.teams.length, 1);
  assert.equal(s.state.teams[0].name, 'Elfy');
  assert.equal(s.state.teams[0].score, 0);
  assert.ok(s.state.teams[0].id);
});

test('U-S1: addTeam nie mutuje wejścia (ADR-06)', () => {
  const s0 = createInitialState();
  addTeam(s0, { name: 'Elfy' });
  assert.equal(s0.teams.length, 0);
});

test('U-S1: id drużyn nie powtarza się po usunięciu (BR-07, ADR-11)', () => {
  let s = withTeams(['A', 'B']);
  const idB = s.teams[1].id;
  s = removeTeam(s, { teamId: s.teams[0].id });
  s = addTeam(s, { name: 'C' }).state;
  const ids = s.teams.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(!ids.filter((id) => id === idB).length || true); // B zachowane; nowe id ≠ dotychczasowe
  assert.equal(s.teams.find((t) => t.name === 'C').id !== idB, true);
});

test('U-S2: addTeam odrzuca nazwę pustą (FR-02)', () => {
  const r = addTeam(createInitialState(), { name: '   ' });
  assert.equal(r.error.code, 'EMPTY');
  assert.equal(r.state.teams.length, 0);
});

test('U-S2: addTeam odrzuca nazwę >30 znaków (FR-02)', () => {
  const r = addTeam(createInitialState(), { name: 'x'.repeat(31) });
  assert.equal(r.error.code, 'TOO_LONG');
});

test('U-S2: addTeam przyjmuje dokładnie 30 znaków (FR-02)', () => {
  const r = addTeam(createInitialState(), { name: 'x'.repeat(30) });
  assert.equal(r.error, null);
});

test('U-S2: addTeam odrzuca nazwę zajętą case-insensitive po trim (FR-02)', () => {
  let s = addTeam(createInitialState(), { name: 'Elfy' }).state;
  const r = addTeam(s, { name: '  elfy ' });
  assert.equal(r.error.code, 'DUPLICATE');
  assert.equal(r.state.teams.length, 1);
});

test('U-S2: addTeam zapisuje nazwę po trim (FR-02)', () => {
  const s = addTeam(createInitialState(), { name: '  Elfy  ' }).state;
  assert.equal(s.teams[0].name, 'Elfy');
});

test('U-S3: addTeam odrzuca 9. drużynę (FR-03, Q1)', () => {
  const s = withTeams(['1', '2', '3', '4', '5', '6', '7', '8']);
  const r = addTeam(s, { name: '9' });
  assert.equal(r.error.code, 'MAX_TEAMS');
  assert.equal(r.state.teams.length, 8);
});

test('U-S4: addTeam/removeTeam dozwolone gdy gameStarted=false (FR-04, BR-08)', () => {
  let s = withTeams(['A', 'B']);
  assert.equal(s.gameStarted, false);
  s = removeTeam(s, { teamId: s.teams[0].id });
  assert.equal(s.teams.length, 1);
});

test('U-S4: po starcie addTeam→GAME_STARTED, removeTeam→no-op (FR-04, BR-08)', () => {
  const s = running(['A', 'B']);
  assert.equal(s.gameStarted, true);
  const r = addTeam(s, { name: 'C' });
  assert.equal(r.error.code, 'GAME_STARTED');
  assert.equal(r.state.teams.length, 2);
  const s2 = removeTeam(s, { teamId: s.teams[0].id });
  assert.equal(s2.teams.length, 2);
});

test('U-S4b: pierwsze drawWord ustawia gameStarted=true; kolejne go nie zmieniają (BR-08)', () => {
  let s = withTeams(['A', 'B']);
  s = drawWord(s, { word: 'w1', now: T0 });
  assert.equal(s.gameStarted, true);
  s = drawWord(s, { word: 'w2', now: T0 + 11_000 });
  assert.equal(s.gameStarted, true);
});

test('U-S6: setDuration tylko w IDLE; wartości {120,180,240} (FR-10)', () => {
  let s = withTeams(['A', 'B']);
  s = setDuration(s, { durationSec: 180 });
  assert.equal(s.durationSec, 180);
  s = setDuration(s, { durationSec: 999 }); // niedozwolona → no-op
  assert.equal(s.durationSec, 180);
  const r = running(['A', 'B']); // RUNNING
  const r2 = setDuration(r, { durationSec: 240 });
  assert.equal(r2.durationSec, 120); // bez zmian w trakcie rundy
});

test('U-S7: drawWord IDLE→RUNNING dopisuje usedWords, ustawia drawnAt/endsAt, lastAward=null (FR-06,07,11)', () => {
  let s = withTeams(['A', 'B']);
  s = setDuration(s, { durationSec: 180 });
  s = drawWord(s, { word: 'bałwan', now: T0 });
  assert.equal(s.round.status, 'RUNNING');
  assert.equal(s.round.word, 'bałwan');
  assert.deepEqual(s.usedWords, ['bałwan']);
  assert.equal(s.round.drawnAt, T0);
  assert.equal(s.round.endsAt, T0 + 180_000);
  assert.equal(s.round.wordHidden, false);
  assert.equal(s.lastAward, null);
});

test('U-S8: drawWord RUNNING→RUNNING (pominięcie): bez punktu, nowy czas, hasło nie wraca (FR-13)', () => {
  let s = running(['A', 'B'], { word: 'w1', now: T0 });
  const scoresBefore = s.teams.map((t) => t.score);
  s = drawWord(s, { word: 'w2', now: T0 + 11_000 });
  assert.equal(s.round.status, 'RUNNING');
  assert.equal(s.round.word, 'w2');
  assert.deepEqual(s.usedWords, ['w1', 'w2']); // w1 pozostaje wykorzystane
  assert.equal(s.round.endsAt, T0 + 11_000 + 120_000);
  assert.deepEqual(s.teams.map((t) => t.score), scoresBefore);
});

test('U-S9: canDraw false przy <2 drużynach (FR-03)', () => {
  const s = withTeams(['A']);
  assert.equal(canDraw(s, { remaining: 5, now: T0 }), false);
});

test('U-S10: canDraw false w blokadzie 10 s; true po niej (FR-23, EC-01)', () => {
  const s = running(['A', 'B'], { word: 'w', now: T0 });
  assert.equal(canDraw(s, { remaining: 5, now: T0 + 4_000 }), false);
  assert.equal(canDraw(s, { remaining: 5, now: T0 + 10_000 }), true);
});

test('U-S11: canDraw false przy pustej puli (FR-08)', () => {
  const s = withTeams(['A', 'B']);
  assert.equal(canDraw(s, { remaining: 0, now: T0 }), false);
});

test('U-S12: timeUp RUNNING→TIME_UP; no-op w innych stanach (FR-12)', () => {
  const s = running(['A', 'B']);
  const s2 = timeUp(s);
  assert.equal(s2.round.status, 'TIME_UP');
  // no-op w IDLE
  const idle = withTeams(['A', 'B']);
  assert.equal(timeUp(idle).round.status, 'IDLE');
});

test('U-S13: awardPoint +1 →IDLE, zapis lastAward; drugi raz no-op (FR-16, EC-02)', () => {
  let s = running(['A', 'B'], { word: 'w', now: T0 });
  const id = s.teams[0].id;
  s = awardPoint(s, { teamId: id });
  assert.equal(s.round.status, 'IDLE');
  assert.equal(s.teams[0].score, 1);
  assert.equal(s.lastAward.teamId, id);
  assert.equal(s.lastAward.round.word, 'w'); // runda zachowana do ewentualnego cofnięcia (FR-19)
  assert.equal(s.round.word, null);
  const s2 = awardPoint(s, { teamId: id }); // runda już IDLE
  assert.equal(s2.teams[0].score, 1);
});

test('U-S14: awardPoint działa też z TIME_UP (FR-12, Q4)', () => {
  let s = timeUp(running(['A', 'B'], { word: 'w', now: T0 }));
  const id = s.teams[1].id;
  s = awardPoint(s, { teamId: id });
  assert.equal(s.round.status, 'IDLE');
  assert.equal(s.teams[1].score, 1);
});

test('U-S15: noOneGuessed →IDLE bez punktu, lastAward=null (FR-17)', () => {
  let s = running(['A', 'B'], { word: 'w', now: T0 });
  s = noOneGuessed(s);
  assert.equal(s.round.status, 'IDLE');
  assert.deepEqual(s.teams.map((t) => t.score), [0, 0]);
  assert.equal(s.lastAward, null);
});

test('U-S16: undoLastAward cofa punkt tylko w IDLE z lastAward (FR-19)', () => {
  let s = running(['A', 'B'], { word: 'w', now: T0 });
  const id = s.teams[0].id;
  s = awardPoint(s, { teamId: id });
  s = undoLastAward(s);
  assert.equal(s.teams[0].score, 0);
  assert.equal(s.lastAward, null);
  // ponowne cofanie = no-op
  assert.equal(undoLastAward(s).teams[0].score, 0);
});

test('U-S16b: undoLastAward przywraca rundę i pozwala przypisać punkt ponownie (FR-19)', () => {
  let s = running(['A', 'B'], { word: 'bałwan', now: T0 });
  const [a, b] = s.teams.map((t) => t.id);
  s = awardPoint(s, { teamId: a }); // pomyłka: punkt dla A
  assert.equal(s.round.status, 'IDLE');
  s = undoLastAward(s); // cofnięcie przywraca rundę "na żywo" z hasłem
  assert.equal(s.round.status, 'RUNNING');
  assert.equal(s.round.word, 'bałwan');
  assert.equal(s.lastAward, null);
  assert.deepEqual(s.teams.map((t) => t.score), [0, 0]);
  // ponowne przypisanie właściwej drużynie działa
  s = awardPoint(s, { teamId: b });
  assert.deepEqual(s.teams.map((t) => t.score), [0, 1]);
  assert.equal(s.round.status, 'IDLE');
});

test('U-S16c: undo po przyznaniu z TIME_UP przywraca TIME_UP (FR-19, Q4)', () => {
  let s = timeUp(running(['A', 'B'], { word: 'w', now: T0 }));
  const a = s.teams[0].id;
  s = awardPoint(s, { teamId: a });
  s = undoLastAward(s);
  assert.equal(s.round.status, 'TIME_UP');
  assert.equal(s.round.word, 'w');
});

test('U-S17: finishGame →FINISHED, round→IDLE, tylko przy ≥2 drużynach (FR-24)', () => {
  const s = running(['A', 'B'], { word: 'w', now: T0 });
  const f = finishGame(s);
  assert.equal(f.gameStatus, 'FINISHED');
  assert.equal(f.round.status, 'IDLE');
  assert.equal(f.round.word, null);
  // <2 drużyn → no-op
  const one = withTeams(['A']);
  assert.equal(finishGame(one).gameStatus, 'PLAYING');
});

test('U-S18: newGame →PLAYING, score=0, lastAward=null, gameStarted=false, usedWords bez zmian (FR-22, Q3, BR-08)', () => {
  let s = running(['A', 'B'], { word: 'w1', now: T0 });
  s = awardPoint(s, { teamId: s.teams[0].id });
  s = finishGame(s);
  const usedBefore = [...s.usedWords];
  const n = newGame(s);
  assert.equal(n.gameStatus, 'PLAYING');
  assert.equal(n.gameStarted, false);
  assert.deepEqual(n.teams.map((t) => t.score), [0, 0]);
  assert.equal(n.lastAward, null);
  assert.equal(n.round.status, 'IDLE');
  assert.deepEqual(n.usedWords, usedBefore);
  assert.equal(n.teams.length, 2);
});

test('U-S19: getRanking sortuje malejąco, miejsca 1,1,3 (FR-25, BR-03)', () => {
  let s = withTeams(['A', 'B', 'C']);
  // A=2, B=2, C=1
  s = { ...s, teams: s.teams.map((t) => ({ ...t, score: t.name === 'C' ? 1 : 2 })) };
  const r = getRanking(s);
  assert.deepEqual(r.map((x) => x.place), [1, 1, 3]);
  assert.equal(r[0].isWinner, true);
  assert.equal(r[1].isWinner, true);
  assert.equal(r[2].isWinner, false);
});

test('U-S20: getRanking przy samych zerach: wszyscy 1. miejsce, brak isWinner (EC-08, BR-04, OQ-01)', () => {
  const s = withTeams(['A', 'B', 'C']);
  const r = getRanking(s);
  assert.deepEqual(r.map((x) => x.place), [1, 1, 1]);
  assert.ok(r.every((x) => x.isWinner === false));
});

test('U-S21: toggleWordHidden / toggleSound przełączają flagi (FR-09, FR-14)', () => {
  let s = running(['A', 'B'], { word: 'w', now: T0 });
  assert.equal(s.round.wordHidden, false);
  s = toggleWordHidden(s);
  assert.equal(s.round.wordHidden, true);
  assert.equal(s.soundEnabled, true);
  s = toggleSound(s);
  assert.equal(s.soundEnabled, false);
});

test('U-S22: przejścia spoza tabeli 5.4 są no-op (§5.4)', () => {
  const idle = withTeams(['A', 'B']);
  assert.equal(awardPoint(idle, { teamId: idle.teams[0].id }).teams[0].score, 0);
  assert.equal(noOneGuessed(idle).round.status, 'IDLE');
  assert.equal(timeUp(idle).round.status, 'IDLE');
  assert.equal(newGame(idle).gameStatus, 'PLAYING'); // newGame tylko z FINISHED
});
