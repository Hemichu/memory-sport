'use strict';
// Memory sport trainer, stage 1. Offline-first: progress in localStorage, photos in IndexedDB, backup file for both.
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const today = () => { if (window.TODAY) return window.TODAY; const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` };
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` };
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const SCORING_VERSION = 'iam-2019-11';

// ---------- state ----------
const KEY = 'memory-sport-v1';
const fresh = () => ({ v: 1, created: today(), start: null, day: 1, done: {}, dayDate: {}, lang: 'en', target: { ...TARGET }, remind: '10:00', tz: 4,
  lv: { chain: 0, flash: 0 }, lvNotes: [], attempts: [], seen: {}, own: [], np: {}, npNext: 0, npMine: {}, ml: [], routes: [], langTest: null, stage1: null });
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || 'null') || {}) } catch (e) { S = fresh() }
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

// ---------- photos (IndexedDB) ----------
let dbp = null;
const DB = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open('memory-sport', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'k' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) }));
const idb = (mode, fn) => DB().then(db => new Promise((ok, no) => { const t = db.transaction('photos', mode), r = fn(t.objectStore('photos')); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error) }));
const photoPut = (k, blob) => idb('readwrite', s => s.put({ k, blob }));
const photoAll = () => idb('readonly', s => s.getAll());
const photoDel = k => idb('readwrite', s => s.delete(k));
const URLS = {};
const photoURL = async k => { if (URLS[k]) return URLS[k]; const r = await idb('readonly', s => s.get(k)); return r ? (URLS[k] = URL.createObjectURL(r.blob)) : '' };

// ---------- official scoring (IAM rulebook, Nov 2019) ----------
const norm = w => String(w || '').trim().toLowerCase().replace(/\s+/g, ' ');
const lev = (a, b) => { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1) } return d[m][n] }; // swapped neighbours count as one slip
// 'ok' exact, 'sp' spelling error (clearly the same word: one letter off or two swapped, word of 4+ letters), 'x' wrong or gap
const judge = (want, got) => { want = norm(want); got = norm(got); if (!got) return 'x'; if (got === want) return 'ok'; return want.length >= 4 && lev(want, got) === 1 ? 'sp' : 'x' };
// Words: columns of 20. Column with 0 errors = its count, 1 error = half, 2+ = 0; spelling errors -1 each after halving.
// The last column is marked up to the last entered word. Half marks round up at the end; negative becomes 0.
function scoreWords(words, answers) {
  let last = -1; answers.forEach((a, i) => { if (norm(a)) last = i });
  const marks = words.map((w, i) => i <= last ? judge(w, answers[i]) : null);
  let total = 0;
  for (let c = 0; c * 20 <= last; c++) {
    const cells = marks.slice(c * 20, Math.min(c * 20 + 20, last + 1)), err = cells.filter(m => m === 'x').length, sp = cells.filter(m => m === 'sp').length;
    total += (err === 0 ? cells.length : err === 1 ? cells.length / 2 : 0) - sp;
  }
  return { attempted: last + 1, correct: marks.filter(m => m === 'ok' || m === 'sp').length, official: Math.max(0, Math.ceil(total)), marks };
}
// Free recall (any order): how many target words were recalled.
function scoreSet(words, answers) {
  const left = words.map(norm), marks = [];
  for (const a of answers.map(norm).filter(Boolean)) { const i = left.findIndex(w => w && judge(w, a) !== 'x'); marks.push(i >= 0); if (i >= 0) left[i] = null }
  const correct = marks.filter(Boolean).length; return { attempted: marks.length, correct, official: correct };
}

// ---------- plan ----------
const CHAIN = [{ n: 5, t: 0 }, { n: 10, t: 0 }, { n: 15, t: 180 }, { n: 20, t: 180 }, { n: 20, t: 120 }, { n: 25, t: 120 }, { n: 30, t: 120 }];
const FLASH = [5, 4, 3, 2];
const chainName = l => `${l.n} words${l.t ? `, ${l.t / 60} min` : ', no clock'}`;
const LESSON_DAY = { 1: 'L1', 2: 'L2', 8: 'L3', 9: 'L4' };
function dayType(d) {
  const fixed = { 1: 'learn', 2: 'learn', 3: 'run', 4: 'run', 5: 'run', 6: 'light', 7: 'contest', 8: 'learn', 9: 'learn', 10: 'run', 11: 'run', 12: 'run', 13: 'light', 14: 'check' };
  return fixed[d] || ['run', 'run', 'run', 'run', 'light', 'contest', 'check'][(d - 15) % 7];
}
const TYPE_NAME = { learn: 'Learn day', run: 'Practice day', light: 'Light day', contest: 'Mini contest', check: 'Stage check' };
function blocks(d) {
  const t = dayType(d), B = (id, min, title, sub) => ({ id, min, title, sub });
  if (t === 'learn') return [d === 1 ? B('baseline', 3, 'Starting point', '10 words, before any technique') : B('warm', 3, 'Warm-up', 'Recall yesterday\'s story'),
    B('lesson', 12, 'Lesson: ' + LESSONS[LESSON_DAY[d]].title, LESSONS[LESSON_DAY[d]].sub), B('drill', 15, 'Drills', 'Use today\'s lesson'), B('old', 10, 'Review', 'Yesterday and number pictures'), B('bg', 8, 'Background', bgTitle(d))];
  if (t === 'light') return [B('old', 12, 'Review', 'Light day: reviews only'), B('bg', 8, 'Background', bgTitle(d))];
  const mid = t === 'contest' ? B('contest', 20, 'Mini contest', 'Words: 5 min + 15 min recall, official scoring')
    : t === 'check' ? B('check', 22, 'Stage check', '20 words in 3 minutes, 18+ correct')
    : d === 10 ? B('langtest', 22, 'Language test', 'English vs Hebrew, 20 words each') : B('drill', 22, 'Drills', 'Story chain + picture flash');
  return [B('recap', 3, 'Recap', 'One screen from the lessons'), mid, B('old', 12, 'Review', 'Yesterday and number pictures'), B('bg', 6, 'Background', bgTitle(d)), B('ml', 5, 'Memory League', 'Daily challenge online')];
}
function bgTitle(d) {
  if (d === 1) return 'Memory League account';
  if (d === 2) return 'How number pictures work';
  const parts = []; if (S.npNext < 100) parts.push('10 new number pictures'); else parts.push('number pictures');
  if (d >= 4) parts.push(d <= 6 ? 'home route photos' : 'grow your routes');
  return parts.join(' + ');
}
const dayComplete = d => blocks(d).every(b => (S.done[d] || {})[b.id]);
const canPlay = d => d === 1 || (S.dayDate[d - 1] && S.dayDate[d - 1] < today()) || window.FAST;
function markDone(id) {
  const d = S.day; (S.done[d] = S.done[d] || {})[id] = true;
  if (!S.start) S.start = today();
  if (dayComplete(d)) { S.dayDate[d] = today(); S.day = d + 1 }
  save();
}

