// state.js (czysty) — T2. Stan i akcje gry. Kontrakt: architecture.md §6.2.
// Akcje: (state, payload, deps) -> newState. Niemutujące (ADR-06), deps wstrzykiwane (ADR-07).
// Stub T1: implementacja behawioru powstaje w T2 metodą TDD.

export function createInitialState() {
  throw new Error('not implemented');
}

export function addTeam(_state, _payload) {
  throw new Error('not implemented');
}

export function removeTeam(_state, _payload) {
  throw new Error('not implemented');
}

export function setDuration(_state, _payload) {
  throw new Error('not implemented');
}

export function canDraw(_state, _payload) {
  throw new Error('not implemented');
}

export function drawWord(_state, _payload) {
  throw new Error('not implemented');
}

export function timeUp(_state) {
  throw new Error('not implemented');
}

export function awardPoint(_state, _payload) {
  throw new Error('not implemented');
}

export function noOneGuessed(_state) {
  throw new Error('not implemented');
}

export function undoLastAward(_state) {
  throw new Error('not implemented');
}

export function toggleWordHidden(_state) {
  throw new Error('not implemented');
}

export function toggleSound(_state) {
  throw new Error('not implemented');
}

export function finishGame(_state) {
  throw new Error('not implemented');
}

export function newGame(_state) {
  throw new Error('not implemented');
}

export function getRanking(_state) {
  throw new Error('not implemented');
}
