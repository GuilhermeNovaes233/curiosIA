/* The six phases of the script. Each one is a list of steps:
 *   - a scene: { who, text, mood, place, cast, fx, button }; the last one has `end: true`;
 *   - an activity: a function that receives the shell and returns
 *     { done, next, tries, act(action, value, zone), view(), onInput?, after? }.
 * view() gives Lume's expression, how sure she is, the balloons, the stage, the status line and the main
 * button. No balloon has more than 20 words. What Lume answers after learning comes from brain.js. */
import { SHAPE, learnJaguar, recognize, sureIn } from './brain.js';
import { card, esc, faceOf, frame, guest, head, jaci as J, lens, lume as L, photo } from './ui.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = (who, text, button, place, cast, o = {}) => ({ who, text, button, place, cast, ...o });
const slots = (list, size, draw) => Array.from({ length: size }, (_, i) => (list[i] ? draw(list[i], i) : '<i class="slot"></i>')).join('');
const test = (picture, text, right, i, fresh) => `<div class="test ${right ? 'right' : 'wrong'} ${fresh ? 'fresh' : ''}" style="--i:${i}">${picture}<span>${esc(text)}</span></div>`;

/** The opening video: Jaci introduces herself and Lume. Each line of the caption with the second it starts. */
const OPENING = {
  film: 'opening', next: 'Continuar',
  lines: [
    [0, 'Assista com som ou leia a legenda aqui.'],
    [4.1, 'Oi! Eu sou a Jaci, guarda florestal.'],
    [7, 'Eu cuido desta mata e dos bichos que vivem aqui.'],
    [10.05, 'É muita trilha para uma pessoa só!'],
    [12.4, 'Por isso, hoje chega uma robô para ajudar nas tarefas.'],
    [15.45, 'Esta é a Lume! Ela tem inteligência artificial:'],
    [18.1, 'aprende com os exemplos que a gente mostra.'],
    [22.25, 'Mas ela acabou de chegar e ainda confunde tudo.'],
    [25.75, 'Você me ajuda a ensinar a Lume?'],
  ],
};

export const DISCOVERIES = {
  'labels-teach': ['Exemplos e rótulos ensinam', 'A Lume aprende com as fotos e com o nome que você dá a cada uma.'],
  'mix-the-weather': ['Fotos boas e variadas', 'Foto borrada atrapalha. Sol, sombra e garoa no mesmo álbum ajudam.'],
  'shape-beats-color': ['Formato vale mais que cor', 'Cor sozinha engana. Orelhas, focinho e rabo contam quem é.'],
  'watch-the-background': ['Cuidado com o fundo repetido', 'A Lume decorou o tronco. Lugares diferentes mostram o que importa.'],
  'saying-i-dont-know': ['Dizer “não sei” é inteligente', 'Com pouca certeza, a Lume pede ajuda em vez de chutar.'],
  'people-review': ['Quem revisa é você', 'A IA registra e sugere. Uma pessoa confere antes de fechar.'],
};
export const DIARY = [
  'Aprendi com exemplos variados.',
  'Olho detalhes e formato, não só o fundo ou a cor.',
  'Ainda preciso de ajuda em fotos borradas — e tudo bem dizer não sei!',
];

/* ======================================================================
   Phase 1, O Alerta do Tatu Confuso: examples and labels
   ====================================================================== */
const fillAlbum = ({ seed }) => {
  const TRAY = [
    { id: 'a', kind: 'capybara', bg: 'lake' }, { id: 'b', kind: 'jaguar', bg: 'trail' }, { id: 'c', kind: 'anteater', bg: 'woods', flip: true }, { id: 'd', kind: 'jaguar', pose: 'lie', bg: 'lake3' },
    { id: 'e', kind: 'jaguar', pose: 'stand', bg: 'trail3', flip: true }, { id: 'f', kind: 'dog', bg: 'lake2' }, { id: 'g', kind: 'cat', bg: 'trail2', flip: true }, { id: 'h', kind: 'jaguar', pose: 'sit', bg: 'woods2' },
  ];
  const SURE = [0, 35, 65, 85];
  const s = { on: [], wrong: null };
  const p = {
    done: false, next: 'Testar Lume',
    act(a, v, zone) {
      if (a === 'drop' && zone !== 'album') return;
      const x = TRAY.find((t) => t.id === v);
      if (s.on.includes(x) || p.done) return;
      if (x.kind !== 'jaguar') { s.wrong = v; p.tries++; return; }
      s.on.push(x); s.wrong = null;
      if (s.on.length === 3) { p.done = true; seed(1); }
    },
    view() {
      const n = s.on.length;
      return {
        mood: p.done ? 'confiante' : s.wrong ? 'confusa' : 'curiosa', sure: SURE[n], guide: '[data-drag=b]',
        chat: [J('Arraste 3 fotos da Estrela para o álbum. Só exemplos bons contam.', 'point'), ...(p.done ? [L('Pronto! Já sei quem procurar. Pode mandar o teste da trilha.')] : s.wrong ? [J('Esse não é da família da Estrela. Devolva para a bandeja.', 'think')] : [])],
        stage: `${head('Ensine o que é uma onça', `${n} de 3 no álbum`)}
          <div class="tray"><div class="grid" style="--cols:4">${TRAY.map((x) => card(x.id, photo(x.kind, x), { cls: s.on.includes(x) ? 'used' : s.wrong === x.id ? 'check' : '', off: s.on.includes(x) || p.done })).join('')}</div></div>
          <div class="album" data-drop="album"><h3>Álbum: Onça</h3><div class="slots" style="--n:3">${slots(s.on, 3, (x) => photo(x.kind, x))}</div></div>`,
        msg: p.done ? 'Três fotos boas com o nome certo: ela já tem com o que comparar.' : s.wrong ? 'Ela voltou para a bandeja. Tente outra.' : 'Arraste ou toque nas fotos da Estrela.',
        tone: s.wrong ? 'warn' : '',
        button: { a: 'none', label: 'Testar Lume', off: true },
      };
    },
  };
  return p;
};

