'use strict';
/* Guardiões da Floresta: the first CuriosIA mission.
 * The park trail opens tomorrow and Jaci, the park ranger, needs to know where Estrela (a jaguar)
 * walks with her cub. The cameras took 10 thousand photos in one night. The student teaches Lume,
 * a robot, to find jaguars, checks her answers, finds the black cub she missed, fixes her examples
 * and, in the end, makes the decision that Lume can't: which stretch of the trail to close.
 *
 * Talks to the portal through postMessage (LessonMessage / HostMessage in packages/contracts,
 * protocol in courses/README.md). Opened directly, outside the portal, it keeps its own map,
 * notebook and progress in localStorage. */

const COURSE = 'forest-guardians';
const VERSION = '2.0.0';

const LESSONS = [
  { id: 'the-call', title: 'O chamado', discoveries: ['learns-from-examples'] },
  { id: 'first-search', title: 'A primeira busca', discoveries: ['ai-makes-mistakes'] },
  { id: 'black-jaguar', title: 'A onça-preta', discoveries: ['missing-examples'] },
  { id: 'teach-again', title: 'Ensinar de novo', discoveries: ['varied-examples'] },
  { id: 'the-decision', title: 'A decisão', discoveries: ['people-decide'] },
];

const DISCOVERIES = {
  'learns-from-examples': ['A IA aprende com exemplos', 'Ninguém escreveu regras para a Lume. Ela aprendeu com as fotos que você separou.'],
  'ai-makes-mistakes': ['A IA erra, e alguém precisa conferir', 'A Lume confundiu uma jaguatirica com uma onça. Você conferiu e achou o erro.'],
  'missing-examples': ['Se falta exemplo, a IA não reconhece', 'Todas as onças dos exemplos eram amarelas. Por isso a Lume não reconheceu o filhote de onça-preta.'],
  'varied-examples': ['Bons exemplos são variados', 'Com onças de várias cores e bichos escuros que não são onça, a Lume aprendeu a diferença.'],
  'people-decide': ['A IA ajuda, as pessoas decidem', 'A Lume olhou 10 mil fotos. Mas quem juntou as pistas e decidiu foi você.'],
};

const PHOTO = {
  jaguar: 'photo-jaguar', blackJaguar: 'photo-black-jaguar', anteater: 'photo-anteater', capybara: 'photo-capybara',
  ocelot: 'photo-ocelot', blackDog: 'photo-black-dog', tapir: 'photo-tapir', shadow: 'photo-shadow',
  nightPair: 'photo-night-pair', nightPairLit: 'photo-night-pair-lit', cubBlurry: 'photo-cub-blurry',
};
const NAME = {
  jaguar: 'onça-pintada', blackJaguar: 'onça-preta', anteater: 'tamanduá-bandeira', capybara: 'capivara',
  ocelot: 'jaguatirica', blackDog: 'cachorro preto', tapir: 'anta', shadow: 'sombra de uma árvore',
  nightPair: 'a onça Estrela e um vulto escuro', nightPairLit: 'a onça Estrela e o filhote de onça-preta', cubBlurry: 'um bicho escuro, tremido',
};

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ---------- portal bridge ---------- */
const requested = new URLSearchParams(location.hash.slice(1)).get('lesson');
const IN_PORTAL = window.parent !== window && LESSONS.some((l) => l.id === requested);
const portal = { origin: null, queue: [] };
function tell(msg) {
  if (!IN_PORTAL) return;
  if (!portal.origin) { portal.queue.push(msg); return; }
  window.parent.postMessage(msg, portal.origin);
}

/* ---------- progress ---------- */
const STORE = 'curiosia-forest-guardians';
const found = new Set();
const completed = new Set();
let cubName = null;
if (!IN_PORTAL) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || '{}');
    (saved.found || []).forEach((d) => found.add(d));
    (saved.completed || []).forEach((l) => completed.add(l));
    cubName = typeof saved.cubName === 'string' ? saved.cubName : null;
  } catch (e) { /* private mode: progress lives only in this tab */ }
}
function persist() {
  if (IN_PORTAL) return;
  try { localStorage.setItem(STORE, JSON.stringify({ found: [...found], completed: [...completed], cubName })); } catch (e) { /* ignore */ }
}
const unlocked = (i) => i === 0 || completed.has(LESSONS[i - 1].id);

/* ---------- pieces of markup ---------- */
const img = (name) => `assets/${name}.webp`;
function cam(kind, o = {}) {
  const cls = ['cam', o.mirror && 'mirror'].filter(Boolean).join(' ');
  const style = o.w ? ` style="--w:${o.w}px"` : '';
  return `<figure class="${cls}"${style} role="img" aria-label="Foto da câmera escondida: ${esc(o.label || NAME[kind])}"><img src="${img(PHOTO[kind])}" alt=""><figcaption><span>${esc(o.cam || 'CAM 03')}</span><span>REC</span></figcaption></figure>`;
}
const lumeImg = (pose) => img(`lume-${pose}`);

/* ---------- discoveries ---------- */
const discoveryQueue = [];
let showing = null;
let afterDiscoveries = null;
function discover(id) {
  if (found.has(id) || discoveryQueue.includes(id) || showing === id) return;
  discoveryQueue.push(id);
  if (!showing) nextDiscovery();
}
function nextDiscovery() {
  showing = discoveryQueue.shift() || null;
  if (!showing) {
    $('discoveryOverlay').hidden = true;
    if (afterDiscoveries) { const go = afterDiscoveries; afterDiscoveries = null; go(); }
    return;
  }
  const [title, text] = DISCOVERIES[showing];
  $('discoveryTitle').textContent = title;
  $('discoveryText').textContent = text;
  $('discoveryOverlay').hidden = false;
  $('discoveryKeep').focus();
}
$('discoveryKeep').onclick = () => {
  const id = showing;
  found.add(id);
  const lesson = LESSONS.find((l) => l.discoveries.includes(id));
  tell({ type: 'discovery', course: COURSE, lesson: lesson.id, discovery: id });
  persist();
  updateBar(true);
  nextDiscovery();
};
/** Runs `then` once every discovery card on screen has been kept. */
function whenDiscoveriesKept(then) {
  if (!showing && !discoveryQueue.length) then();
  else afterDiscoveries = then;
}