// ---------- screens ----------
let TIMERS = [];
const clearTimers = () => { TIMERS.forEach(t => clearInterval(t)); TIMERS = [] };
const view = (html, tab) => { clearTimers(); $('main').innerHTML = html; window.scrollTo(0, 0); document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)) };
let BLOCK = null; // the plan block being played (null = free practice)
const back = () => { const b = BLOCK; BLOCK = null; b ? home() : practice() };
const blockBar = () => BLOCK ? `<div class="bbar"><span>${esc(BLOCK.title)} · ${BLOCK.min} min</span><span id="bclock"></span></div>` : '';
function startBlockClock() {
  if (!BLOCK) return; const el = $('bclock'); if (!el) return;
  const tick = () => { const m = Math.floor((Date.now() - BLOCK.t0) / 60000); el.textContent = `${m} of ${BLOCK.min} min`; el.classList.toggle('over', m >= BLOCK.min) };
  tick(); TIMERS.push(setInterval(tick, 10000));
}
const finishBlock = () => { if (BLOCK) markDone(BLOCK.id); BLOCK = null; home() };

function home() {
  const d = S.day, left = daysBetween(today(), S.target.date), st = stage1Status();
  const rows = blocks(d).map(b => { const ok = (S.done[d] || {})[b.id]; return `<li><button class="blk${ok ? ' ok' : ''}" data-block="${b.id}" ${canPlay(d) ? '' : 'disabled'}><b>${ok ? '✓ ' : ''}${esc(b.title)}</b><span>${b.min} min · ${esc(b.sub)}</span></button></li>` }).join('');
  const total = blocks(d).reduce((a, b) => a + b.min, 0);
  const light = st.passed ? 'green' : st.days.length ? 'amber' : 'grey';
  const wait = !canPlay(d) ? `<p class="note">✅ Day ${d - 1} done. Day ${d} opens tomorrow. Free practice is always open.</p>` : '';
  const readyDay = S.start ? addDays(S.start, 13 * 7) : null;
  view(`<section class="card goal"><div class="big">${left >= 0 ? left : 0}</div><div><b>days to ${esc(S.target.name)}</b><br><small>${esc(S.target.date)} · aim: finish all 7 tests</small></div></section>
  <section class="card"><div class="row"><div><b>Stage 1 · Day ${d}</b> · ${TYPE_NAME[dayType(d)]}<br><small>Crazy pictures + story · ${total} min today</small></div>
  <div class="light ${light}" title="Stage 1 readiness"><i></i><small>${st.passed ? 'Stage 1 passed' : `${st.days.length} of 3 days`}</small></div></div>${wait}<ol class="plan">${rows}</ol></section>
  ${st.passed ? '<section class="card note">🎉 Stage 1 passed: 20 words in order on 3 days. Stage 2 (memory palace + words) comes in the next update. Keep practicing here meanwhile.</section>' : ''}
  <section class="card small"><b>Ahead:</b> number pictures (from day 3) · home route photos (days 4-6) · language test (day 10)${readyDay ? ` · <b>readiness check ${readyDay}</b>` : ' · readiness check in week 14'}</section>`, 'home');
  document.querySelectorAll('[data-block]').forEach(b => b.onclick = () => openBlock(b.dataset.block));
}
function stage1Status() {
  const days = [...new Set(S.attempts.filter(a => a.kind === 'chain' && a.n >= 20 && a.t > 0 && a.t <= 180 && a.first20 >= 18).map(a => a.date))];
  const passed = days.length >= 3; if (passed && !S.stage1) { S.stage1 = today(); save() }
  return { days, passed };
}
function openBlock(id) {
  const b = blocks(S.day).find(x => x.id === id); BLOCK = { ...b, t0: Date.now() };
  const go = { baseline, warm: warmup, lesson: () => playLesson(LESSON_DAY[S.day], true), recap, drill: drillMenu, old: reviewMenu, bg: bgMenu, ml: mlBlock, contest: contestRound, check: checkRound, langtest: langTest }[id];
  go();
}