const TWO_NAMES = [{ look: SHAPE.jaguar, name: 'Onça' }, { look: SHAPE.armadillo, name: 'Outro bicho' }];
const named = (kind, album) => { const g = recognize(SHAPE[kind], album); return `${g.name} ${g.sure}%`; };
const armadilloAlarm = ({ seed, render }) => {
  // where to touch on Estrela, and what the magnifying glass shows on each animal
  const CLUES = {
    spots: { at: [34, 48], text: 'Manchas', a: ['jaguar', 40, 24, 560, 'Manchas em flor'], b: ['armadillo-curl', 50, 31, 520, 'Casca dura'] },
    ears: { at: [77, 24], text: 'Orelhas', a: ['jaguar', 80, 8, 640, 'Redondas'], b: ['armadillo-curl', 15, 38, 520, 'Compridas'] },
    leaves: { at: [10, 72], text: 'Folhas', no: 'Folha aparece em qualquer foto. Marque algo do corpo da Estrela.' },
    ground: { at: [52, 92], text: 'Chão', no: 'O chão é igual para todo mundo. Marque algo do corpo dela.' },
  };
  const s = { step: 'scan', miss: null, on: [], no: null };
  const T1 = L('Achei a Estrela! Ela usa capacete blindado e anda curvadinha.');
  const p = {
    done: false,
    act(a, v) {
      if (a === 'label') {
        if (v === 'jaguar') { s.miss = true; p.tries++; } else { s.step = 'clues'; s.miss = null; p.tries = 0; seed(2); }
      }
      if (a === 'clue' && !p.done) {
        if (CLUES[v].no) { s.no = CLUES[v].no; p.tries++; } else if (!s.on.includes(v)) { s.on.push(v); s.no = null; if (s.on.length === 2) { p.done = true; seed(3); } }
      }
    },
    after() { if (s.step === 'scan') { s.step = 'label'; if (calm) render(); else setTimeout(render, 1900); } },
    view() {
      if (s.step !== 'clues') {
        const scan = s.step === 'scan';
        return {
          mood: s.miss ? 'confusa' : 'empolgada', sure: 85, guide: '[data-v=other]', point: s.miss,
          chat: [T1, ...(scan ? [] : [J('Calma, Lume! Isso é um tatu. Corrija esse rótulo antes do alarme.', 'laugh')]), ...(s.miss ? [L('Tem certeza? Olhe o focinho comprido. Tente marcar outro bicho.')] : [])],
          stage: `${head(scan ? 'Teste da trilha' : 'Qual é o rótulo certo?')}
            <div class="one ${scan ? 'scanning' : ''}">${photo('armadillo', { pose: 'curl', bg: 'trail', zoom: 1.1, more: frame('Onça 85%', '', [14, 34, 72, 60]) })}${scan ? '' : guest('laugh')}</div>
            <div class="labels ${scan ? 'wait' : ''}"><button type="button" class="chip big ${s.miss ? 'tried' : ''}" data-a="label" data-v="jaguar" aria-disabled="${scan}">Onça</button><button type="button" class="chip big" data-a="label" data-v="other" aria-disabled="${scan}">Outro bicho</button></div>`,
          msg: scan ? 'A Lume está olhando a trilha...' : s.miss ? 'Olhe bem: casca, focinho, rabo fino.' : 'Toque no rótulo certo para esta foto.', tone: s.miss ? 'warn' : '', button: null,
        };
      }
      const pins = Object.entries(CLUES).map(([id, c]) => `<button type="button" class="pin ${s.on.includes(id) ? 'on' : ''}" data-a="clue" data-v="${id}" aria-pressed="${s.on.includes(id)}" style="left:${c.at[0]}%;top:${c.at[1]}%">${c.text}</button>`).join('');
      const seen = (side) => `<div class="lenses">${s.on.map((id) => lens(...CLUES[id][side])).join('')}${'<span class="lens empty"><i></i></span>'.repeat(2 - s.on.length)}</div>`;
      return {
        mood: p.done ? 'aliviada' : 'semgraca', sure: [40, 65, 90][s.on.length], guide: '[data-v=spots]', point: !s.on.length,
        chat: [L('Ops! Confundi a casca do tatu com manchas. Me mostre a diferença?'), ...(p.done ? [J('Manchas e orelhas: agora ela sabe onde olhar.', 'laugh')] : s.no ? [J(s.no, 'think')] : [])],
        stage: `${head('O que só a Estrela tem?', `${s.on.length} de 2`)}
          <div class="pair"><div>${photo('jaguar', { bg: 'trail', more: p.done ? frame(named('jaguar', TWO_NAMES), 'good', [10, 22, 80, 70]) : pins })}${seen('a')}</div>
          <div>${photo('armadillo', { pose: 'curl', bg: 'trail', more: p.done ? frame(named('armadillo', TWO_NAMES), 'good', [16, 40, 68, 54]) : '' })}${seen('b')}</div></div>`,
        msg: p.done ? 'Você corrigiu o rótulo e mostrou onde olhar.' : s.no ? 'Procure uma pista no corpo dela.' : 'Marque duas pistas na foto da Estrela.', tone: s.no && !p.done ? 'warn' : '', button: null,
      };
    },
  };
  return p;
};

/* ======================================================================
   Phase 2, Mistério na Neblina: good and varied data
   ====================================================================== */
const goodOrBad = ({ seed }) => {
  const TRAY = [
    { id: 'a', kind: 'jaguar', pose: 'sit', bg: 'mist3', x: 56, weather: 'fog', branch: true, pile: 'good', no: 'O galho só tampa um pedacinho. Dá para entender quem é!' },
    { id: 'b', kind: 'cub', pose: 'sit', bg: 'mist', weather: 'fog', blur: true, zoom: 1.3, pile: 'bad' },
    { id: 'c', kind: 'cub', pose: 'play', bg: 'mist2', x: 58, weather: 'rain', pile: 'good', no: 'Tem garoa, mas as orelhas e o rabo aparecem bem!' },
    { id: 'd', kind: 'jaguar', bg: 'mist3', weather: 'fog', blur: true, zoom: 1.9, x: 98, pile: 'bad' },
  ];
  const s = { pile: {}, hold: null, wrong: null };
  const p = {
    done: false,
    act(a, v, zone) {
      if (a === 'tap') { s.hold = s.hold === v ? null : v; s.wrong = null; return; }
      const id = a === 'drop' ? v : s.hold, to = a === 'drop' ? zone : v;
      if (a === 'bin' && !id) { s.wrong = 'none'; return; }
      const x = TRAY.find((t) => t.id === id);
      s.hold = null;
      if (x.pile !== to) { s.wrong = x.pile === 'bad' ? L('Acho que essa está borrada demais. Tente deixar só as nítidas.') : J(x.no, 'laugh'); s.check = id; p.tries++; return; }
      s.pile[id] = to; s.wrong = null; s.check = null;
      if (Object.keys(s.pile).length === 4) { p.done = true; seed(1); }
    },
    view() {
      const n = Object.keys(s.pile).length, held = s.hold;
      const bin = (id, text, note) => `<div class="bin ${id} ${held ? 'ready' : ''}" data-drop="${id}"><button type="button" class="chip big" data-a="bin" data-v="${id}">${text}</button><small>${note}</small><div>${TRAY.filter((x) => s.pile[x.id] === id).map((x) => photo(x.kind, x)).join('')}</div></div>`;
      return {
        mood: p.done ? 'aliviada+gotas' : 'confusa+gotas', sure: 40 + n * 5, guide: held ? '.bin.good' : '[data-drag=a]', point: !!held,
        chat: [L('Ei, minha lente embaçou! Essa foto com galho ainda ajuda?'), J('Separe o que dá para entender do que está borrado demais.', 'lens'), ...(s.wrong && s.wrong !== 'none' && !p.done ? [s.wrong] : [])].slice(-3),
        stage: `${head('Dá para entender?', `${n} de 4`)}
          <div class="tray"><div class="grid" style="--cols:4">${TRAY.map((x) => card(x.id, photo(x.kind, x), { cls: `${s.pile[x.id] ? 'used' : held === x.id ? 'hold' : ''} ${s.check === x.id ? 'check' : ''}`, off: !!s.pile[x.id], pressed: held === x.id })).join('')}</div></div>
          <div class="bins">${bin('good', 'Bom', 'Dá para entender')}${bin('bad', 'Ruim', 'Borrado demais')}</div>`,
        msg: p.done ? 'Você separou as fotos que ensinam das que confundem.' : s.wrong === 'none' ? 'Primeiro escolha uma foto.' : s.wrong ? 'Olhe essa foto de novo.' : held ? 'Agora toque em Bom ou Ruim.' : 'Arraste cada foto, ou toque nela e no lugar.',
        tone: s.wrong ? 'warn' : '', button: null,
      };
    },
  };
  return p;
};

