/* "Learn from a famous fighter": match what was typed to a fighter and a technique,
   look the fighter up on Wikipedia, and show the steps to learn it from the library (buildSteps). */

let learn = null; // the current search: {q, tech, fighter, name, wiki, style}

const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
// Whole-word match, so "ali" doesn't match inside "alvarez"
const hasWord = (text, w) => (' ' + text + ' ').includes(' ' + w + ' ');
const FILLER = /\b(how|to|do|doe|does|did|like|the|a|an|i|want|learn|teach|me|his|her|their|s|style|technique|move|of|with|and|from|throw|thi|use)\b/g;
// Drop plural "s" so "body shots" finds "body shot" (but leave "cross" alone)
const singular = s => s.replace(/\b(\w{3,}[^s\W])s\b/g, '$1');

// Longest keyword wins, so "low kick" beats "kick"
function longestMatch(text, list, wordsOf) {
  let best = null, hit = '';
  for (const item of list) for (const w of wordsOf(item)) {
    const k = singular(norm(w));
    if (k.length > hit.length && hasWord(text, k)) { best = item; hit = k; }
  }
  return { best, hit };
}

function matchQuery(q) {
  const n = singular(norm(q));
  const t = longestMatch(n, TECHS, t => t.words);
  const f = longestMatch(n, FIGHTERS, f => f.alias);
  // Whatever's left after removing the technique words is probably a fighter's name
  const hitWords = t.hit.split(' ');
  const rest = norm(q).split(' ').filter(w => !hitWords.includes(singular(w))).join(' ')
    .replace(FILLER, ' ').replace(/\s+/g, ' ').trim();
  const fighter = f.best;
  return {
    q, tech: t.best, fighter,
    name: fighter ? fighter.name : (rest.length >= 3 ? rest.replace(/\b\w/g, c => c.toUpperCase()) : ''),
    wiki: null,
  };
}

/* ---------- Wikipedia (free, no key) ---------- */

async function wikiLookup(search) {
  const api = 'https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=1&format=json&origin=*&srsearch=';
  const hit = (await (await fetch(api + encodeURIComponent(search))).json()).query.search[0];
  if (!hit) return 'none';
  const page = await (await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(hit.title.replace(/ /g, '_')))).json();
  return {
    title: page.title,
    desc: page.description || '',
    text: (page.extract || '').slice(0, 700),
    img: page.thumbnail ? page.thumbnail.source : '',
    url: page.content_urls ? page.content_urls.mobile.page : 'https://en.wikipedia.org/wiki/' + encodeURIComponent(page.title),
  };
}

async function runLearn(q) {
  learn = matchQuery(q);
  if (!learn.name) return render();
  learn.wiki = 'loading';
  render();
  const mine = learn;
  try {
    mine.wiki = await wikiLookup(mine.fighter ? (mine.fighter.wiki || mine.fighter.name) : mine.name);
    if (mine.wiki !== 'none') {
      if (!mine.fighter) mine.name = mine.wiki.title;
      mine.style = styleFromText(mine.wiki.desc + ' ' + mine.wiki.text.slice(0, 200));
    }
  } catch (e) { mine.wiki = 'offline'; }
  if (learn === mine && location.hash.startsWith('#/learn')) render();
}

/* ---------- Screens ---------- */

const EXAMPLES = ['Lomachenko footwork', 'Mayweather shoulder roll', 'Buakaw body kick', 'Khabib single leg', 'Marcelo Garcia guillotine', 'Tyson head movement'];

function learnScreen() {
  return `${banner('learn', 'Learn from a fighter', "Pick a fighter and a move. We'll show you the steps.")}
  <form class="card" data-form="learn">
    <label for="lq">What do you want to learn, and from who?</label>
    <div class="search"><input id="lq" name="q" placeholder="e.g. Lomachenko footwork" value="${esc(learn ? learn.q : '')}" autocomplete="off" required>
    <button class="btn primary">Go</button></div>
    <div class="chips">${EXAMPLES.map(e => `<button type="button" class="chip" data-act="learn-ex" data-q="${esc(e)}">${esc(e)}</button>`).join('')}</div>
  </form>
  ${learn ? learnResult() : ''}
  ${myPrograms()}
  ${library()}`;
}