function renderNotebook() {
  $('notebookPages').innerHTML = LESSONS.flatMap((l, i) => l.discoveries.map((d) => found.has(d)
    ? `<div class="page"><small>FASE ${i + 1}</small><b>${esc(DISCOVERIES[d][0])}</b><span>${esc(DISCOVERIES[d][1])}</span></div>`
    : `<div class="page locked"><small>FASE ${i + 1}</small><b>Ainda escondida</b><span>Está na fase “${esc(l.title)}”.</span></div>`)).join('');
}
$('notebookBtn').onclick = () => { renderNotebook(); $('notebookOverlay').hidden = false; $('notebookClose').focus(); };
$('notebookClose').onclick = () => { $('notebookOverlay').hidden = true; };

/* ---------- course bar (outside the portal) ---------- */
let current = 0;
function updateBar(bump) {
  $('notebookCount').textContent = found.size;
  if (bump) { const b = $('notebookBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  $('phaseDots').innerHTML = LESSONS.map((l, i) => {
    const done = completed.has(l.id), now = i === current && screen !== 'home';
    const state = done ? 'feita' : now ? 'atual' : unlocked(i) ? 'aberta' : 'bloqueada';
    return `<li><button type="button" data-phase="${i}" class="${done ? 'done' : now ? 'now' : ''}" ${unlocked(i) ? '' : 'disabled'} aria-label="Fase ${i + 1}: ${esc(l.title)}, ${state}">${done ? '✓' : i + 1}</button></li>`;
  }).join('');
}
$('phaseDots').onclick = (e) => { const b = e.target.closest('button[data-phase]'); if (b && !b.disabled) openPhase(+b.dataset.phase); };
$('homeLink').onclick = (e) => { e.preventDefault(); showHome(); };

/* ---------- screens ---------- */
let screen = 'home';
let phase = null;
const app = $('app');

function showHome() {
  screen = 'home';
  updateBar();
  const next = LESSONS.findIndex((l) => !completed.has(l.id));
  app.innerHTML = `<section class="mission">
    <div class="mission-copy">
      <span class="tag">MISSÃO 1 · 8 A 12 ANOS</span>
      <h1>Guardiões da Floresta</h1>
      <p>A trilha do parque abre amanhã. A onça Estrela anda por aí com o filhote, e as câmeras tiraram 10 mil fotos numa noite só. Ensine a Lume a achar as onças e decida onde fechar a trilha.</p>
      <div class="mission-jaci"><img src="${img('jaci-avatar')}" alt=""><span>Oi, eu sou a Jaci, guarda-parque. Preciso da sua ajuda até amanhã!</span></div>
      <div>${next === -1
        ? '<span class="tag">MISSÃO CUMPRIDA!</span>'
        : `<button type="button" class="btn btn-sun btn-big" data-phase="${next}">${completed.size ? `Continuar: fase ${next + 1}` : 'Entrar na floresta'}</button>`}</div>
    </div>
    <div class="mission-map">
      <img src="${img('trail-map')}" alt="Mapa da trilha das câmeras com as 5 fases da missão">
    </div>
  </section>`;
  app.querySelector('[data-phase]')?.addEventListener('click', (e) => openPhase(+e.currentTarget.dataset.phase));
}

function openPhase(i) {
  current = i;
  phase = PHASES[i]();
  showStory();
}

function showStory() {
  screen = 'story';
  updateBar();
  let line = 0;
  const lines = phase.story;
  const draw = () => {
    const [who, text] = lines[line];
    const jaci = who === 'jaci';
    app.innerHTML = `<section class="story">
      <div class="story-inner">
        <div class="story-who">${jaci ? `<img class="jaci" src="${img('jaci-avatar')}" alt="Jaci, a guarda-parque">` : `<img class="lume" src="${lumeImg(lines[line][2] || 'principal')}" alt="Lume, a robô">`}</div>
        <div class="story-copy">
          <span class="tag">FASE ${current + 1} DE ${LESSONS.length} · ${esc(LESSONS[current].title.toUpperCase())}</span>
          <span class="story-name">${jaci ? 'Jaci, guarda-parque' : 'Lume'}</span>
          <p class="story-line">${esc(text)}</p>
          <div class="story-dots" aria-label="Fala ${line + 1} de ${lines.length}">${lines.map((_, k) => `<span class="${k <= line ? 'on' : ''}"></span>`).join('')}</div>
          <div class="story-actions">
            ${line < lines.length - 1
              ? '<button type="button" class="btn btn-sun btn-big" data-a="next">Próximo</button><button type="button" class="btn btn-light" data-a="skip">Pular</button>'
              : '<button type="button" class="btn btn-sun btn-big" data-a="go">Começar a fase</button>'}
          </div>
        </div>
      </div>
    </section>`;
    app.querySelector('[data-a=next], [data-a=go]').focus();
  };
  app.onclick = (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'next') { line++; draw(); }
    else if (a === 'skip' || a === 'go') showPhase();
  };
  draw();
}