const mixWeather = ({ seed, render, note }) => {
  const NAMES = { sun: 'No sol', shade: 'Na sombra', rain: 'Na garoa' };
  const RAIN = [['jaguar', 'sit', 'mist'], ['cub', 'play', 'mist3'], ['jaguar', '', 'mist2'], ['cub', 'sit', 'mist'], ['jaguar', 'lie', 'mist3', true], ['cub', '', 'mist2', true]].map(([kind, pose, bg, flip], i) => ({ id: `r${i}`, kind, pose, bg, flip, weather: 'rain' }));
  const TRAY = [
    { id: 's1', kind: 'jaguar', pose: 'sit', bg: 'trail', weather: 'sun' }, { id: 'h1', kind: 'cub', pose: 'sit', bg: 'woods', weather: 'shade' }, { id: 'g1', kind: 'jaguar', pose: 'stand', bg: 'mist', weather: 'rain' }, { id: 's2', kind: 'cub', pose: 'play', bg: 'trail3', weather: 'sun' },
    { id: 'h2', kind: 'jaguar', pose: 'lie', bg: 'woods3', weather: 'shade' }, { id: 'g2', kind: 'cub', pose: 'play', bg: 'mist3', weather: 'rain', flip: true }, { id: 's3', kind: 'jaguar', bg: 'lake', weather: 'sun', flip: true }, { id: 'h3', kind: 'cub', bg: 'woods2', weather: 'shade' },
  ];
  const START = RAIN.slice(0, 2);
  const TESTS = [{ kind: 'cub', bg: 'lake3', weather: 'sun', flip: true }, { kind: 'jaguar', pose: 'sit', bg: 'woods3', weather: 'shade', flip: true }, { kind: 'cub', pose: 'sit', bg: 'mist2', weather: 'rain', x: 60 }];
  const s = { mixing: false, on: [...START], results: null, fresh: true };
  const run = (list) => TESTS.map((t) => { const sure = sureIn(t.weather, list.map((x) => x.weather)); return { sure, right: sure >= 80 }; });
  const strip = (results, fresh) => `<div class="tests"><h3>${results ? 'Teste da Lume' : 'Teste da Lume: fotos que ela nunca viu'}</h3><div class="test-row" style="--n:3">${TESTS.map((t, i) => (results ? test(photo(t.kind, t), `${NAMES[t.weather]}: ${results[i].right ? 'achei!' : 'não vi'} ${results[i].sure}%`, results[i].right, i, fresh) : `<div class="test">${photo(t.kind, t)}<span>${NAMES[t.weather]}: ?</span></div>`)).join('')}</div></div>`;
  const p = {
    done: false,
    act(a, v, zone) {
      if (a === 'mix') { s.mixing = true; return; }
      if (p.done || s.busy) return;
      if (a === 'out') { s.on = s.on.filter((x) => x.id !== v); s.results = null; }
      if (a === 'tap' || (a === 'drop' && zone === 'album')) {
        const x = TRAY.find((t) => t.id === v);
        if (x && !s.on.includes(x) && s.on.length < 6) { s.on.push(x); s.results = null; }
      }
      if (a === 'test') {
        s.results = run(s.on); s.fresh = true; seed(2);
        if (s.results.every((r) => r.right)) { s.busy = true; note('sun', s.results[0].sure); setTimeout(() => { s.busy = false; p.done = true; seed(3); render(); }, calm ? 0 : 1200); } else p.tries++;
      }
    },
    view() {
      const fresh = s.fresh;
      s.fresh = false;
      if (!s.mixing) {
        return {
          mood: 'pensativa+gotas', sure: 53, chat: [L('Se eu treinar só com névoa, vou errar quando o sol voltar?')],
          stage: `${head('Um álbum só de névoa')}<div class="album"><h3>Álbum da Lume</h3><div class="slots" style="--n:6">${RAIN.map((x) => photo(x.kind, x)).join('')}</div></div>${strip(run(RAIN), fresh)}`,
          msg: 'Sem sol no álbum, ela erra no sol.', button: { a: 'mix', label: 'Misturar treino', sun: true },
        };
      }
      const n = s.on.length, full = n === 6, missed = s.results && !s.busy ? TESTS[s.results.findIndex((r) => !r.right)] : null;
      const have = (w) => s.on.filter((x) => x.weather === w).length;
      const sorry = missed && { sun: 'Errei a foto de sol! Quase nunca vi a Estrela com tanta luz.', shade: 'Errei a foto na sombra! Preciso de mais exemplos assim.', rain: 'Errei a foto com garoa! Não tire todas do álbum.' }[missed.weather];
      return {
        mood: p.done ? 'confiante' : missed ? 'confusa' : 'curiosa', sure: s.results ? Math.round(s.results.reduce((a, r) => a + r.sure, 0) / 3) : 50 + n * 4, guide: '[data-drag=s1]', point: n === 2,
        chat: [J('Boa pergunta! Misture sol, sombra e garoa no mesmo álbum.', 'laugh'), ...(sorry ? [L(sorry)] : [])],
        stage: `${head('Misture o treino', `${n} de 6 no álbum`)}
          <div class="tray"><div class="grid tiny" style="--cols:8">${TRAY.map((x) => card(x.id, photo(x.kind, x), { cls: s.on.includes(x) ? 'used' : '', off: s.on.includes(x) || p.done, text: NAMES[x.weather] })).join('')}</div></div>
          <div class="album" data-drop="album"><h3>Álbum da Lume <span class="mix">${Object.entries(NAMES).map(([w, t]) => `<b class="${w} ${have(w) ? 'on' : ''}">${t} ${have(w)}</b>`).join('')}</span></h3><div class="slots" style="--n:6">${slots(s.on, 6, (x) => `<button type="button" class="slot-photo" data-a="out" data-v="${x.id}" aria-label="Tirar do álbum: ${NAMES[x.weather]}" ${p.done ? 'aria-disabled="true"' : ''}>${photo(x.kind, x)}</button>`)}</div></div>
          ${strip(s.results, fresh)}`,
        msg: p.done ? 'Sol, sombra e garoa no álbum: ela acertou os três.' : s.busy ? 'Testando...' : missed ? 'Troque uma foto do álbum e teste de novo.' : full ? 'Álbum cheio. Hora do teste!' : 'Arraste fotos até completar seis.',
        tone: missed ? 'warn' : '', button: { a: 'test', label: 'Testar a mistura', off: !full || !!s.results, sun: full && !s.results },
      };
    },
  };
  return p;
};

