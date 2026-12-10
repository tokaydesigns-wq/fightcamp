/* Ringcraft core: helpers, dates, saved state and training/food maths */

// The app's version, shown on the Home screen. Keep it equal to the number in CACHE in sw.js
// (bump both on every release).
const APP_VERSION = 45;


const KEY = 'fightcamp.v1';
const $ = (sel, el = document) => el.querySelector(sel);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const round1 = n => Math.round(n * 10) / 10;

// Dates are kept as local "YYYY-MM-DD" strings, so a late-night session stays on the right day
function ymd(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function parseYmd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function addDays(s, n) { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
function daysBetween(a, b) { return Math.round((parseYmd(b) - parseYmd(a)) / 864e5); }
// Weeks start on Monday
function weekStart(s) { const d = parseYmd(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); }
function niceDate(s) { return parseYmd(s).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }); }
function shortDate(s) { return parseYmd(s).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); }

const SESSION_TYPES = [
  { id: 'boxing', label: 'Boxing' },
  { id: 'muaythai', label: 'Muay Thai / Kickboxing' },
  { id: 'bjj', label: 'BJJ' },
  { id: 'wrestling', label: 'Wrestling' },
  { id: 'mma', label: 'MMA' },
  { id: 'sparring', label: 'Sparring' },
  { id: 'strength', label: 'Strength' },
  { id: 'cardio', label: 'Running / Cardio' },
  { id: 'other', label: 'Other' },
];
const FIGHT_RESULTS = { win: 'Win', loss: 'Loss', draw: 'Draw' };
const FIGHT_METHODS = { ko: 'KO / TKO', decision: 'Decision', sub: 'Submission', other: 'Other' };
const typeLabel = id => (SESSION_TYPES.find(t => t.id === id) || SESSION_TYPES.at(-1)).label;

/* ---------- Saved state ---------- */

