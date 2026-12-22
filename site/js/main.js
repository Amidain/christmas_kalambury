// main.js (kompozycja) — T5. Spina moduły i trzyma jedyny egzemplarz stanu runtime.
// Kontrakt: architecture.md §6.6. Pętla: zdarzenie UI → akcja → nowy stan → save → render.

import {
  createInitialState, addTeam, removeTeam, setDuration, canDraw, drawWord,
  timeUp, awardPoint, noOneGuessed, undoLastAward, toggleWordHidden,
  toggleSound, finishGame, newGame, getRanking,
} from './state.js';
import { parseWords, pickWord, remainingCount } from './words.js';
import { remainingMs, createTicker } from './timer.js';
import * as storage from './storage.js';
import { render, bindEvents } from './ui.js';

const LOCK_MS = 10_000;
const now = () => Date.now();

let current = createInitialState();
let allWords = [];
let wordsError = false;
let storageWarning = false;
let lastError = null;
let ticker;

// --- Widok pochodny (view model) ---
function buildView() {
  const remaining = remainingCount(allWords, current.usedWords);
  const r = current.round;
  const t = now();

  let rMs;
  if (r.status === 'RUNNING') rMs = remainingMs(r.endsAt, t);
  else if (r.status === 'TIME_UP') rMs = 0;
  else rMs = current.durationSec * 1000; // IDLE: podgląd wybranego czasu

  let lockSeconds = 0;
  if (r.status === 'RUNNING') {
    const elapsed = t - r.drawnAt;
    if (elapsed < LOCK_MS) lockSeconds = Math.ceil((LOCK_MS - elapsed) / 1000);
  }

  return {
    remainingMs: rMs,
    remaining,
    canDraw: canDraw(current, { remaining, now: t }),
    lockSeconds,
    error: lastError,
    wordsError,
    storageWarning,
    ranking: current.gameStatus === 'FINISHED' ? getRanking(current) : [],
  };
}

function renderNow() {
  render(current, buildView());
}

function manageTicker() {
  if (current.round.status === 'RUNNING') ticker.start(current.round.endsAt);
  else ticker.stop();
}

function commit(next) {
  current = next;
  storage.save(current);
  manageTicker();
  renderNow();
}

// --- Dispatch: zdarzenie UI → akcja state.js (deps: now, random) ---
function dispatch(type, payload = {}) {
  lastError = null;
  switch (type) {
    case 'addTeam': {
      const res = addTeam(current, payload);
      lastError = res.error;
      commit(res.state);
      break;
    }
    case 'removeTeam': commit(removeTeam(current, payload)); break;
    case 'setDuration': commit(setDuration(current, payload)); break;
    case 'drawWord': {
      const word = pickWord(allWords, current.usedWords, Math.random);
      commit(word == null ? current : drawWord(current, { word, now: now() }));
      break;
    }
    case 'timeUp': commit(timeUp(current)); break;
    case 'awardPoint': commit(awardPoint(current, payload)); break;
    case 'noOneGuessed': commit(noOneGuessed(current)); break;
    case 'undoLastAward': commit(undoLastAward(current)); break;
    case 'toggleWordHidden': commit(toggleWordHidden(current)); break;
    case 'toggleSound': commit(toggleSound(current)); break;
    case 'finishGame': commit(finishGame(current)); break;
    case 'newGame': commit(newGame(current)); break;
    default: break;
  }
}

// --- Wczytanie haseł (ścieżka WZGLĘDNA, NFR-01; błąd/pusty → NFR-09) ---
async function loadWords() {
  try {
    const res = await fetch('data/hasla.txt', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const parsed = parseWords(await res.text());
    if (parsed.length === 0) throw new Error('empty');
    allWords = parsed;
    wordsError = false;
  } catch {
    allWords = [];
    wordsError = true;
  }
}

async function retryWords() {
  await loadWords();
  renderNow();
}

// --- Dźwięk końca czasu (FR-14) ---
// Własny plik MP3 jako główny dźwięk; syntetyczny beep jako zapas,
// gdyby pliku nie było lub przeglądarka odmówiła odtworzenia.
const TIME_UP_SOUND_URL = 'assets/audio/its_timeeeeee.mp3';
const timeUpAudio = new Audio(TIME_UP_SOUND_URL);
timeUpAudio.preload = 'auto';
timeUpAudio.volume = 0.8;

// Odblokowanie audio (autoplay policy): przeglądarka pozwala programowo
// odtworzyć dźwięk dopiero, gdy element był już uruchomiony w geście użytkownika.
// Koniec rundy wypada minuty po kliknięciu „losuj", więc pierwsze play() bywa
// blokowane. „Primujemy" element przy pierwszej interakcji (odtwórz→pauza), by
// późniejsze play() na koniec czasu zawsze zadziałało.
let audioUnlocked = false;
function unlockAudio() {
  if (audioUnlocked) return;
  const p = timeUpAudio.play();
  if (p && typeof p.then === 'function') {
    p.then(() => {
      timeUpAudio.pause();
      timeUpAudio.currentTime = 0;
      audioUnlocked = true;
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    }).catch(() => { /* spróbujemy ponownie przy kolejnym geście */ });
  }
}
window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('keydown', unlockAudio);

function playTimeUpSound() {
  try {
    timeUpAudio.currentTime = 0;
    const p = timeUpAudio.play();
    // Jeśli odtworzenie się nie powiedzie (brak pliku, blokada autoplay) → beep.
    if (p && typeof p.catch === 'function') p.then(()=>console.log('[SND] MP3 OK unlocked=',audioUnlocked)).catch((e) => { console.log('[SND] REJECTED->beep unlocked=',audioUnlocked,e.name); playBeep(); });
  } catch {
    playBeep();
  }
}

function playBeep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
    osc.onended = () => ctx.close();
  } catch {
    /* brak audio — pomijamy, gra działa dalej */
  }
}

export async function init() {
  storageWarning = !storage.isAvailable(); // NFR-08

  ticker = createTicker({
    onTick: () => renderNow(),
    onExpire: () => {
      if (current.soundEnabled) playTimeUpSound();
      dispatch('timeUp');
    },
    now,
    schedule: { set: (fn, ms) => setInterval(fn, ms), clear: (id) => clearInterval(id) },
  });

  bindEvents({ dispatch, retryWords });

  await loadWords();

  const loaded = storage.load();
  current = loaded ?? createInitialState();
  // Uzgodnienie po odświeżeniu: RUNNING z minionym endsAt → TIME_UP bez dźwięku (§5.4)
  if (current.round.status === 'RUNNING' && current.round.endsAt <= now()) {
    current = timeUp(current);
  }
  storage.save(current);

  manageTicker();
  renderNow();
}

init();