function showPhase() {
  screen = 'phase';
  updateBar();
  app.onclick = (e) => {
    const el = e.target.closest('[data-a]');
    if (!el) return;
    const a = el.dataset.a;
    if (a === 'hint') { phase.hint = true; render(); return; }
    if (el.getAttribute('aria-disabled') === 'true') return;
    phase.act(a, el.dataset.v);
    render();
  };
  // phases that follow the pointer (the flashlight) get onPoint(x, y) in percent of the element
  app.onpointermove = (e) => {
    const el = e.target.closest('[data-point]');
    if (!el || !phase.onPoint) return;
    const r = el.getBoundingClientRect();
    if (phase.onPoint(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100, el)) render();
  };
  app.onkeydown = (e) => {
    const el = e.target.closest('[data-point]');
    const step = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key];
    if (!el || !step || !phase.onKey) return;
    e.preventDefault();
    if (phase.onKey(step, el)) render();
  };
  render();
}

function render() {
  const v = phase.view();
  const chat = v.chat.concat(phase.hint && phase.hintText && !phase.won ? [{ who: 'jaci', text: phase.hintText }] : []).slice(-3);
  app.innerHTML = `<section class="phase">
    <aside class="panel">
      <div class="panel-lume"><img src="${lumeImg(v.lume)}" alt="Lume"></div>
      <div class="phase-tag">FASE ${current + 1}: ${esc(LESSONS[current].title)}</div>
      <div class="chat">${chat.map((m) => `<div class="msg ${m.who === 'jaci' ? 'jaci' : ''} ${m.tone || ''}">${m.who === 'jaci' ? `<img src="${img('jaci-avatar')}" alt="Jaci">` : ''}<span>${esc(m.text)}</span></div>`).join('')}</div>
      ${phase.hintText ? '<div class="panel-actions"><button type="button" class="btn hint" data-a="hint">Dica</button></div>' : ''}
    </aside>
    <div class="work">
      <div class="stage">${v.stage}</div>
      <div class="bottom">
        <p class="status ${v.tone || ''}">${esc(v.msg)}</p>
        ${v.button ? `<button type="button" class="btn ${v.button.sun ? 'btn-sun' : ''} btn-big" data-a="${v.button.a}" aria-disabled="${v.button.off ? 'true' : 'false'}">${esc(v.button.label)}</button>` : ''}
      </div>
    </div>
  </section>`;
  if (phase.refocus) { app.querySelector(phase.refocus)?.focus(); phase.refocus = null; }
  if (phase.won && !phase.finished) finishPhase();
}

/** The phase is won: once its discovery cards are kept, report it (portal) or celebrate (standalone). */
function finishPhase() {
  phase.finished = true;
  const lesson = LESSONS[current];
  const firstTime = !completed.has(lesson.id);
  whenDiscoveriesKept(() => {
    completed.add(lesson.id);
    persist();
    updateBar();
    if (IN_PORTAL) {
      // the portal shows "Fase vencida!" and the next phase; reviewing a phase reports nothing new
      if (firstTime) setTimeout(() => tell({ type: 'completed', course: COURSE, lesson: lesson.id }), 900);
    } else setTimeout(showWon, 900);
  });
}

function showWon() {
  screen = 'won';
  updateBar();
  const lesson = LESSONS[current];
  const last = current === LESSONS.length - 1;
  app.innerHTML = `<section class="won">
    <div class="won-copy">
      <span class="tag">FASE ${current + 1} DE ${LESSONS.length}</span>
      <h1>${last ? 'Missão<br><span>cumprida!</span>' : 'Fase<br><span>vencida!</span>'}</h1>
      ${last ? `<p class="won-end">A trilha do rio ficou fechada e a família passou em segurança.${cubName ? ` O filhote agora se chama <b>${esc(cubName)}</b>.` : ''}</p>
      <p class="won-quote">“A Lume olhou 10 mil fotos. Mas quem entendeu o que faltava foi você.” <small>Jaci, guarda-parque</small></p>` : ''}
      <ul aria-label="Descobertas desta fase">${lesson.discoveries.map((d) => `<li><small>DESCOBERTA · GUARDADA NO CADERNO</small>${esc(DISCOVERIES[d][0])}</li>`).join('')}</ul>
      <div class="actions">
        ${last ? '<button type="button" class="btn btn-sun btn-big" data-a="home">Ver a missão</button>' : '<button type="button" class="btn btn-sun btn-big" data-a="next">Próxima fase</button>'}
        <button type="button" class="btn btn-light btn-big" data-a="again">Jogar de novo</button>
      </div>
    </div>
    <div class="won-art">${last ? `<svg class="badge" viewBox="0 0 200 200" role="img" aria-label="Selo Guardião da Floresta"><circle cx="100" cy="100" r="92" fill="#FFC93D"/><circle cx="100" cy="100" r="76" fill="#1E5A3A"/><path d="M100 40 L118 78 L160 82 L128 110 L137 152 L100 130 L63 152 L72 110 L40 82 L82 78Z" fill="#FFC93D"/><text x="100" y="186" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="15" fill="#1E5A3A">GUARDIÃO</text></svg>` : ''}<img src="${lumeImg('amiga')}" alt=""></div>
  </section>`;
  app.onclick = (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'next') openPhase(current + 1);
    else if (a === 'again') openPhase(current);
    else if (a === 'home') showHome();
  };
}

/* ======================================================================
   Phases. Each one returns { story, hintText, won, act(action, value), view() }.
   view() gives the Lume pose, the chat, the stage markup, the status line and the main button.
   ====================================================================== */
const J = (text, tone) => ({ who: 'jaci', text, tone });
const L = (text, tone) => ({ who: 'lume', text, tone });
const stageHead = (title, sub, counter) => `<div class="stage-head"><div><h2>${esc(title)}</h2><p>${esc(sub)}</p></div>${counter ? `<span class="counter">${esc(counter)}</span>` : ''}</div>`;
const discoveryBox = (id) => `<div class="explain ok"><small>DESCOBERTA</small><strong>${esc(DISCOVERIES[id][0])}</strong></div>`;