/* ======================================================================
   Phase 3, O Enigma das Sombras: shape beats color
   ====================================================================== */
const shadowRiddle = ({ seed, render }) => {
  const CLUES = {
    ears: { at: [47, 16], text: 'Orelhas', see: ['cub', 26, 10, 420, 'Redondas e em pé'] },
    snout: { at: [16, 34], text: 'Focinho', see: ['cub', 7, 17, 480, 'Curto'] },
    tail: { at: [84, 62], text: 'Rabo', see: ['cub', 90, 68, 420, 'Comprido e curvado'] },
    color: { at: [52, 50], text: 'Cor' },
  };
  const WHO = {
    dog: ['Cachorro', 'As orelhas do cachorro são caídas. Olhe a pista de novo.'], cub: ['Sombra'],
    anteater: ['Tamanduá', 'O focinho do tamanduá é bem comprido. Olhe a pista de novo.'], capybara: ['Capivara', 'A capivara quase não tem rabo. Olhe a pista de novo.'],
  };
  const ALBUM = Object.keys(WHO).map((k) => ({ look: SHAPE[k], name: WHO[k][0] }));
  const s = { step: 'clues', on: [], no: false, wrong: null };
  const p = {
    done: false,
    act(a, v) {
      if (a === 'clue' && s.step === 'clues') {
        if (v === 'color') { s.no = true; p.tries++; } else if (!s.on.includes(v)) { s.on.push(v); s.no = false; if (s.on.length === 3) { s.step = 'who'; p.tries = 0; seed(1); } }
      }
      if (a === 'who' && s.step === 'who') { if (v === 'cub') { s.step = 'test'; s.wrong = null; seed(2); } else { s.wrong = v; p.tries++; } }
      if (a === 'light') { s.step = 'lit'; seed(3); setTimeout(() => { p.done = true; render(); }, calm ? 0 : 1400); }
    },
    view() {
      const { step: st } = s, lit = st === 'lit', who = st !== 'clues';
      const pins = who ? '' : Object.entries(CLUES).map(([id, c]) => `<button type="button" class="pin ${s.on.includes(id) ? 'on' : ''} ${id === 'color' && s.no ? 'tried' : ''}" data-a="clue" data-v="${id}" aria-pressed="${s.on.includes(id)}" style="left:${c.at[0]}%;top:${c.at[1]}%">${c.text}</button>`).join('');
      const sure = recognize(SHAPE.cub, ALBUM).sure;
      const suspects = Object.entries(WHO).map(([k, [name]], i) => {
        const g = lit && recognize(SHAPE[k], ALBUM);
        return `<button type="button" class="card ${s.wrong === k ? 'check' : k === 'cub' && (st === 'test' || lit) ? 'picked glow' : ''}" data-a="who" data-v="${k}" aria-disabled="${st !== 'who'}">${photo(k, { bg: ['mist', 'woods2', 'woods3', 'mist3'][i], dark: !lit, weather: lit ? '' : 'fog', label: lit ? null : `contorno de ${name}`, cls: lit ? 'lit' : '' })}<span>${esc(lit ? `${g.name} ${g.sure}%` : name)}</span></button>`;
      }).join('');
      return {
        mood: p.done ? 'orgulhosa' : lit ? 'surpresa' : st === 'test' ? 'aliviada' : st === 'who' ? 'empolgada' : 'confusa', sure: lit ? sure : 25 + s.on.length * 20,
        guide: st === 'who' ? '[data-v=cub]' : '[data-v=ears]', point: st === 'clues' && !s.on.length,
        chat: st === 'clues' ? [L('Ele é todo escuro, parece uma sombra. Chuto onça de novo?'), J('Não! Olhe o formato do corpo, orelhas e rabo antes de responder.', 'point'), ...(s.no ? [J('Só a cor não resolve. Marque uma pista de formato.', 'think')] : [])]
          : st === 'who' ? [L('Aha! O rabo comprido e o focinho entregam quem é quem.'), ...(s.wrong ? [J(WHO[s.wrong][1], 'think')] : [])]
            : [J('Ótimo! Cor sozinha engana; detalhes salvam a investigação.', 'laugh'), ...(lit ? [L('Era o Sombra! Todo bicho fica escuro na névoa.')] : [])],
        stage: `${head(lit ? 'A névoa abriu!' : who ? 'De quem é este contorno?' : 'Compare o vulto', who ? '' : `${s.on.length} de 3 pistas`)}
          <div class="riddle"><div class="one">${photo('cub', { bg: 'woods', zoom: 1.32, dark: !lit, weather: lit ? '' : 'fog', label: lit ? null : 'um vulto escuro na névoa', cls: `${lit ? 'lit' : ''} ${st === 'test' ? 'glow' : ''}`, more: pins + (lit ? frame(`Sombra ${sure}%`, 'good', [8, 14, 84, 80]) : '') })}</div>
          <div class="lenses column">${['ears', 'snout', 'tail'].map((id) => (s.on.includes(id) ? lens(...CLUES[id].see).replace('class="lens"', `class="lens ${lit ? '' : 'dark'}"`) : `<span class="lens empty"><i></i><b>${CLUES[id].text}?</b></span>`)).join('')}</div></div>
          <div class="suspects ${who ? 'now' : ''}"><div class="grid" style="--cols:4">${suspects}</div></div>`,
        msg: p.done ? 'Com pistas de formato, ela acertou os quatro contornos.' : lit ? 'Olhe só quem era...' : st === 'test' ? 'Contorno certo! Agora teste o vulto.' : st === 'who' ? (s.wrong ? 'Esse contorno não combina com as três pistas.' : 'Toque em quem combina com as três pistas.') : s.no ? 'Orelhas, focinho ou rabo?' : 'Toque nas pistas do vulto.',
        tone: s.no || s.wrong ? 'warn' : '', button: st === 'test' ? { a: 'light', label: 'Testar vulto', sun: true } : null,
      };
    },
  };
  return p;
};

