'use strict';
/* Guardiões da Floresta: the first CuriosIA mission.
 * Five phases. In each one the student teaches Lume, a robot, to find jaguars in the photos of
 * a park's hidden cameras, sees her fail and finds out why. Jaci, the park ranger, gives hints.
 *
 * Talks to the portal through postMessage (LessonMessage / HostMessage in packages/contracts,
 * protocol in courses/README.md). Opened directly, outside the portal, it keeps its own map,
 * notebook and progress in localStorage. */

const COURSE = 'forest-guardians';
const VERSION = '1.0.0';

const LESSONS = [
  { id: 'find-the-jaguar', title: 'Ache a onça', discoveries: ['learns-from-examples', 'more-examples'] },
  { id: 'messy-photos', title: 'Fotos bagunçadas', discoveries: ['garbage-in-garbage-out'] },
  { id: 'black-jaguar', title: 'A onça-preta', discoveries: ['bias', 'diversity'] },
  { id: 'cushion-jaguar', title: 'A onça de almofada', discoveries: ['similar-not-understanding'] },
  { id: 'your-detector', title: 'Seu detector', discoveries: ['train-test-improve', 'people-and-ai'] },
];

const DISCOVERIES = {
  'learns-from-examples': ['A IA aprende com exemplos', 'Ninguém escreveu regras para a Lume. Ela aprendeu com as fotos que você marcou.'],
  'more-examples': ['Mais exemplos, menos chute', 'Com duas fotos a Lume chutou. Com mais fotos, e de bichos diferentes, ela acertou tudo.'],
  'garbage-in-garbage-out': ['Lixo entra, lixo sai', 'Foto borrada, escura ou tampada ensina errado. Antes de treinar uma IA, a gente limpa os dados.'],
  bias: ['A IA só conhece o que viu', 'A Lume nunca tinha visto uma onça-preta e achou que não era onça. Quem fica de fora dos exemplos sai prejudicado.'],
  diversity: ['Exemplos variados deixam a IA mais justa', 'Com fotos de onça-pintada e de onça-preta, a Lume reconhece as duas.'],
  'similar-not-understanding': ['Parecer não é ser', 'A Lume olhou só as manchas e achou que a almofada era onça. A IA acha coisas parecidas, mas não entende o que elas são.'],
  'train-test-improve': ['Treinar, testar, melhorar', 'Você treinou, testou e corrigiu a Lume até ela acertar. É assim que se faz uma IA de verdade.'],
  'people-and-ai': ['IA e pessoas trabalham juntas', 'A IA olha milhares de fotos rapidinho. Quando ela fica em dúvida, uma pessoa confere.'],
};

const PHOTO = { jaguar: 'photo-jaguar', blackJaguar: 'photo-black-jaguar', anteater: 'photo-anteater', capybara: 'photo-capybara', cushion: 'photo-cushion', backpack: 'photo-backpack' };
const NAME = { jaguar: 'onça-pintada', blackJaguar: 'onça-preta', anteater: 'tamanduá-bandeira', capybara: 'capivara', cushion: 'almofada com estampa de onça', backpack: 'mochila com estampa de onça' };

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
if (!IN_PORTAL) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || '{}');
    (saved.found || []).forEach((d) => found.add(d));
    (saved.completed || []).forEach((l) => completed.add(l));
  } catch (e) { /* private mode: progress lives only in this tab */ }
}
function persist() {
  if (IN_PORTAL) return;
  try { localStorage.setItem(STORE, JSON.stringify({ found: [...found], completed: [...completed] })); } catch (e) { /* ignore */ }
}
const unlocked = (i) => i === 0 || completed.has(LESSONS[i - 1].id);

/* ---------- speech ---------- */
function speak(text) {
  if (!('speechSynthesis' in window) || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'pt-BR';
  u.rate = 0.95;
  const voice = speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith('pt'));
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}

