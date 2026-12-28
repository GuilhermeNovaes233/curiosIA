/* Guardiões da Floresta: a CuriosIA mission in six phases.
 * The student is the Mestre-Guia who trains Lume, a robot, to recognize Estrela and her cub Sombra.
 * A short video with a caption opens the first phase; from there on there is no audio: balloons of up to 20 words,
 * expressions on Lume's visor and a certainty bar.
 *
 * Talks to the portal through postMessage (LessonMessage / HostMessage in packages/contracts). Opened
 * directly, outside the portal, it keeps its own map, diary and progress in localStorage. */
import { LESSONS, DISCOVERIES, DIARY } from './phases.js';
import { esc, faceOf, lumeBody, photo, plural, scene, skillIcon, skillName, skillRow } from './ui.js';

const COURSE = 'forest-guardians';
const VERSION = '3.1.2';
const STORE = 'curiosia-forest-guardians-3';
const SEEDS_PER_PHASE = 3;
const $ = (id) => document.getElementById(id);
const app = $('app');

/* ---------- portal bridge ---------- */
const requested = new URLSearchParams(location.hash.slice(1)).get('lesson');
const IN_PORTAL = window.parent !== window && LESSONS.some((l) => l.id === requested);
/** Inside a frame the browser does not let the page print, so the badge has no print button there. */
const FRAMED = window.parent !== window;
const portal = { origin: null, queue: [] };
function tell(msg) {
  if (!IN_PORTAL) return;
  if (!portal.origin) { portal.queue.push(msg); return; }
  window.parent.postMessage(msg, portal.origin);
}

/* ---------- progress ---------- */
const found = new Set();
const completed = new Set();
/** Sementes de Confiança: three in each phase. Everyone gets them, however many tries it takes. */
const seeds = new Set();
/** What Lume answered in the proof of each phase, with what the student taught her. */
const proofs = {};
/** Numbers the activities of this phase leave for the proof. */
let notes = {};
const SKILLS = LESSONS.map((l) => l.discovery);
if (!IN_PORTAL) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || '{}');
    (saved.found || []).forEach((d) => DISCOVERIES[d] && found.add(d));
    (saved.completed || []).forEach((l) => completed.add(l));
    (saved.seeds || []).forEach((s) => seeds.add(s));
    LESSONS.forEach((l) => { if (typeof saved.proofs?.[l.id] === 'string') proofs[l.id] = saved.proofs[l.id]; });
  } catch (e) { /* private mode: progress lives only in this tab */ }
}
function persist() {
  if (IN_PORTAL) return;
  try { localStorage.setItem(STORE, JSON.stringify({ found: [...found], completed: [...completed], seeds: [...seeds], proofs })); } catch (e) { /* ignore */ }
}
/** For whoever reviews the course: <body data-review> opens every phase from the start. */
const REVIEW = 'review' in document.body.dataset;
const unlocked = (i) => REVIEW || i === 0 || completed.has(LESSONS[i - 1].id) || completed.has(LESSONS[i].id);

