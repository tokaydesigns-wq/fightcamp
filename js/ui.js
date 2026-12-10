/* Ringcraft screens (Home, Train, Food, Camp), router, clicks and forms.
   The Learn screens live in learn.js. */

let foodDay = ymd(), foodToday = foodDay;

const ROUTES = { home: homeScreen, train: trainScreen, food: foodScreen, camp: campScreen, learn: learnScreen, p: programScreen, timer: timerScreen, video: videoScreen, about: aboutScreen };

function render() {
  const [name = 'home', arg] = location.hash.replace(/^#\/?/, '').split('/');
  const fn = ROUTES[name] || homeScreen;
  $('#app').innerHTML = fn(arg && decodeURIComponent(arg));
  const tab = { p: 'learn', timer: 'train', video: 'train', about: 'home' }[name] || (ROUTES[name] ? name : 'home');
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  startDemos();
  paintTimer();
  mountVideo();
}
window.addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

/* ---------- Home ---------- */

function homeScreen() {
  const wk = weekTotals(1)[0], day = dayFood(ymd()), p = state.programs.find(p => techById(p.techId));
  const c = state.camp && campStatus(state.camp);
  return `${banner('home', 'Ringcraft', greeting(), `<p class="app-ver">Version ${APP_VERSION}</p>`, niceDate(ymd()))}
  ${installTip()}
  ${c ?`<a class="card camp-mini" href="#/camp"><div class="count"><b>${Math.max(c.daysOut, 0)}</b><span>${c.daysOut === 1 ? 'day' : 'days'}</span></div>
      <div><p class="eyebrow">${c.daysOut >= 0 ? 'To fight night' : 'Fight done'}</p><h2>${esc(c.phase.name)}</h2><p class="muted small">${esc(c.phase.goal)}</p></div></a>`
    : `<a class="card cta" href="#/camp"><span>Got a fight coming up?</span><b>Set your fight date ›</b></a>`}
  <a class="card" href="#/train"><h2>Training this week</h2>
    ${state.weekGoal ? goalLine(wk.count, state.weekGoal) : ''}
    <div class="stats">${stat(wk.count, wk.count === 1 ? 'session' : 'sessions', 'glove')}${stat(wk.mins, 'minutes', 'clock')}${stat(streak(), 'day streak', 'flame')}</div></a>
  <a class="card" href="#/food"><h2>Food today</h2>
    ${meter('Calories', day.kcal, state.targets.kcal)}${meter('Protein', day.protein, state.targets.protein, 'g')}</a>
  ${milestoneMini()}
  ${p ? programMini(p) : `<a class="card cta" href="#/learn"><span>Want to move like a pro?</span><b>Learn from a famous fighter ›</b></a>`}
  <div class="quick"><a class="btn primary" href="#/train">+ Log training</a><a class="btn" href="#/food">+ Log food</a></div>
  ${backupCard()}
  <p class="foot-links"><a href="#/about">About, privacy, terms and credits</a></p>`;
}

/* ---------- Installing on an iPhone ---------- */

// iPhones never offer to install a web app by themselves: it's done from the Share menu, which
// most people don't know. So on an iPhone or iPad that's still using the app in the browser, Home
// shows the steps until they're closed. (iPads say they're a Mac, but have a touch screen.)
const onIOS = () => /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const SHARE_ICON = '<svg class="share-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>';

function installSteps() {
  return `<ol class="install-steps">
    <li>Tap the <b>Share</b> button ${SHARE_ICON} at the bottom of Safari (at the top on an iPad, or next to the address bar in Chrome).</li>
    <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
    <li>Tap <b>Add</b>.</li></ol>`;
}

function installTip() {
  if (!onIOS() || installed() || state.installTipHidden) return '';
  return `<section class="card install-tip"><h2>Put Ringcraft on your home screen</h2>
    <p class="muted small">Then it opens like an app, full screen, and works without internet.</p>
    ${installSteps()}
    <button class="btn wide" data-act="install-hide">Got it</button></section>`;
}

/* ---------- About: privacy, health note and credits ---------- */

function aboutScreen() {
  return `<header class="page-head"><a class="back" href="#/home">‹ Home</a><h1>About Ringcraft</h1>
    <p class="muted">Version ${APP_VERSION}</p></header>
  <section class="card"><h2>Look</h2>
    <p class="muted small">Auto follows your phone's light or dark setting.</p>
    <div class="chips" role="group" aria-label="Look">${[['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([id, label]) =>
      `<button class="chip${state.theme === id ? ' on' : ''}" data-act="theme" data-theme-id="${id}" aria-pressed="${state.theme === id}">${label}</button>`).join('')}</div></section>
  <section class="card"><h2>Add it to your home screen</h2>
    <p>Then Ringcraft opens like an app, full screen, and works without internet.</p>
    <p><b>iPhone or iPad:</b></p>${installSteps()}
    <p><b>Android:</b> in Chrome, tap the menu <b>⋮</b> at the top right, then <b>Add to Home screen</b> or <b>Install app</b>.</p></section>
  <section class="card"><h2>Your privacy</h2>
    <p>Everything you log stays on this phone. Ringcraft has no accounts, no ads and no tracking. Video check looks at your videos on the phone and never uploads them.</p>
    <a class="btn wide" href="privacy.html">Read the privacy policy</a></section>
  <section class="card"><h2>Not medical advice</h2>
    <p>Ringcraft gives general training and nutrition information. Talk to a doctor before starting a new training plan or cutting weight, especially for a weigh-in. Train with a qualified coach, and only spar with protective gear and supervision.</p>
    <a class="btn wide" href="terms.html">Read the terms of use</a></section>
  <section class="card"><h2>Fighters</h2>
    <p>Famous fighters are named to describe their style and how they use a technique. Ringcraft isn't connected to, or endorsed by, any of them.</p></section>
  <section class="card"><h2>Credits</h2>
    <ul class="credits">
      <li><b>3D animations</b> are drawn with <a href="https://threejs.org" target="_blank" rel="noopener">three.js</a>, MIT licence. <a href="js/vendor/LICENSE.three.txt" target="_blank" rel="noopener">Licence</a></li>
      <li><b>Video check</b> uses Google <a href="https://ai.google.dev/edge/mediapipe" target="_blank" rel="noopener">MediaPipe</a> Tasks Vision and its Pose Landmarker model, Apache License 2.0. <a href="js/vendor/mediapipe/LICENSE.txt" target="_blank" rel="noopener">Licence</a> · <a href="js/vendor/mediapipe/NOTICE.txt" target="_blank" rel="noopener">Notice</a></li>
      <li><b>Fighter summaries and photos</b> come from <a href="https://en.wikipedia.org" target="_blank" rel="noopener">Wikipedia</a>. Text is available under the <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a> licence; each photo's author and licence are on its Wikipedia page ("Read more on Wikipedia").</li>
      <li><b>Drills, learning steps, animations and artwork</b> are Ringcraft's own.</li>
    </ul></section>`;
}

/* ---------- Updates ---------- */

// A new version has downloaded and taken over in the background. The screen still shows the old
// one until the page reloads, so say so and offer to switch now.
function updateReady() {
  if (document.getElementById('updateBar')) return;
  const bar = document.createElement('div');
  bar.id = 'updateBar'; bar.className = 'update-bar';
  bar.innerHTML = '<span>A new version of Ringcraft is ready.</span><button class="btn primary" data-act="update-now">Update now</button>';
  document.body.append(bar);
}
document.addEventListener('click', e => { if (e.target.closest('[data-act="update-now"]')) location.reload(); });

/* ---------- Backup and restore ---------- */

function backupCard() {
  return `<details class="card"><summary>Backup and restore</summary>
    <p class="muted small">Your data lives only on this phone. Save a backup file now and then, and load it back after changing phones or clearing the browser.</p>
    <button class="btn primary wide" data-act="backup-save">Save a backup file</button>
    <label class="btn wide filebtn">Load a backup file<input type="file" accept=".json,application/json" data-restore hidden></label></details>`;
}

function backupSave() {
  // The app id stays 'fightcamp' (the app's old name) so backups made before and after the rename both load
  const blob = new Blob([JSON.stringify({ app: 'fightcamp', version: 1, saved: new Date().toISOString(), data: state }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `ringcraft-backup-${ymd()}.json`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Backup saved');
}

function backupLoad(file) {
  const r = new FileReader();
  r.onload = () => {
    let b;
    try { b = JSON.parse(r.result); } catch (e) { /* handled below */ }
    if (!b || b.app !== 'fightcamp' || !b.data || typeof b.data !== 'object') { toast("That isn't a Ringcraft backup"); return; }
    const d = b.data, n = (d.sessions || []).length, m = (d.meals || []).length;
    const have = state.sessions.length || state.meals.length || state.weights.length || state.camp || state.programs.length;
    const msg = `Load this backup (${n} sessions, ${m} meals)?` + (have ? ' It will replace everything currently on this phone.' : '');
    if (!confirm(msg)) return;
    localStorage.setItem(KEY, JSON.stringify(d));
    state = loadState(); save(); render(); toast('Backup loaded');
  };
  r.readAsText(file);
}

/* ---------- Weekly goal, bests, milestones ---------- */

function goalLine(count, goal) {
  const hit = count >= goal;
  return `<div class="wk-goal">${goalRing(count, goal)}<div><b>${hit ? 'Goal hit' : `${count} of ${goal} this week`}</b>
    <p class="muted small">${hit ? `${count} of ${goal} sessions. Nice work.` : `${goal - count} more ${goal - count === 1 ? 'session' : 'sessions'} to reach your weekly goal`}</p></div></div>`;
}

// Home: the newest badge earned and how far it is to the next one (nothing until the first session)
function milestoneMini() {
  if (!state.sessions.length) return '';
  const { newest, next, have } = milestones();
  const toNext = next ? `<div class="bar"><i style="width:${Math.min(100, Math.round(have / next.n * 100))}%"></i></div>
    <p class="muted small">${next.kind === 'sessions' ? `${have} of ${next.n} sessions` : `${have} of ${next.n} days in a row`} for ${newest ? 'the next badge' : 'this badge'}</p>` :'<p class="muted small">You\'ve earned every badge. Legend.</p>';
  return `<a class="card milestone" href="#/train">${badge(newest || next, !!newest)}
    <div><p class="eyebrow">${newest ? 'Latest badge' : 'Your first badge'}</p><h2>${esc((newest || next).label)}</h2>
    ${newest ? `<p class="muted small">Earned ${esc(niceDate(newest.date))}</p>` : ''}${toNext}</div></a>`;
}

function bestsCard() {
  const b = personalBests();
  if (!b) return '';
  const row = (ic, big, label, when) => `<li>${icon(ic)}<div><b>${big}</b><span class="muted small">${label}</span></div><span class="muted small">${esc(when)}</span></li>`;
  const week = w => `week of ${shortDate(w.start)}`;
  return `<section class="card"><h2>Your bests</h2><ul class="bests">
    ${row('clock', `${+b.longest.mins || 0} min`, 'Longest session', shortDate(b.longest.date))}
    ${+b.rounds.rounds ? row('glove', `${+b.rounds.rounds} rounds`, 'Most rounds in a session', shortDate(b.rounds.date)) : ''}
    ${row('chart', `${b.weekCount.count} ${b.weekCount.count === 1 ? 'session' : 'sessions'}`, 'Busiest week', week(b.weekCount))}
    ${row('chart', `${b.weekMins.mins} min`, 'Most minutes in a week', week(b.weekMins))}
    ${row('flame', `${b.streak.n} ${b.streak.n === 1 ? 'day' : 'days'}`, 'Longest streak', b.streak.n > 1 ? `to ${shortDate(b.streak.to)}` : shortDate(b.streak.to))}
    </ul></section>`;
}

function badgesCard() {
  if (!state.sessions.length) return '';
  const { all } = milestones();
  return `<section class="card"><h2>Badges</h2><div class="badges">${all.map(m =>
    `<div>${badge(m, !!m.date)}<span class="small ${m.date ? '' : 'muted'}">${esc(m.label)}</span></div>`).join('')}</div>
    <p class="muted small">Earn them by logging sessions and training days in a row.</p></section>`;
}

function goalCard() {
  const g = state.weekGoal;
  return `<details class="card"><summary>Weekly goal${g ? `: ${g} ${g === 1 ? 'session' : 'sessions'}` : ''}</summary>
    <form data-form="goal"><label>Sessions a week<select name="goal">
      ${[0, 1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}" ${n === g ? 'selected' : ''}>${n ? n : 'No goal'}</option>`).join('')}</select></label>
      <p class="muted small">Home shows a ring that fills up as you log sessions. Weeks start on Monday.</p>
      <button class="btn primary wide">Save goal</button></form></details>`;
}

function programMini(p) {
  const s = progStats(p), t = techById(p.techId);
  return `<a class="card" href="#/p/${p.id}"><p class="eyebrow">Learning</p><h2>${esc(t.name)}</h2>
    ${p.fighter ? `<p class="muted small">like ${esc(p.fighter)}</p>` : ''}
    <div class="bar"><i style="width:${s.pct}%"></i></div><p class="muted small">${s.done} of ${s.total} steps done</p>
    ${s.next ? `<p class="small step-next">Next: <b>${esc(s.next.text)}</b></p>` : '<p class="small step-next">All steps done.</p>'}</a>`;
}

/* ---------- Train ---------- */

function trainScreen() {
  const weeks = weekTotals(8);
  const avg = Math.round(weeks.slice(0, 7).reduce((t, w) => t + w.mins, 0) / 7);
  const list = [...state.sessions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 50);
  return `${banner('train', 'Training', 'Log it, track it, get better.', '<a class="btn" href="#/timer">⏱ Round timer</a> <a class="btn" href="#/video">🎥 Video check</a>')}
  ${usualsCard()}
  <form class="card" data-form="session"><h2>Log a session</h2>
    <div class="grid2">
      <label>Date<input type="date" name="date" value="${ymd()}" max="${ymd()}" required></label>
      <label>Type<select name="type">${SESSION_TYPES.map(t => `<option value="${t.id}">${esc(t.label)}</option>`).join('')}</select></label>
      <label>Minutes<input type="number" name="mins" inputmode="numeric" min="1" max="600" value="60" required></label>
      <label>Rounds <span class="muted">(optional)</span><input type="number" name="rounds" inputmode="numeric" min="0" max="99"></label>
    </div>
    <label>How hard was it? <b id="rpeOut">6</b>/10<input type="range" name="rpe" min="1" max="10" value="6"></label>
    <div class="scale muted small"><span>Easy</span><span>All-out</span></div>
    <label>Notes<textarea name="notes" rows="2" placeholder="What did you work on?"></textarea></label>
    ${sparNotes()}
    <button class="btn primary wide">Save session</button>
    ${state.usuals.length < MAX_USUALS ? '<button type="button" class="btn wide" data-act="usual-save">★ Save this as a usual session</button>' : ''}</form>
  <section class="card"><h2>Last 8 weeks</h2>
    ${barChart(weeks.map(w => w.mins), weeks.map(w => shortDate(w.start)), 'Minutes trained each week')}
    <p class="muted small">Minutes trained each week (week starting)</p>
    <div class="stats">${stat(weeks.at(-1).mins, 'this week', 'clock')}${stat(avg, 'avg/week before', 'chart')}${stat(streak(), 'day streak', 'flame')}</div></section>
  ${goalCard()}${bestsCard()}${badgesCard()}
  <section class="card"><h2>History</h2>
    ${list.length ? `<ul class="list">${list.map(sessionRow).join('')}</ul>` : emptyState('No sessions yet. Log your first one above.')}</section>`;
}

// "Usual" sessions: saved once, logged for today with one tap (with Undo). Managed in a small list.
function usualsCard() {
  const u = state.usuals;
  if (!u.length) return '';
  return `<section class="card"><h2>Your usual sessions</h2>
    <div class="chips">${u.map(x => `<button class="chip" data-act="usual-log" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>
    <p class="muted small">Tap one to log it for today.</p>
    <details class="usual-manage"><summary class="small">Rename or delete</summary>
      <ul class="list">${u.map(x => `<li class="row"><div><b>${esc(x.name)}</b>
        <p class="small muted">${esc(typeLabel(x.type))} · ${esc(x.mins)} min${x.rounds ? ` · ${esc(x.rounds)} rounds` : ''} · effort ${esc(x.rpe)}/10</p></div>
        <span class="usual-btns"><button class="btn" data-act="usual-rename" data-id="${esc(x.id)}">Rename</button>
        <button class="x" data-act="usual-del" data-id="${esc(x.id)}" aria-label="Delete ${esc(x.name)}">×</button></span></li>`).join('')}</ul></details></section>`;
}

function sessionRow(s) {
  return `<li class="row"><div><b>${esc(typeLabel(s.type))}</b> <span class="muted small">${esc(niceDate(s.date))}</span>
    <p class="small">${esc(s.mins)} min${s.rounds ? ` · ${esc(s.rounds)} rounds` : ''} · effort ${esc(s.rpe)}/10</p>
    ${s.notes ? `<p class="small muted">${esc(s.notes)}</p>` : ''}
    ${s.worked ? `<p class="small spar-line"><b>Worked:</b> ${esc(s.worked)}</p>` : ''}
    ${s.fix ? `<p class="small spar-line"><b>To fix:</b> ${esc(s.fix)}</p>` : ''}</div>
    <button class="x" data-act="session-del" data-id="${esc(s.id)}" aria-label="Delete session">×</button></li>`;
}

// Sparring notes: two extra boxes in the log form, shown only when the type is Sparring, with the
// notes from the last sparring session above them as a reminder
function lastSparNotes() {
  return [...state.sessions].filter(s => s.type === 'sparring' && (s.worked || s.fix))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))[0];
}

function sparNotes() {
  const last = lastSparNotes();
  return `<div class="spar-notes" hidden>
    ${last ? `<div class="note spar-last"><p class="eyebrow">Last sparring · ${esc(niceDate(last.date))}</p>
      ${last.fix ? `<p class="small">Last time you wanted to fix: <b>${esc(last.fix)}</b></p>` : ''}
      ${last.worked ? `<p class="small">What worked: ${esc(last.worked)}</p>` : ''}</div>` : ''}
    <label>What worked <span class="muted">(optional)</span><textarea name="worked" rows="2" placeholder="e.g. Jab to the body landed clean"></textarea></label>
    <label>What to fix <span class="muted">(optional)</span><textarea name="fix" rows="2" placeholder="e.g. Kept my hands low after kicking"></textarea></label></div>`;
}

/* ---------- Food ---------- */

// If the app was left open overnight, "today" on the Food screen moves on to the new day
// (a past day you picked stays picked)
function rollFoodDay() {
  if (foodToday !== ymd()) { if (foodDay === foodToday) foodDay = ymd(); foodToday = ymd(); }
}

function foodScreen() {
  rollFoodDay();
  const day = dayFood(foodDay), today = foodDay === ymd();
  const recent = recentMeals(), water = state.water[foodDay] || 0;
  const weights = [...state.weights].sort((a, b) => a.date.localeCompare(b.date)).slice(-30);
  const last = weights.at(-1), weekAgo = weights.find(w => w.date >= addDays(ymd(), -7));
  const limit = state.camp && state.camp.limitKg;
  return `${banner('food', 'Food', 'Fuel for training and making weight.')}
  <div class="daynav"><button class="btn" data-act="food-day" data-d="-1" aria-label="Previous day">‹</button>
    <b>${today ? 'Today' : esc(niceDate(foodDay))}</b>
    <button class="btn" data-act="food-day" data-d="1" ${today ? 'disabled' : ''} aria-label="Next day">›</button></div>
  <section class="card">${meter('Calories', day.kcal, state.targets.kcal)}${meter('Protein', day.protein, state.targets.protein, 'g')}</section>
  <section class="card"><h2>Water ${today ? 'today' : 'that day'}</h2>
    ${meter('Glasses (250 ml each)', water, state.targets.water)}
    <div class="water-row"><button class="btn" data-act="water" data-d="-1" ${water ? '' : 'disabled'} aria-label="Remove a glass">−</button>
      <button class="btn primary" data-act="water" data-d="1">+ 1 glass</button></div>
    <p class="muted small">${water ? (water * 0.25).toFixed(2).replace(/0$/, '') + ' litres so far. ' : ''}Just drinking enough through the day. This is not about cutting water: never do that without a doctor or coach.</p></section>
  <form class="card" data-form="meal"><h2>Add food</h2>
    <label>What did you eat?<input name="name" required placeholder="e.g. Chicken and rice" autocomplete="off"></label>
    <div class="grid2"><label>Calories<input type="number" name="kcal" inputmode="numeric" min="0" max="5000"></label>
    <label>Protein (g)<input type="number" name="protein" inputmode="decimal" step="0.1" min="0" max="400"></label></div>
    <button class="btn primary wide">Add</button>
    ${state.favMeals.length ? `<p class="muted small">Favourites (tap to add, ★ to remove):</p><div class="chips">${state.favMeals.map(m =>
      `<span class="chip fav"><button type="button" class="chip-main" data-act="meal-fav-add" data-id="${esc(m.id)}">${esc(m.name)}</button><button type="button" class="chip-star on" data-act="meal-unstar" data-id="${esc(m.id)}" aria-label="Remove ${esc(m.name)} from favourites" title="Remove from favourites">★</button></span>`).join('')}</div>` : ''}
    ${recent.length ? `<p class="muted small">Eat it again:</p><div class="chips">${recent.map((m, i) =>
      `<span class="chip fav"><button type="button" class="chip-main" data-act="meal-again" data-i="${i}">${esc(m.name)}</button><button type="button" class="chip-star" data-act="meal-star" data-name="${esc(m.name)}" aria-label="Add ${esc(m.name)} to favourites" title="Add to favourites">☆</button></span>`).join('')}</div>` : ''}</form>
  <section class="card"><h2>${today ? 'Eaten today' : 'Eaten that day'}</h2>
    ${day.meals.length ? `<ul class="list">${day.meals.map(m => `<li class="row"><div><b>${esc(m.name)}</b>
      <p class="small muted">${+m.kcal || 0} kcal · ${+m.protein || 0} g protein</p></div>
      <span class="row-btns"><button class="x star ${favIndex(m.name) >= 0 ? 'on' : ''}" data-act="${favIndex(m.name) >= 0 ? 'meal-unstar' : 'meal-star'}" data-name="${esc(m.name)}" aria-label="${favIndex(m.name) >= 0 ? 'Remove from favourites' : 'Add to favourites'}">${favIndex(m.name) >= 0 ? '★' : '☆'}</button>
      <button class="x" data-act="meal-del" data-id="${esc(m.id)}" aria-label="Delete">×</button></span></li>`).join('')}</ul>`
      : emptyState('Nothing logged yet.')}</section>
  <section class="card"><h2>Weight</h2>
    <form class="inline" data-form="weight"><input type="number" name="w" aria-label="Today's weight" step="0.1" min="20" max="400" inputmode="decimal"
      placeholder="Today's weight (${state.unit})" required><button class="btn primary">Save</button></form>
    ${last ? `<div class="stats">${stat(fmtW(last.kg), 'latest', 'scale')}${weekAgo && weekAgo !== last ? stat((last.kg - weekAgo.kg > 0 ? '+' : '') + fmtW(last.kg - weekAgo.kg), 'this week') : ''}
      ${limit ? stat(fmtW(Math.abs(last.kg - limit)), last.kg > limit ? 'over the limit' : 'under the limit') : ''}</div>` : ''}
    ${weights.length >= 2 ? lineChart(weights.map(w => ({ date: w.date, v: round1(fromKg(w.kg)) })), limit ? round1(fromKg(limit)) : null, 'Weight over time')
      : '<p class="muted small">Log your weight a couple of times to see a chart.</p>'}</section>
  <details class="card"><summary>Daily targets and units</summary>
    <form data-form="targets"><div class="grid2">
      <label>Calories a day<input type="number" name="kcal" value="${state.targets.kcal}" min="800" max="8000" required></label>
      <label>Protein a day (g)<input type="number" name="protein" value="${state.targets.protein}" min="20" max="500" required></label></div>
      <label>Water a day (glasses of 250 ml)<input type="number" name="water" value="${state.targets.water}" min="1" max="30" required></label>
      <label>Weight unit<select name="unit"><option value="kg" ${state.unit === 'kg' ? 'selected' : ''}>Kilograms (kg)</option>
        <option value="lb" ${state.unit === 'lb' ? 'selected' : ''}>Pounds (lb)</option></select></label>
      <p class="muted small">Not sure? A common starting point for fighters is about 2 g of protein per kg of body weight. A coach or dietitian can set your calories.</p>
      <button class="btn primary wide">Save targets</button></form></details>`;
}

/* ---------- Camp ---------- */

function campScreen() {
  const c = state.camp;
  if (!c) return `${banner('camp', 'Fight camp', 'Your road to fight night, week by week.')}
    <section class="card"><h2>Got a fight booked?</h2><p>Add the date and you'll get a countdown and tips for each stage of camp, from the first hard weeks to the weigh-in.</p></section>
    ${campForm({})}${fightRecord()}${phaseList(null)}`;
  const s = campStatus(c), pace = cutPace(c), ph = s.phase;
  return `${banner('camp', 'Fight camp', c.opponent ? 'vs ' + c.opponent : 'Your road to fight night.')}
  <section class="card countdown poster"><div class="count big"><b>${Math.max(s.daysOut, 0)}</b><span>${s.daysOut === 1 ? 'day to go' : s.daysOut < 0 ? 'fight done' : 'days to go'}</span></div>
    <div><h2>${c.opponent ? 'vs ' + esc(c.opponent) : 'Fight night'}</h2><p class="muted">${esc(niceDate(c.date))}${c.cls ? ' · ' + esc(c.cls) : ''}</p>
    ${c.limitKg ? `<p class="small">Weight limit: <b>${fmtW(c.limitKg)}</b></p>` : ''}</div></section>
  ${pace ? weightPace(pace) : c.limitKg && s.daysOut > 0 ? '<p class="card note">Log your weight on the Food tab to see how you\'re tracking against the limit.</p>' : ''}
  <section class="card phase now"><p class="eyebrow">Right now · ${esc(ph.when)}</p><h2>${esc(ph.name)}</h2><p>${esc(ph.goal)}</p>${phaseBody(ph)}</section>
  ${phaseList(ph)}
  ${fightRecord()}
  <details class="card"><summary>Change fight details</summary>${campForm(c, true)}
    <button class="btn ghost wide danger" data-act="camp-clear">Remove this fight</button></details>`;
}

function weightPace(p) {
  if (p.toGo <= 0) return `<p class="card note good">You're already on weight. Keep it steady and keep eating well.</p>`;
  // In the last week a "per week" pace means nothing, so just say how far off you are
  if (p.days <= 7) {
    const big = p.toGo / p.now * 100 > 2;
    return `<section class="card note ${big ? 'warn' : ''}"><b>${fmtW(p.toGo)} over the limit</b>
      <p class="small">${p.days === 1 ? '1 day' : p.days + ' days'} to go. ${big
        ? 'That\'s a lot to lose this close to the fight. Talk to your coach, and never sweat or starve it off without a coach or doctor supervising.'
        : 'Follow the fight-week food tips below and keep drinking normally unless your coach has a supervised plan.'}</p></section>`;
  }
  // Up to 1% a week is the safe pace in the camp tips; over 1.5% gets a warning.
  // (Judged on the rounded number shown, so "1%" never comes with "quicker than 1%".)
  const pct = round1(p.pct), fast = pct > 1.5;
  const msg = fast ? 'That\'s faster than the safe pace of about 1% a week. Talk to your coach about the plan, or think about a different weight class.'
    : pct > 1 ? 'That\'s a little quicker than the ideal 1% a week, so start steady now and avoid a big cut at the end.'
    : 'That\'s a sensible pace.';
  return `<section class="card ${fast ? 'note warn' : 'note'}"><b>${fmtW(p.toGo)} to go</b>
    <p class="small">That's about ${fmtW(p.perWeek)} a week (${pct}% of your body weight). ${msg}</p></section>`;
}

const phaseBody = ph => `<h3>Training</h3><ul>${ph.train.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
  <h3>Food and weight</h3><ul>${ph.food.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
  <h3>Tips</h3><ul>${ph.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;

function phaseList(current) {
  return `<section class="card"><h2>${current ? 'The whole camp' : 'How a camp works'}</h2>
    ${PHASES.map(p => `<details class="phase-row ${p === current ? 'on' : ''}"><summary><b>${esc(p.name)}</b><span class="muted small">${esc(p.when)}</span></summary>
      <p>${esc(p.goal)}</p>${phaseBody(p)}</details>`).join('')}</section>`;
}

function campForm(c, inline) {
  const lim = c.limitKg ? round1(fromKg(c.limitKg)) : '';
  return `<form class="${inline ? '' : 'card'}" data-form="camp">${inline ? '' : '<h2>Fight details</h2>'}
    <label>Fight date<input type="date" name="date" value="${esc(c.date || '')}" min="${ymd()}" required></label>
    <label>Opponent <span class="muted">(optional)</span><input name="opponent" value="${esc(c.opponent || '')}" autocomplete="off"></label>
    <div class="grid2"><label>Weight class <span class="muted">(optional)</span><input name="cls" value="${esc(c.cls || '')}" placeholder="e.g. Lightweight"></label>
    <label>Weight limit (${state.unit})<input type="number" name="limit" step="0.1" min="20" max="400" value="${lim}" inputmode="decimal"></label></div>
    <button class="btn primary wide">${inline ? 'Save changes' : 'Start my camp'}</button></form>`;
}

/* ---------- Fight record ---------- */

// The fight being added or edited (null when the form is closed)
let fightDraft = null;

function fightRecord() {
  const list = [...state.fights].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const n = r => state.fights.filter(f => f.result === r).length;
  // Once the camp's fight day comes, offer to add the result (unless a fight on that day is already in)
  const c = state.camp, due = c && campStatus(c).daysOut <= 0 && !state.fights.some(f => f.date === c.date) && !fightDraft;
  return `<section class="card fights" id="fights"><h2>Fight record</h2>
    ${list.length ? `<div class="record"><b>${n('win')}-${n('loss')}-${n('draw')}</b><span class="muted small">wins · losses · draws</span></div>` : ''}
    ${due ? `<div class="note fight-due"><p>How did the fight${c.opponent ? ' vs ' + esc(c.opponent) : ''} go?</p>
      <button class="btn primary" data-act="fight-from-camp">Add the result</button></div>` : ''}
    ${fightDraft ? fightForm(fightDraft) : `<button class="btn wide" data-act="fight-add">+ Add a fight</button>`}
    ${list.length ? `<ul class="list">${list.map(fightRow).join('')}</ul>` : fightDraft ? '' : '<p class="muted small">No fights logged yet. Add past fights to keep your record in one place.</p>'}</section>`;
}

function fightRow(f) {
  return `<li class="row"><div><span class="res res-${esc(f.result)}">${esc(FIGHT_RESULTS[f.result])}</span>
    <b>${f.opponent ? 'vs ' + esc(f.opponent) : 'Fight'}</b>
    <p class="small muted">${esc(niceDate(f.date))} · ${esc(FIGHT_METHODS[f.method])}</p>
    ${f.notes ? `<p class="small">${esc(f.notes)}</p>` : ''}</div>
    <div class="row-btns"><button class="x" data-act="fight-edit" data-id="${esc(f.id)}" aria-label="Edit fight">✎</button>
    <button class="x" data-act="fight-del" data-id="${esc(f.id)}" aria-label="Delete fight">×</button></div></li>`;
}

function fightForm(d) {
  const opt = (obj, cur) => Object.entries(obj).map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('');
  return `<form data-form="fight" class="fight-form"><input type="hidden" name="id" value="${esc(d.id || '')}">
    <div class="grid2"><label>Date<input type="date" name="date" value="${esc(d.date || ymd())}" max="${ymd()}" required></label>
    <label>Opponent <span class="muted">(optional)</span><input name="opponent" value="${esc(d.opponent || '')}" autocomplete="off"></label>
    <label>Result<select name="result">${opt(FIGHT_RESULTS, d.result || 'win')}</select></label>
    <label>How it ended<select name="method">${opt(FIGHT_METHODS, d.method || 'decision')}</select></label></div>
    <label>Notes <span class="muted">(optional)</span><textarea name="notes" rows="2" placeholder="e.g. Round 2, body kick then cross">${esc(d.notes || '')}</textarea></label>
    <div class="grid2"><button type="button" class="btn" data-act="fight-cancel">Cancel</button>
    <button class="btn primary">${d.id ? 'Save changes' : 'Add fight'}</button></div></form>`;
}

/* ---------- Clicks ---------- */

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  if (learnAct(act, el)) return;
  switch (act) {
    case 'theme':
      state.theme = ['light', 'dark'].includes(el.dataset.themeId) ? el.dataset.themeId : 'auto';
      save(); applyTheme(); render();
      break;
    case 'session-del':
      if (confirm('Delete this session?')) { state.sessions = state.sessions.filter(s => s.id !== el.dataset.id); save(); render(); }
      break;
    case 'usual-save': {
      const f = Object.fromEntries(new FormData(el.closest('form')));
      if (state.usuals.length >= MAX_USUALS) { toast(`You can save up to ${MAX_USUALS} usual sessions`); break; }
      const name = (prompt('Name this usual session', `${typeLabel(f.type)} ${f.mins || 60} min`) || '').trim().slice(0, 40);
      if (!name) break;
      state.usuals.push({ id: uid(), name, type: f.type, mins: Math.min(600, Math.max(1, Math.round(+f.mins) || 60)),
        rounds: Math.min(99, Math.max(0, Math.round(+f.rounds) || 0)), rpe: Math.min(10, Math.max(1, Math.round(+f.rpe) || 6)) });
      save(); render(); toast('Saved. Find it at the top of Train');
      break;
    }
    case 'usual-log': {
      const u = state.usuals.find(x => x.id === el.dataset.id);
      if (!u) break;
      const s = { id: uid(), date: ymd(), type: u.type, mins: u.mins, rounds: u.rounds, rpe: u.rpe, notes: '' };
      state.sessions.push(s); save(); render();
      toast(`Logged: ${u.name}`, () => { state.sessions = state.sessions.filter(x => x.id !== s.id); save(); render(); });
      break;
    }
    case 'usual-rename': {
      const u = state.usuals.find(x => x.id === el.dataset.id);
      const name = u && (prompt('New name', u.name) || '').trim().slice(0, 40);
      if (name) { u.name = name; save(); render(); document.querySelector('.usual-manage')?.setAttribute('open', ''); }
      break;
    }
    case 'usual-del': {
      const u = state.usuals.find(x => x.id === el.dataset.id);
      if (u && confirm(`Delete "${u.name}"? Sessions you already logged stay.`)) {
        state.usuals = state.usuals.filter(x => x !== u); save(); render();
        if (state.usuals.length) document.querySelector('.usual-manage')?.setAttribute('open', '');
      }
      break;
    }
    case 'meal-del': state.meals = state.meals.filter(m => m.id !== el.dataset.id); save(); render(); break;
    case 'meal-again': {
      const m = recentMeals()[+el.dataset.i];
      rollFoodDay();
      state.meals.push({ id: uid(), date: foodDay, name: m.name, kcal: m.kcal, protein: m.protein }); save(); render();
      break;
    }
    case 'water': {
      rollFoodDay();
      const n = Math.min(40, Math.max(0, (state.water[foodDay] || 0) + +el.dataset.d));
      if (n) state.water[foodDay] = n; else delete state.water[foodDay];
      save(); render();
      break;
    }
    case 'meal-fav-add': {
      const m = state.favMeals.find(f => f.id === el.dataset.id);
      if (!m) break;
      rollFoodDay();
      state.meals.push({ id: uid(), date: foodDay, name: m.name, kcal: m.kcal, protein: m.protein }); save(); render();
      break;
    }
    case 'meal-star': {
      // Uses the latest logged version of that meal's calories and protein
      const name = el.dataset.name, m = [...state.meals].reverse().find(x => x.name.toLowerCase() === name.toLowerCase());
      if (!m || favIndex(name) >= 0) break;
      if (state.favMeals.length >= MAX_FAV_MEALS) { toast('You can keep up to ' + MAX_FAV_MEALS + ' favourites. Remove one first.'); break; }
      state.favMeals.push({ id: uid(), name: m.name, kcal: +m.kcal || 0, protein: +m.protein || 0 }); save(); render(); toast('Added to favourites');
      break;
    }
    case 'meal-unstar': {
      const i = el.dataset.id ? state.favMeals.findIndex(f => f.id === el.dataset.id) : favIndex(el.dataset.name);
      if (i < 0) break;
      state.favMeals.splice(i, 1); save(); render(); toast('Removed from favourites');
      break;
    }
    case 'food-day': foodDay = addDays(foodDay, +el.dataset.d); if (foodDay > ymd()) foodDay = ymd(); render(); break;
    case 'backup-save': backupSave(); break;
    case 'install-hide': state.installTipHidden = true; save(); render(); toast('You can find these steps under About'); break;
    case 'camp-clear': if (confirm('Remove this fight?')) { state.camp = null; save(); render(); } break;
    case 'fight-add': fightDraft = {}; render(); break;
    case 'fight-from-camp': fightDraft = { date: state.camp.date, opponent: state.camp.opponent || '' }; render(); break;
    case 'fight-edit': fightDraft = { ...state.fights.find(f => f.id === el.dataset.id) }; render(); break;
    case 'fight-cancel': fightDraft = null; render(); break;
    case 'fight-del':
      if (confirm('Delete this fight from your record?')) { state.fights = state.fights.filter(f => f.id !== el.dataset.id); save(); render(); }
      break;
  }
});

document.addEventListener('change', e => {
  if (e.target.matches('[data-restore]') && e.target.files[0]) { backupLoad(e.target.files[0]); e.target.value = ''; }
  if (e.target.matches('[data-form="session"] [name="type"]')) {
    const box = e.target.form.querySelector('.spar-notes');
    if (box) box.hidden = e.target.value !== 'sparring';
  }
});

document.addEventListener('input', e => {
  if (e.target.name === 'rpe') $('#rpeOut').textContent = e.target.value;
});

/* ---------- Forms ---------- */

document.addEventListener('submit', e => {
  const form = e.target.closest('[data-form]');
  if (!form) return;
  e.preventDefault();
  const f = Object.fromEntries(new FormData(form));
  const num = v => v === '' || v == null ? 0 : +v;
  switch (form.dataset.form) {
    case 'session':
      state.sessions.push({ id: uid(), date: f.date, type: f.type, mins: num(f.mins), rounds: num(f.rounds), rpe: num(f.rpe), notes: f.notes.trim(),
        ...(f.type === 'sparring' && (f.worked.trim() || f.fix.trim()) ? { worked: f.worked.trim(), fix: f.fix.trim() } : {}) });
      toast('Session saved. Nice work!');
      break;
    case 'meal':
      // (a name of only spaces passes the "required" check, but would save a blank meal)
      if (!f.name.trim()) { toast('Type what you ate first'); return; }
      rollFoodDay();
      state.meals.push({ id: uid(), date: foodDay, name: f.name.trim(), kcal: num(f.kcal), protein: num(f.protein) });
      break;
    case 'weight': {
      const kg = Math.round(toKg(+f.w) * 100) / 100;
      state.weights = state.weights.filter(w => w.date !== ymd()).concat({ date: ymd(), kg });
      toast('Weight saved');
      break;
    }
    case 'targets':
      state.targets = { kcal: num(f.kcal), protein: num(f.protein), water: Math.min(30, Math.max(1, Math.round(num(f.water)) || 8)) }; state.unit = f.unit;
      toast('Targets saved');
      break;
    case 'goal':
      state.weekGoal = Math.min(14, Math.max(0, Math.round(num(f.goal))));
      toast(state.weekGoal ? 'Goal saved' : 'Goal turned off');
      break;
    case 'camp':
      state.camp = { date: f.date, opponent: f.opponent.trim(), cls: f.cls.trim(), limitKg: f.limit ? Math.round(toKg(+f.limit) * 100) / 100 : null, start: (state.camp && state.camp.start) || ymd() };
      toast('Camp is on. Let\'s go!');
      break;
    case 'fight': {
      const fight = { id: f.id || uid(), date: f.date, opponent: f.opponent.trim(), result: f.result, method: f.method, notes: f.notes.trim() };
      state.fights = state.fights.filter(x => x.id !== fight.id).concat(fight);
      fightDraft = null;
      toast(f.id ? 'Fight updated' : 'Fight added to your record');
      break;
    }
    case 'learn': runLearn(f.q); return;
    case 'timer': timerSetup(+f.rounds, +f.work, +f.rest); toast('Timer set'); break;
  }
  save(); render();
});

// Optional undo: adds an Undo button and keeps the toast up a little longer
function toast(msg, undo) {
  document.querySelectorAll('.toast').forEach(x => x.remove());   // a new message replaces the last one
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  if (undo) {
    const b = document.createElement('button');
    b.className = 'toast-undo'; b.textContent = 'Undo';
    b.onclick = () => { t.remove(); undo(); };
    t.append(b);
  }
  document.body.append(t);
  setTimeout(() => t.remove(), undo ? 6000 : 2200);
}
