// ui.js (efekt uboczny) — T5. Render i obsługa zdarzeń DOM. Kontrakt: architecture.md §6.5.
// Jedyny moduł dotykający DOM. Tekst zawsze przez textContent (NFR-05, EC-04).

// Jedna lista tekstów UI (ADR-10, OQ-06) — łatwa korekta przy G1/G2.
const TEXTS = {
  drawWord: 'Wygeneruj nowe hasło',
  hideWord: 'Ukryj hasło',
  showWord: 'Pokaż hasło',
  wordHiddenMask: '• • •',
  poolEmpty: 'Wykorzystano wszystkie hasła.',
  needTeams: 'Dodaj co najmniej 2 drużyny, aby rozpocząć rundę.',
  wordsError: 'Nie udało się wczytać haseł. Sprawdź połączenie i spróbuj ponownie.',
  storageWarning: 'Brak dostępu do pamięci sesji — po odświeżeniu stronę zaczniesz od nowa.',
  confirmRemove: (name) => `Usunąć drużynę „${name}”?`,
  confirmFinish: 'Zakończyć grę i pokazać podsumowanie?',
  errors: {
    EMPTY: 'Podaj nazwę drużyny.',
    TOO_LONG: 'Nazwa może mieć maksymalnie 30 znaków.',
    DUPLICATE: 'Taka drużyna już istnieje.',
    MAX_TEAMS: 'Możesz dodać maksymalnie 8 drużyn.',
    GAME_STARTED: 'Nie można zmieniać drużyn w trakcie gry.',
  },
  durations: [
    { sec: 120, label: '2 min' },
    { sec: 180, label: '3 min' },
    { sec: 240, label: '4 min' },
  ],
};

const $ = (sel) => document.querySelector(sel);

const isLive = (status) => status === 'RUNNING' || status === 'TIME_UP';