/* ---------- course bar: six dots, seeds and diary ---------- */
let current = 0;
let screen = 'home';
function updateBar() {
  $('seedCount').textContent = seeds.size;
  $('seedBox').setAttribute('aria-label', `${plural(seeds.size, 'semente', 'sementes')} de confiança`);
  $('phaseDots').innerHTML = LESSONS.map((l, i) => {
    const done = completed.has(l.id), now = i === current && screen !== 'home';
    const state = now ? 'atual' : done ? 'feita' : unlocked(i) ? 'aberta' : 'bloqueada';
    return `<li><button type="button" data-phase="${i}" class="${done ? 'done' : ''} ${now ? 'now' : ''}" ${unlocked(i) ? '' : 'disabled'} aria-label="Fase ${i + 1}: ${esc(l.title)}, ${state}">${done && !now ? '✓' : i + 1}</button></li>`;
  }).join('');
}
function giveSeed(n) {
  const id = `${LESSONS[current].id}-${n}`;
  if (seeds.has(id) || n > SEEDS_PER_PHASE) return;
  seeds.add(id);
  persist();
  updateBar();
  document.querySelectorAll('.seeds').forEach((b) => { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
}
$('phaseDots').onclick = (e) => { const b = e.target.closest('button[data-phase]'); if (b && !b.disabled) openPhase(+b.dataset.phase); };
$('homeLink').onclick = (e) => { e.preventDefault(); showHome(); };
$('diaryBtn').onclick = () => {
  app.querySelector('video')?.pause();
  $('diaryPages').innerHTML = LESSONS.map((l, i) => (found.has(l.discovery)
    ? `<div class="page"><small>FASE ${i + 1}</small>${skillIcon(l.discovery)}<b>${esc(DISCOVERIES[l.discovery][0])}</b><span>${esc(DISCOVERIES[l.discovery][1])}</span>${proofs[l.id] ? `<dl><dt>Antes</dt><dd>${esc(l.proof.before)}</dd><dt>Agora</dt><dd>${esc(proofs[l.id])}</dd></dl>` : ''}</div>`
    : `<div class="page locked"><small>FASE ${i + 1}</small><b>Página em branco</b><span>Está na fase “${esc(l.title)}”.</span></div>`)).join('');
  $('diaryOverlay').hidden = false;
  $('diaryClose').focus();
};
const closeDiary = () => { if (!$('diaryOverlay').hidden) { $('diaryOverlay').hidden = true; $('diaryBtn').focus(); } };
$('diaryClose').onclick = closeDiary;
$('diaryOverlay').onclick = (e) => { if (e.target === e.currentTarget) closeDiary(); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDiary(); });

/** Every screen replaces the last one, with its own handlers. */
function show(name, html, onclick) {
  app.querySelector('video')?.pause(); // out of the page it would go on talking
  screen = name;
  Object.assign(app, { onclick, oninput: null });
  app.innerHTML = html;
  updateBar();
  window.scrollTo(0, 0);
}

/* ---------- home ---------- */
function showHome() {
  part = null;
  const next = LESSONS.findIndex((l) => !completed.has(l.id));
  show('home', `<section class="home">
    <div class="home-copy">
      <h1>Guardiões da Floresta</h1>
      <p>Estrela e o filhote Sombra passeiam por trilhas diferentes quando chega uma névoa suave.</p>
      <p>Você é <b>Mestre-Guia</b>: treine a robô Lume para reconhecer os dois.</p>
      <button type="button" class="btn btn-sun btn-big" data-phase="${Math.max(next, 0)}">${next === -1 ? 'Jogar de novo' : next ? `Continuar: fase ${next + 1}` : 'Começar'}</button>
    </div>
    ${scene('trail', [['jaguar-sit', 22, 52, 7, true], ['cub-play', 82, 30, 4], ['lume', 54, 54, 4, 'curiosa']], 'fog')}
    <ol class="phase-list">${LESSONS.map((l, i) => `<li><button type="button" data-phase="${i}" ${unlocked(i) ? '' : 'disabled'} class="${completed.has(l.id) ? 'done' : ''}">${photo(...l.cover)}<b>${i + 1}. ${esc(l.title)}</b><span>${completed.has(l.id) ? `✓ A Lume aprendeu: ${skillName(l.discovery)}` : unlocked(i) ? 'Jogar' : 'Bloqueada'}</span></button></li>`).join('')}</ol>
  </section>`, (e) => { const b = e.target.closest('[data-phase]'); if (b && !b.disabled) openPhase(+b.dataset.phase); });
}

/* ---------- phase: scenes and activities, one after the other ---------- */
let step = 0;
let part = null;
const steps = () => LESSONS[current].steps;
function openPhase(i) { current = i; notes = {}; openStep(0); }
function openStep(i) {
  step = i;
  const s = steps()[i];
  if (typeof s === 'function') openPart(s); else if (s.film) showFilm(s); else showScene(s);
}
const pips = (done) => `<span class="pips" role="img" aria-label="Passo ${step + 1} de ${steps().length}">${steps().map((_, i) => `<i class="${i < step || (i === step && done) ? 'on' : i === step ? 'now' : ''}"></i>`).join('')}</span>`;
const seedBox = () => `<span class="seeds inside"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#seed"/></svg><b>${seeds.size}</b></span>`;

/** A video that opens the phase. The caption is always on, and the student can skip it at any moment. */
function showFilm(s) {
  part = null;
  const file = new URL(`./video/${s.film}`, import.meta.url).href;
  show('film', `<section class="story film">
    <div class="screen" style="--still:url('${file}.webp')"><div class="reel">
      <video src="${file}.mp4" poster="${file}.webp" preload="metadata" playsinline></video>
      <button type="button" class="reel-play" data-a="play"><i aria-hidden="true"></i></button>
    </div></div>
    <div class="say">
      <img class="say-face" src="${faceOf('laugh')}" alt="">
      <div class="say-copy"><span class="say-name">Jaci, guarda florestal</span><p class="say-line"></p></div>
      <div class="say-side">${pips(false)}<div class="film-buttons"></div></div>
    </div>
    <span class="story-tag">Fase ${current + 1}: ${esc(LESSONS[current].title)}</span>
  </section>`, (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'next') openStep(step + 1);
    else if (a === 'play') { if (video.paused) video.play().catch(() => set(video.error ? 'broken' : 'wait')); else video.pause(); }
  });
  const video = app.querySelector('video'), root = app.querySelector('.film'), line = app.querySelector('.say-line'), cover = app.querySelector('.reel-play');
  const NEXT = (sun, text) => `<button type="button" class="btn ${sun ? 'btn-sun btn-big' : 'btn-light'}" data-a="next">${text}</button>`;
  const PLAY = (sun, text) => `<button type="button" class="btn ${sun ? 'btn-sun btn-big' : 'btn-light'}" data-a="play">${text}</button>`;
  /** wait: not started. play, pause. end: watched. broken: the file did not open, and the phase goes on without it. */
  const set = (mode) => {
    if (!video.isConnected) return;
    root.dataset.mode = mode;
    cover.setAttribute('aria-label', mode === 'play' ? 'Pausar o vídeo' : mode === 'end' ? 'Ver de novo' : 'Assistir ao vídeo');
    app.querySelector('.film-buttons').innerHTML = mode === 'play' ? NEXT(false, 'Pular vídeo')
      : mode === 'end' ? NEXT(true, esc(s.next)) + PLAY(false, 'Ver de novo')
        : mode === 'broken' ? NEXT(true, esc(s.next)) : PLAY(true, mode === 'pause' ? 'Continuar vídeo' : 'Assistir') + NEXT(false, 'Pular vídeo');
    if (mode === 'wait') line.textContent = 'Tem novidade na floresta! Venha conhecer.';
    if (mode === 'broken') line.textContent = 'O vídeo não abriu agora. Pode continuar!';
  };
  const caption = () => { const now = s.lines.filter(([at]) => at <= video.currentTime).pop()[1]; if (line.textContent !== now) line.textContent = now; };
  video.onplay = () => { set('play'); caption(); };
  video.onpause = () => { if (!video.ended && !video.error) set('pause'); };
  video.onended = () => set('end');
  video.onerror = () => set('broken');
  video.ontimeupdate = () => { if (!video.paused || video.ended) caption(); };
  set('wait');
  // The browser only lets it play with sound after a touch: coming from "Começar" it starts on its own, in the portal it waits for "Assistir".
  if (navigator.userActivation?.hasBeenActive && !matchMedia('(prefers-reduced-motion: reduce)').matches) video.play().catch(() => {});
}