// Every field gets a default here so older saved data keeps working when new fields are added
const MAX_USUALS = 8;
function loadState() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* start fresh */ }
  if (typeof s !== 'object') s = {};
  // Lists of records that have a date. Anything damaged (say, from an edited backup file) is
  // skipped, so one bad entry can't stop the whole app from opening.
  const dated = list => (Array.isArray(list) ? list : []).filter(x => x && typeof x === 'object' && /^\d{4}-\d\d-\d\d$/.test(x.date));
  return {
    sessions: dated(s.sessions).map(x => ({ ...x, id: String(x.id || uid()) })),   // {id, date, type, mins, rounds, rpe, notes}
    meals: dated(s.meals).map(x => ({ ...x, id: String(x.id || uid()), name: String(x.name ?? '') })),   // {id, date, name, kcal, protein}
    weights: dated(s.weights).filter(w => +w.kg > 0),   // {date, kg} one per day
    targets: Object.assign({ kcal: 2500, protein: 160, water: 8 }, s.targets),
    // Glasses of water (250 ml each) by day: { 'YYYY-MM-DD': glasses }
    water: Object.fromEntries(Object.entries(s.water && typeof s.water === 'object' ? s.water : {})
      .filter(([d, n]) => /^\d{4}-\d\d-\d\d$/.test(d) && +n > 0).map(([d, n]) => [d, Math.min(40, Math.round(+n))])),
    unit: s.unit === 'lb' ? 'lb' : 'kg',
    camp: s.camp && /^\d{4}-\d\d-\d\d$/.test(s.camp.date) ? s.camp : null,   // {date, opponent, cls, limitKg, start}
    // Techniques you're learning (still saved as "programs", so older data and backups load):
    // {id, techId, fighter, wiki, started, done:{stepId: true}}. Until v43 these were 4-week programs
    // ticked as "week-item" (e.g. "0-1"); those ticks don't match the new steps, so they're dropped.
    programs: (Array.isArray(s.programs) ? s.programs : []).filter(p => p && typeof p.techId === 'string')
      .map(p => ({ ...p, done: Object.fromEntries(Object.entries(p.done && typeof p.done === 'object' ? p.done : {})
        .filter(([k, v]) => v && !/^\d+-\d+$/.test(k))) })),
    // Past fights: {id, date, opponent, result: win/loss/draw, method: ko/decision/sub/other, notes}
    fights: dated(s.fights).filter(x => ['win', 'loss', 'draw'].includes(x.result))
      .map(x => ({ ...x, id: String(x.id || uid()), opponent: String(x.opponent ?? ''), method: FIGHT_METHODS[x.method] ? x.method : 'other', notes: String(x.notes ?? '') })),
    // Starred meals {id, name, kcal, protein}, shown first on Food for one-tap logging (up to MAX_FAV_MEALS)
    favMeals: (Array.isArray(s.favMeals) ? s.favMeals : []).filter(x => x && typeof x === 'object' && String(x.name ?? '').trim())
      .map(x => ({ id: String(x.id || uid()), name: String(x.name).trim(), kcal: +x.kcal || 0, protein: +x.protein || 0 })).slice(0, 12),
    timer: Object.assign({ rounds: 3, work: 180, rest: 60 }, s.timer), // seconds
    weekGoal: Math.min(14, Math.max(0, Math.round(+s.weekGoal || 0))),   // sessions a week to aim for (0 = no goal)
    // Saved "usual" sessions for one-tap logging on Train (up to 8): {id, name, type, mins, rounds, rpe}
    usuals: (Array.isArray(s.usuals) ? s.usuals : []).filter(u => u && typeof u === 'object' && typeof u.name === 'string' && u.name.trim())
      .slice(0, MAX_USUALS).map(u => ({ id: String(u.id || uid()), name: u.name.trim().slice(0, 40), type: SESSION_TYPES.some(t => t.id === u.type) ? u.type : SESSION_TYPES.at(-1).id,
        mins: Math.min(600, Math.max(1, Math.round(+u.mins || 60))), rounds: Math.min(99, Math.max(0, Math.round(+u.rounds || 0))), rpe: Math.min(10, Math.max(1, Math.round(+u.rpe || 6))) })),
    theme: ['light', 'dark'].includes(s.theme) ? s.theme : 'auto',   // Auto follows the phone
    southpaw: !!s.southpaw,      // technique animations shown mirrored, for left-handers
    installTipHidden: !!s.installTipHidden,   // the "add to your home screen" tip on Home was closed
  };
}
let state = loadState();
applyTheme();
// Show the chosen look: sets data-theme on <html> (none = follow the phone) and the browser bar colour
function applyTheme() {
  const t = state.theme, root = document.documentElement;
  if (t === 'light' || t === 'dark') root.dataset.theme = t; else delete root.dataset.theme;
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t === 'dark' ? '#0f1014' : '#d62839';
}
// True when the screen is showing the dark look (chosen, or Auto on a dark phone)
function isDark() { return state.theme === 'dark' || (state.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches); }
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

/* ---------- Weight units (stored in kg) ---------- */

const LB = 2.20462;
const toKg = v => state.unit === 'lb' ? v / LB : v;
const fromKg = kg => state.unit === 'lb' ? kg * LB : kg;
const fmtW = kg => `${round1(fromKg(kg))} ${state.unit}`;
const latestWeight = () => [...state.weights].sort((a, b) => b.date.localeCompare(a.date))[0];

/* ---------- Training maths ---------- */

// Totals for the last n weeks, oldest first; the last entry is this week
function weekTotals(n) {
  const now = weekStart(ymd());
  const weeks = Array.from({ length: n }, (_, i) => ({ start: addDays(now, -7 * (n - 1 - i)), count: 0, mins: 0 }));
  for (const s of state.sessions) {
    const w = weeks.find(w => w.start === weekStart(s.date));
    if (w) { w.count++; w.mins += +s.mins || 0; }
  }
  return weeks;
}