/* The examples the student gives Lume in phase 1. Phase 3 shows them again. */
const EXAMPLES = [
  { id: 'a', kind: 'jaguar', cam: 'CAM 03 · 22:14', jaguar: true },
  { id: 'b', kind: 'anteater', cam: 'CAM 05 · 21:02', jaguar: false },
  { id: 'c', kind: 'jaguar', cam: 'CAM 01 · 19:47', jaguar: true, mirror: true },
  { id: 'd', kind: 'capybara', cam: 'CAM 04 · 20:31', jaguar: false },
  { id: 'e', kind: 'capybara', cam: 'CAM 02 · 23:05', jaguar: false, mirror: true },
  { id: 'f', kind: 'jaguar', cam: 'CAM 08 · 00:12', jaguar: true },
  { id: 'g', kind: 'anteater', cam: 'CAM 07 · 01:40', jaguar: false, mirror: true },
  { id: 'h', kind: 'jaguar', cam: 'CAM 06 · 02:26', jaguar: true, mirror: true },
];

/* Phase 1, O chamado: sort the photos into "é onça" and "não é onça". */
function theCall() {
  const s = { labels: {}, tried: false };
  const right = (t) => s.labels[t.id] === (t.jaguar ? 'yes' : 'no');
  const p = {
    story: [
      ['jaci', 'A trilha do parque abre amanhã. Vai ter gente andando por toda a mata.'],
      ['jaci', 'A onça Estrela anda por aí com o filhote. Preciso saber por onde eles passam.'],
      ['jaci', 'As câmeras escondidas tiraram 10 mil fotos. E eu só tenho uma noite!'],
      ['lume', 'Eu olho todas! Mas... eu nunca vi uma onça. Você me ensina?', 'pesquisando'],
    ],
    hintText: 'Dica: a onça tem manchas em forma de florzinha e um rabo comprido.',
    won: false,
    act(a, v) {
      if (a === 'yes' || a === 'no') { s.labels[v] = a; return; }
      if (a === 'teach') {
        if (EXAMPLES.every(right)) { discover('learns-from-examples'); p.won = true; } else s.tried = true;
      }
    },
    view() {
      const marked = EXAMPLES.filter((t) => s.labels[t.id]).length;
      const all = marked === EXAMPLES.length;
      const cards = EXAMPLES.map((t) => {
        const lab = s.labels[t.id];
        const check = s.tried && !p.won && lab && !right(t);
        return `<div class="pcard ${check ? 'check' : lab ? 'labeled' : ''}">${cam(t.kind, t)}
          <div class="choice"><button type="button" class="yes" data-a="yes" data-v="${t.id}" aria-pressed="${lab === 'yes'}">É onça</button><button type="button" class="no" data-a="no" data-v="${t.id}" aria-pressed="${lab === 'no'}">Não é onça</button></div></div>`;
      }).join('');
      let chat = [J('As câmeras não param de mandar fotos. Separe para a Lume: onde tem onça?'), L('Eu nunca vi uma onça. Você me ensina?')];
      if (s.tried && !p.won) chat.push(J('Confere as fotos com borda laranja: tem foto na pilha errada.'));
      if (p.won) chat = [L('Então é assim uma onça! Agora eu consigo procurar.'), J('Ótimo. Vamos atrás da Estrela e do filhote!')];
      return {
        lume: p.won ? 'entendi' : marked ? 'analisando' : 'pesquisando',
        chat,
        stage: `${stageHead('Separe as fotos para a Lume', 'Marque cada foto. A Lume aprende com os seus exemplos.', `${marked} / ${EXAMPLES.length} marcadas`)}
          <div class="grid" style="--min:200px">${cards}</div>${p.won ? discoveryBox('learns-from-examples') : ''}`,
        msg: p.won ? 'Fase vencida! A Lume aprendeu com os seus exemplos.' : s.tried ? 'Tem foto na pilha errada. Confira as bordas laranja.' : all ? 'Tudo separado! Mostre os exemplos para a Lume.' : `Fotos separadas: ${marked} de ${EXAMPLES.length}.`,
        tone: p.won ? 'ok' : s.tried ? 'warn' : '',
        button: p.won ? null : { a: 'teach', label: all ? 'Ensinar a Lume' : `Marque as ${EXAMPLES.length} fotos`, off: !all, sun: all },
      };
    },
  };
  return p;
}