/** The last scene has two moments: the student asks Lume about a photo she never saw, and she answers. */
const ASK = 'Será que a Lume aprendeu? Teste com uma foto que ela nunca viu.';
function proofCard(lesson, asked) {
  const { shot, before, after, learned, you } = lesson.proof, now = after(notes);
  if (asked) proofs[lesson.id] = now;
  const [kind, look] = shot;
  return `<section class="proof ${asked ? 'solved' : ''}" aria-live="polite">
    <h2>${asked ? 'A Lume aprendeu!' : 'A prova da Lume'}</h2>
    <div class="proof-pair">
      <div class="proof-side old">${photo(kind, look)}<small>No começo da fase</small><b>${esc(before)}</b></div>
      <div class="proof-side ${asked ? 'new' : 'wait'}">${asked ? photo(kind, { ...look, ...lesson.proof.reveal }) : '<i>?</i>'}<small>Agora</small><b>${asked ? esc(now) : '...'}</b></div>
    </div>
    ${asked ? `<p class="learned">“${esc(learned)}”</p><p class="you"><b>Foi você:</b> ${esc(you)}</p>` : ''}
    ${skillRow(SKILLS, found, asked ? lesson.discovery : null)}
  </section>`;
}
function showScene(s, asked = false) {
  part = null;
  const lesson = LESSONS[current], asking = s.end && !asked;
  if (s.end && asked) [1, 2, 3].forEach(giveSeed);
  const who = asking ? 'jaci' : s.who, text = asking ? ASK : s.text;
  show('scene', `<section class="story ${s.end ? 'ending' : ''}">
    ${scene(s.place, asking && s.before ? s.before : s.cast, s.fx)}
    ${s.end ? proofCard(lesson, asked) : ''}
    <div class="say">
      ${who === 'jaci' ? `<img class="say-face" src="${faceOf(asking ? 'lens' : s.face)}" alt="">` : `<span class="say-face visor">${lumeBody(s.mood)}</span>`}
      <div class="say-copy"><span class="say-name">${who === 'jaci' ? 'Jaci, guarda florestal' : 'Lume, robô aprendiz'}</span><p class="say-line">${esc(text)}</p></div>
      <div class="say-side">${pips(!!s.end)}<button type="button" class="btn btn-sun btn-big" data-a="next">${esc(asking ? 'Perguntar à Lume' : s.button)}</button></div>
    </div>
    <span class="story-tag">Fase ${current + 1}: ${esc(lesson.title)}</span>
  </section>`, (e) => { if (!e.target.closest('[data-a=next]')) return; if (asking) showScene(s, true); else leaveScene(s); });
  if (s.end && asked) celebrate(app.querySelector('.story'), 44);
  // The browser does not let a page inside a frame take the focus before the student touches it.
  if (!FRAMED || navigator.userActivation?.hasBeenActive) app.querySelector('[data-a=next]').focus({ preventScroll: true });
}
/** Leaves and seeds in the air: something worked. */
function celebrate(where, many) {
  if (!where || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'party';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = Array.from({ length: many }, (_, i) => `<i class="p${i % 4}" style="left:${Math.random() * 100}%;--d:${(Math.random() * 0.5).toFixed(2)}s;--s:${(1.5 + Math.random()).toFixed(2)}s;--x:${Math.round(Math.random() * 160 - 80)}px;--r:${Math.round(Math.random() * 720 - 360)}deg"></i>`).join('');
  where.append(box);
  setTimeout(() => box.remove(), 3200);
}
function leaveScene(s) {
  if (!s.end) { openStep(step + 1); return; }
  const lesson = LESSONS[current];
  if (!found.has(lesson.discovery)) {
    found.add(lesson.discovery);
    tell({ type: 'discovery', course: COURSE, lesson: lesson.id, discovery: lesson.discovery });
  }
  completed.add(lesson.id);
  persist();
  if (current === LESSONS.length - 1) { showBadge(); return; }
  // Always report: the portal ignores a phase it already has, and it shows its own "Fase vencida!".
  if (IN_PORTAL) tell({ type: 'completed', course: COURSE, lesson: lesson.id });
  else openPhase(current + 1);
}

function openPart(make) {
  const mine = make({ seed: giveSeed, note: (k, v) => { notes[k] = v; }, render: () => { if (part === mine) render(); } });
  part = mine;
  Object.assign(mine, { tries: 0, moved: false, was: { tries: 0, done: false } });
  show('phase', '', (e) => {
    const el = e.target.closest('[data-a]');
    if (!el || el.getAttribute('aria-disabled') === 'true') return;
    play(el.dataset.a, el.dataset.v);
  });
  app.oninput = (e) => part.onInput?.(e.target);
  render();
  if (!FRAMED || navigator.userActivation?.hasBeenActive) app.querySelector('h2')?.focus({ preventScroll: true });
}
function play(a, v, zone) {
  if (a === 'continue') { openStep(step + 1); return; }
  part.moved = true;
  part.act(a, v, zone);
  render();
}

/** What deserves to be brought into view on a small screen as soon as it appears. */
const NEWS = ['.check', '.test.fresh', '.labels', '.send', '.suspects.now'];
function render() {
  const v = part.view(), lesson = LESSONS[current];
  const button = part.done ? { a: 'continue', label: part.next || 'Continuar', sun: true } : v.button;
  const at = document.activeElement?.closest?.('[data-a]')?.dataset;
  const key = at && `[data-a="${at.a}"]${at.v === undefined ? '' : `[data-v="${CSS.escape(at.v)}"]`}`;
  const before = NEWS.map((q) => !!app.querySelector(q));
  const said = part.said || [], bar = part.sure ?? v.sure ?? 0;
  // How Lume reacts to the last move: she hops when she gets surer, and shakes her head when it was a miss.
  const { was } = part, gain = part.sure === undefined ? 0 : v.sure - part.sure, won = part.done && !was.done;
  const react = won || gain > 0 ? 'hop' : part.tries > was.tries ? 'shake' : '';
  part.was = { tries: part.tries, done: part.done };
  app.innerHTML = `<section class="phase">
    <aside class="panel">
      ${lumeBody(v.mood, { cls: `panel-lume ${react}` })}
      <div class="panel-copy">
        <div class="phase-tag"><b>Fase ${current + 1}: ${esc(lesson.title)}</b>${pips(part.done)}${IN_PORTAL ? seedBox() : ''}</div>
        <div class="sure" role="img" aria-label="Certeza da Lume: ${v.sure}%"><span>Certeza</span><i><b style="width:${bar}%"></b></i><strong>${v.sure}%</strong>${gain > 0 ? `<em class="gain">+${gain}</em>` : ''}</div>
        <div class="chat" role="log">${v.chat.map((m, i) => `<div class="msg ${m.who} ${said.includes(m.text) ? '' : 'new'}" style="--i:${v.chat.slice(0, i).filter((x) => !said.includes(x.text)).length}">${m.who === 'jaci' ? `<img src="${faceOf(m.face)}" alt="Jaci:">` : ''}<span>${esc(m.text)}</span></div>`).join('')}</div>
      </div>
    </aside>
    <div class="work">
      <div class="stage">${v.stage}</div>
      <div class="bottom"><p class="status ${part.done ? 'ok' : v.tone || ''}" role="status">${part.done ? '<b>Deu certo!</b>' : ''}<span>${esc(v.msg)}</span></p>
        ${button ? `<button type="button" class="btn ${button.sun ? 'btn-sun' : ''} btn-big" data-a="${button.a}" aria-disabled="${!!button.off}">${esc(button.label)}</button>` : ''}</div>
    </div>
  </section>`;
  part.said = v.chat.map((m) => m.text);
  requestAnimationFrame(() => { const b = app.querySelector('.sure b'); if (b) b.style.width = `${v.sure}%`; });
  part.sure = v.sure;
  // Silent tutorial: a pulse and a small arrow on what to touch, until the first move or after two misses.
  if (v.guide && !part.done && (!part.moved || part.tries >= 2 || v.point)) app.querySelector(v.guide)?.classList.add('guide');
  if (key) app.querySelector(key)?.focus({ preventScroll: true });
  part.after?.(app);
  if (won) celebrate(app.querySelector('.stage'), 26);
  const news = NEWS.map((q, i) => !before[i] && app.querySelector(q)).find(Boolean);
  if (news) { const r = news.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight - 130) news.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
}

/* ---------- drag and drop (mouse, pen and finger); a tap does the same ---------- */
let drag = null;
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest?.('[data-drag]');
  if (el && part && !part.done && e.isPrimary && e.button === 0) drag = { el, id: el.dataset.drag, x: e.clientX, y: e.clientY, ghost: null };
});
document.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.ghost) {
    if (Math.hypot(dx, dy) < 8) return;
    const r = drag.el.getBoundingClientRect();
    drag.ghost = drag.el.cloneNode(true);
    Object.assign(drag.ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    drag.ghost.classList.add('ghost');
    document.body.append(drag.ghost);
    drag.el.classList.add('lifted');
    app.classList.add('dragging');
  }
  drag.ghost.style.transform = `translate(${dx}px, ${dy}px) rotate(3deg)`;
  const zone = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]');
  app.querySelectorAll('.over').forEach((z) => z !== zone && z.classList.remove('over'));
  zone?.classList.add('over');
});
const endDrag = (e) => {
  if (!drag) return;
  const { ghost, id, el } = drag;
  drag = null;
  if (!ghost) return;
  const zone = e.type === 'pointerup' && document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]');
  ghost.remove();
  el.classList.remove('lifted');
  app.classList.remove('dragging');
  // The browser still fires a click on the card that was let go: swallow that one.
  const swallow = (c) => { c.stopPropagation(); c.preventDefault(); };
  document.addEventListener('click', swallow, { capture: true, once: true });
  setTimeout(() => document.removeEventListener('click', swallow, true), 0);
  app.querySelectorAll('.over').forEach((z) => z.classList.remove('over'));
  if (zone && part) play('drop', id, zone.dataset.drop);
};
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);