function formatSeconds(ms) {
  const totalSec = Math.ceil(ms / 1000);
  return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}`;
}

// --- Render ---
export function render(state, view = {}) {
  const finished = state.gameStatus === 'FINISHED';
  $('#game-view').hidden = finished;
  $('#summary-view').hidden = !finished;
  renderBanner(state, view);
  if (finished) {
    renderSummary(view);
  } else {
    renderGame(state, view);
  }
}

function renderBanner(state, view) {
  const banner = $('#banner');
  const text = $('#banner-text');
  const retry = $('#retry-words');
  if (view.wordsError) {
    text.textContent = TEXTS.wordsError;
    retry.hidden = false;
    banner.hidden = false;
  } else if (view.storageWarning) {
    text.textContent = TEXTS.storageWarning;
    retry.hidden = true;
    banner.hidden = false;
  } else {
    banner.hidden = true;
  }
}

function renderGame(state, view) {
  const { round } = state;
  const started = state.gameStarted;

  // --- Drużyny: dodawanie tylko w fazie przygotowania (BR-08) ---
  $('#team-name').disabled = started;
  $('#add-team').disabled = started;
  const err = $('#team-error');
  if (view.error) {
    err.textContent = TEXTS.errors[view.error.code] ?? 'Nieprawidłowa nazwa.';
    err.hidden = false;
  } else {
    err.hidden = true;
  }
  renderScoreboard(state);

  // --- Czas rundy: wybór tylko w IDLE (FR-10) ---
  renderDurations(state);

  // --- Timer / komunikat końca czasu ---
  $('#timer').textContent = formatSeconds(view.remainingMs ?? 0);
  $('#time-up').hidden = round.status !== 'TIME_UP';

  // --- Hasło + ukrywanie (FR-09) ---
  const word = $('#word');
  if (round.word) {
    word.textContent = round.wordHidden ? TEXTS.wordHiddenMask : round.word;
  } else {
    word.textContent = '';
  }
  const toggle = $('#toggle-word');
  toggle.textContent = round.wordHidden ? TEXTS.showWord : TEXTS.hideWord;
  toggle.disabled = !round.word;

  // --- Losowanie (FR-06, FR-08, FR-23) ---
  const draw = $('#draw-word');
  draw.disabled = !view.canDraw;
  draw.textContent = view.lockSeconds > 0
    ? `${TEXTS.drawWord} (${view.lockSeconds})`
    : TEXTS.drawWord;

  // --- Powód braku losowania / wyczerpanie puli ---
  const pool = $('#pool-message');
  let hint = '';
  if (!view.wordsError) {
    if (view.remaining === 0) hint = TEXTS.poolEmpty;
    else if (state.teams.length < 2) hint = TEXTS.needTeams; // AC-03: widać powód
  }
  pool.textContent = hint;
  pool.hidden = hint === '';

  // --- Kto zgadł? (FR-15, FR-16, FR-17) ---
  renderGuessButtons(state);
  $('#no-one-guessed').disabled = !isLive(round.status);

  // --- Cofnij ostatni punkt (FR-19) ---
  $('#undo-award').disabled = !(round.status === 'IDLE' && state.lastAward != null);

  // --- Zakończ grę (FR-24) ---
  $('#finish-game').disabled = state.teams.length < 2;

  // --- Dźwięk (FR-14) ---
  $('#sound-toggle').checked = state.soundEnabled;
}

function renderScoreboard(state) {
  const list = $('#scoreboard');
  list.replaceChildren();
  for (const team of state.teams) {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.className = 'team-name';
    name.textContent = team.name; // NFR-05: nazwa jako tekst (EC-04)
    const score = document.createElement('span');
    score.className = 'team-score';
    score.textContent = String(team.score);
    li.append(name, score);
    if (!state.gameStarted) { // ✕ tylko w fazie przygotowania (BR-08)
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove-team btn btn-secondary';
      remove.dataset.teamId = team.id;
      remove.setAttribute('aria-label', `Usuń drużynę ${team.name}`);
      remove.textContent = '✕';
      li.append(remove);
    }
    list.append(li);
  }
}

function renderDurations(state) {
  const fieldset = $('#duration');
  // zachowaj <legend>, usuń pozostałe dzieci
  [...fieldset.querySelectorAll('button')].forEach((b) => b.remove());
  const idle = state.round.status === 'IDLE';
  for (const { sec, label } of TEXTS.durations) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn duration-btn';
    btn.dataset.duration = String(sec);
    btn.textContent = label;
    const active = state.durationSec === sec;
    btn.setAttribute('aria-pressed', String(active));
    if (active) btn.classList.add('is-active');
    btn.disabled = !idle; // FR-10: zmiana zablokowana w trakcie rundy
    fieldset.append(btn);
  }
}

function renderGuessButtons(state) {
  const list = $('#guess-buttons');
  list.replaceChildren();
  const enabled = isLive(state.round.status);
  for (const team of state.teams) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn guess-btn';
    btn.dataset.teamId = team.id;
    btn.textContent = team.name;
    btn.disabled = !enabled;
    li.append(btn);
    list.append(li);
  }
}

function renderSummary(view) {
  const list = $('#ranking');
  list.replaceChildren();
  for (const { team, place, isWinner } of view.ranking ?? []) {
    const li = document.createElement('li');
    li.value = place; // numeracja miejsca (remis 1,1,3 — BR-03)
    const label = document.createElement('span');
    label.textContent = isWinner ? `${team.name} ★` : team.name; // nie tylko kolorem (NFR-06)
    const score = document.createElement('span');
    score.className = 'team-score';
    score.textContent = `${team.score} pkt`;
    li.append(label, ' ', score);
    if (isWinner) li.classList.add('is-winner');
    list.append(li);
  }
}

// --- Zdarzenia ---
export function bindEvents({ dispatch, retryWords }) {
  $('#add-team-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#team-name');
    dispatch('addTeam', { name: input.value });
    if ($('#team-error').hidden) input.value = ''; // sukces → czyść pole (Enter == Dodaj, FR-01)
  });

  $('#scoreboard').addEventListener('click', (e) => {
    const btn = e.target.closest('.remove-team');
    if (!btn) return;
    const name = btn.closest('li').querySelector('.team-name').textContent;
    if (window.confirm(TEXTS.confirmRemove(name))) { // FR-04: z potwierdzeniem
      dispatch('removeTeam', { teamId: btn.dataset.teamId });
    }
  });

  $('#duration').addEventListener('click', (e) => {
    const btn = e.target.closest('.duration-btn');
    if (btn) dispatch('setDuration', { durationSec: Number(btn.dataset.duration) });
  });

  $('#draw-word').addEventListener('click', () => dispatch('drawWord'));
  $('#toggle-word').addEventListener('click', () => dispatch('toggleWordHidden'));

  $('#guess-buttons').addEventListener('click', (e) => {
    const btn = e.target.closest('.guess-btn');
    if (btn) dispatch('awardPoint', { teamId: btn.dataset.teamId });
  });

  $('#no-one-guessed').addEventListener('click', () => dispatch('noOneGuessed'));
  $('#undo-award').addEventListener('click', () => dispatch('undoLastAward'));

  $('#finish-game').addEventListener('click', () => {
    if (window.confirm(TEXTS.confirmFinish)) dispatch('finishGame'); // FR-24: z potwierdzeniem
  });

  $('#new-game').addEventListener('click', () => dispatch('newGame'));
  $('#sound-toggle').addEventListener('change', () => dispatch('toggleSound'));

  if (retryWords) $('#retry-words').addEventListener('click', () => retryWords());
}
