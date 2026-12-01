/* Round timer: get-ready countdown, rounds and rests, with a bell, a 10-second warning,
   vibration, and the screen kept awake while it runs. Route: #/timer or #/timer/ROUNDS-WORKSECS-RESTSECS */

const timer = { phase: 'idle', round: 1, left: 0, endsAt: 0, running: false, warned: false };
const PREP = 5;

const fmtClock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const tset = () => state.timer;

// Start fresh with these settings (from a drill link or the settings form)
function timerSetup(rounds, work, rest) {
  state.timer = { rounds, work, rest }; save();
  pickedPreset = null;   // a preset button sets it again straight after
  timerReset();
}
function timerReset() {
  Object.assign(timer, { phase: 'idle', round: 1, left: tset().work, running: false, warned: false });
  releaseWake();
}

/* ---------- Sounds, vibration, wake lock ---------- */

let actx, wake;
// A short bell made with the Web Audio API, so there's no sound file to download
function bell(times = 1, pitch = 880) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    for (let i = 0; i < times; i++) {
      const t = actx.currentTime + i * 0.32, o = actx.createOscillator(), g = actx.createGain();
      o.type = 'triangle'; o.frequency.value = pitch;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.6, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.3);
    }
  } catch (e) { /* no sound available */ }
  if (times && navigator.vibrate) navigator.vibrate(times > 1 ? [250, 120, 250] : 400);
}
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wake) wake = await navigator.wakeLock.request('screen'); } catch (e) { /* not allowed */ }
}
function releaseWake() { if (wake) { wake.release().catch(() => {}); wake = null; } }
// Phones drop the wake lock when you switch apps; take it back when you return
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && timer.running) { wake = null; keepAwake(); }
});

/* ---------- Ticking ---------- */

// Moves on to the next phase and returns the bell to ring for it. Each phase starts exactly when
// the last one was due to end, so a late tick (or a phone that slept) doesn't add time.
function nextPhase() {
  const s = tset();
  let ring;
  if (timer.phase === 'prep' || timer.phase === 'rest') {
    if (timer.phase === 'rest') timer.round++;
    timer.phase = 'work'; timer.left = s.work; timer.warned = false; ring = [1];
  } else if (timer.round >= s.rounds) {
    timer.phase = 'done'; timer.running = false; timer.left = 0; releaseWake();
    return [3];
  } else if (s.rest > 0) {
    timer.phase = 'rest'; timer.left = s.rest; ring = [2, 660];
  } else {
    timer.round++; timer.left = s.work; timer.warned = false; ring = [1];
  }
  timer.endsAt += timer.left * 1000;
  return ring;
}

function timerTick() {
  if (!timer.running) return;
  // Loop in case the phone slept through more than one phase; only the latest bell rings
  let ring = null;
  while (timer.running && Date.now() >= timer.endsAt) ring = nextPhase();
  if (ring) bell(...ring);
  if (!timer.running) return paintTimer();
  timer.left = Math.ceil((timer.endsAt - Date.now()) / 1000);
  if (timer.phase === 'work' && timer.left <= 10 && !timer.warned && tset().work > 20) { timer.warned = true; bell(2, 1320); }
  paintTimer();
}
setInterval(timerTick, 200);

function timerToggle() {
  if (timer.phase === 'done') timerReset();
  if (timer.running) {
    timer.running = false; timer.left = Math.max(1, Math.ceil((timer.endsAt - Date.now()) / 1000)); releaseWake();
  } else {
    if (timer.phase === 'idle') { timer.phase = 'prep'; timer.left = PREP; }
    timer.running = true; timer.endsAt = Date.now() + timer.left * 1000; keepAwake();
    bell(0); // wakes up the sound system during the tap, so later bells can play
  }
  paintTimer();
}

/* ---------- Screen ---------- */

const PHASE_LABEL = { idle: 'Ready when you are', prep: 'Get ready', work: 'Fight!', rest: 'Rest', done: 'Done. Great work!' };

// Ready-made conditioning setups. Each one just fills in the usual rounds, round time and rest.
// (The 10-second warning only sounds in rounds longer than 20 seconds, so Tabata has none.)
const PRESETS = [
  { id: 'tabata', name: 'Tabata', rounds: 8, work: 20, rest: 10, what: 'Flat-out bursts: burpees, sprawls, fast punches' },
  { id: 'skip', name: 'Skipping', rounds: 3, work: 180, rest: 60, what: 'Jump rope rounds to warm up or build your engine' },
  { id: 'sprint', name: 'Bag sprints', rounds: 6, work: 30, rest: 30, what: 'Non-stop straight punches on the bag, as fast as you can' },
];
const presetLink = p => `${p.rounds}-${p.work}-${p.rest}`;
// The preset last tapped, while the timer is still set to it (Skipping has the same times as
// ordinary boxing rounds, so the times alone can't tell which one was chosen)
let pickedPreset = null;
const activePreset = () => { const s = tset(), p = PRESETS.find(p => p.id === pickedPreset);
  return p && p.rounds === s.rounds && p.work === s.work && p.rest === s.rest ? p : null; };
const totalTime = p => p.rounds * p.work + (p.rounds - 1) * p.rest;
const phaseLabel = () => timer.phase === 'work' && activePreset() ? 'Work!' : PHASE_LABEL[timer.phase];