/* ---------- the diary and the badge ---------- */
function showBadge() {
  part = null;
  show('badge', `<section class="badge-page">
    <div class="badge"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#seed"/></svg><small>Crachá</small><h1>Guardião da Floresta</h1>
      <div class="badge-photo">${photo('cub', { pose: 'sit', bg: 'clearing', weather: 'sun', zoom: 1.15 })}</div>
      <label for="nick">Mestre-Guia</label><input id="nick" maxlength="16" placeholder="Seu apelido" autocomplete="off" aria-describedby="nickNote"><span id="nickNote">Só aparece aqui. Não fica guardado.</span>
      <p>${plural(seeds.size, 'Semente', 'Sementes')} de Confiança</p></div>
    <div class="diary-copy">
      <h2>Diário final da Lume</h2>
      <ol>${DIARY.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
      <div class="diary-lume">${lumeBody('orgulhosa')}<div><h3>Tudo que você ensinou</h3>${skillRow(SKILLS, found)}</div></div>
      <div class="actions"><button type="button" class="btn btn-sun btn-big" data-a="end">${IN_PORTAL ? 'Concluir' : 'Ver as fases'}</button>${FRAMED ? '' : '<button type="button" class="btn btn-light btn-big" data-a="print">Imprimir o crachá</button>'}</div>
    </div>
  </section>`, (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'print') window.print();
    else if (a === 'end') { if (IN_PORTAL) tell({ type: 'completed', course: COURSE, lesson: LESSONS[current].id }); else showHome(); }
  });
}

/* ---------- start ---------- */
if (IN_PORTAL) {
  document.body.classList.add('in-portal');
  window.addEventListener('message', (e) => {
    const m = e.data;
    if (e.source !== window.parent || portal.origin || !m || m.type !== 'start' || !Array.isArray(m.discoveries)) return;
    portal.origin = e.origin;
    // Each phase opens on its own here: the seeds of the others come from the discoveries the student already has.
    m.discoveries.forEach((d) => {
      if (!DISCOVERIES[d]) return;
      found.add(d);
      LESSONS.forEach((l) => { if (l.discovery === d && l.id !== requested) for (let n = 1; n <= SEEDS_PER_PHASE; n++) seeds.add(`${l.id}-${n}`); });
    });
    portal.queue.splice(0).forEach(tell);
  });
  // The portal may still be loading: repeat 'ready' until 'start' arrives (at most 30 s).
  const ready = { type: 'ready', course: COURSE, version: VERSION, lesson: requested };
  let tries = 0;
  (function call() {
    if (portal.origin || tries++ >= 60) return;
    window.parent.postMessage(ready, '*');
    setTimeout(call, 500);
  })();
  openPhase(LESSONS.findIndex((l) => l.id === requested));
} else {
  showHome();
}