/* Phase 2, A primeira busca: check Lume's answers. She mistakes an ocelot for a jaguar. */
function firstSearch() {
  const ANSWERS = [
    { id: 'a', kind: 'jaguar', cam: 'CAM 03 · 22:14', says: 'É onça', right: true, estrela: true },
    { id: 'b', kind: 'capybara', cam: 'CAM 04 · 22:50', says: 'Não é onça', right: true },
    { id: 'c', kind: 'ocelot', cam: 'CAM 06 · 23:31', says: 'É onça', right: false },
    { id: 'd', kind: 'anteater', cam: 'CAM 05 · 00:18', says: 'Não é onça', right: true, mirror: true },
    { id: 'e', kind: 'jaguar', cam: 'CAM 08 · 01:02', says: 'É onça', right: true, estrela: true, mirror: true },
    { id: 'f', kind: 'capybara', cam: 'CAM 02 · 01:44', says: 'Não é onça', right: true, mirror: true },
  ];
  const s = { verdict: {}, tried: false };
  const ok = (x) => s.verdict[x.id] === (x.right ? 'ok' : 'bad');
  const p = {
    story: [
      ['lume', 'Olhei as fotos da noite e achei a Estrela!', 'entendi'],
      ['jaci', 'Que alegria! E o filhote? Não tem sinal dele...'],
      ['jaci', 'Antes de confiar, vamos conferir as respostas da Lume, uma por uma.'],
    ],
    hintText: 'Dica: tem um gato pintado bem menor que a onça, com listras no pescoço.',
    won: false,
    act(a, v) {
      if (a === 'ok' || a === 'bad') { s.verdict[v] = a; return; }
      if (a === 'check') {
        if (ANSWERS.every(ok)) { discover('ai-makes-mistakes'); p.won = true; } else s.tried = true;
      }
    },
    view() {
      const done = ANSWERS.filter((x) => s.verdict[x.id]).length;
      const all = done === ANSWERS.length;
      const cards = ANSWERS.map((x) => {
        const v = s.verdict[x.id];
        const check = s.tried && !p.won && v && !ok(x);
        const caught = p.won && !x.right;
        return `<div class="pcard ${check ? 'check' : caught ? 'wrong' : v ? 'labeled' : ''}">
          ${x.estrela ? '<span class="tag-estrela">Estrela</span>' : ''}${cam(x.kind, x)}
          <div class="verdict"><span class="says">${caught ? 'Jaguatirica' : esc(x.says)}</span>
            <button type="button" data-a="ok" data-v="${x.id}" aria-pressed="${v === 'ok'}" aria-label="A Lume acertou">Certo</button>
            <button type="button" data-a="bad" data-v="${x.id}" aria-pressed="${v === 'bad'}" aria-label="A Lume errou">Errado</button></div></div>`;
      }).join('');
      let chat = [L('Achei a Estrela! Ela passou nas câmeras 3 e 8!'), J('Que alegria! Mas... e o filhote? Confere se a Lume acertou tudo.')];
      if (s.tried && !p.won) chat.push(J('Olha de novo as bordas laranja. Será que a Lume acertou mesmo?'));
      if (p.won) chat = [L('Ops! Aquela era uma jaguatirica. Ainda bem que você conferiu.', 'warn'), J('A Estrela apareceu. Mas nem sinal do filhote...')];
      return {
        lume: p.won ? 'pesquisando' : 'entendi',
        chat,
        stage: `${stageHead('Confira as respostas da Lume', 'Embaixo de cada foto está o que a Lume disse. Ela acertou?', `${done} / ${ANSWERS.length} conferidas`)}
          <div class="grid" style="--min:220px">${cards}</div>${p.won ? discoveryBox('ai-makes-mistakes') : ''}`,
        msg: p.won ? 'Fase vencida! Você achou o erro da Lume.' : s.tried ? 'Alguma conferência não bate. Olhe as bordas laranja.' : all ? 'Tudo conferido! Mostre para a Jaci.' : `Respostas conferidas: ${done} de ${ANSWERS.length}.`,
        tone: p.won ? 'ok' : s.tried ? 'warn' : '',
        button: p.won ? null : { a: 'check', label: all ? 'Mostrar para a Jaci' : 'Confira as 6 respostas', off: !all, sun: all },
      };
    },
  };
  return p;
}