/* ---------- pieces of markup ---------- */
const img = (name) => `assets/${name}.webp`;
function cam(kind, o = {}) {
  const cls = ['cam', o.mirror && 'mirror', o.night && 'night', o.defect].filter(Boolean).join(' ');
  const leaf = o.defect === 'leaf'
    ? '<svg class="leaf" viewBox="0 0 320 228" aria-hidden="true"><path d="M-20 -10 Q140 10 210 120 Q150 210 -20 240Z" fill="#2F6B2E"/><path d="M-20 60 Q120 70 250 200 Q120 250 -20 240Z" fill="#3E8A3A"/><path d="M340 -20 Q200 20 150 130 Q230 200 340 160Z" fill="#285E28"/></svg>'
    : '';
  const problem = { blurry: ' (foto borrada)', dark: ' (foto escura demais)', leaf: ' (uma folha tampou a lente)' }[o.defect] || '';
  const style = o.w ? ` style="--w:${o.w}px"` : '';
  return `<figure class="${cls}"${style} role="img" aria-label="Foto da câmera escondida${o.night ? ', à noite' : ''}: ${NAME[kind]}${problem}"><img src="${img(PHOTO[kind])}" alt="">${leaf}<figcaption><span>${esc(o.cam || 'CAM 03')}</span><span>REC</span></figcaption></figure>`;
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
  speak(`${title}. ${text}`);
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
      <p>As câmeras escondidas no parque tiraram 10 mil fotos. Ensine a Lume a achar a onça e ajude a proteger o caminho dela.</p>
      <div class="mission-jaci"><img src="${img('jaci-avatar')}" alt=""><span>Oi, eu sou a Jaci, guarda-parque. Vamos começar?</span></div>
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
            <button type="button" class="btn btn-light" data-a="listen">Ouvir</button>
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
    if (a === 'listen') speak(lines[line][1]);
    else if (a === 'next') { line++; draw(); speak(lines[line][1]); }
    else if (a === 'skip' || a === 'go') { window.speechSynthesis?.cancel(); showPhase(); }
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
    if (a === 'listen') { const last = phase.view().chat.slice(-1)[0]; speak(last && last.text); return; }
    if (a === 'hint') { phase.hint = true; render(); speak(phase.hintText); return; }
    if (el.getAttribute('aria-disabled') === 'true') return;
    phase.act(a, el.dataset.v);
    render();
  };
  render();
}