function wikiCard(w, name) {
  if (w === 'loading') return `<div class="card fighter"><div class="ph skel"></div><div><h2>${esc(name)}</h2><p class="muted">Looking them up on Wikipedia…</p></div></div>`;
  if (w === 'offline') return `<div class="card note">Couldn't reach Wikipedia (are you offline?). You can still see the steps.</div>`;
  if (!w || w === 'none') return name ? `<div class="card note">Couldn't find "${esc(name)}" on Wikipedia, but you can still see the steps.</div>` : '';
  return `<div class="card fighter">
    ${w.img ? `<img class="ph" src="${esc(w.img)}" alt="">` : '<div class="ph"></div>'}
    <div><h2>${esc(w.title)}</h2><p class="muted small">${esc(w.desc)}</p></div>
    <p class="extract">${esc(w.text)}</p>
    <a class="small" href="${esc(w.url)}" target="_blank" rel="noopener">Read more on Wikipedia</a></div>`;
}

function learnResult() {
  const { tech, fighter } = learn;
  let body;
  if (tech) {
    const how = fighter && fighter.how[tech.id];
    body = `<div class="card">
      <p class="eyebrow">${esc(STYLES[tech.style])}</p><h2>${esc(tech.name)}</h2>
      <p>${esc(tech.what)}</p>
      ${how ? `<div class="how"><b>How ${esc(shortName(fighter))} does it</b><p>${esc(how)}</p></div>` : ''}
      ${moveDemo(tech.id)}
      <h3>Key points</h3><ol class="tech-keys">${tech.keys.map(k => `<li>${esc(k)}</li>`).join('')}</ol>
      <button class="btn primary wide" data-act="prog-start">Show me the steps</button>
      <button class="btn ghost wide" data-act="learn-clear-tech">Pick a different technique</button></div>`;
  } else {
    // No technique recognised: offer the fighter's signature moves, or the closest style's list
    const sig = fighter ? fighter.sig.map(techById) : [];
    const style = learn.style;
    const others = TECHS.filter(t => !sig.includes(t) && (!style || t.style === style));
    body = `<div class="card">
      ${sig.length ? `<h2>${esc(fighter.name)} is known for</h2><div class="picks">${sig.map(pickBtn).join('')}</div>` : ''}
      <h3>${sig.length ? 'Or pick another technique' : 'Which technique do you want to learn?'}</h3>
      <div class="picks">${others.map(pickBtn).join('')}</div></div>`;
  }
  return `${wikiCard(learn.wiki, learn.name)}${body}
    <p class="muted small center">Steps and drills come from Ringcraft's built-in library. Fighter info comes from Wikipedia.</p>`;
}

const pickBtn = t => `<button class="pick" data-act="learn-pick" data-id="${t.id}">${esc(t.name)}</button>`;

// A technique's steps, and how many are ticked
function progStats(p) {
  const steps = buildSteps(techById(p.techId), p.fighter);
  const done = steps.filter(st => p.done[st.id]).length;
  return { steps, total: steps.length, done, pct: Math.round(done / steps.length * 100), next: steps.find(st => !p.done[st.id]) };
}

// "The straight right (cross)" -> "straight right", for button text
const shortTech = t => { const s = t.name.replace(/^the /i, '').replace(/\s*\(.*\)/, ''); return s[0].toLowerCase() + s.slice(1); };

function myPrograms() {
  const progs = state.programs.filter(p => techById(p.techId));   // (skips any for a technique this version doesn't have)
  if (!progs.length) return '';
  return `<section class="card"><h2>Your techniques</h2><ul class="list">${progs.map(p => {
    const s = progStats(p), t = techById(p.techId);
    return `<li><a class="prog-row" href="#/p/${p.id}"><span><b>${esc(t.name)}</b>
      <span class="muted small">${p.fighter ? 'like ' + esc(p.fighter) + ' · ' : ''}${s.done} of ${s.total} steps</span></span>
      <span class="bar mini"><i style="width:${s.pct}%"></i></span></a></li>`;
  }).join('')}</ul></section>`;
}

function library() {
  return `<details class="card"><summary>Browse all ${TECHS.length} techniques</summary>
    ${Object.entries(STYLES).map(([id, label]) => `<h3>${esc(label)}</h3>
      <div class="picks">${TECHS.filter(t => t.style === id).map(pickBtn).join('')}</div>`).join('')}</details>`;
}