/* ======================================================================
   Phase 4, A Pegadinha do Tronco Fantasma: memorizing the background
   ====================================================================== */
const LOG_ALBUM = [['jaguar'], ['jaguar', 'sit', true], ['cub', 'sit'], ['jaguar', 'lie', false, 0.84]].map(([kind, pose, flip, zoom], i) => ({ id: `t${i}`, kind, pose, flip, zoom, bg: 'trail', log: true }));
const logSure = (photos) => learnJaguar(photos.map((x) => ({ animal: true, log: !!x.log })))({ log: true });
const ghostLog = ({ seed, render }) => {
  const s = { ask: false, zoom: false, why: false };
  const p = {
    done: false, next: 'Limpar viés',
    act(a) { if (a === 'zoom' && !s.zoom) { s.zoom = true; seed(1); setTimeout(() => { s.why = true; p.done = true; render(); }, calm ? 0 : 2600); } },
    after() { if (!s.ask) { s.ask = true; if (calm) render(); else setTimeout(render, 1800); } },
    view() {
      const sure = logSure(LOG_ALBUM);
      return {
        mood: s.zoom ? (s.why ? 'surpresa' : 'confusa') : 'empolgada', sure, guide: '.zoomable', point: !s.zoom,
        chat: s.zoom ? [L('Mas eu vi 100% de onça! Por que meu visor errou feio?'), ...(s.why ? [J('Todas as fotos da Estrela tinham esse tronco atrás. Você decorou o fundo!', 'lens')] : [])]
          : [L('Achei a Estrela! Ela está bem ali, parada no meio da trilha!'), ...(s.ask ? [J('Tem certeza? Olhe bem… isso é só um tronco caído.', 'think')] : [])],
        stage: `${head(s.zoom ? 'Só um tronco!' : 'O alerta da trilha')}
          <div class="${s.zoom ? 'pair log-pair' : 'one'}"><button type="button" class="zoomable ${s.zoom ? 'in' : ''}" data-a="zoom" aria-label="Olhar de perto" ${s.zoom ? 'aria-disabled="true"' : ''}>${photo('log', { bg: 'trail', more: frame(s.zoom ? 'Onça 100%?' : 'Onça 100%', s.zoom ? 'odd' : '', [7, 42, 86, 52]) })}${s.zoom ? '' : '<span class="glass" aria-hidden="true"></span>'}</button>${s.ask && !s.zoom ? guest('think') : ''}
          ${s.zoom ? `<div class="album"><h3>Álbum da Lume</h3><div class="slots ${s.why ? 'marked' : ''}" style="--n:2">${LOG_ALBUM.map((x) => photo(x.kind, x)).join('')}</div></div>` : ''}</div>`,
        msg: s.why ? 'Você achou o motivo do erro: o tronco se repete.' : s.zoom ? 'Vamos olhar o álbum dela...' : 'Toque na foto para olhar de perto.', button: null,
      };
    },
  };
  return p;
};

const cleanBias = ({ seed, render, note }) => {
  const TRAY = [
    { id: 'a', kind: 'jaguar', pose: 'lie', bg: 'lake' }, { id: 'b', kind: 'jaguar', pose: 'stand', bg: 'trail', log: true, zoom: 0.95 }, { id: 'c', kind: 'cub', pose: 'play', bg: 'clearing' },
    { id: 'd', kind: 'jaguar', pose: 'sit', bg: 'woods2' }, { id: 'e', kind: 'cub', bg: 'trail', log: true, flip: true }, { id: 'f', kind: 'jaguar', bg: 'lake3', flip: true },
  ];
  const s = { on: [...LOG_ALBUM], left: false, results: null, fresh: false, swaps: 0 };
  const put = (x, i) => { if (i < 0 || s.on.includes(x)) return; s.on[i] = x; s.swaps++; s.left = false; s.results = null; };
  const logs = () => s.on.filter((x) => x.log).length;
  const p = {
    done: false,
    act(a, v, zone) {
      if (p.done || s.busy) return;
      const x = TRAY.find((t) => t.id === v);
      if (a === 'tap') { const old = s.on.findIndex((t) => t.log); put(x, old < 0 ? s.on.findIndex((t) => !t.log) : old); }
      if (a === 'drop' && zone) put(x, +zone);
      if (a === 'test') {
        seed(2);
        const animal = learnJaguar(s.on.map((t) => ({ animal: true, log: !!t.log })))({ animal: true });
        const log = logSure(s.on);
        s.results = { log, animal }; s.fresh = true;
        if (logs() <= 1) { s.busy = true; note('wood', 100 - log); setTimeout(() => { s.busy = false; p.done = true; seed(3); render(); }, calm ? 0 : 1100); } else { s.left = true; p.tries++; }
      }
    },
    view() {
      const fresh = s.fresh, n = 4 - logs(), sure = logSure(s.on), r = s.results;
      s.fresh = false;
      return {
        mood: p.done ? 'surpresa' : s.left ? 'confusa' : 'curiosa', sure: r ? (p.done || s.busy ? r.animal : r.log) : 60, guide: '[data-drag=a]', point: !s.swaps,
        chat: [J('Troque as fotos repetidas por cenas em outros cantos da mata.', 'point'), ...(s.left ? [J('Ainda sobrou foto do mesmo tronco. Troque mais uma.', 'think')] : [])],
        stage: `${head('Limpe o álbum', `${Math.min(3, Math.max(0, n))} de 3 trocadas`)}
          <div class="tray"><div class="grid" style="--cols:6">${TRAY.map((x) => card(x.id, photo(x.kind, x), { cls: s.on.includes(x) ? 'used' : '', off: s.on.includes(x) || p.done })).join('')}</div></div>
          <div class="album"><h3>Álbum da Lume</h3><div class="slots wide" style="--n:4">${s.on.map((x, i) => `<div class="spot ${x.log ? (s.left ? 'check' : 'old') : 'ok'}" data-drop="${i}">${photo(x.kind, x)}</div>`).join('')}</div></div>
          <div class="tests"><h3>Teste da Lume</h3><div class="log-tests"><div class="test-row" style="--n:2">${r ? test(photo('log', { bg: 'trail' }), r.log > 50 ? `Onça ${r.log}%` : logs() > 1 ? `Será onça? ${r.log}%` : `Só madeira ${100 - r.log}%`, r.log <= 50 && logs() <= 1, 0, fresh) + test(photo('jaguar', { pose: 'stand', bg: 'woods3', flip: true }), `Onça ${r.animal}%`, r.animal > 50, 1, fresh)
          : `<div class="test">${photo('log', { bg: 'trail' })}<span>?</span></div><div class="test">${photo('jaguar', { pose: 'stand', bg: 'woods3', flip: true })}<span>?</span></div>`}</div>
            <div class="sure log-sure" role="img" aria-label="Chance de confundir o tronco: ${sure}%"><span>Chance de confundir o tronco</span><i><b class="hot" style="width:${sure}%"></b></i><strong>${sure}%</strong></div></div></div>`,
        msg: p.done ? 'Sem o fundo repetido, ela passou a olhar para a onça.' : s.busy ? 'Testando...' : s.left ? 'Procure o tronco que ainda se repete.' : s.swaps ? 'Troque até o fundo parar de se repetir.' : 'Arraste uma foto nova para cima de uma repetida.',
        tone: s.left ? 'warn' : '', button: { a: 'test', label: s.busy ? 'Testando...' : 'Testar de novo', off: !s.swaps || !!r, sun: !!s.swaps && !r },
      };
    },
  };
  return p;
};

