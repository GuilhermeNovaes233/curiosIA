/* Pieces of markup shared by the shell (app.js) and the phases (phases.js). */
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const asset = (name) => `assets/${name}.webp`;

/* ---------- Lume and the expressions on her visor ---------- */
const eye = (x, r, px = 0, py = 0, p = 0.55) => `<circle cx="${x}" r="${r}" fill="currentColor"/><circle cx="${x + px}" cy="${py}" r="${r * p}" fill="#0c3036"/><circle cx="${x + px - r * 0.22}" cy="${py - r * 0.24}" r="${r * 0.18}" fill="#fff"/>`;
const arc = (x, up = 1) => `<path d="M${x - 24} ${6 * up}Q${x} ${-26 * up} ${x + 24} ${6 * up}"/>`;
const smile = '<path d="M-26 36Q0 42 26 36Q22 64 0 64T-26 36Z" fill="currentColor"/>';
const blush = '<path d="M-94 34l-6 10M-82 34l-6 10M84 34l-6 10M96 34l-6 10" stroke-width="5"/>';
const spark = '<path d="M92 -58v20M82 -48h20" stroke-width="6"/>';
const FACES = {
  curiosa: `${eye(-58, 27, 5, -7)}${eye(58, 31, 5, -8)}<path d="M34 -50Q58 -66 82 -52M-80 -42Q-58 -50 -38 -44"/><circle cy="46" r="9" fill="currentColor"/>`,
  confiante: `${eye(-58, 28)}${eye(58, 28)}<path d="M-80 -48Q-58 -58 -40 -46M40 -46Q58 -58 80 -48"/>${smile}${blush}`,
  empolgada: `${arc(-58)}${arc(58)}${smile}${blush}${spark}`,
  semgraca: `${eye(-58, 25, -8, 9)}${eye(58, 25, -8, 9)}<path d="M-78 -46L-42 -38M78 -46L42 -38M-16 48Q-4 40 6 48T26 46"/>${blush}<path d="M104 -34q12 18 0 22q-12 -4 0 -22" fill="currentColor" stroke-width="2"/>`,
  confusa: `${eye(-58, 31, 0, 0, 0.42)}${eye(58, 21, 0, 0, 0.42)}<path d="M-82 -50Q-58 -62 -36 -48M38 -34L80 -42M-26 48q9 -12 18 0t18 0t18 0"/><path d="M96 -58q0 -14 13 -14t13 13q0 8 -12 14v7M110 -18v1" stroke-width="6"/>`,
  pensativa: `${eye(-58, 26, 9, -10)}${eye(58, 26, 9, -10)}<path d="M-78 -44Q-58 -50 -40 -42M40 -50Q58 -58 78 -48M-18 48L16 42"/><path d="M88 -56h1M104 -62h1M120 -66h1" stroke-width="9"/>`,
  surpresa: `${eye(-58, 33, 0, 0, 0.36)}${eye(58, 33, 0, 0, 0.36)}<path d="M-80 -54Q-58 -68 -38 -56M38 -56Q58 -68 80 -54"/><ellipse cy="48" rx="13" ry="16" fill="currentColor"/>`,
  aliviada: `${arc(-58, -1)}${arc(58, -1)}<path d="M-24 38Q0 60 24 38"/>${blush}`,
  orgulhosa: `${eye(-58, 28)}${arc(58)}<path d="M-26 38Q4 62 28 34"/>${blush}${spark}`,
  segura: `${eye(-58, 27)}${eye(58, 27)}<path d="M-82 -30H-34M34 -30H82M-20 44Q0 54 20 44"/>`,
};
/** Lume, with the expression drawn on her visor. `amber` is the visor of doubt; `drops`, a foggy lens. */
export function lumeBody(mood = 'confiante', o = {}) {
  const [face, tone] = mood.split('+');
  const drops = tone === 'gotas' ? '<g class="drops"><path d="M-104 -52q8 12 0 16q-8 -4 0 -16M-20 -66q9 14 0 19q-9 -5 0 -19M24 8q8 12 0 17q-8 -5 0 -17M100 20q8 12 0 16q-8 -4 0 -16M-92 44q7 10 0 14q-7 -4 0 -14"/></g>' : '';
  return `<span class="lume ${tone === 'ambar' ? 'amber' : ''} ${o.cls || ''}" ${o.style ? `style="${o.style}"` : ''}><img src="${asset('lume-base')}" alt=""><svg viewBox="0 0 476 687" aria-hidden="true"><g transform="translate(238 264) rotate(-5) scale(.92)"><g class="face">${FACES[face]}</g>${drops}</g></svg></span>`;
}

