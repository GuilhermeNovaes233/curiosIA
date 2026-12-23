/* Lume's brain. Three small models that really learn from the album the student builds: nothing here
 * is scripted, so a bad album gives bad answers. */

/** What Lume can see of each animal's shape: tail, ears (round and up) and snout, from 0 to 1. */
export const SHAPE = { cub: [0.9, 0.95, 0.2], jaguar: [0.9, 0.9, 0.3], dog: [0.5, 0.1, 0.45], anteater: [1, 0.25, 1], capybara: [0, 0.45, 0.6], armadillo: [0.7, 0.5, 0.85] };
const distance = (a, b) => a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0);

/** Compares a shape with the album and answers with the closest name. */
export function recognize(look, album, blur = 0.34) {
  const score = {};
  for (const ex of album) score[ex.name] = Math.max(score[ex.name] || 0, Math.exp(-distance(look, ex.look) / (2 * blur ** 2)) + 1e-6);
  const [name, best] = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  return { name, sure: Math.min(99, Math.round((best / Object.values(score).reduce((a, b) => a + b, 0)) * 100)) };
}

/** Light of each kind of photo: brightness and mist. How sure is Lume in a weather, given the weathers she studied? */
const LIGHT = { sun: [1, 0], shade: [0.25, 0.1], rain: [0.5, 1] };
export function sureIn(weather, album) {
  const near = album.reduce((sum, w) => sum + Math.exp(-distance(LIGHT[weather], LIGHT[w]) / (2 * 0.35 ** 2)), 0);
  return Math.round((near / (near + 0.15)) * 100);
}

/** Is there a jaguar here? Logistic regression over two things Lume sees: the animal and the log.
 *  The log is big and always in the same place, so it is the easiest thing to memorize. */
const see = ({ animal, log }) => [animal ? 0.6 : 0, log ? 2 : 0];
const EMPTY = [{}, {}, {}]; // three photos of the forest with nobody in them
const sigmoid = (v) => 1 / (1 + Math.exp(-v));
export function learnJaguar(photos) {
  const data = [...photos.map((p) => ({ x: see(p), y: 1 })), ...EMPTY.map((p) => ({ x: see(p), y: 0 }))];
  let w = [0, 0];
  let b = 0;
  for (let step = 0; step < 4000; step++) {
    let g0 = 0, g1 = 0, gb = 0;
    for (const { x, y } of data) {
      const miss = sigmoid(w[0] * x[0] + w[1] * x[1] + b) - y;
      g0 += miss * x[0]; g1 += miss * x[1]; gb += miss;
    }
    w = [w[0] - 0.9 * (g0 / data.length), w[1] - 0.9 * (g1 / data.length)];
    b -= 0.9 * (gb / data.length);
  }
  return (p) => { const x = see(p); return Math.round(sigmoid(w[0] * x[0] + w[1] * x[1] + b) * 100); };
}