/* ======================================================================
   Phase 5, O Botão de Coragem: how sure is sure enough
   ====================================================================== */
const courageButton = ({ seed, render }) => {
  const PHOTOS = [
    { id: 'a', kind: 'jaguar', pose: 'sit', bg: 'night', weather: 'fog', says: 'Onça', sure: 93 }, { id: 'b', kind: 'cat', bg: 'night2', weather: 'night', blur: true, zoom: 1.5, says: 'Onça', sure: 54, was: 'Era um gato!' },
    { id: 'c', kind: 'capybara', bg: 'night3', weather: 'fog', flip: true, says: 'Capivara', sure: 88 }, { id: 'd', kind: 'log', bg: 'night', weather: 'night', blur: true, says: 'Tatu', sure: 41, was: 'Era um tronco!' },
  ];
  const s = { step: 'limit', limit: 10, asked: false, note: null, sent: [], no: null };
  const level = () => (s.limit < 40 ? 'Baixo' : s.limit < 60 ? 'Médio' : 'Alto');
  const ASK = L('Se eu não tiver certeza, posso pedir ajuda em vez de chutar?');
  const p = {
    done: false,
    act(a, v, zone) {
      if (a === 'limit') {
        const helped = PHOTOS.filter((x) => x.sure < s.limit).length;
        s.asked = true;
        if (helped === 2) { s.step = 'send'; s.note = null; p.tries = 0; seed(1); } else { p.tries++; s.note = J(helped < 2 ? 'Com o limite baixo, a Lume ainda chuta demais. Suba um pouco.' : 'Alto demais! Assim eu reviso até as fáceis. Desça um pouco.', 'think'); }
      }
      if ((a === 'tap' || (a === 'drop' && zone === 'jaci')) && s.step === 'send') {
        const x = PHOTOS.find((t) => t.id === v);
        if (s.sent.includes(v)) return;
        if (!x.was) { s.no = L(`Nessa eu tenho ${x.sure}% de certeza. Pode deixar comigo!`); p.tries++; return; }
        s.no = null; s.sent.push(v); seed(1 + s.sent.length);
        if (s.sent.length === 2) p.done = true;
      }
    },
    onInput(el) {
      if (el.dataset.in !== 'limit') return;
      s.limit = +el.value; p.moved = true;
      const box = el.closest('.limit');
      box.querySelector('output').textContent = `${level()}: ${s.limit}%`;
      el.setAttribute('aria-valuetext', `${level()}, ${s.limit}%`);
      box.classList.remove('guide');
      document.querySelectorAll('.route').forEach((r) => { const ask = +r.dataset.sure < s.limit; r.classList.toggle('ask', ask); r.textContent = ask ? 'Pede ajuda' : 'Chuta sozinha'; });
      document.querySelectorAll('.meter i').forEach((i) => { i.style.left = `${s.limit}%`; });
    },
    view() {
      const send = s.step === 'send';
      const cards = PHOTOS.map((x) => {
        const sent = s.sent.includes(x.id), ask = x.sure < s.limit, pic = photo(x.kind, sent ? { ...x, blur: false, weather: '', cls: 'lit' } : { ...x, label: `foto ${x.was ? 'muito escura' : 'com névoa'}` });
        const body = `${pic}<b class="says">${sent ? x.was : `${x.says} ${x.sure}%`}</b><span class="meter"><b style="width:${x.sure}%"></b><i style="left:${s.limit}%"></i></span><em class="route ${ask ? 'ask' : ''}" data-sure="${x.sure}">${sent ? 'Conferida pela Jaci' : ask ? 'Pede ajuda' : send ? 'A Lume responde' : 'Chuta sozinha'}</em>`;
        return send ? card(x.id, body, { cls: sent ? 'picked' : '', off: sent || p.done }) : `<div class="card">${body}</div>`;
      }).join('');
      return {
        mood: p.done ? 'aliviada+ambar' : send ? 'segura+ambar' : 'curiosa+ambar', sure: p.done ? 95 : send ? s.limit : 54,
        guide: send ? '[data-drag=b]' : '.limit', point: send ? !s.sent.length : !s.asked,
        chat: send ? [L('Essa está muito escura. Vou mandar para a Jaci conferir!'), ...(s.no ? [s.no] : [])] : [ASK, J('Suba o limite de confiança para eu revisar as fotos difíceis.'), ...(s.note ? [s.note] : [])],
        stage: `${head(send ? 'Mande as difíceis para a Jaci' : 'O botão de coragem', send ? `${s.sent.length} de 2 enviadas` : '')}
          <div class="grid" style="--cols:4">${cards}</div>
          ${send ? `<div class="send" data-drop="jaci"><img src="${faceOf('lamp')}" alt=""><b>Revisão da Jaci</b><span>${p.done ? 'Com a lanterna, deu para ver!' : 'Arraste para cá as fotos com pouca certeza.'}</span></div>${guest('lamp')}`
          : `<div class="limit"><label for="limit">Limite de confiança <output>${level()}: ${s.limit}%</output></label><input id="limit" type="range" min="0" max="100" step="5" value="${s.limit}" data-in="limit" aria-valuetext="${level()}, ${s.limit}%"><div class="ends"><span>Baixo: chuta tudo</span><span>Alto: pede ajuda</span></div></div>`}`,
        msg: p.done ? 'Ela pediu ajuda justo nas duas que ia errar.' : send ? (s.no ? 'Procure as fotos que pedem ajuda.' : 'Arraste ou toque nas duas fotos difíceis.') : s.note ? 'Mexa no limite e tente de novo.' : 'Abaixo do limite, a Lume pede ajuda.',
        tone: (send ? s.no : s.note) && !p.done ? 'warn' : '',
        button: send ? null : { a: 'limit', label: 'Usar este limite', sun: true },
      };
    },
  };
  return p;
};