// ---------- lessons ----------
function sceneHTML(sl) {
  const items = (sl.scene || []).map(it => `<span class="it" style="left:${it.x}%;top:${it.y}%;font-size:${it.s}em"><span class="${it.a ? 'a-' + it.a : ''}${it.pink ? ' pink' : ''}" style="animation-delay:${it.d || 0}s">${it.e}</span></span>`).join('');
  const pops = (sl.pop || []).map(p => `<span class="pop" style="left:${p.x}%;top:${p.y}%;animation-delay:${p.d || 0}s">${esc(p.t)}</span>`).join('');
  return `<div class="scene">${items}${pops}</div>`;
}
function playLesson(key, inBlock, i = 0) {
  const L = LESSONS[key], sl = L.slides[i], lastSlide = i === L.slides.length - 1;
  let body = '';
  if (sl.own) body = sl.story ? `<p class="words">${sl.own.join(' · ')}</p><textarea id="own0" rows="4" placeholder="key crashes into a banana that…"></textarea>`
    : sl.own.map((w, j) => `<label class="own"><b>${esc(w)}</b><input id="own${j}" placeholder="my crazy picture…" autocomplete="off"></label>`).join('') + `<p class="small">Check: huge · moving · colorful · senses · you in it?</p>`;
  else if (sl.quiz) body = sl.quiz.map((q, j) => `<div class="quiz" data-a="${esc(q.a)}"><p>${esc(q.q)}</p><div class="opts">${q.o.map(o => `<button data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`).join('');
  else body = sceneHTML(sl);
  view(`${blockBar()}<section class="card"><h2>${esc(L.title)} <small>${i + 1}/${L.slides.length}</small></h2>${body}<p class="say">${sl.text}</p>
  <div class="btns">${i ? '<button id="prev">◀ Back</button>' : ''}<button id="replay">↻ Replay</button><button class="go" id="next">${lastSlide ? 'Finish ✓' : 'Next ▶'}</button></div></section>`, inBlock ? 'home' : 'lib');
  startBlockClock();
  document.querySelectorAll('.quiz').forEach(q => q.querySelectorAll('button').forEach(b => b.onclick = () => { q.querySelectorAll('button').forEach(x => x.classList.remove('ok', 'bad')); b.classList.add(b.dataset.o === q.dataset.a ? 'ok' : 'bad') }));
  if (i) $('prev').onclick = () => playLesson(key, inBlock, i - 1);
  $('replay').onclick = () => playLesson(key, inBlock, i);
  $('next').onclick = () => {
    if (sl.own) { const txt = sl.own.map((w, j) => $('own' + j) ? $('own' + j).value.trim() : '').filter(Boolean); if (txt.length) { S.own.push({ lesson: key, date: today(), words: sl.own, text: txt }); save() } }
    if (!lastSlide) return playLesson(key, inBlock, i + 1);
    S.seen[key] = S.seen[key] || today(); save();
    inBlock ? finishBlock() : library();
  };
}
function recap() {
  const key = Object.keys(RECAP).filter(k => S.seen[k]).pop() || 'L1', L = LESSONS[key], sl = L.slides.find(s => s.scene && s.scene.length > 1) || L.slides[1];
  view(`${blockBar()}<section class="card"><h2>Recap: ${esc(L.title)}</h2>${sceneHTML(sl)}<p class="say"><b>${esc(RECAP[key])}</b></p>
  <div class="btns"><button id="full">Replay the full lesson</button><button class="go" id="ok">Got it ✓</button></div></section>`, 'home');
  startBlockClock(); $('full').onclick = () => playLesson(key, false); $('ok').onclick = finishBlock;
}
function library() {
  const rows = Object.entries(LESSONS).map(([k, L]) => `<li><button data-l="${k}"><b>${esc(L.title)}</b><span>${esc(L.sub)}${S.seen[k] ? ' · ✓ seen ' + S.seen[k] : ''}</span></button></li>`).join('');
  view(`<section class="card"><h2>Lessons library</h2><p class="small">Every lesson stays here. Replay any of them any time.</p><ol class="plan">${rows}</ol></section>`, 'lib');
  document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => playLesson(b.dataset.l, false));
}

// ---------- words ----------
const pool = (lang, abs) => [...new Set(abs === 'only' ? WORDS[lang + 'Abs'] : abs ? [...WORDS[lang], ...WORDS[lang + 'Abs']] : WORDS[lang])];
const pick = (n, lang = S.lang, abs = 0) => shuffle(pool(lang, abs)).slice(0, n);
const fmt = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
function countdown(el, secs, onEnd) { const end = Date.now() + secs * 1000; const tick = () => { const l = Math.max(0, (end - Date.now()) / 1000); el.textContent = fmt(Math.ceil(l)); el.classList.toggle('low', l < 30); if (l <= 0) { clearTimers(); onEnd() } }; tick(); TIMERS.push(setInterval(tick, 250)) }
function stopwatch(el) { const t0 = Date.now(); const tick = () => { el.textContent = fmt((Date.now() - t0) / 1000) }; tick(); TIMERS.push(setInterval(tick, 500)); return () => (Date.now() - t0) / 1000 }
const dirOf = lang => lang === 'he' ? 'rtl' : 'ltr';
const sheet = (words, lang) => { let h = ''; for (let c = 0; c < words.length; c += 20) h += `<ol class="col" start="${c + 1}" dir="${dirOf(lang)}">${words.slice(c, c + 20).map(w => `<li>${esc(w)}</li>`).join('')}</ol>`; return `<div class="sheet">${h}</div>` };

// Ordered recall drill (story chain, contest round, checks). opt: n, t (memorize s, 0 = no clock), rt (recall s, 0 = none), kind, tag, lang, onDone
function runChain(opt) {
  const lang = opt.lang || S.lang, words = opt.words || pick(opt.n, lang, opt.abs);
  view(`${blockBar()}<section class="card"><div class="row"><h2>${esc(opt.title || 'Memorize in order')}</h2><span class="clock" id="clk"></span></div>
  <p class="small">${opt.t ? 'Memorize until the clock ends or you tap Done.' : 'No clock: take your time, tap Done when ready.'} Make each picture crash into the next.</p>${sheet(words, lang)}
  <div class="btns"><button class="go" id="done">Done → recall</button></div></section>`, BLOCK ? 'home' : 'prac');
  startBlockClock();
  let used; const recall = () => { if (used == null) used = elapsed(); recallScreen(opt, words, lang, used) };
  const elapsed = opt.t ? (() => { const t0 = Date.now(); countdown($('clk'), opt.t, recall); return () => Math.min(opt.t, (Date.now() - t0) / 1000) })() : stopwatch($('clk'));
  $('done').onclick = recall;
}
function recallScreen(opt, words, lang, memoT) {
  let inputs = ''; for (let c = 0; c < words.length; c += 20) { inputs += `<ol class="col" start="${c + 1}">`; for (let i = c; i < Math.min(c + 20, words.length); i++) inputs += `<li><input data-i="${i}" dir="${dirOf(lang)}" autocomplete="off" autocapitalize="off" spellcheck="false"></li>`; inputs += '</ol>' }
  view(`${blockBar()}<section class="card"><div class="row"><h2>Recall in order</h2><span class="clock" id="clk"></span></div><p class="small">Type each word at its number. Leave a box empty if you can't remember it: a gap in the middle counts as an error.</p>
  <div class="sheet">${inputs}</div><div class="btns"><button class="go" id="sub">Check ✓</button></div></section>`, BLOCK ? 'home' : 'prac');
  startBlockClock();
  const submit = () => { const ans = [...document.querySelectorAll('[data-i]')].map(x => x.value); const r = scoreWords(words, ans);
    const first20 = scoreWords(words.slice(0, 20), ans.slice(0, 20)).correct;
    const att = record({ kind: opt.kind || 'chain', tag: opt.tag, n: words.length, t: opt.t, memoT: Math.round(memoT), lang, words, answers: ans, ...r, first20, marks: undefined });
    resultScreen(att, r.marks, words, ans, opt) };
  if (opt.rt) countdown($('clk'), opt.rt, submit); else stopwatch($('clk'));
  $('sub').onclick = submit;
  const first = document.querySelector('[data-i]'); if (first) first.focus();
}
function record(a) { const att = { id: uid(), date: today(), ts: new Date().toISOString(), scoring: SCORING_VERSION, block: BLOCK ? BLOCK.id : 'practice', day: S.day, ...a }; delete att.marks; S.attempts.push(att); if (att.kind === 'chain' && BLOCK) S.yest = { day: S.day, date: today(), words: att.words }; save(); return att }
function levelUp(kind) {
  const L = kind === 'chain' ? CHAIN[S.lv.chain] : null, list = S.attempts.filter(a => a.kind === kind && !a.tag).slice(-2);
  if (list.length < 2) return false;
  const ok = kind === 'chain' ? list.every(a => a.n === L.n && a.t === L.t && a.correct >= Math.ceil(a.n * .9)) : list.every(a => a.sec === FLASH[S.lv.flash] && a.correct >= 8 && a.avgTap <= a.sec);
  const max = kind === 'chain' ? CHAIN.length - 1 : FLASH.length - 1;
  if (ok && S.lv[kind] < max) { S.lv[kind]++; S.lvNotes.push({ date: today(), kind, to: S.lv[kind], by: 'auto' }); save(); return true }
  return false;
}
function spark(vals) { if (vals.length < 2) return ''; const max = Math.max(...vals, 1), w = 220, h = 44, pts = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)},${(h - v / max * (h - 4) - 2).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" role="img" aria-label="progress: ${vals.join(', ')}"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>` }
function resultScreen(att, marks, words, ans, opt) {
  const up = (att.kind === 'chain' && !att.tag) ? levelUp('chain') : false;
  const cmp = marks ? `<div class="sheet">${(() => { let h = ''; for (let c = 0; c < words.length; c += 20) { h += `<ol class="col" start="${c + 1}">`; for (let i = c; i < Math.min(c + 20, words.length); i++) { const m = marks[i]; h += `<li class="${m === 'ok' ? 'g' : m === 'sp' ? 'y' : m === 'x' ? 'r' : ''}" dir="${dirOf(att.lang)}">${esc(words[i])}${m && m !== 'ok' ? ` <small>(${esc(ans[i] || '—')})</small>` : ''}</li>` } h += '</ol>' } return h })()}</div>` : '';
  const ml = S.ml.filter(m => m.event === 'Words').slice(-1)[0];
  const hist = S.attempts.filter(a => a.kind === att.kind && a.n === att.n).slice(-20).map(a => a.official);
  const nextL = CHAIN[S.lv.chain];
  view(`${blockBar()}<section class="card"><h2>Result</h2><div class="score"><div><b>${att.attempted}</b><small>attempted</small></div><div><b>${att.correct}</b><small>correct</small></div><div class="main"><b>${att.official}</b><small>official score</small></div></div>
  ${up ? `<p class="note">⬆️ Two strong rounds: next step is now <b>${chainName(nextL)}</b>.</p>` : ''}
  <h3>Your 3 marks</h3><table class="marks"><tr><td>Your next step</td><td><b>${att.kind === 'chain' ? chainName(nextL) : '—'}</b> ${att.kind === 'chain' ? '<button id="harder" class="sm">Harder</button><button id="easier" class="sm">Easier</button>' : ''}</td></tr>
  <tr><td>Online mark</td><td>${ml ? `Memory League Words: <b>${ml.score}</b> (${ml.date})` : 'Log a Memory League Words score in the Memory League block'}</td></tr>
  <tr><td>Contest mark</td><td>Words 2026: last ranked adult <b>${MARKS.words.last}</b> · middle <b>${MARKS.words.mid}</b> · winner <b>${MARKS.words.win}</b><br><small>${MARKS.words.note}</small></td></tr></table>
  ${spark(hist)}<p class="small">Official scoring: a column of 20 with 1 error scores half, 2 or more errors score 0; a spelling slip costs 1 point.</p>${cmp}
  <div class="btns">${opt.kind === 'delayed' || opt.kind === 'langtest' ? '' : '<button id="again">Again</button>'}<button class="go" id="fin">${opt.onDone ? 'Continue ▶' : BLOCK ? 'Finish block ✓' : 'Back'}</button></div></section>`, BLOCK ? 'home' : 'prac');
  startBlockClock();
  const shift = dlt => { const note = prompt(dlt > 0 ? 'Harder: why? (a short note)' : 'Easier: why? (a short note)') ; if (note === null) return; const to = Math.max(0, Math.min(CHAIN.length - 1, S.lv.chain + dlt)); S.lv.chain = to; S.lvNotes.push({ date: today(), kind: 'chain', to, by: 'me', note }); save(); resultScreen(att, marks, words, ans, opt) };
  if ($('harder')) { $('harder').onclick = () => shift(1); $('easier').onclick = () => shift(-1) }
  if ($('again')) $('again').onclick = () => runChain(opt);
  $('fin').onclick = () => opt.onDone ? opt.onDone(att) : BLOCK ? finishBlock() : back();
}

// Picture flash: one word at a time, tap when the picture is there; then recall in any order.
function runFlash(opt = {}) {
  const sec = opt.sec || FLASH[S.lv.flash], words = pick(10, S.lang, opt.abs), taps = []; let i = 0, t0;
  const show = () => {
    if (i >= words.length) return flashRecall(words, sec, taps, opt);
    view(`${blockBar()}<section class="card flash"><p class="small">Word ${i + 1} of 10 · ${sec} s · make a crazy, moving picture</p><div class="fw" dir="${dirOf(S.lang)}">${esc(words[i])}</div><div class="bar"><i id="bar" style="animation-duration:${sec}s"></i></div><div class="btns"><button class="go" id="got">Got the picture ✓</button></div></section>`, BLOCK ? 'home' : 'prac');
    startBlockClock(); t0 = Date.now();
    const to = setTimeout(() => next(sec), sec * 1000); TIMERS.push(to);
    $('got').onclick = () => { clearTimeout(to); next((Date.now() - t0) / 1000) };
  };
  const next = s => { taps.push(Math.min(s, sec)); i++; show() };
  show();
}
function flashRecall(words, sec, taps, opt) {
  view(`${blockBar()}<section class="card"><h2>Which words did you see?</h2><p class="small">Any order, one per box.</p><div class="sheet"><ol class="col">${words.map((_, i) => `<li><input data-i="${i}" dir="${dirOf(S.lang)}" autocomplete="off" autocapitalize="off" spellcheck="false"></li>`).join('')}</ol></div><div class="btns"><button class="go" id="sub">Check ✓</button></div></section>`, BLOCK ? 'home' : 'prac');
  startBlockClock();
  $('sub').onclick = () => { const ans = [...document.querySelectorAll('[data-i]')].map(x => x.value), r = scoreSet(words, ans), avgTap = +(taps.reduce((a, b) => a + b, 0) / taps.length).toFixed(2);
    const att = record({ kind: 'flash', sec, n: 10, lang: S.lang, words, answers: ans, ...r, avgTap }), up = levelUp('flash');
    view(`${blockBar()}<section class="card"><h2>Picture flash</h2><div class="score"><div><b>${avgTap}s</b><small>avg per picture</small></div><div class="main"><b>${r.correct}/10</b><small>recalled</small></div></div>
    ${up ? `<p class="note">⬆️ Faster now: <b>${FLASH[S.lv.flash]} seconds</b> per word.</p>` : `<p class="small">Next step: ${FLASH[S.lv.flash]} s per word. It gets faster after 2 rounds with 8+ recalled and pictures made in time.</p>`}
    <p class="small">Missed: ${words.filter(w => !ans.some(a => judge(w, a) !== 'x')).map(esc).join(', ') || 'none 🎉'}</p>
    <div class="btns"><button id="again">Again</button><button class="go" id="fin">${opt.onDone ? 'Continue ▶' : BLOCK ? 'Finish block ✓' : 'Back'}</button></div></section>`, BLOCK ? 'home' : 'prac');
    startBlockClock(); $('again').onclick = () => runFlash(opt); $('fin').onclick = () => opt.onDone ? opt.onDone() : BLOCK ? finishBlock() : back() };
}

// ---------- plan blocks ----------
function baseline() { runChain({ n: 10, t: 60, rt: 180, kind: 'chain', tag: 'baseline', title: 'Starting point: 10 words, 1 minute (no technique yet)' }) }
function warmup() {
  if (!S.yest || S.yest.day >= S.day) return note('Warm-up', 'No story from yesterday yet. Tomorrow this recalls today\'s last story.', finishBlock);
  const w = S.yest.words; recallScreen({ kind: 'delayed', tag: 'yesterday', t: 0, rt: 0, onDone: () => { S.yestDone = today(); save(); finishBlock() } }, w, S.lang, 0);
}
function drillMenu() {
  const L = LESSON_DAY[S.day], rec = L === 'L1' || L === 'L3' || L === 'L4' ? 'flash' : 'chain', abs = L === 'L3' ? 1 : 0;
  const n = S.attempts.filter(a => a.block === 'drill' && a.day === S.day).length;
  view(`${blockBar()}<section class="card"><h2>Drills</h2><p class="small">Do rounds until the block time is used. ${n ? `${n} round${n > 1 ? 's' : ''} done today.` : 'At least one round finishes the block.'}</p>
  <div class="opts col1"><button class="${rec === 'chain' ? 'go' : ''}" id="chain">Story chain · ${chainName(CHAIN[S.lv.chain])}</button><button class="${rec === 'flash' ? 'go' : ''}" id="flash">Picture flash · ${FLASH[S.lv.flash]} s per word${abs ? ' · with abstract words' : ''}</button></div>
  ${n ? '<div class="btns"><button class="go" id="fin">Finish block ✓</button></div>' : ''}</section>`, 'home');
  startBlockClock();
  const L0 = CHAIN[S.lv.chain];
  $('chain').onclick = () => runChain({ n: L0.n, t: L0.t, rt: L0.t ? L0.t * 3 : 0, kind: 'chain', abs, onDone: () => drillMenu() });
  $('flash').onclick = () => runFlash({ abs, onDone: () => drillMenu() });
  if ($('fin')) $('fin').onclick = finishBlock;
}
function reviewMenu() {
  const due = npDue().length, yest = S.yest && S.yest.day < S.day && !(S.done[S.day] || {}).warm && dayType(S.day) !== 'learn' && S.yestDone !== today();
  const items = [];
  if (yest) items.push(`<button id="y">Yesterday's story (${S.yest.words.length} words)</button>`);
  if (due) items.push(`<button id="np">Number pictures: ${due} due</button>`);
  if (S.routes.some(r => r.spots.length >= 10)) items.push('<button id="rq">Route quiz</button>');
  if (!items.length) items.push('<p class="small">Nothing due yet. A few days in, yesterday\'s story and the number pictures come back here.</p>');
  view(`${blockBar()}<section class="card"><h2>Review</h2><div class="opts col1">${items.join('')}</div><div class="btns"><button class="go" id="fin">Finish block ✓</button></div></section>`, 'home');
  startBlockClock();
  if ($('y')) $('y').onclick = () => recallScreen({ kind: 'delayed', tag: 'yesterday', t: 0, rt: 0, onDone: () => { S.yestDone = today(); save(); reviewMenu() } }, S.yest.words, S.lang, 0);
  if ($('np')) $('np').onclick = () => npReview(reviewMenu);
  if ($('rq')) $('rq').onclick = () => palace();
  $('fin').onclick = finishBlock;
}
function bgMenu() {
  const d = S.day; let html = '';
  if (d === 1) html = `<p>Memory League is the official online platform for memory sport. A free account is enough for now.</p><ol class="steps"><li>Open <a href="https://memoryleague.com/#!/signin" target="_blank" rel="noopener">memoryleague.com</a> (needs internet).</li><li>Tap <b>Sign In or Register</b> and enter your email.</li><li>From day 3, play the <b>daily challenge</b> (Words, Images) and log the score in the Memory League block.</li></ol><p class="small">Offline now? Do it later today: the block still counts.</p>`;
  else if (d === 2) html = `<p>Tomorrow the number pictures start: 10 a day, 00 to 99. Watch how they work first.</p><div class="opts col1"><button class="go" id="numl">Lesson: number pictures</button></div>`;
  else {
    const opts = [];
    if (S.npNext < 100) opts.push(`<button class="go" id="npn">10 new number pictures (${S.npNext}/100 so far)</button>`);
    if (npDue().length) opts.push(`<button id="npr">Number review: ${npDue().length} due</button>`);
    if (d >= 4) { const spots = S.routes.reduce((a, r) => a + r.spots.length, 0); opts.push(`<button ${d <= 6 ? 'class="go"' : ''} id="pal">${d <= 6 ? 'Home route: photos + spots' : 'Grow your routes'} (${spots} spots${d <= 6 ? ', target 40' : ''})</button>`) }
    html = `<div class="opts col1">${opts.join('') || '<p class="small">All caught up.</p>'}</div>`;
  }
  view(`${blockBar()}<section class="card"><h2>Background</h2>${html}<div class="btns"><button class="go" id="fin">Finish block ✓</button></div></section>`, 'home');
  startBlockClock();
  if ($('numl')) $('numl').onclick = () => playLesson('NUM', true);
  if ($('npn')) $('npn').onclick = () => npIntro(bgMenu);
  if ($('npr')) $('npr').onclick = () => npReview(bgMenu);
  if ($('pal')) $('pal').onclick = () => palace();
  $('fin').onclick = finishBlock;
}
function mlBlock() {
  const rows = S.ml.slice(-5).reverse().map(m => `<li>${m.date} · ${esc(m.event)}: <b>${m.score}</b></li>`).join('');
  view(`${blockBar()}<section class="card"><h2>Memory League</h2><p>Play today's <b>daily challenge</b> on <a href="https://memoryleague.com" target="_blank" rel="noopener">memoryleague.com</a> (one try per event; needs internet), then log your score.</p>
  <div class="form"><select id="ev">${['Words', 'Images', 'Numbers', 'Names', 'International Names', 'Cards'].map(e => `<option>${e}</option>`).join('')}</select><input id="sc" type="number" min="0" max="80" inputmode="numeric" placeholder="score"><button id="add">Log</button></div>
  <ul class="small">${rows || '<li>No scores yet.</li>'}</ul><div class="btns"><button id="later">Offline: do it later</button><button class="go" id="fin">Finish block ✓</button></div></section>`, 'home');
  startBlockClock();
  $('add').onclick = () => { const v = parseInt($('sc').value, 10); if (isNaN(v) || v < 0) return; S.ml.push({ date: today(), event: $('ev').value, score: v }); save(); mlBlock() };
  $('later').onclick = $('fin').onclick = finishBlock;
}
function contestRound() { runChain({ n: 60, t: 300, rt: 900, kind: 'contest', tag: 'words5', title: 'Mini contest: Words, 5 minutes', onDone: () => finishBlock() }) }
function checkRound() {
  const st = stage1Status();
  view(`${blockBar()}<section class="card"><h2>Stage check</h2><p>Stage 1 is passed with <b>20 words in order in 3 minutes, 18 or more correct, on 3 different days</b>.</p><p>So far: <b>${st.days.length} of 3</b> days${st.days.length ? ' (' + st.days.join(', ') + ')' : ''}.</p>
  <div class="btns"><button class="go" id="go">Start: 20 words, 3 min</button></div></section>`, 'home');
  startBlockClock();
  $('go').onclick = () => runChain({ n: 20, t: 180, rt: 540, kind: 'chain', tag: 'check', title: 'Stage check: 20 words, 3 minutes', onDone: () => finishBlock() });
}
function langTest(step = 0, res = {}) {
  const langs = ['en', 'he'], name = { en: 'English', he: 'Hebrew' };
  if (step < 2) {
    const l = langs[step];
    return note('Language test', `Round ${step + 1} of 2: <b>${name[l]}</b>, 20 words, 2 minutes, official scoring. Use the story method.`, () =>
      runChain({ n: 20, t: 120, rt: 360, kind: 'langtest', tag: l, lang: l, title: `Language test: ${name[l]}`, onDone: att => langTest(step + 1, { ...res, [l]: att.official }) }));
  }
  const best = res.he > res.en ? 'he' : 'en'; S.langTest = { date: today(), ...res, chose: best }; S.lang = best; save();
  note('Language test', `English <b>${res.en}</b> · Hebrew <b>${res.he}</b>. Word drills now use <b>${name[best]}</b>. You can change it in Settings.`, finishBlock);
}
function note(title, html, next) { view(`${blockBar()}<section class="card"><h2>${esc(title)}</h2><p>${html}</p><div class="btns"><button class="go" id="ok">OK</button></div></section>`, BLOCK ? 'home' : 'prac'); startBlockClock(); $('ok').onclick = next }

// ---------- number pictures (spaced review) ----------
const INT = [0, 1, 2, 4, 8, 16, 32];
const npWord = n => S.npMine[n] || NUMS[+n].w;
const npHint = n => `${n[0]} = ${MAJOR[+n[0]]}, ${n[1]} = ${MAJOR[+n[1]]}`;
const npDue = () => Object.entries(S.np).filter(([, c]) => c.due <= today()).map(([n]) => n);
function npIntro(next, k = 0, batch) {
  batch = batch || NUMS.slice(S.npNext, S.npNext + 10);
  if (!batch.length) return next();
  if (k >= batch.length) return npCheck(batch, next);
  const c = batch[k];
  view(`${blockBar()}<section class="card"><h2>New picture ${k + 1}/${batch.length}</h2><div class="np"><div class="num">${c.n}</div><div class="scene sm"><span class="it" style="left:50%;top:55%;font-size:4.5em"><span class="a-${['bounce', 'shake', 'walk', 'pulse'][k % 4]}">${c.e}</span></span></div>
  <div class="w">${esc(npWord(c.n))}</div><p class="small">${npHint(c.n)} → <b>${esc(c.w)}</b>. Make it huge and moving.</p></div>
  <label class="own"><span>Your own word instead (optional)</span><input id="mine" value="${esc(S.npMine[c.n] || '')}" placeholder="${esc(c.w)}" autocomplete="off"></label>
  <div class="btns"><button class="go" id="nx">Next ▶</button></div></section>`, BLOCK ? 'home' : 'num');
  startBlockClock();
  $('nx').onclick = () => { const m = $('mine').value.trim(); if (m) S.npMine[c.n] = m; else delete S.npMine[c.n]; save(); npIntro(next, k + 1, batch) };
}
function npCheck(batch, next, k = 0, order) {
  order = order || shuffle(batch);
  if (k >= order.length) { for (const c of batch) S.np[c.n] = { box: 1, due: addDays(today(), 1) }; S.npNext = Math.max(S.npNext, +batch[batch.length - 1].n + 1); save(); return note('Number pictures', `${batch.length} new pictures learned (${S.npNext}/100). They come back for review tomorrow.`, next) }
  const c = order[k], opts = shuffle([c, ...shuffle(NUMS.filter(x => x.n !== c.n)).slice(0, 3)]);
  view(`${blockBar()}<section class="card"><h2>Quick check ${k + 1}/${order.length}</h2><div class="num">${c.n}</div><div class="opts pics">${opts.map(o => `<button data-n="${o.n}">${o.e}<small>${esc(npWord(o.n))}</small></button>`).join('')}</div></section>`, BLOCK ? 'home' : 'num');
  startBlockClock();
  document.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { if (b.dataset.n === c.n) { b.classList.add('ok'); setTimeout(() => npCheck(batch, next, k + 1, order), 350) } else { b.classList.add('bad'); order.push(c); setTimeout(() => npCheck(batch, next, k + 1, order), 600) } });
}
function npReview(next, queue) {
  queue = queue || shuffle(npDue()).slice(0, 30);
  if (!queue.length) return note('Number pictures', 'All due pictures reviewed. ✓', next);
  const n = queue[0], c = S.np[n], rev = Math.random() < .35, item = NUMS[+n];
  const grade = ok => { if (ok) { c.box = Math.min(6, c.box + 1); c.due = addDays(today(), INT[c.box]); queue.shift() } else { c.box = 0; c.due = today(); queue.push(queue.shift()) } save(); npReview(next, queue) };
  if (rev) {
    view(`${blockBar()}<section class="card"><h2>Which number? <small>${queue.length} left</small></h2><div class="scene sm"><span class="it" style="left:50%;top:55%;font-size:4.5em"><span class="a-pulse">${item.e}</span></span></div><p class="w">${esc(npWord(n))}</p>
    <div class="form"><input id="ans" inputmode="numeric" maxlength="2" placeholder="00" autocomplete="off"><button class="go" id="ok">Check</button></div><p id="fb" class="small"></p></section>`, BLOCK ? 'home' : 'num');
    startBlockClock(); $('ans').focus();
    $('ok').onclick = () => { const v = $('ans').value.trim().padStart(2, '0'), ok = v === n; $('fb').innerHTML = ok ? '✓' : `It was <b>${n}</b> (${npHint(n)})`; $('ok').disabled = true; setTimeout(() => grade(ok), ok ? 350 : 1600) };
  } else {
    const opts = shuffle([item, ...shuffle(NUMS.filter(x => x.n !== n)).slice(0, 3)]);
    view(`${blockBar()}<section class="card"><h2>Which picture? <small>${queue.length} left</small></h2><div class="num">${n}</div><div class="opts pics">${opts.map(o => `<button data-n="${o.n}">${o.e}<small>${esc(npWord(o.n))}</small></button>`).join('')}</div></section>`, BLOCK ? 'home' : 'num');
    startBlockClock();
    document.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const ok = b.dataset.n === n; b.classList.add(ok ? 'ok' : 'bad'); setTimeout(() => grade(ok), ok ? 350 : 900) });
  }
}
function numbers() {
  const cells = NUMS.map(c => { const s = S.np[c.n]; return `<div class="nc ${s ? 'b' + s.box : 'new'}" title="${c.n} ${esc(npWord(c.n))}"><b>${c.n}</b><span>${s ? c.e : '·'}</span></div>` }).join('');
  view(`<section class="card"><h2>Number pictures <small>${Object.keys(S.np).length}/100</small></h2><p class="small">Darker = stronger. ${npDue().length} due today.</p><div class="ngrid">${cells}</div>
  <div class="btns">${npDue().length ? '<button class="go" id="r">Review due</button>' : ''}<button id="l">Lesson</button></div></section>`, 'num');
  if ($('r')) $('r').onclick = () => npReview(numbers);
  $('l').onclick = () => playLesson('NUM', false);
}