/* ---------- photos ---------- */
/** Everything that can show up in a photo: width and height from the ground, in percent, and its name. */
const THING = {
  jaguar: [76, 8, 'Estrela, a onça-pintada'], 'jaguar-stand': [64, 7, 'Estrela, a onça-pintada'], 'jaguar-sit': [60, 7, 'Estrela sentada'], 'jaguar-lie': [76, 8, 'Estrela deitada'],
  cub: [46, 7, 'Sombra, o filhote'], 'cub-sit': [35, 6, 'Sombra sentado'], 'cub-play': [50, 7, 'Sombra brincando'], armadillo: [56, 9, 'tatu'], 'armadillo-curl': [62, 9, 'tatu curvado'], capybara: [54, 7, 'capivara'],
  anteater: [76, 8, 'tamanduá'], cat: [38, 7, 'gato'], dog: [44, 7, 'cachorro'], log: [84, 12, 'tronco caído'],
};
const RATIO = { jaguar: 0.586, cub: 0.904, armadillo: 0.467, 'armadillo-curl': 0.504, capybara: 0.742, anteater: 0.453, dog: 0.89, cat: 0.99, log: 0.26 };
const WEATHER = { sun: 'com sol', shade: 'na sombra', rain: 'com garoa', fog: 'com névoa', night: 'no escuro' };

/** A photo of the trail. o: pose (sit, lie, stand, play, curl), bg, flip, zoom, x, weather, blur, branch, log (behind the animal), dark (silhouette). */
export function photo(kind, o = {}) {
  const file = o.pose ? `${kind}-${o.pose}` : kind, [w, y, name] = THING[file];
  const about = o.label || [name, o.weather && WEATHER[o.weather], o.blur && 'borrada', o.branch && 'atrás de um galho', o.log && 'na frente de um tronco'].filter(Boolean).join(', ');
  return `<figure class="photo ${o.weather || ''} ${o.bg?.startsWith('night') ? 'at-night' : ''} ${o.dark ? 'dark' : ''} ${o.blur ? 'blurry' : ''} ${o.cls || ''}" role="img" aria-label="Foto: ${esc(about)}"><div class="shot" style="background-image:url(assets/bg-${o.bg || 'trail'}.webp)">
    ${o.log ? `<img class="log" src="${asset('log')}" alt="">` : ''}<img class="${o.flip ? 'flip' : ''}" style="width:${w * (o.zoom || 1)}%;bottom:${y}%;${o.zoom > 1.4 ? '' : `max-height:${95 - y}%;`}left:${o.x ?? 50}%" src="${asset(file)}" alt="" draggable="false">${o.branch ? `<img class="branch" src="${asset('branch')}" alt="">` : ''}${o.weather ? '<i class="wx"></i>' : ''}</div>${o.more || ''}</figure>`;
}
/** The frame Lume draws around what she thinks she saw. */
export const frame = (text, tone, [x, y, w, h]) => `<b class="box ${tone}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"><span>${esc(text)}</span></b>`;
/** A magnifying glass over one detail of an animal: [x, y] in percent of its picture. */
export const lens = (kind, x, y, zoom, text) => `<span class="lens"><i><img src="${asset(kind)}" alt="" style="width:${zoom}%;left:${50 - (x * zoom) / 100}%;top:${50 - (y * zoom * RATIO[kind]) / 100}%"></i><b>${esc(text)}</b></span>`;