/* ======================================================================
   Phase 6, O Reencontro na Clareira: the final review
   ====================================================================== */
const finalReview = ({ seed }) => {
  const CARDS = [
    { id: 'a', kind: 'jaguar', pose: 'sit', bg: 'clearing', weather: 'sun', says: 'Onça', sure: 97, right: 'ok' },
    { id: 'b', kind: 'armadillo', bg: 'trail2', x: 60, flip: true, says: 'Onça', sure: 85, right: 'fix', was: 'Tatu', tip: 'Olhe a casca e o focinho comprido daquele registro.' },
    { id: 'c', kind: 'cat', bg: 'night', weather: 'night', blur: true, zoom: 1.4, flip: true, says: 'Onça', sure: 48, right: 'ask', was: 'Jaci confere', tip: 'Aquela foto está escura demais. Quem pode ajudar?' },
    { id: 'd', kind: 'cub', pose: 'sit', bg: 'lake', weather: 'rain', says: 'Onça', sure: 92, right: 'ok' },
    { id: 'e', kind: 'log', bg: 'trail', says: 'Onça', sure: 94, right: 'fix', was: 'Tronco', tip: 'Tem mesmo uma onça ali? Olhe o que está na trilha.' },
    { id: 'f', kind: 'anteater', bg: 'woods', weather: 'fog', blur: true, says: 'Tatu', sure: 51, right: 'ask', was: 'Jaci confere', tip: 'Foto borrada e pouca certeza: melhor pedir ajuda.' },
  ];
  const CHOICES = [['ok', 'Aprovar'], ['fix', 'Corrigir'], ['ask', 'Revisão']];
  const s = { pick: {}, tried: false, missing: false };
  const p = {
    done: false,
    act(a, v) {
      if (p.done) return;
      if (a === 'pick') { const [id, c] = v.split('-'); s.pick[id] = c; s.missing = false; if (Object.keys(s.pick).length === 6) seed(1); }
      if (a === 'close') {
        if (Object.keys(s.pick).length < 6) { s.missing = true; p.tries++; return; }
        if (CARDS.every((x) => s.pick[x.id] === x.right)) { p.done = true; seed(2); seed(3); } else { s.tried = true; p.tries++; }
      }
    },
    view() {
      const n = Object.keys(s.pick).length, bad = s.tried && !p.done ? CARDS.filter((x) => s.pick[x.id] && s.pick[x.id] !== x.right) : [];
      const cards = CARDS.map((x) => `<div class="card ${bad.includes(x) || (s.missing && !s.pick[x.id]) ? 'check' : p.done ? 'picked' : ''}">${photo(x.kind, { ...x, label: x.was && x.right === 'ask' ? 'foto muito difícil de ver' : null })}<b class="says ${p.done ? 'closed' : ''}">${p.done && x.was ? x.was : `${x.says} ${x.sure}%`}</b>
        <div class="choice three">${CHOICES.map(([c, t]) => `<button type="button" class="${c}" data-a="pick" data-v="${x.id}-${c}" aria-pressed="${s.pick[x.id] === c}">${t}</button>`).join('')}</div></div>`).join('');
      return {
        mood: p.done ? 'orgulhosa' : bad.length ? 'semgraca' : 'segura', sure: p.done ? 95 : 70 + n * 3, guide: bad.length ? '.check .choice' : '.choice',
        chat: [J('Aprovar, corrigir ou chamar revisão: você manda no relatório.', 'point'), ...(p.done ? [L('Relatório fechado! Dois certos, dois corrigidos e dois para a Jaci.')] : s.missing ? [J('Falta revisar um cartão antes de fechar o relatório.', 'think')] : bad.length ? [J(bad[0].tip, 'think')] : [])],
        stage: `${head('Relatório da Lume', `${n} de 6 revisados`)}<div class="grid" style="--cols:3">${cards}</div>`,
        msg: p.done ? 'Seis registros conferidos por você.' : s.missing ? (n === 5 ? 'Veja o cartão com borda laranja.' : 'Veja os cartões com borda laranja.') : bad.length ? 'Pense de novo no que tem borda laranja.' : 'O que fazer com cada registro?',
        tone: s.missing || bad.length ? 'warn' : '', button: { a: 'close', label: 'Fechar relatório', sun: n === 6 },
      };
    },
  };
  return p;
};

/* ======================================================================
   The course
   ====================================================================== */
