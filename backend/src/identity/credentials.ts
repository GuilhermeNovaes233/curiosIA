import { randomInt } from 'node:crypto';

// Temporary passwords are read aloud and copied by 6 to 17-year-olds: a word plus
// four digits, no accents, no look-alike characters. They satisfy the pool policy
// (8+ characters, lowercase and numbers) and must be changed at the first sign-in.
const WORDS = [
  'robo', 'pixel', 'cometa', 'faisca', 'orbita', 'planeta', 'foguete', 'girafa', 'tucano', 'arara',
  'baleia', 'coruja', 'tatu', 'onca', 'jabuti', 'capivara', 'pipoca', 'banana', 'manga', 'caju',
  'nuvem', 'trovao', 'vulcao', 'galaxia', 'estrela', 'lua', 'sol', 'mapa', 'bussola', 'lanterna',
  'pirata', 'castelo', 'dragao', 'radar', 'sinal', 'codigo', 'enigma', 'tesouro', 'ponte', 'trilha',
];

export function temporaryPassword(): string {
  const word = WORDS[randomInt(WORDS.length)];
  // short words (lua, sol) get a fifth digit to reach 8 characters
  const length = Math.max(4, 8 - word.length);
  const digits = String(randomInt(10 ** length)).padStart(length, '0');
  return `${word}${digits}`;
}

/** "Ana Beatriz Lima" -> ana.lima, ana.lima2, ana.lima3, ... */
export function* usernameCandidates(name: string): Generator<string> {
  const words = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const base = (words.length > 1 ? `${words[0]}.${words.at(-1)}` : words[0] || 'aluno').slice(0, 20);
  yield base;
  for (let n = 2; ; n++) yield `${base.slice(0, 20 - String(n).length)}${n}`;
}