// One technique's page: what it is, the animation, and the steps to learn it, ticked off as you go
function programScreen(id) {
  const p = state.programs.find(p => p.id === id);
  if (!p || !techById(p.techId)) return `<p class="card">That technique isn't in your list any more. <a href="#/learn">Back to Learn</a></p>`;
  const t = techById(p.techId), f = FIGHTERS.find(f => f.name === p.fighter);
  const how = f && f.how[t.id], s = progStats(p);
  const yt = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${p.fighter || ''} ${t.name} technique`.trim());
  let n = 0;
  const phases = STEP_PHASES.map(ph => {
    const list = s.steps.filter(st => st.phase === ph.id);
    if (!list.length) return '';
    return `<section class="card steps"><h2>${esc(ph.title)}</h2><p class="muted small">${esc(ph.goal)}</p>
    <ul class="checks step-list">${list.map(st => `<li class="${p.done[st.id] ? 'done' : ''}"><label>
        <input type="checkbox" data-act="prog-tick" data-k="${st.id}" ${p.done[st.id] ? 'checked' : ''}>
        <span><em class="step-n">${++n}</em> ${esc(st.text)}${st.dose ? `<small>${esc(st.dose)}</small>` : ''}</span></label>${st.dose ? drillTimerBtn(st.dose) : ''}
        ${st.id === 'study' ? `<a class="btn step-go" href="${yt}" target="_blank" rel="noopener">▶ Find clips on YouTube</a>` : ''}
        ${st.video ? `<a class="btn primary step-go" href="#/video/${t.id}">🎥 Check my ${esc(shortTech(t))} on video</a>` : ''}</li>`).join('')}</ul></section>`;
  }).join('');

  return `<a class="back" href="#/learn">‹ Learn</a>
  <header class="card prog-head">
    ${p.wiki && p.wiki.img ? `<img class="ph" src="${esc(p.wiki.img)}" alt="">` : ''}
    <div><p class="eyebrow">Steps to learn it</p><h1>${esc(t.name)}</h1>
    ${p.fighter ? `<p class="muted">like ${esc(p.fighter)}</p>` : ''}</div>
    <div class="meter wide"><div class="meter-top"><span>Progress</span><span><b>${s.done}</b> of ${s.total} steps</span></div>
    <div class="bar"><i style="width:${s.pct}%"></i></div>
    <p class="muted small step-next">${s.next ? `Next: ${esc(s.next.text)}` : 'All steps done. Keep it sharp in sparring.'}</p></div></header>
  <section class="card"><h2>How it's done</h2><p>${esc(t.what)}</p>
    ${moveDemo(t.id)}
    ${how ? `<div class="how"><b>How ${esc(shortName(f))} does it</b><p>${esc(how)}</p></div>` : ''}
    <h3>Key points</h3><ol class="tech-keys">${t.keys.map(k => `<li>${esc(k)}</li>`).join('')}</ol>
    <h3>Common mistakes</h3><ul class="tech-mistakes">${t.mistakes.map(k => `<li>${esc(k)}</li>`).join('')}</ul>
    <a class="btn wide" href="${yt}" target="_blank" rel="noopener">▶ Find videos on YouTube</a></section>
  ${phases}
  <button class="btn ghost wide danger" data-act="prog-del" data-id="${p.id}">Remove from my techniques</button>`;
}

/* ---------- Clicks for this screen ---------- */

function learnAct(act, el) {
  switch (act) {
    case 'learn-ex': runLearn(el.dataset.q); return true;
    case 'learn-pick': {
      const t = techById(el.dataset.id);
      if (!learn) learn = { q: t.name, fighter: null, name: '', wiki: null };
      learn.tech = t;
      render(); $('#app').scrollIntoView(); return true;
    }
    case 'learn-clear-tech': learn.tech = null; render(); return true;
    case 'prog-start': {
      // Open the one already in your list for this technique and fighter, or add it
      const w = learn.wiki && typeof learn.wiki === 'object' ? { title: learn.wiki.title, img: learn.wiki.img } : null;
      let p = state.programs.find(p => p.techId === learn.tech.id && (p.fighter || '') === (learn.name || ''));
      if (!p) { p = { id: uid(), techId: learn.tech.id, fighter: learn.name || '', wiki: w, started: ymd(), done: {} }; state.programs.unshift(p); save(); }
      learn = null;
      location.hash = '#/p/' + p.id; return true;
    }
    case 'prog-tick': {
      const p = state.programs.find(p => p.id === location.hash.split('/')[2]);
      if (el.checked) p.done[el.dataset.k] = true; else delete p.done[el.dataset.k];
      save();
      const y = scrollY; render(); scrollTo(0, y); return true;
    }
    case 'prog-del':
      if (confirm('Remove this technique and its ticks from your list?')) {
        state.programs = state.programs.filter(p => p.id !== el.dataset.id); save();
        location.hash = '#/learn';
      }
      return true;
  }
  return false;
}