/* Phase 3, A onça-preta: the dark shape in the "não é onça" pile is Estrela's black cub. */
function blackJaguar() {
  const s = { step: 'piles', x: 70, y: 30, seen: false, pick: null };
  const OPTIONS = [['dark', 'Onças de pelo escuro'], ['night', 'Fotos tiradas de noite'], ['capy', 'Mais fotos de capivara']];
  const onCub = () => s.x > 3 && s.x < 42 && s.y > 58 && s.y < 94;
  const light = (x, y) => {
    s.x = Math.max(0, Math.min(100, x)); s.y = Math.max(0, Math.min(100, y));
    if (s.seen || !onCub()) return false;
    s.seen = true;
    return true;
  };
  const p = {
    story: [
      ['lume', 'Pronto! Separei as 10 mil fotos em duas pilhas: é onça e não é onça.', 'entendi'],
      ['jaci', 'Espera. Nesta foto da pilha “não é onça” tem um vulto escuro ao lado da Estrela...'],
      ['jaci', 'Pegue a lanterna. Vamos olhar de perto.'],
    ],
    hintText: 'Dica: o vulto está no canto de baixo, à esquerda.',
    won: false,
    act(a, v) {
      if (a === 'lantern') { s.step = 'lantern'; return; }
      if (a === 'review') { s.step = 'review'; p.hintText = 'Dica: de que cor eram todas as onças dos exemplos?'; return; }
      if (a === 'pick') { s.pick = v; if (v === 'dark') { discover('missing-examples'); p.won = true; } }
    },
    onPoint: (x, y) => s.step === 'lantern' && (light(x, y) || (updateLight(), false)),
    onKey: ([dx, dy]) => s.step === 'lantern' && (light(s.x + dx, s.y + dy) ? ((p.refocus = '[data-point]'), true) : (updateLight(), false)),
    view() {
      if (s.step === 'piles') {
        const pile = [{ kind: 'capybara', cam: 'CAM 04' }, { kind: 'anteater', cam: 'CAM 05', mirror: true }, { kind: 'nightPair', cam: 'CAM 07 · 02:51', odd: true }, { kind: 'capybara', cam: 'CAM 02', mirror: true }];
        return {
          lume: 'entendi',
          chat: [L('Pronto! Separei as 10 mil fotos em duas pilhas.'), J('Espera... nesta foto da pilha “não é onça” tem um vulto escuro ao lado da Estrela.')],
          stage: `${stageHead('As pilhas da Lume', 'Olhe a foto com borda laranja.')}
            <div class="piles"><div class="pile"><h3>Pilha “é onça” · 412 fotos</h3><div class="pile-row">${cam('jaguar', { cam: 'CAM 03' })}${cam('jaguar', { cam: 'CAM 08', mirror: true })}</div></div>
            <div class="pile"><h3>Pilha “não é onça” · 9.588 fotos</h3><div class="pile-row">${pile.map((x) => `<div class="${x.odd ? 'odd' : ''}">${cam(x.kind, x)}</div>`).join('')}</div></div></div>`,
          msg: 'Uma foto da pilha “não é onça” chamou a atenção da Jaci.',
          button: { a: 'lantern', label: 'Olhar com a lanterna', sun: true },
        };
      }
      if (s.step === 'lantern') {
        return {
          lume: s.seen ? 'pesquisando' : 'analisando',
          chat: s.seen ? [J('Olha as pintas no pelo preto! É um filhote de onça-preta!'), L('Uma onça... preta? Eu coloquei ela na pilha errada!', 'warn')] : [J('Passe a lanterna devagar pela foto. Principalmente perto do chão.')],
          stage: `${stageHead('Passe a lanterna na foto', 'Mexa o mouse sobre a foto para iluminar. No teclado, use as setas.')}
            <div class="lantern-area">
              <div class="flash" data-point tabindex="0" role="img" aria-label="Foto noturna da câmera 7: a Estrela e um vulto escuro. Passe a lanterna para ver melhor.${s.seen ? ' O vulto é um filhote de onça-preta.' : ''}" style="--lx:${s.x}%;--ly:${s.y}%">
                <img src="${img(PHOTO.nightPair)}" alt=""><img class="lit" src="${img(PHOTO.nightPairLit)}" alt="">
              </div>
              <div class="lantern-side"><strong>${s.seen ? 'É um filhote de onça-preta!' : 'O que é esse vulto?'}</strong><span>${s.seen ? 'A onça-preta também tem pintas. Elas só aparecem com luz, no pelo escuro.' : 'De noite, a câmera vê pouco. Use a lanterna para olhar de perto.'}</span></div>
            </div>`,
          msg: s.seen ? 'As pintas apareceram: é o filhote da Estrela!' : 'Ilumine o vulto escuro perto do chão.',
          tone: s.seen ? 'ok' : '',
          button: { a: 'review', label: s.seen ? 'Rever os exemplos da fase 1' : 'Ache o vulto com a lanterna', off: !s.seen, sun: s.seen },
        };
      }
      const wrongPick = s.pick && s.pick !== 'dark';
      return {
        lume: p.won ? 'pesquisando' : 'analisando',
        chat: p.won ? [L('Todas as onças que você me mostrou eram amarelas...', 'warn'), J('Por isso ela não reconheceu o filhote. Faltava exemplo!')] : [L('Por que eu não reconheci o filhote?'), J('Olhe os exemplos que você deu. O que faltou?')],
        stage: `${stageHead('Por que a Lume errou?', 'Compare o filhote com os exemplos que ela estudou.')}
          <div class="studied"><h3>As onças que a Lume estudou na fase 1</h3><div class="studied-row">${EXAMPLES.filter((t) => t.jaguar).map((t) => `<div class="mini is-jaguar">${cam(t.kind, t)}<span>onça</span></div>`).join('')}</div></div>
          <div class="test-area"><div class="test-photo"><span class="label">O filhote</span><div class="frame ${p.won ? 'right' : 'wrong'}">${cam('nightPairLit', { cam: 'CAM 07 · 02:51' })}</div></div>
          <div class="test-side"><p class="question">O que faltou nos exemplos?</p>
            <div class="options-list">${OPTIONS.map(([id, t]) => `<button type="button" class="option-line ${s.pick === id ? (id === 'dark' ? 'right' : 'tried') : ''}" data-a="pick" data-v="${id}" aria-pressed="${s.pick === id}">${t}</button>`).join('')}</div>
            ${wrongPick ? `<p class="note-warn">${s.pick === 'night' ? 'A Lume viu muitas fotos de noite. O problema não foi a hora.' : 'Capivara ela já conhecia. O que nunca apareceu nos exemplos?'}</p>` : ''}
            ${p.won ? discoveryBox('missing-examples') : ''}</div></div>`,
        msg: p.won ? 'Fase vencida! Você descobriu o que faltava.' : 'Escolha o que faltou nos exemplos.',
        tone: p.won ? 'ok' : wrongPick ? 'warn' : '',
        button: p.won ? null : { a: 'none', label: 'Escolha uma resposta', off: true },
      };
    },
  };
  /** Moves the light without redrawing the screen. */
  function updateLight() {
    const el = app.querySelector('[data-point]');
    if (el) { el.style.setProperty('--lx', `${s.x}%`); el.style.setProperty('--ly', `${s.y}%`); }
  }
  return p;
}