// ---------- memory palace builder ----------
async function shrink(file) { const img = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return new Promise(ok => c.toBlob(ok, 'image/jpeg', .82)) }
function palace() {
  const rows = S.routes.map(r => `<li><button data-r="${r.id}"><b>${esc(r.name)}</b><span>${r.spots.length} spots · ${r.photos.length} photos${r.ready ? ' · ✓ ready' : ''}</span></button></li>`).join('');
  const total = S.routes.reduce((a, r) => a + r.spots.length, 0);
  view(`${blockBar()}<section class="card"><h2>Memory palace <small>${total} spots</small></h2><p class="small">Targets: 100 spots by week 4, 200 by week 10, 350-400 by May.</p>
  <details><summary>How to build a route</summary><ol class="steps"><li>Photograph one place room by room, always walking the same way (for example clockwise from the front door).</li><li>Tap 5-10 spots per photo: big objects that look different (door, red sofa, TV). Avoid look-alikes.</li><li>Name each spot. Numbers and the path appear by themselves.</li><li>Learn it: walk the photos, then eyes closed, then the quiz forwards and backwards until it's fast.</li></ol></details>
  <ol class="plan">${rows}</ol><div class="form"><input id="rn" placeholder="New route, e.g. Home" autocomplete="off"><button class="go" id="add">Add route</button></div>${BLOCK ? '<div class="btns"><button id="bk">◀ Back to the block</button></div>' : ''}</section>`, BLOCK ? 'home' : 'pal');
  startBlockClock();
  document.querySelectorAll('[data-r]').forEach(b => b.onclick = () => route(b.dataset.r));
  $('add').onclick = () => { const n = $('rn').value.trim(); if (!n) return; const r = { id: uid(), name: n, photos: [], spots: [], ready: false, used: [] }; S.routes.push(r); save(); route(r.id) };
  if ($('bk')) $('bk').onclick = () => (BLOCK.id === 'old' ? reviewMenu : bgMenu)();
}
async function route(id, pi) {
  const r = S.routes.find(x => x.id === id); if (!r) return palace();
  pi = pi == null ? Math.max(0, r.photos.length - 1) : pi;
  const pid = r.photos[pi], url = pid ? await photoURL(pid) : '';
  const onPhoto = r.spots.map((s, i) => ({ ...s, i })).filter(s => s.p === pid);
  const path = onPhoto.length > 1 ? `<svg class="path" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${onPhoto.map(s => `${s.x},${s.y}`).join(' ')}" fill="none" stroke="#ffd02e" stroke-width="3.5" stroke-dasharray="7 5" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>` : '';
  view(`${blockBar()}<section class="card"><div class="row"><h2>${esc(r.name)}</h2><small>${r.spots.length} spots</small></div>
  ${pid ? `<div class="ph" id="ph"><img src="${url}" alt="photo ${pi + 1} of ${esc(r.name)}">${path}${onPhoto.map(s => `<button class="spot" data-s="${s.i}" style="left:${s.x}%;top:${s.y}%" aria-label="spot ${s.i + 1}: ${esc(s.name)}">${s.i + 1}</button>`).join('')}</div><p class="small">Photo ${pi + 1} of ${r.photos.length}. Tap the photo to add the next spot; tap a number to rename or delete it.</p>` : '<p>Add the first photo: the front door, then walk on.</p>'}
  <div id="sf"></div>
  <div class="btns wrap">${pi > 0 ? '<button id="pp">◀ Photo</button>' : ''}${pi < r.photos.length - 1 ? '<button id="np">Photo ▶</button>' : ''}
  <label class="file go">📷 Take photo<input type="file" accept="image/*" capture="environment" id="cam"></label><label class="file">🖼️ From gallery<input type="file" accept="image/*" id="gal"></label></div>
  <div class="btns wrap">${r.spots.length >= 10 ? '<button class="go" id="qz">Learn: route quiz</button>' : ''}${pid ? '<button id="dp">Delete this photo</button>' : ''}<button id="bk">◀ Routes</button></div></section>`, BLOCK ? 'home' : 'pal');
  startBlockClock();
  const addPhoto = async e => { const f = e.target.files[0]; if (!f) return; try { const k = 'p' + uid(); await photoPut(k, await shrink(f)); r.photos.push(k); save(); route(id, r.photos.length - 1) } catch (err) { alert('That photo could not be saved: ' + err.message) } };
  $('cam').onchange = addPhoto; $('gal').onchange = addPhoto;
  if ($('pp')) $('pp').onclick = () => route(id, pi - 1);
  if ($('np')) $('np').onclick = () => route(id, pi + 1);
  if ($('qz')) $('qz').onclick = () => routeQuiz(id);
  $('bk').onclick = palace;
  if ($('dp')) $('dp').onclick = async () => { if (!confirm('Delete this photo and its spots?')) return; r.spots = r.spots.filter(s => s.p !== pid); r.photos.splice(pi, 1); await photoDel(pid); save(); route(id, Math.max(0, pi - 1)) };
  const ph = $('ph');
  if (ph) ph.onclick = e => {
    if (e.target.closest('.spot')) { const i = +e.target.closest('.spot').dataset.s; return spotForm(r, i, () => route(id, pi)) }
    const b = ph.getBoundingClientRect(), x = +((e.clientX - b.left) / b.width * 100).toFixed(1), y = +((e.clientY - b.top) / b.height * 100).toFixed(1);
    const after = r.spots.map((s, i) => [s, i]).filter(([s]) => r.photos.indexOf(s.p) <= pi).map(([, i]) => i).pop();
    const at = after == null ? 0 : after + 1; r.spots.splice(at, 0, { p: pid, x, y, name: '' }); r.ready = false; save(); spotForm(r, at, () => route(id, pi), true);
  };
}
function spotForm(r, i, done, isNew) {
  $('sf').innerHTML = `<div class="form"><b>Spot ${i + 1}</b><input id="sn" value="${esc(r.spots[i].name)}" placeholder="name it: red sofa" autocomplete="off"><button class="go" id="ss">Save</button><button id="sd">${isNew ? 'Cancel' : 'Delete'}</button></div>`;
  $('sn').focus();
  $('ss').onclick = () => { const v = $('sn').value.trim(); if (!v) return $('sn').focus(); r.spots[i].name = v; save(); done() };
  $('sn').onkeydown = e => { if (e.key === 'Enter') $('ss').click() };
  $('sd').onclick = () => { r.spots.splice(i, 1); r.ready = false; save(); done() };
}
function routeQuiz(id, dir = 'fwd', k = 0, res = { fwd: 0, bwd: 0 }) {
  const r = S.routes.find(x => x.id === id), N = r.spots.length;
  if (k >= N) {
    if (dir === 'fwd') return routeQuiz(id, 'bwd', 0, res);
    const f = res.fwd / N, b = res.bwd / N, ok = f >= .9 && b >= .9; r.ready = r.ready || ok; r.quiz = { date: today(), fwd: res.fwd, bwd: res.bwd, n: N }; save();
    return note('Route quiz', `Forwards <b>${res.fwd}/${N}</b> · backwards <b>${res.bwd}/${N}</b>. ${ok ? '✓ Route ready to use.' : 'Ready at 90% both ways: walk the photos once more, then try again.'}`, () => route(id));
  }
  const i = dir === 'fwd' ? k : N - 1 - k, s = r.spots[i];
  view(`${blockBar()}<section class="card"><h2>${dir === 'fwd' ? 'Forwards' : 'Backwards'} · ${k + 1}/${N}</h2><div class="num">${i + 1}</div><p class="say">What is spot ${i + 1}?</p><div id="rv"></div>
  <div class="btns"><button class="go" id="show">Show</button></div></section>`, BLOCK ? 'home' : 'pal');
  startBlockClock();
  $('show').onclick = async () => {
    const url = await photoURL(s.p);
    $('rv').innerHTML = `<p class="w">${esc(s.name)}</p><div class="ph sm"><img src="${url}" alt=""><span class="spot on" style="left:${s.x}%;top:${s.y}%">${i + 1}</span></div>`;
    $('show').outerHTML = '<button id="no">Didn\'t know</button><button class="go" id="yes">Knew it ✓</button>';
    $('yes').onclick = () => { res[dir]++; routeQuiz(id, dir, k + 1, res) }; $('no').onclick = () => routeQuiz(id, dir, k + 1, res);
  };
}