// Days in a row with training, counting back from today (or yesterday if today isn't logged yet)
function streak() {
  const days = new Set(state.sessions.map(s => s.date));
  let d = ymd(), n = 0;
  if (!days.has(d)) d = addDays(d, -1);
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

// Runs of training days in a row, oldest first: [{ n, from, to }]
function dayRuns() {
  const days = [...new Set(state.sessions.map(s => s.date))].sort(), out = [];
  for (const d of days) {
    const last = out.at(-1);
    if (last && addDays(last.to, 1) === d) { last.n++; last.to = d; } else out.push({ n: 1, from: d, to: d });
  }
  return out;
}

// Personal bests, worked out from the log (nothing extra is saved). Ties go to the earlier one.
function personalBests() {
  const ss = [...state.sessions].sort((a, b) => a.date.localeCompare(b.date));
  if (!ss.length) return null;
  const top = key => ss.reduce((b, s) => (+s[key] || 0) > (+b[key] || 0) ? s : b);
  const weeks = {};
  for (const s of ss) {
    const k = weekStart(s.date);
    if (!weeks[k]) weeks[k] = { start: k, count: 0, mins: 0 };
    weeks[k].count++; weeks[k].mins += +s.mins || 0;
  }
  const ws = Object.values(weeks), bestWeek = key => ws.reduce((b, w) => w[key] > b[key] ? w : b);
  const streakBest = dayRuns().reduce((b, r) => r.n > b.n ? r : b);
  return { longest: top('mins'), rounds: top('rounds'), weekCount: bestWeek('count'), weekMins: bestWeek('mins'), streak: streakBest };
}

// Badges for sessions logged and days in a row
const MILESTONES = [
  ...[10, 25, 50, 100, 250].map(n => ({ kind: 'sessions', n, label: `${n} sessions` })),
  ...[7, 14, 30].map(n => ({ kind: 'streak', n, label: `${n}-day streak` })),
];

// Every badge with the day it was earned (null if not yet), the newest earned one, and the next to aim for
function milestones() {
  const dates = state.sessions.map(s => s.date).sort(), runs = dayRuns();
  const all = MILESTONES.map(m => ({ ...m, date: m.kind === 'sessions' ? dates[m.n - 1] || null
    : (runs.find(r => r.n >= m.n) ? addDays(runs.find(r => r.n >= m.n).from, m.n - 1) : null) }));
  const earned = all.filter(m => m.date);
  // (the latest date wins; on the same day the bigger badge does)
  const newest = earned.reduce((b, m) => !b || m.date > b.date || (m.date === b.date && m.n > b.n) ? m : b, null);
  const next = all.find(m => m.kind === 'sessions' && !m.date) || all.find(m => !m.date) || null;
  // (for a streak badge, the streak you're on now is what counts toward it)
  const have = next ? (next.kind === 'sessions' ? dates.length : streak()) : 0;
  return { all, newest, next, have };
}

/* ---------- Food maths ---------- */

function dayFood(date) {
  const meals = state.meals.filter(m => m.date === date);
  return {
    meals,
    kcal: meals.reduce((t, m) => t + (+m.kcal || 0), 0),
    protein: meals.reduce((t, m) => t + (+m.protein || 0), 0),
  };
}

const MAX_FAV_MEALS = 12;
const favIndex = name => state.favMeals.findIndex(f => f.name.toLowerCase() === String(name).trim().toLowerCase());

// Recent distinct meals, so a repeat meal is one tap (starred meals are shown separately, so skipped here)
function recentMeals(n = 6) {
  const seen = new Set(state.favMeals.map(f => f.name.toLowerCase())), out = [];
  for (const m of [...state.meals].reverse()) {
    const k = m.name.toLowerCase();
    if (!seen.has(k)) { seen.add(k); out.push(m); }
    if (out.length >= n) break;
  }
  return out;
}