/* Phase 4, Ensinar de novo: Lume now calls everything dark a jaguar. Build a balanced album. */
function teachAgain() {
  const POOL = [
    { id: 'a', kind: 'jaguar', cam: 'CAM 03', g: 'spotted', label: 'onça' },
    { id: 'b', kind: 'blackJaguar', cam: 'CAM 07', g: 'black', label: 'onça-preta' },
    { id: 'c', kind: 'blackDog', cam: 'CAM 02', g: 'dark', label: 'cachorro' },
    { id: 'd', kind: 'jaguar', cam: 'CAM 08', g: 'spotted', label: 'onça', mirror: true },
    { id: 'e', kind: 'tapir', cam: 'CAM 09', g: 'dark', label: 'anta' },
    { id: 'f', kind: 'capybara', cam: 'CAM 04', g: 'other', label: 'capivara' },
    { id: 'g', kind: 'blackJaguar', cam: 'CAM 06', g: 'black', label: 'onça-preta', mirror: true },
    { id: 'h', kind: 'shadow', cam: 'CAM 05', g: 'dark', label: 'sombra' },
    { id: 'i', kind: 'ocelot', cam: 'CAM 01', g: 'other', label: 'jaguatirica' },
    { id: 'j', kind: 'anteater', cam: 'CAM 10', g: 'other', label: 'tamanduá' },
  ];
  const GOALS = [['spotted', 'Onças-pintadas', 2, 'sun'], ['black', 'Onças-pretas', 2, 'ink'], ['dark', 'Escuros que não são onça', 3, 'leaf']];
  const TESTS = [{ kind: 'blackDog', cam: 'CAM 02 · 03:40' }, { kind: 'tapir', cam: 'CAM 09 · 04:05' }, { kind: 'shadow', cam: 'CAM 05 · 04:22' }];
  const s = { step: 'overdo', on: {} };
  const count = (g) => POOL.filter((x) => x.g === g && s.on[x.id]).length;
  const ready = () => GOALS.every(([g, , need]) => count(g) >= need);
  const p = {
    story: [
      ['jaci', 'Colocamos fotos de onça-preta nos exemplos. A Lume já reconhece o filhote.'],
      ['lume', 'Aprendi! Agora eu vejo onça em todo canto!', 'entendi'],
      ['jaci', 'Hum... em todo canto? Vamos ver o que ela anda achando.'],
    ],
    hintText: 'Dica: ponha bichos escuros que NÃO são onça, para ela aprender a diferença.',
    won: false,
    act(a, v) {
      if (a === 'album') { s.step = 'album'; return; }
      if (a === 'toggle') { s.on[v] = !s.on[v]; return; }
      if (a === 'retest' && ready()) { s.step = 'retest'; discover('varied-examples'); p.won = true; }
    },
    view() {
      if (s.step !== 'album') {
        const done = s.step === 'retest';
        const cards = TESTS.map((t) => `<div class="pcard ${done ? 'right' : 'wrong'}">${cam(t.kind, t)}
          <div class="guess">A Lume acha que... <b>${done ? 'Não é onça' : 'É onça!'}</b><span class="mark ${done ? 'ok' : 'no'}" aria-label="${done ? 'certo' : 'errado'}">${done ? '✓' : '✗'}</span></div><span class="label">${esc(NAME[t.kind])}</span></div>`).join('');
        return {
          lume: done ? 'entendi' : 'pesquisando',
          chat: done ? [L('Cachorro, anta e sombra: nada de onça!'), J('Agora sim. Com exemplos variados, ela acerta.')] : [L('Aprendi a onça-preta! Agora vejo onça em todo canto!'), J('Ih, exagerou: cachorro, anta e até sombra viraram onça.')],
          stage: `${stageHead(done ? 'Teste de novo' : 'A Lume exagerou', done ? 'As mesmas fotos, depois do álbum novo.' : 'Ela só viu onças-pretas como exemplo de coisa escura.')}
            <div class="grid" style="--min:220px">${cards}</div>${done ? discoveryBox('varied-examples') : ''}`,
          msg: done ? 'Fase vencida! Seus exemplos ficaram variados.' : 'Tudo que é escuro virou onça para a Lume.',
          tone: done ? 'ok' : 'warn',
          button: done ? null : { a: 'album', label: 'Montar um álbum equilibrado', sun: true },
        };
      }
      const pool = POOL.map((x) => `<button type="button" class="album-photo" data-a="toggle" data-v="${x.id}" aria-pressed="${!!s.on[x.id]}">${cam(x.kind, x)}<span>${esc(x.label)}</span></button>`).join('');
      const goals = GOALS.map(([g, t, need, color]) => {
        const n = Math.min(count(g), need);
        return `<div class="goal"><div><span>${t}</span><span>${n} de ${need}</span></div><div class="goal-track"><div class="goal-fill ${color}" style="width:${Math.round((n / need) * 100)}%"></div></div></div>`;
      }).join('');
      return {
        lume: ready() ? 'principal' : 'analisando',
        chat: [J('Monte um álbum com onças de várias cores e outros bichos escuros.'), L('Assim eu vejo a diferença entre escuro e onça!')],
        stage: `${stageHead('Monte um álbum equilibrado', 'Escolha as fotos que a Lume vai estudar.')}
          <div class="album"><div class="album-pool">${pool}</div><div class="album-goals"><h3>Álbum equilibrado</h3>${goals}<p>Toque nas fotos para pôr ou tirar do álbum.</p></div></div>`,
        msg: ready() ? 'Álbum pronto! Teste a Lume de novo.' : 'Complete as três metas do álbum.',
        tone: '',
        button: { a: 'retest', label: ready() ? 'Testar de novo' : 'Complete o álbum', off: !ready(), sun: ready() },
      };
    },
  };
  return p;
}