// ---------- free practice ----------
function practice() {
  const L = CHAIN[S.lv.chain];
  view(`<section class="card"><h2>Free practice</h2><p class="small">Counts toward your progress, outside today's plan.</p><div class="opts col1">
  <button class="go" id="c">Story chain · ${chainName(L)}</button><button id="f">Picture flash · ${FLASH[S.lv.flash]} s</button><button id="a">Abstract words flash</button>
  <button id="w">Contest round: Words 5 min + 15 min</button><button id="n">Number pictures review (${npDue().length} due)</button><button id="p">Memory palace</button></div></section>`, 'prac');
  $('c').onclick = () => runChain({ n: L.n, t: L.t, rt: L.t ? L.t * 3 : 0, kind: 'chain' });
  $('f').onclick = () => runFlash(); $('a').onclick = () => runFlash({ abs: 'only' });
  $('w').onclick = () => runChain({ n: 60, t: 300, rt: 900, kind: 'contest', tag: 'words5', title: 'Contest round: Words, 5 minutes' });
  $('n').onclick = () => npReview(practice); $('p').onclick = palace;
}

// ---------- settings: reminders, backup, offline ----------
function ics() {
  const start = S.start || today(), [hh, mm] = S.remind.split(':').map(Number), utcH = (hh - S.tz + 24) % 24, ymd = start.replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', seq = (S.icsSeq = (S.icsSeq || 0) + 1); save();
  const ev = (uidS, date, summary, desc, rrule, mins) => ['BEGIN:VEVENT', `UID:${uidS}@memory-sport.local`, `SEQUENCE:${seq}`, `DTSTAMP:${stamp}`, `DTSTART:${date}T${pad(utcH)}${pad(mm)}00Z`, `DURATION:PT${mins}M`, rrule, `SUMMARY:${summary}`, `DESCRIPTION:${desc}`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${summary}`, 'END:VALARM', 'END:VEVENT'].filter(Boolean);
  const ready = addDays(start, 13 * 7).replace(/-/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//memory-sport//trainer//EN', 'CALSCALE:GREGORIAN',
    ...ev('daily-training', ymd, 'Memory training (48 min)', 'Open the memory trainer: today\'s plan.', 'RRULE:FREQ=DAILY', 48),
    ...ev('readiness-week14', ready, 'Memory sport: readiness check', 'Check your scores in the trainer and pick the event. Check the real registration date before you register.', '', 30),
    'END:VCALENDAR'].map(l => l.length > 74 ? l.match(/.{1,73}/g).join('\r\n ') : l).join('\r\n') + '\r\n';
}
const download = (name, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) };
const toDataURL = blob => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => no(f.error); f.readAsDataURL(blob) });
async function backup() { const photos = []; for (const p of await photoAll()) photos.push({ k: p.k, data: await toDataURL(p.blob) }); download(`memory-sport-backup-${today()}.json`, new Blob([JSON.stringify({ app: 'memory-sport', v: 1, at: new Date().toISOString(), S, photos })], { type: 'application/json' })) }
async function restore(file) {
  const o = JSON.parse(await file.text()); if (o.app !== 'memory-sport' || !o.S || !Array.isArray(o.S.attempts)) throw new Error('not a backup from this app');
  for (const p of o.photos || []) await photoPut(p.k, await (await fetch(p.data)).blob());
  S = Object.assign(fresh(), o.S); save();
}
function settings() {
  view(`<section class="card"><h2>Settings</h2>
  <h3>Daily reminder</h3><p class="small">Your phone's calendar does the reminding, also offline. Import the file once; download it again after changes (it updates the same events).</p>
  <div class="form"><input id="rt" type="time" value="${esc(S.remind)}"><select id="tz">${[2, 3, 4, 5].map(z => `<option value="${z}" ${S.tz === z ? 'selected' : ''}>UTC+${z}${z === 4 ? ' (Tbilisi)' : ''}</option>`).join('')}</select><button class="go" id="ics">Download calendar file</button></div>
  <h3>Goal</h3><div class="form"><input id="tn" value="${esc(S.target.name)}"><input id="td" type="date" value="${esc(S.target.date)}"><button id="tg">Save</button></div>
  <h3>Word language</h3><div class="form"><select id="lg"><option value="en" ${S.lang === 'en' ? 'selected' : ''}>English</option><option value="he" ${S.lang === 'he' ? 'selected' : ''}>Hebrew</option></select>${S.langTest ? `<small>Test ${S.langTest.date}: EN ${S.langTest.en} · HE ${S.langTest.he}</small>` : ''}</div>
  <h3>Progress</h3><p class="small">Saved on this device. Keep a backup file (it includes your palace photos), especially before changing phones.</p>
  <div class="btns wrap"><button class="go" id="bk">Save a backup file</button><label class="file">Restore a backup<input type="file" accept="application/json,.json" id="rs"></label></div>
  <p id="off" class="small">Checking offline files…</p></section>`, 'set');
  $('ics').onclick = () => { S.remind = $('rt').value || '10:00'; S.tz = +$('tz').value; save(); download('memory-training.ics', new Blob([ics()], { type: 'text/calendar' })) };
  $('tg').onclick = () => { S.target = { name: $('tn').value.trim() || TARGET.name, date: $('td').value || TARGET.date }; save(); home() };
  $('lg').onchange = () => { S.lang = $('lg').value; save() };
  $('bk').onclick = () => backup().catch(e => alert('Backup failed: ' + e.message));
  $('rs').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { await restore(f); alert('Backup restored.'); home() } catch (err) { alert('That file is not a backup from this app.') } e.target.value = '' };
  offline();
}
async function offline() {
  const el = $('off'); if (!el) return;
  if (location.protocol === 'file:' || !('serviceWorker' in navigator)) { el.textContent = 'Opened as a file: it works here, but to use it in flight mode, install it from its web address.'; return }
  try { const f = await (await fetch('files.json')).json(), c = await caches.open(f.cache), have = (await c.keys()).length;
    if (have >= f.files.length) { let mb = ''; if (navigator.storage && navigator.storage.estimate) { const s = await navigator.storage.estimate(); mb = ` (${Math.round(s.usage / 1e6)} MB on this device)` } el.innerHTML = `✅ <b>Ready offline</b>: all ${f.files.length} files saved${mb}. Flight mode is fine.` }
    else { el.textContent = `⏳ Saving for offline: ${have} of ${f.files.length} files. Keep the app open and online.`; setTimeout(offline, 2000) } } catch (e) { el.textContent = 'Checking offline files…'; setTimeout(offline, 3000) }
}

// ---------- start ----------
document.querySelector('nav').onclick = e => { const b = e.target.closest('button'); if (!b) return; BLOCK = null; ({ home, prac: practice, lib: library, pal: palace, num: numbers, set: settings })[b.dataset.tab]() };
if ('serviceWorker' in navigator && location.protocol !== 'file:') { navigator.serviceWorker.register('sw.js').catch(() => {}); if (navigator.storage && navigator.storage.persist) navigator.storage.persist() }
home();