/** A big scene with the characters standing in it: [what, left %, height %, bottom %, flip or Lume's mood]. */
export const scene = (place, cast = [], fx = '') => `<div class="scene ${fx}" style="background-image:url(assets/scene-${place}.webp)">${cast.map(([k, x, h, y = 4, extra]) => (k === 'lume' ? lumeBody(extra, { cls: 'cast', style: `--h:${h};left:${x}%;bottom:${y}%` }) : `<img class="cast ${extra ? 'flip' : ''}" src="${asset(k)}" alt="" style="--h:${h};left:${x}%;bottom:${y}%">`)).join('')}${fx.includes('fog') || fx.includes('lift') ? '<i class="mist"></i><i class="mist two"></i>' : ''}${fx.includes('rain') ? '<i class="drizzle"></i>' : ''}${fx.includes('lamp') ? '<i class="lantern"></i>' : ''}</div>`;

/** What Jaci says, with the face she says it with: lamp (calm), laugh, think, lens, point or badge. */
export const jaci = (text, face = 'lamp') => ({ who: 'jaci', text, face });
export const faceOf = (face = 'lamp') => asset(`face-${face}`);
/** Jaci herself beside a photo, when there is room for her. */
export const guest = (pose) => `<img class="guest" src="${asset(`jaci-${pose}`)}" alt="">`;
export const lume = (text) => ({ who: 'lume', text });
export const head = (title, counter) => `<div class="stage-head"><h2 tabindex="-1">${esc(title)}</h2>${counter ? `<span class="counter">${esc(counter)}</span>` : ''}</div>`;
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** A photo that can be dragged, or tapped, into the album. */
export const card = (id, picture, o = {}) => `<button type="button" class="card ${o.cls || ''}" data-a="tap" data-v="${id}" ${o.off ? 'aria-disabled="true"' : `data-drag="${id}"`} ${o.pressed === undefined ? '' : `aria-pressed="${o.pressed}"`}>${picture}${o.text ? `<span>${esc(o.text)}</span>` : ''}</button>`;

/** What Lume wins in each phase: a small badge for her diary. */
const SKILL = {
  'labels-teach': ['Rótulos', '<path d="M4 5h8l8 8-7 7-9-8z"/><circle cx="8.5" cy="9" r="1.2"/>'],
  'mix-the-weather': ['Variedade', '<circle cx="9" cy="8" r="3.5"/><path d="M9 1.5v1.5M2.5 8H4M4.5 3.5l1 1M13.5 3.5l-1 1M8 19h9a3 3 0 0 0 0-6 5 5 0 0 0-9 1 2.5 2.5 0 0 0 0 5z"/>'],
  'shape-beats-color': ['Formato', '<path d="M12 11c4 0 6 3 6 6s-3 3-6 3-6 0-6-3 2-6 6-6z"/><circle cx="5" cy="10" r="1.8"/><circle cx="9.5" cy="5.5" r="1.8"/><circle cx="14.5" cy="5.5" r="1.8"/><circle cx="19" cy="10" r="1.8"/>'],
  'watch-the-background': ['Fundo', '<path d="M12 21v-6M12 15c-5 0-8-2-8-5s3-4 3-4 1-4 5-4 5 4 5 4 3 1 3 4-3 5-8 5z"/>'],
  'saying-i-dont-know': ['Não sei', '<path d="M4 4h16v12h-8l-5 5v-5H4z"/><path d="M10 8.5c0-2.5 4-2.5 4 0 0 1.5-2 1.5-2 3M12 13.5v.1"/>'],
  'people-review': ['Revisão', '<path d="M6 4h12v17H6zM9 2.5h6V6H9zM9 13l2.5 2.5L15.5 10"/>'],
};
export const skillName = (id) => SKILL[id][0];
export const skillIcon = (id) => `<svg class="skill-icon" viewBox="0 0 24 24" aria-hidden="true">${SKILL[id][1]}</svg>`;
/** The row of badges: the ones she has, the new one, and the ones still to come. */
export const skillRow = (ids, have, fresh) => `<ol class="skills">${ids.map((id) => `<li class="${id === fresh ? 'fresh' : have.has(id) ? 'on' : ''}" aria-label="${SKILL[id][0]}: ${have.has(id) || id === fresh ? 'aprendido' : 'ainda não'}">${skillIcon(id)}<span>${SKILL[id][0]}</span></li>`).join('')}</ol>`;