/* Phase 5, A decisão: a blurry photo at dawn. Collect clues, close the right stretch, name the cub. */
function theDecision() {
  const CLUES = [['tracks', 'Pegadas', 'Pegadas pequenas de onça na lama, perto da ponte.'], ['size', 'Tamanho', 'O bicho tem metade do tamanho da Estrela.'], ['place', 'Local', 'Câmera 7, na trilha do rio, às 5h40.']];
  const TRAILS = [['river', 'Trilha do rio', 150, 196], ['forest', 'Trilha da mata', 40, 70], ['falls', 'Trilha da cachoeira', 250, 70]];
  const NAMES = ['Breu', 'Tupã', 'Noite', 'Pipoca'];
  const MAP = '<svg aria-hidden="true" viewBox="0 0 420 300"><rect width="420" height="300" rx="16" fill="#CFE6B8"/><path d="M0 210 Q90 190 160 220 Q250 260 420 230 L420 262 Q250 290 160 250 Q90 222 0 242Z" fill="#7CC4E4"/><path d="M300 0 Q300 60 330 90 L345 88 Q318 56 318 0Z" fill="#7CC4E4"/><g fill="#7FB26A"><circle cx="60" cy="60" r="26"/><circle cx="95" cy="40" r="20"/><circle cx="370" cy="150" r="24"/><circle cx="230" cy="40" r="22"/><circle cx="200" cy="140" r="18"/></g><path d="M40 285 Q120 200 210 170 Q280 150 330 90" fill="none" stroke="#E8D3A6" stroke-width="16" stroke-linecap="round"/><path d="M210 170 Q160 110 120 40" fill="none" stroke="#E8D3A6" stroke-width="16" stroke-linecap="round"/><rect x="118" y="214" width="46" height="14" rx="4" fill="#8A5A30"/></svg>';
  const s = { step: 'decide', open: {}, trail: null };
  const allClues = () => CLUES.every(([id]) => s.open[id]);
  const p = {
    story: [
      ['jaci', 'Amanheceu. A trilha abre daqui a pouco.'],
      ['jaci', 'Chegou uma foto nova, tremida, da câmera 7.'],
      ['lume', 'Acho que é o filhote... mas não tenho certeza.', 'pesquisando'],
      ['jaci', 'Quando a Lume não tem certeza, quem decide somos nós. Vamos juntar as pistas.'],
    ],
    hintText: 'Dica: em que trilha fica a câmera 7?',
    won: false,
    act(a, v) {
      if (a === 'clue') { s.open[v] = true; return; }
      if (a === 'trail') { s.trail = v; return; }
      if (a === 'close' && allClues() && s.trail === 'river') { s.step = 'name'; p.hintText = ''; return; }
      if (a === 'name' && s.step === 'name') {
        cubName = v; persist();
        if (!p.won) { discover('people-decide'); p.won = true; }
      }
    },
    view() {
      if (s.step === 'decide') {
        const right = s.trail === 'river';
        const clues = CLUES.map(([id, t, txt]) => `<button type="button" class="clue ${s.open[id] ? 'open' : ''}" data-a="clue" data-v="${id}" aria-expanded="${!!s.open[id]}"><b>${s.open[id] ? '✓' : '+'} ${t}</b><span>${s.open[id] ? txt : 'Toque para ver a pista'}</span></button>`).join('');
        const trails = TRAILS.map(([id, t, x, y]) => `<button type="button" class="trail ${s.trail === id ? (id === 'river' ? 'right' : 'tried') : ''}" data-a="trail" data-v="${id}" aria-pressed="${s.trail === id}" style="left:${(x / 420) * 100}%;top:${(y / 300) * 100}%">${t}</button>`).join('');
        const chat = [J('Amanheceu. Chegou uma foto nova, tremida.'), L('Acho que é o filhote, mas não tenho certeza.', 'note')];
        if (allClues()) chat.push(J('Com as pistas, quem decide é você.'));
        return {
          lume: 'pesquisando',
          chat,
          stage: `${stageHead('Junte as pistas e decida', 'A trilha abre daqui a pouco. Qual trecho fechar?')}
            <div class="decide"><div class="decide-clues">${cam('cubBlurry', { cam: 'CAM 07 · 05:40' })}<h3>Pistas</h3>${clues}</div>
            <div class="decide-map"><h3>Qual trecho da trilha a Jaci deve fechar?</h3><div class="map">${MAP}${trails}</div>
            ${s.trail && !right ? '<p class="note-warn">Esse trecho não bate com as pistas. Onde fica a câmera 7?</p>' : ''}</div></div>`,
          msg: !allClues() ? 'Abra as três pistas.' : !s.trail ? 'Escolha um trecho no mapa.' : right ? 'Boa escolha! Confirme a decisão.' : 'Esse trecho não bate com as pistas.',
          tone: s.trail && !right ? 'warn' : '',
          button: { a: 'close', label: allClues() && right ? 'Fechar a trilha do rio' : 'Decida pelo mapa', off: !(allClues() && right), sun: allClues() && right },
        };
      }
      const names = NAMES.map((n) => `<button type="button" data-a="name" data-v="${n}" aria-pressed="${cubName === n && p.won}">${n}</button>`).join('');
      return {
        lume: 'amiga',
        chat: p.won ? [J(`${cubName}! Nome perfeito.`), J('A Lume olhou 10 mil fotos. Mas quem entendeu o que faltava foi você.')] : [L('Conseguimos! A família passou em segurança!'), J('Agora o filhote precisa de um nome.')],
        stage: `${stageHead('A família está segura', 'Você decidiu com as pistas que juntou.')}
          <div class="safe">${cam('nightPairLit', { cam: 'CAM 07 · 06:15' })}<div class="safe-side"><p class="question">A trilha do rio está fechada. A Estrela e o filhote passaram em segurança!</p>
          <p class="label">Dê um nome ao filhote:</p><div class="names-row">${names}</div>${p.won ? discoveryBox('people-decide') : ''}</div></div>`,
        msg: p.won ? 'Missão cumprida! Você é Guardião da Floresta.' : 'Escolha um nome para o filhote.',
        tone: p.won ? 'ok' : '',
        button: null,
      };
    },
  };
  return p;
}

const PHASES = [theCall, firstSearch, blackJaguar, teachAgain, theDecision];

/* ---------- start ---------- */
updateBar();
if (IN_PORTAL) {
  document.body.classList.add('in-portal');
  window.addEventListener('message', (e) => {
    const m = e.data;
    if (e.source !== window.parent || portal.origin || !m || m.type !== 'start' || !Array.isArray(m.discoveries)) return;
    portal.origin = e.origin;
    m.discoveries.forEach((d) => { if (DISCOVERIES[d]) found.add(d); });
    // a phase whose discoveries were all found before is a review: it reports no new completion
    LESSONS.forEach((l) => { if (l.discoveries.every((d) => found.has(d))) completed.add(l.id); });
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