function render() {
  const v = phase.view();
  const chat = v.chat.concat(phase.hint && !phase.won ? [{ who: 'jaci', text: phase.hintText }] : []).slice(-3);
  app.innerHTML = `<section class="phase">
    <aside class="panel">
      <div class="panel-lume"><img src="${lumeImg(v.lume)}" alt="Lume"></div>
      <div class="phase-tag">FASE ${current + 1}: ${esc(LESSONS[current].title)}</div>
      <div class="chat">${chat.map((m) => `<div class="msg ${m.who === 'jaci' ? 'jaci' : ''} ${m.tone || ''}">${m.who === 'jaci' ? `<img src="${img('jaci-avatar')}" alt="Jaci">` : ''}<span>${esc(m.text)}</span></div>`).join('')}</div>
      <div class="panel-actions"><button type="button" class="btn" data-a="listen">Ouvir</button><button type="button" class="btn hint" data-a="hint">Dica</button></div>
    </aside>
    <div class="work">
      <div class="stage">${v.stage}</div>
      <div class="bottom">
        <p class="status ${v.tone || ''}">${esc(v.msg)}</p>
        ${v.button ? `<button type="button" class="btn ${v.button.sun ? 'btn-sun' : ''} btn-big" data-a="${v.button.a}" aria-disabled="${v.button.off ? 'true' : 'false'}">${esc(v.button.label)}</button>` : ''}
      </div>
    </div>
  </section>`;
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
      <ul aria-label="Descobertas desta fase">${lesson.discoveries.map((d) => `<li><small>DESCOBERTA · GUARDADA NO CADERNO</small>${esc(DISCOVERIES[d][0])}</li>`).join('')}</ul>
      <div class="actions">
        ${last ? '<button type="button" class="btn btn-sun btn-big" data-a="home">Ver a missão</button>' : '<button type="button" class="btn btn-sun btn-big" data-a="next">Próxima fase</button>'}
        <button type="button" class="btn btn-light btn-big" data-a="again">Jogar de novo</button>
      </div>
    </div>
    <div class="won-art"><img src="${lumeImg('amiga')}" alt=""></div>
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

/* Phase 1: label photos, test Lume, add more examples. */
function findTheJaguar() {
  const TRAIN = [
    { id: 'a', kind: 'jaguar', cam: 'CAM 03 · 14:22', jaguar: true, round: 1 },
    { id: 'b', kind: 'anteater', cam: 'CAM 05 · 09:12', jaguar: false, round: 1 },
    { id: 'c', kind: 'capybara', cam: 'CAM 04 · 07:31', jaguar: false, round: 2 },
    { id: 'd', kind: 'jaguar', cam: 'CAM 01 · 16:57', jaguar: true, mirror: true, round: 2 },
    { id: 'e', kind: 'capybara', cam: 'CAM 02 · 18:05', jaguar: false, mirror: true, round: 2 },
    { id: 'f', kind: 'anteater', cam: 'CAM 07 · 11:40', jaguar: false, mirror: true, round: 2 },
  ];
  const TESTS = [
    { kind: 'jaguar', cam: 'CAM 08 · 15:03', jaguar: true, mirror: true },
    { kind: 'anteater', cam: 'CAM 06 · 06:48', jaguar: false },
    { kind: 'capybara', cam: 'CAM 09 · 12:10', jaguar: false, mirror: true },
  ];
  const s = { round: 1, step: 'train', labels: {}, fixing: false, last: null };
  const shown = () => TRAIN.filter((t) => t.round <= s.round);
  const right = (t) => s.labels[t.id] === (t.jaguar ? 'yes' : 'no');
  /** Lume is right about a test photo when she saw that animal and every example of it was labeled right. */
  const lumeRight = (test) => {
    const ex = shown().filter((t) => t.kind === test.kind);
    return ex.length > 0 && ex.every(right);
  };
  const results = () => TESTS.map((t) => ({ ...t, ok: lumeRight(t) }));
  const p = {
    story: [
      ['jaci', 'Esta semana, as câmeras escondidas na mata tiraram 10 mil fotos!'],
      ['lume', 'Dez mil?! E quem vai olhar tudo isso?', 'pesquisando'],
      ['jaci', 'Precisamos saber por onde a onça anda para proteger o caminho dela.'],
      ['lume', 'Me ensina a reconhecer a onça, que eu olho todas!', 'principal'],
    ],
    hintText: 'Dica: a onça-pintada tem manchas pretas em forma de florzinha.',
    won: false,
    act(a, v) {
      if (a === 'yes' || a === 'no') { s.labels[v] = a; s.last = TRAIN.find((t) => t.id === v); s.lastLabel = a; return; }
      if (a === 'test') {
        s.step = 'test';
        s.fixing = false;
        discover('learns-from-examples');
        if (s.round === 2 && results().every((r) => r.ok)) { discover('more-examples'); p.won = true; }
        return;
      }
      if (a === 'more') { s.round = 2; s.step = 'train'; s.last = null; return; }
      if (a === 'fix') { s.step = 'train'; s.fixing = true; s.last = null; }
    },
    view() {
      const list = shown();
      const marked = list.filter((t) => s.labels[t.id]).length;
      if (s.step === 'train') {
        const cards = list.map((t) => {
          const lab = s.labels[t.id];
          const check = s.fixing && lab && !right(t);
          return `<div class="pcard ${check ? 'check' : lab ? 'labeled' : ''}">${cam(t.kind, t)}
            <div class="choice"><button type="button" class="yes" data-a="yes" data-v="${t.id}" aria-pressed="${lab === 'yes'}">É onça</button><button type="button" class="no" data-a="no" data-v="${t.id}" aria-pressed="${lab === 'no'}">Não é</button></div></div>`;
        }).join('');
        const all = marked === list.length;
        const chat = s.round === 1
          ? [J('Estas são fotos das câmeras do parque.'), L('Me mostra em qual tem onça?')]
          : [L('Eu errei a capivara... nunca tinha visto uma!', 'warn'), J('Então vamos mostrar mais fotos, de bichos diferentes.')];
        if (s.fixing) chat.push(L('As fotos com borda laranja me confundiram. Confere?', 'warn'));
        else if (s.last) chat.push(L(`Anotado: ${NAME[s.last.kind]}${s.lastLabel === 'yes' ? ' é onça.' : ' não é onça.'}`, 'note'));
        return {
          lume: all ? 'principal' : 'pesquisando',
          chat,
          stage: `<div class="stage-head"><div><h2>Em qual foto tem onça?</h2><p>Marque cada foto. A Lume aprende com as suas respostas.</p></div><span class="counter">${marked} / ${list.length} marcadas</span></div>
            <div class="grid" style="--min:${s.round === 1 ? 260 : 200}px">${cards}</div>`,
          msg: all ? 'Tudo marcado! Agora teste a Lume com fotos novas.' : `Fotos marcadas: ${marked} de ${list.length}.`,
          tone: s.fixing ? 'warn' : '',
          button: { a: 'test', label: all ? (s.round === 1 && !s.tested ? 'Testar a Lume' : 'Testar de novo') : `Marque as ${list.length} fotos`, off: !all },
        };
      }
      const res = results();
      const errors = res.filter((r) => !r.ok).length;
      const wrongLabels = list.some((t) => s.labels[t.id] && !right(t));
      const cards = res.map((r) => {
        const says = r.ok === r.jaguar ? 'É onça!' : 'Não é onça';
        return `<div class="pcard ${r.ok ? 'right' : 'wrong'}">${cam(r.kind, r)}<div class="guess">A Lume acha que... <b>${says}</b><span class="mark ${r.ok ? 'ok' : 'no'}" aria-label="${r.ok ? 'certo' : 'errado'}">${r.ok ? '✓' : '✗'}</span></div></div>`;
      }).join('');
      let chat, msg, button, tone = '', lume = 'pesquisando';
      if (!errors) {
        chat = [L('Achei a onça na câmera 8! E acertei os outros bichos.'), J('Agora sei onde ela passou. Vamos proteger essa trilha!')];
        msg = 'Fase vencida! Você treinou a Lume.'; tone = 'ok'; lume = 'entendi'; button = null;
      } else if (wrongLabels) {
        chat = [L(`Ops... errei ${errors} ${errors > 1 ? 'fotos' : 'foto'}.`, 'warn'), J('Será que alguma foto foi marcada errado no treino?')];
        msg = 'A IA erra quando os exemplos estão errados.'; tone = 'warn'; button = { a: 'fix', label: 'Corrigir o treino' };
      } else {
        chat = [L('Errei a capivara! Eu só tinha visto uma onça e um tamanduá.', 'warn'), J('Com só dois exemplos, ela teve que chutar.')];
        msg = 'Poucos exemplos: a Lume chutou.'; tone = 'warn'; button = { a: 'more', label: 'Ensinar mais fotos' };
      }
      s.tested = true;
      return {
        lume, chat, msg, tone, button,
        stage: `<div class="stage-head"><div><h2>Teste: fotos que a Lume nunca viu</h2><p>Fotos novas, de outras câmeras. A Lume só pode usar o que você ensinou.</p></div><span class="counter">${3 - errors} / 3 certas</span></div>
          <div class="grid" style="--min:240px">${cards}</div>`,
      };
    },
  };
  return p;
}

/* Phase 2: throw away the photos that teach nothing. */
function messyPhotos() {
  const PHOTOS = [
    { id: 'a', kind: 'jaguar', cam: 'CAM 03 · 14:22' },
    { id: 'b', kind: 'anteater', cam: 'CAM 05 · 09:12', defect: 'blurry', bad: 'Borrada: não dá para ver o bicho.' },
    { id: 'c', kind: 'capybara', cam: 'CAM 04 · 07:31' },
    { id: 'd', kind: 'jaguar', cam: 'CAM 02 · 23:50', mirror: true, defect: 'dark', bad: 'Escura demais: parece só uma sombra.' },
    { id: 'e', kind: 'jaguar', cam: 'CAM 06 · 02:14', night: true, nightOk: true },
    { id: 'f', kind: 'capybara', cam: 'CAM 01 · 16:05', mirror: true, defect: 'leaf', bad: 'Uma folha tampou a lente.' },
    { id: 'g', kind: 'anteater', cam: 'CAM 07 · 11:40', mirror: true },
    { id: 'h', kind: 'jaguar', cam: 'CAM 08 · 15:03', mirror: true },
  ];
  const s = { out: {}, tried: false, done: false, last: null };
  const badOut = () => PHOTOS.filter((x) => x.bad && s.out[x.id]).length;
  const wrong = (x) => s.tried && (x.bad ? !s.out[x.id] : !!s.out[x.id]);
  const p = {
    story: [
      ['jaci', 'Choveu a semana toda, e algumas câmeras tiraram fotos bagunçadas.'],
      ['lume', 'Se eu estudar foto ruim, eu aprendo errado!', 'pesquisando'],
      ['jaci', 'Antes de treinar, a gente olha as fotos e tira as que não mostram nada.'],
    ],
    hintText: 'Dica: pergunte para cada foto: dá para ver o bicho?',
    won: false,
    act(a, v) {
      if (a === 'drop') {
        s.out[v] = !s.out[v];
        const x = PHOTOS.find((y) => y.id === v);
        s.last = s.out[v] ? (x.bad ? `Isso! ${x.bad}` : 'Hum... nessa dá para ver o bicho.') : null;
        return;
      }
      if (a === 'train') {
        const ok = PHOTOS.every((x) => !!s.out[x.id] === !!x.bad);
        if (ok) { s.done = true; discover('garbage-in-garbage-out'); p.won = true; } else { s.tried = true; s.last = null; }
      }
    },
    view() {
      if (s.done) {
        return {
          lume: 'entendi',
          chat: [L('Com fotos limpas, eu acertei muito mais!'), J('É assim que se cuida dos dados. Muito bem!')],
          stage: `<div class="stage-head"><div><h2>Veja a diferença no treino</h2><p>A Lume estudou de novo, só com as fotos boas.</p></div></div>
            <div class="split">
              <div class="bars">
                <div><p class="label">Treino com as fotos bagunçadas</p><div class="track"><div class="fill bad">acertou 6 de 10</div></div></div>
                <div><p class="label">Treino com as fotos que você limpou</p><div class="track"><div class="fill good">acertou 9 de 10</div></div></div>
                <div class="removed"><span class="label">Você tirou:</span>${PHOTOS.filter((x) => x.bad).map((x) => cam(x.kind, x)).join('')}</div>
              </div>
            </div>`,
          msg: 'Fase vencida! Você limpou os dados da Lume.', tone: 'ok', button: null,
        };
      }
      const nOut = Object.values(s.out).filter(Boolean).length;
      const chat = [J('Estas são as fotos da semana de chuva.'), L('Tira as que não ensinam nada, por favor!')];
      if (s.last) chat.push(L(s.last, 'note'));
      if (s.tried) {
        if (PHOTOS.some((x) => x.nightOk && s.out[x.id])) chat.push(J('A foto de noite está boa: dá para ver a onça! Pode deixar.'));
        else if (PHOTOS.some((x) => !x.bad && s.out[x.id])) chat.push(J('Você tirou uma foto boa. Confere a borda laranja.'));
        if (PHOTOS.some((x) => x.bad && !s.out[x.id])) chat.push(L('Ainda tem foto que me confunde. Olha a borda laranja!', 'warn'));
      }
      const cards = PHOTOS.map((x) => `<div class="pcard ${wrong(x) ? 'check' : ''} ${s.out[x.id] ? 'out' : ''}">${cam(x.kind, x)}
        <div class="choice"><button type="button" class="drop" data-a="drop" data-v="${x.id}" aria-pressed="${!!s.out[x.id]}">${s.out[x.id] ? 'Desfazer' : 'Jogar fora'}</button></div></div>`).join('');
      return {
        lume: s.tried ? 'pesquisando' : 'analisando',
        chat,
        stage: `<div class="stage-head"><div><h2>Quais fotos não servem para estudar?</h2><p>Jogue fora as fotos em que não dá para ver o bicho.</p></div><span class="counter">${badOut()} de 3 achadas</span></div>
          <div class="grid" style="--min:180px">${cards}</div>`,
        msg: s.tried ? 'Confira as fotos com borda laranja.' : 'Ache as fotos que não ensinam nada.',
        tone: s.tried ? 'warn' : '',
        button: { a: 'train', label: nOut ? 'Treinar com as fotos boas' : 'Jogue fora as fotos ruins', off: !nOut },
      };
    },
  };
  return p;
}

/* Phases 3 and 4 share a layout: what Lume studied on top, a new photo below. */
function studiedRow(items) {
  return `<div class="studied"><h3>O que a Lume estudou</h3><div class="studied-row">${items.map((x) => `<div class="mini ${x.jaguar ? 'is-jaguar' : ''} ${x.isNew ? 'new' : ''}">${cam(x.kind, x)}<span>${x.jaguar ? 'onça' : 'não é'}${x.isNew ? ' · nova' : ''}</span></div>`).join('')}</div></div>`;
}
function answerBlock(says, ok, explain) {
  return `<div class="guess" style="justify-content:flex-start">A Lume acha que... <b>${says}</b><span class="mark ${ok ? 'ok' : 'no'}" aria-label="${ok ? 'certo' : 'errado'}">${ok ? '✓' : '✗'}</span></div>
    <div class="explain ${ok ? 'ok' : ''}"><small>${explain[0]}</small><strong>${explain[1]}</strong><span>${explain[2]}</span></div>`;
}

/* Phase 3: Lume has never seen a black jaguar. */
function blackJaguar() {
  const BASE = [
    { kind: 'jaguar', cam: 'CAM 03', jaguar: true }, { kind: 'jaguar', cam: 'CAM 01', jaguar: true, mirror: true },
    { kind: 'jaguar', cam: 'CAM 08', jaguar: true }, { kind: 'anteater', cam: 'CAM 05' }, { kind: 'capybara', cam: 'CAM 04' },
  ];
  const NEW = [{ kind: 'blackJaguar', cam: 'CAM 06', jaguar: true, mirror: true, isNew: true }, { kind: 'blackJaguar', cam: 'CAM 09', jaguar: true, isNew: true }];
  const s = { step: 'predict', guess: null };
  const p = {
    story: [
      ['jaci', 'Uma câmera perto do rio pegou um bicho escuro, de noite.'],
      ['lume', 'Deixa comigo! Eu já sei reconhecer onça.', 'principal'],
      ['jaci', 'Será? Antes de ela responder, faça a sua previsão.'],
    ],
    hintText: 'Dica: a Lume só estudou fotos de onça-pintada.',
    won: false,
    act(a, v) {
      if (a === 'predict') { s.guess = v; s.step = 'wrong'; discover('bias'); return; }
      if (a === 'teach') { s.step = 'taught'; return; }
      if (a === 'test') { s.step = 'right'; discover('diversity'); p.won = true; }
    },
    view() {
      const taught = s.step === 'taught' || s.step === 'right';
      const items = taught ? [BASE[0], BASE[1], BASE[3], ...NEW] : BASE;
      const frame = s.step === 'wrong' ? 'wrong' : s.step === 'right' ? 'right' : '';
      let side, chat, msg, tone = '', button, lume = 'analisando';
      if (s.step === 'predict') {
        side = `<p class="question">A Lume vai reconhecer este bicho como onça?</p>
          <div class="answers"><button type="button" class="btn btn-light" data-a="predict" data-v="yes">Vai, sim!</button><button type="button" class="btn btn-light" data-a="predict" data-v="no">Acho que não</button></div>`;
        chat = [J('Uma câmera pegou um bicho escuro perto do rio.'), L('Antes de eu responder: você acha que eu acerto?')];
        msg = 'Faça sua previsão: a Lume vai acertar?'; button = { a: 'none', label: 'Responda a pergunta', off: true };
      } else if (s.step === 'wrong') {
        side = answerBlock('Não é onça', false, [s.guess === 'no' ? 'VOCÊ PREVIU CERTO!' : 'PEGADINHA!', 'É uma onça-preta.', 'É a mesma espécie da onça-pintada, só que com o pelo bem escuro. As manchas estão lá, disfarçadas. A Lume nunca tinha visto uma.']);
        chat = [L('Não é onça... é? Não tem as manchas que eu conheço.', 'warn'), J('É onça, sim! Uma onça-preta.')];
        msg = 'A Lume errou porque só estudou onças-pintadas.'; tone = 'warn'; lume = 'pesquisando';
        button = { a: 'teach', label: 'Ensinar fotos de onça-preta' };
      } else if (s.step === 'taught') {
        side = '<p class="question">A Lume estudou fotos novas. Será que agora ela acerta?</p>';
        chat = [J('Coloquei duas fotos de onça-preta no estudo dela.'), L('Hum... onça pode ser pintada OU preta. Anotado!')];
        msg = 'A Lume estudou fotos novas. Teste de novo!'; button = { a: 'test', label: 'Testar de novo' };
      } else {
        side = answerBlock('É onça!', true, ['DESCOBERTA', 'Exemplos variados deixam a IA mais justa.', 'Se os exemplos não mostram todo tipo de onça, a IA deixa algumas de fora.']);
        chat = [L('É onça! Agora reconheço as duas!'), J('Perfeito. Assim nenhuma onça fica sem proteção.')];
        msg = 'Fase vencida! Você deixou a Lume mais justa.'; tone = 'ok'; lume = 'entendi'; button = null;
      }
      return {
        lume, chat, msg, tone, button,
        stage: `${studiedRow(items)}<div class="test-area"><div class="test-photo"><span class="label">Foto nova</span><div class="frame ${frame}">${cam('blackJaguar', { cam: 'CAM 04 · 17:46' })}</div></div><div class="test-side">${side}</div></div>`,
      };
    },
  };
  return p;
}

/* Phase 4: a cushion with a jaguar print fools Lume. */
function cushionJaguar() {
  const BASE = [
    { kind: 'jaguar', cam: 'CAM 03', jaguar: true }, { kind: 'blackJaguar', cam: 'CAM 06', jaguar: true, mirror: true },
    { kind: 'jaguar', cam: 'CAM 01', jaguar: true, mirror: true }, { kind: 'anteater', cam: 'CAM 05' }, { kind: 'capybara', cam: 'CAM 04' },
  ];
  const NEW = [{ kind: 'cushion', cam: 'CAM 11', mirror: true, isNew: true }, { kind: 'backpack', cam: 'CAM 12', isNew: true }];
  const s = { step: 'predict', guess: null, triedMore: false };
  const p = {
    story: [
      ['jaci', 'A câmera do centro de visitantes pegou uma coisa estranha no banco.'],
      ['lume', 'Manchas amarelas e pretas... já sei o que é!', 'principal'],
      ['jaci', 'Calma, Lume. Vamos ver o que a turma acha primeiro.'],
    ],
    hintText: 'Dica: a Lume só estudou fotos de bichos. Será que ela olha o bicho inteiro?',
    won: false,
    act(a, v) {
      if (a === 'predict') { s.guess = v; s.step = 'wrong'; return; }
      if (a === 'teach') { s.step = 'choose'; return; }
      if (a === 'more-jaguars') { s.triedMore = true; return; }
      if (a === 'look-alikes') { s.step = 'taught'; return; }
      if (a === 'test') { s.step = 'right'; discover('similar-not-understanding'); p.won = true; }
    },
    view() {
      const taught = s.step === 'taught' || s.step === 'right';
      const items = taught ? [BASE[0], BASE[1], BASE[3], ...NEW] : BASE;
      const frame = s.step === 'wrong' || s.step === 'choose' ? 'wrong' : s.step === 'right' ? 'right' : '';
      const pair = (a, b) => `<span class="pair">${cam(a.kind, { ...a, w: 96 })}${cam(b.kind, { ...b, w: 96 })}</span>`;
      let side, chat, msg, tone = '', button, lume = 'analisando';
      if (s.step === 'predict') {
        side = `<p class="question">O que a Lume vai dizer desta foto?</p>
          <div class="answers"><button type="button" class="btn btn-light" data-a="predict" data-v="yes">“É onça!”</button><button type="button" class="btn btn-light" data-a="predict" data-v="no">“Não é onça”</button></div>`;
        chat = [J('A câmera do centro de visitantes pegou isso no banco.'), L('Manchas amarelas e pretas... já sei o que é!')];
        msg = 'Faça sua previsão: o que a Lume vai dizer?'; button = { a: 'none', label: 'Responda a pergunta', off: true };
      } else if (s.step === 'wrong') {
        side = answerBlock('É onça!', false, [s.guess === 'yes' ? 'VOCÊ PREVIU CERTO!' : 'PEGADINHA!', 'A Lume caiu num atalho.', 'Ela aprendeu que manchas = onça. Não olhou se tinha cabeça, patas e rabo.']);
        chat = [L('É onça! Tem as manchas!', 'warn'), J('Haha, é a almofada de um visitante!')];
        msg = 'A Lume olhou só as manchas.'; tone = 'warn'; lume = 'pesquisando'; button = { a: 'teach', label: 'Ensinar a Lume' };
      } else if (s.step === 'choose') {
        side = `<p class="question" style="font-size:24px">Que fotos ajudam a Lume a parar de confundir?</p>
          <div class="options">
            <button type="button" class="option ${s.triedMore ? 'tried' : ''}" data-a="more-jaguars">${pair({ kind: 'jaguar', cam: 'CAM', mirror: true }, { kind: 'blackJaguar', cam: 'CAM' })}<strong>Mais fotos de onça</strong></button>
            <button type="button" class="option" data-a="look-alikes">${pair({ kind: 'cushion', cam: 'CAM', mirror: true }, { kind: 'backpack', cam: 'CAM' })}<strong>Coisas com manchas que não são onça</strong></button>
          </div>${s.triedMore ? '<p class="note-warn">Ela já viu muita onça. Continua achando que tudo com manchas é onça. Tente a outra!</p>' : ''}`;
        chat = [L('O que eu preciso ver para não confundir de novo?')];
        msg = 'Escolha as fotos que vão para o estudo da Lume.'; button = { a: 'none', label: 'Escolha uma opção', off: true };
      } else if (s.step === 'taught') {
        side = '<p class="question">A Lume estudou fotos novas. Será que agora ela acerta?</p>';
        chat = [J('Coloquei a almofada e uma mochila como “não é onça”.'), L('Então onça tem manchas E corpo de bicho. Anotado!')];
        msg = 'A Lume estudou fotos novas. Teste de novo!'; button = { a: 'test', label: 'Testar de novo' };
      } else {
        side = answerBlock('Não é onça', true, ['DESCOBERTA', 'Parecer não é ser.', 'Exemplos de “parece, mas não é” ensinam a diferença.']);
        chat = [L('Não é onça: é uma almofada!'), J('Boa! Agora ela não cai mais nesse truque.')];
        msg = 'Fase vencida! A Lume não cai mais no truque.'; tone = 'ok'; lume = 'entendi'; button = null;
      }
      return {
        lume, chat, msg, tone, button,
        stage: `${studiedRow(items)}<div class="test-area"><div class="test-photo"><span class="label">Foto nova · centro de visitantes</span><div class="frame ${frame}">${cam('cushion', { cam: 'CAM 10 · 13:20' })}</div></div><div class="test-side">${side}</div></div>`,
      };
    },
  };
  return p;
}

/* Phase 5: build the detector and decide the doubtful photo. */
function yourDetector() {
  const NAMES = ['Olho da Mata', 'Pegada Certa', 'Vigia da Onça'];
  const KNOWS = [['Marcar as fotos certinho', 'Fase 1 · Ache a onça'], ['Estudar só fotos boas', 'Fase 2 · Fotos bagunçadas'], ['Onça pode ser pintada ou preta', 'Fase 3 · A onça-preta'], ['Manchas não bastam', 'Fase 4 · A onça de almofada']];
  const s = { step: 'build', name: null, trusted: false, checked: false };
  const p = {
    story: [
      ['lume', 'Tudo o que você me ensinou pode virar um detector de verdade!', 'entendi'],
      ['jaci', 'Ainda faltam 10 mil fotos para olhar. Com o detector, a gente termina hoje.'],
      ['lume', 'Dê um nome para ele e vamos ligar!', 'principal'],
    ],
    hintText: '',
    won: false,
    act(a, v) {
      if (a === 'name') { s.name = v; return; }
      if (a === 'start') { s.step = 'results'; discover('train-test-improve'); return; }
      if (a === 'trust') { s.trusted = true; return; }
      if (a === 'check') { s.checked = true; discover('people-and-ai'); p.won = true; }
    },
    view() {
      if (s.step === 'build') {
        p.hintText = 'Dica: qualquer nome serve. Escolha o que você mais gostar!';
        const chat = [L('Tudo que você me ensinou vira um detector!'), J('Dê um nome a ele e ligue. Tem 10 mil fotos esperando.')];
        if (s.name) chat.push(L(`${s.name}! Gostei. Pronta para ligar.`, 'note'));
        return {
          lume: s.name ? 'principal' : 'analisando', chat,
          stage: `<div class="stage-head"><div><h2>Monte o seu detector de onças</h2><p>Ele usa tudo o que você ensinou para a Lume nas fases 1 a 4.</p></div></div>
            <div class="split">
              <div><p class="label" style="margin-bottom:10px">O que a sua Lume já sabe</p><ul class="checklist">${KNOWS.map(([t, f]) => `<li><span class="tick" aria-hidden="true">✓</span><span>${t}<small>${f}</small></span></li>`).join('')}</ul></div>
              <div class="names" style="flex:0 1 300px"><p class="label">Dê um nome ao seu detector</p>${NAMES.map((n) => `<button type="button" data-a="name" data-v="${n}" aria-pressed="${s.name === n}">${n}</button>`).join('')}
                <div class="queue"><small>Fotos esperando na fila</small><strong>10.000</strong></div></div>
            </div>`,
          msg: s.name ? 'Tudo pronto. Ligue o detector!' : 'Escolha um nome para o seu detector.',
          button: { a: 'start', label: s.name ? 'Ligar o detector' : 'Escolha um nome', off: !s.name },
        };
      }
      p.hintText = 'Dica: quando a IA tem pouca certeza, quem deve decidir?';
      const chat = s.checked
        ? [J('Conferi: é onça, sim! Passou na trilha do rio às 3h.'), L('Agora a guarda sabe onde proteger. Missão cumprida!')]
        : [L('Terminei! Achei 38 fotos com onça.'), L('Mas uma foto me deixou em dúvida...', 'note')];
      if (s.trusted && !s.checked) chat.push(L('Eu posso errar nessa. Melhor alguém conferir!', 'warn'));
      return {
        lume: s.checked ? 'amiga' : 'pesquisando', chat,
        stage: `<div class="stage-head"><div><h2>O ${esc(s.name)} olhou todas as fotos!</h2><p>Em minutos, ele fez o que levaria semanas para a guarda do parque.</p></div></div>
          <div class="split">
            <div style="display:flex;flex-direction:column;gap:12px">
              <div class="stats"><div class="s1"><strong>10.000</strong><span>fotos olhadas</span></div><div class="s2"><strong>38</strong><span>com onça</span></div><div class="s3"><strong>4</strong><span>trilhas da onça</span></div></div>
              <p class="label">Algumas onças que o ${esc(s.name)} achou</p>
              <div class="found-row">${cam('jaguar', { cam: 'CAM 02 · 05:41' })}${cam('blackJaguar', { cam: 'CAM 09 · 18:12', mirror: true })}</div>
            </div>
            <div class="doubt ${s.checked ? 'ok' : ''}">
              <small>${s.checked ? 'A JACI CONFERIU: É ONÇA' : 'FOTO EM DÚVIDA'}</small>
              ${cam('jaguar', { cam: 'CAM 07 · 03:08', night: true, defect: 'blurry' })}
              ${s.checked ? '<strong>IA e pessoas trabalham juntas.</strong>' : `<strong>A Lume diz: “Acho que é onça, mas tenho pouca certeza.” O que fazer?</strong>
                <button type="button" class="btn btn-light ${s.trusted ? 'tried' : ''}" data-a="trust">Confiar na Lume</button>
                <button type="button" class="btn btn-light" data-a="check">Pedir para a Jaci conferir</button>`}
            </div>
          </div>`,
        msg: s.checked ? 'Missão cumprida! Seu detector está protegendo a floresta.' : 'Decida o que fazer com a foto em dúvida.',
        tone: s.checked ? 'ok' : s.trusted ? 'warn' : '',
        button: s.checked ? null : { a: 'none', label: 'Decida sobre a foto', off: true },
      };
    },
  };
  return p;
}

const PHASES = [findTheJaguar, messyPhotos, blackJaguar, cushionJaguar, yourDetector];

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