function presetsCard() {
  const cur = activePreset();
  return `<section class="card cond"><h2>Conditioning</h2>
    <p class="muted small">Tap one to set the timer, then press Start.</p>
    <div class="cond-list">${PRESETS.map(p => `<button class="cond-btn${cur === p ? ' on' : ''}" data-act="timer-preset" data-p="${p.id}" aria-pressed="${cur === p}">
      <b>${p.name}</b><span class="cond-dose">${p.rounds} × ${fmtClock(p.work)} on, ${fmtClock(p.rest)} rest · ${fmtClock(totalTime(p))} total</span>
      <span class="muted small">${p.what}</span></button>`).join('')}</div>
  </section>`;
}

function phaseLength() {
  const s = tset();
  return { prep: PREP, work: s.work, rest: s.rest, idle: s.work, done: 1 }[timer.phase];
}

function timerScreen(arg) {
  const m = /^(\d+)-(\d+)-(\d+)$/.exec(arg || '');
  if (m && !timer.running && timer.phase !== 'prep') {
    const [r, w, rest] = m.slice(1).map(Number);
    const s = tset();
    if (s.rounds !== r || s.work !== w || s.rest !== rest || timer.phase === 'done') timerSetup(r, w, rest);
  }
  if (timer.phase === 'idle') timer.left = tset().work;
  const s = tset();
  // (a preset's own times, like 20 seconds, are added to the lists so the form shows them)
  const opt = (vals, cur, label) => [...new Set([...vals, cur])].sort((a, b) => a - b).map(v => `<option value="${v}" ${v === cur ? 'selected' : ''}>${label(v)}</option>`).join('');
  return `<button class="back" data-act="timer-back">‹ Back</button>
  <h1 class="title">Round timer</h1>
  <section class="card timer" id="tmr">
    <div class="ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="track" cx="100" cy="100" r="88"/>
      <circle class="prog" cx="100" cy="100" r="88" pathLength="100"/></svg>
      <div class="ring-in"><b class="t-left"></b><span class="t-phase"></span></div></div>
    <p class="t-round"></p>
    <div class="t-btns"><button class="btn primary t-go" data-act="timer-go"></button>
      <button class="btn" data-act="timer-reset">Reset</button></div>
  </section>
  ${presetsCard()}
  <form class="card" data-form="timer"><h2>Rounds and times</h2>
    <div class="grid3">
      <label>Rounds<select name="rounds">${opt([1, 2, 3, 4, 5, 6, 8, 10, 12], s.rounds, v => v)}</select></label>
      <label>Round<select name="work">${opt([30, 60, 90, 120, 180, 240, 300], s.work, fmtClock)}</select></label>
      <label>Rest<select name="rest">${opt([0, 15, 30, 45, 60, 90, 120], s.rest, v => v ? fmtClock(v) : 'None')}</select></label>
    </div>
    <button class="btn wide">Set timer</button>
    <p class="muted small">Bell at the start and end of each round, a double beep with 10 seconds left. Turn your volume up. The screen stays on while the timer runs.</p>
  </form>`;
}

// Updates the timer card in place (no full re-render), so it can tick smoothly
function paintTimer() {
  const el = document.getElementById('tmr');
  if (!el) return;
  const s = tset(), len = phaseLength() || 1;
  el.dataset.phase = timer.phase;
  el.querySelector('.t-left').textContent = fmtClock(Math.max(0, timer.left));
  el.querySelector('.t-phase').textContent = phaseLabel();
  el.querySelector('.t-round').textContent = timer.phase === 'done'
    ? `${s.rounds} ${s.rounds === 1 ? 'round' : 'rounds'} finished` : `Round ${timer.round} of ${s.rounds}`;
  el.querySelector('.prog').style.strokeDashoffset = timer.phase === 'idle' || timer.phase === 'done' ? 0 : 100 - (timer.left / len) * 100;
  el.querySelector('.t-go').textContent = timer.running ? 'Pause' : timer.phase === 'idle' ? 'Start' : timer.phase === 'done' ? 'Start again' : 'Resume';
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act^="timer-"]');
  if (!el) return;
  switch (el.dataset.act) {
    case 'timer-go': timerToggle(); break;
    case 'timer-reset': timerReset(); paintTimer(); break;
    case 'timer-back': history.length > 1 ? history.back() : (location.hash = '#/train'); break;
    case 'timer-preset': {
      // Switches even mid-round (stopping the one running); the address shows the new times
      const p = PRESETS.find(p => p.id === el.dataset.p);
      if (!p) break;
      timerSetup(p.rounds, p.work, p.rest); pickedPreset = p.id;
      const h = `#/timer/${presetLink(p)}`;
      if (location.hash === h) render(); else location.hash = h;
      toast(`${p.name} set: press Start`);
      break;
    }
    case 'timer-open': location.hash = `#/timer/${el.dataset.r}-${el.dataset.w}-60`; break;
  }
});

// Drill doses like "3 rounds × 2 min" get a timer button
function drillTimerBtn(dose) {
  const m = /(\d+) rounds × (\d+) min/.exec(dose);
  return m ? `<button class="tbtn" data-act="timer-open" data-r="${m[1]}" data-w="${m[2] * 60}" aria-label="Open the round timer for ${m[1]} rounds of ${m[2]} minutes">⏱</button>` : '';
}