export const LESSONS = [
  {
    id: 'confused-armadillo', title: 'O Alerta do Tatu Confuso', discovery: 'labels-teach', cover: ['armadillo', { pose: 'curl', bg: 'trail' }],
    proof: {
      shot: ['armadillo', { bg: 'lake', flip: true }], before: 'Onça 85%', after: () => named('armadillo', TWO_NAMES),
      learned: 'Manchas em flor e orelhas redondas são de onça. Casca é de outro bicho.', you: '3 fotos, 1 rótulo corrigido e 2 pistas.',
    },
    steps: [
      OPENING,
      S('jaci', 'Estrela e Sombra estão na trilha. Ajude a Lume a reconhecer os dois.', 'Começar', 'trail', [['jaci-point', 24, 86, -3], ['jaguar', 63, 46, 11], ['cub-sit', 87, 38, 4]], { face: 'point' }),
      S('lume', 'Oi! Tenho sensores ótimos, mas zero experiência. O que é uma onça?', 'Mostrar exemplos', 'lake', [['lume', 50, 74, 4, 'curiosa']], { mood: 'curiosa' }),
      fillAlbum, armadilloAlarm,
      S('lume', 'Agora sim! Tatu não é onça. Vamos para a próxima trilha?', 'Próxima fase', 'trail', [['armadillo', 37, 22, 4, true], ['lume', 17, 62, 6, 'aliviada']], { mood: 'aliviada', end: true, before: [['armadillo', 37, 22, 4, true], ['lume', 17, 62, 6, 'pensativa']] }),
    ],
  },
  {
    id: 'misty-mystery', title: 'Mistério na Neblina', discovery: 'mix-the-weather', cover: ['cub', { pose: 'play', bg: 'mist', weather: 'rain' }],
    proof: {
      shot: ['jaguar', { pose: 'stand', bg: 'clearing', weather: 'sun' }], before: `Não achei: ${sureIn('sun', Array(6).fill('rain'))}%`, after: (n) => `Onça ${n.sun ?? sureIn('sun', ['sun', 'sun', 'shade', 'shade', 'rain', 'rain'])}%`,
      learned: 'Treinar com sol, sombra e garoa me ajuda em qualquer tempo.', you: '4 fotos separadas e 6 misturadas no álbum.',
    },
    steps: [
      S('jaci', 'A névoa chegou! Fotos perfeitas de sol não bastam para o treino.', 'Ver fotos', 'mist', [['cub-play', 38, 38, 5], ['jaci-lens', 80, 86, -3]], { fx: 'fog rain', face: 'lens' }),
      goodOrBad, mixWeather,
      S('lume', 'Agora eu enxergo através da névoa sem perder o ritmo!', 'Próxima fase', 'mist', [['cub-play', 37, 31, 4], ['lume', 16, 62, 6, 'confiante']], { mood: 'confiante', fx: 'lift', end: true, before: [['cub-play', 37, 31, 4], ['lume', 16, 62, 6, 'pensativa+gotas']] }),
    ],
  },
  {
    id: 'shadow-riddle', title: 'O Enigma das Sombras', discovery: 'shape-beats-color', cover: ['cub', { bg: 'mist3', dark: true, weather: 'fog', label: 'um vulto na névoa' }],
    proof: {
      shot: ['anteater', { bg: 'woods', dark: true, weather: 'fog', flip: true, label: 'outro vulto na névoa' }], reveal: { dark: false, weather: '', cls: 'lit', label: 'tamanduá' },
      before: 'Sombra? 25%', after: () => named('anteater', Object.entries({ cub: 'Sombra', dog: 'Cachorro', anteater: 'Tamanduá', capybara: 'Capivara' }).map(([k, name]) => ({ look: SHAPE[k], name }))),
      learned: 'Nem todo vulto é o Sombra. Eu comparo orelhas, focinho e rabo.', you: '3 pistas marcadas e 1 contorno descoberto.',
    },
    steps: [
      S('jaci', 'Um vulto escuro passou! Pode ser o Sombra ou outro bicho.', 'Comparar', 'woods', [['jaci-point', 24, 86, -3], ['cub', 70, 42, 8, true]], { fx: 'fog vulto', face: 'point' }),
      shadowRiddle,
      S('lume', 'Acertei o Sombra! Agora separo manchas e sombras com calma.', 'Próxima fase', 'woods', [['cub', 37, 32, 4], ['lume', 16, 62, 6, 'orgulhosa']], { mood: 'orgulhosa', end: true, before: [['cub', 37, 32, 4], ['lume', 16, 62, 6, 'pensativa']] }),
    ],
  },
  {
    id: 'ghost-log', title: 'A Pegadinha do Tronco Fantasma', discovery: 'watch-the-background', cover: ['log', { bg: 'trail' }],
    proof: {
      shot: ['log', { bg: 'lake', flip: true }], before: `Onça ${logSure(LOG_ALBUM)}%`, after: (n) => `Só madeira ${n.wood ?? 100}%`,
      learned: 'Eu olho para o bicho, e não para o que está atrás dele.', you: '3 fotos do tronco trocadas por lugares novos.',
    },
    steps: [
      ghostLog, cleanBias,
      S('lume', 'Uau! Sem o tronco viciado, agora eu vejo que é só madeira.', 'Próxima fase', 'trail', [['log', 27, 19, 3], ['lume', 24, 58, 17, 'surpresa']], { mood: 'surpresa', end: true, before: [['log', 27, 19, 3], ['lume', 24, 58, 17, 'pensativa']] }),
    ],
  },
  {
    id: 'courage-button', title: 'O Botão de Coragem', discovery: 'saying-i-dont-know', cover: ['capybara', { bg: 'night', weather: 'fog' }],
    proof: {
      shot: ['dog', { bg: 'night', weather: 'night', blur: true, label: 'foto muito escura' }], before: 'Onça! (só 52%)', after: () => 'Não sei. Jaci, confere?',
      learned: 'Com pouca certeza, eu digo “não sei” e peço ajuda.', you: 'o limite que você ajustou e 2 fotos para revisão.',
    },
    steps: [
      S('jaci', 'Anoiteceu com névoa. Nem todo palpite merece virar alarme.', 'Ajustar limite', 'night', [['lume', 34, 60, 4, 'pensativa+ambar'], ['jaci-lamp', 74, 86, -3]], { fx: 'fog lamp' }),
      courageButton,
      S('jaci', 'Perfeito! Saber dizer “não sei” também é inteligência.', 'Próxima fase', 'night', [['jaci-lamp', 12, 84, -3], ['lume', 34, 56, 4, 'aliviada+ambar']], { fx: 'lamp', face: 'laugh', end: true, before: [['jaci-lamp', 12, 84, -3], ['lume', 34, 56, 4, 'pensativa+ambar']] }),
    ],
  },
  {
    id: 'clearing-reunion', title: 'O Reencontro na Clareira', discovery: 'people-review', cover: ['jaguar', { pose: 'lie', bg: 'clearing', weather: 'sun' }],
    proof: {
      shot: ['capybara', { bg: 'lake', weather: 'fog' }], before: 'Vai direto ao relatório', after: () => 'Espera a sua revisão',
      learned: 'Eu registro e sugiro. Você confere antes de valer.', you: '6 registros aprovados, corrigidos ou revisados.',
    },
    steps: [
      S('jaci', 'Última rodada! Revise os registros da Lume antes do reencontro.', 'Ver os registros', 'clearing', [['lume', 36, 60, 4, 'segura'], ['jaci-lens', 74, 86, -3]], { fx: 'fog', face: 'lens' }),
      S('lume', 'Prometo usar exemplos variados, olhar detalhes e pedir ajuda!', 'Auditar', 'clearing', [['lume', 50, 74, 4, 'segura']], { mood: 'segura', fx: 'fog' }),
      finalReview,
      S('lume', 'Estrela e Sombra na clareira! Meu diário ficou pronto.', 'Continuar', 'clearing', [['reunion', 40, 66, 5], ['lume', 86, 52, 4, 'empolgada']], { mood: 'empolgada', fx: 'lift meet' }),
      S('jaci', 'Missão cumprida! Você treinou uma IA cuidadosa e responsável.', 'Ver diário', 'clearing', [['jaci-badge', 13, 86, -3], ['lume', 35, 52, 4, 'orgulhosa']], { face: 'badge', end: true, before: [['jaci-badge', 13, 86, -3], ['lume', 35, 52, 4, 'pensativa']] }),
    ],
  },
];
