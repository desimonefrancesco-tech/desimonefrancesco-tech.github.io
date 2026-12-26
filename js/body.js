/* The cell in the water and its nucleus, as lists of lines (format: see js/scenes.js). Radius 1, drawn from formulas. */
import { PHONE } from './graph-theme.js';
const { sin, cos, PI, hypot } = Math, TAU = PI * 2;
const rnd = (i, k) => { const x = sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const add = (a, b, t = 1) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t], unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const run = (out, n, at, look) => { for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n); out.push({ a: p.p ?? p, b: q.p ?? q, na: p.n, nb: q.n, ...(typeof look === 'function' ? look(i, n) : look) }); } };
const spot = i => { const y = 1 - (i % 97 + .5) / 48.5, q = i * 2.39996, s = Math.sqrt(Math.max(0, 1 - y * y)); return [cos(q) * s, y, sin(q) * s]; }; // evenly over a ball
// a soft ball: meridians and parallels, wobbling a little
function ball(out, meridians, parallels, n, look, wobble = .04, size = 1) {
  const skin = u => ({ p: u.map(x => x * size * (1 + wobble * sin(u[0] * 5 + 1) + wobble * sin(u[1] * 4 + 2) * cos(u[2] * 3))), n: u });
  for (let k = 0; k < meridians; k++) { const q = k / meridians * PI; run(out, n, t => skin([cos(t * TAU) * cos(q), sin(t * TAU), cos(t * TAU) * sin(q)]), look); }
  for (let k = 1; k <= parallels; k++) { const y = 1 - 2 * k / (parallels + 1), s = Math.sqrt(1 - y * y); run(out, n, t => skin([cos(t * TAU) * s, y, sin(t * TAU) * s]), look); }
}
export function cell() {
  const out = [];
  ball(out, PHONE ? 6 : 8, 2, PHONE ? 36 : 50, { o: 0 }, .055);
  ball(out, 5, 3, 30, { o: 1, l: .16 }, .04, .955); // the inner side of the wall
  for (let i = 0; i < 270; i++) { const u = spot(i * 7 % 97 + (i % 3) * .31), w = 1 + .055 * sin(u[0] * 5 + 1) + .055 * sin(u[1] * 4 + 2) * cos(u[2] * 3); out.push({ a: u.map(x => x * w), b: u.map(x => x * (w + .045)), na: u, nb: u, o: i % 5 ? 0 : 1, r1: 1.4 }); } // receptors
  for (let i = 0; i < 11; i++) { // mitochondria: a bean with folds inside
    const c = spot(i * 9 + 4).map(x => x * (.6 + rnd(i, 1) * .16)), d = unit([rnd(i, 2) - .5, rnd(i, 3) - .5, rnd(i, 4) - .5]), e = unit(cross(d, [.3, .9, .2])), f = cross(d, e), at = (u, v, w) => add(add(add(c, d, u * .13), e, v * .055), f, w * .055);
    for (let k = 0; k < 4; k++) { const q = k / 4 * PI; run(out, 18, t => at(cos(t * TAU), sin(t * TAU) * cos(q), sin(t * TAU) * sin(q)), { o: 1, l: .6 }); }
    run(out, 22, t => at(t * 1.6 - .8, .6 * sin(t * 40) * Math.sqrt(1 - (t * 1.6 - .8) ** 2), 0), { o: 1, l: .4 });
  }
  for (let k = 0; k < 7; k++) run(out, 34, t => { const q = -.4 + t * 2.4, r = .36 + k * .032 + .012 * sin(t * 25 + k); return [-cos(q) * r, sin(q) * r * .92, .1 * sin(t * 6 + k * .5)]; }, { o: 0, l: .42 }); // folded sheets beside the nucleus
  for (let i = 0; i < 46; i++) { const p = spot(i * 5 + 2).map(x => x * (.38 + rnd(i, 6) * .5)); out.push({ a: p, b: add(p, [.003, 0, 0]), o: i % 3 ? 0 : 1, l: .55, r0: 1.4 + rnd(i, 7) * 2.6 }); }
  return out;
}
/* The nucleus and the DNA are the same threads in the same order, so one unwinds into the other without breaking:
   the two wound threads, cut in stretches, are the strands of the helix; the half circles of the wall are its rungs. */
export const STRANDS = PHONE ? 9 : 15, RUNGS = 28, RUNG = 24, LONG = 6.6; // strands on each side, rungs, pieces of a rung, length of the helix
const fade = x => { const t = Math.min(1, Math.max(0, LONG / 2 - Math.abs(x))); return .62 * t * t * (3 - 2 * t); }, helix = (x, k) => [x, cos(x * 1.75 + k * PI) * .72, sin(x * 1.75 + k * PI) * .72];
export const strand = (k, s, n) => Array.from({ length: n }, (_, i) => {
  const p = j => { const x = (j / n - .5) * LONG, q = rnd(s, k + 1) * TAU + x * 1.6, w = .1 * Math.sqrt(rnd(s, k + 4)); return add(helix(x, k), [0, cos(q) * w, sin(q) * w]); }, a = p(i), b = p(i + 1);
  return { a, b, o: k, l: [fade(a[0]), fade(b[0])], f: i / n * 2 + s * .07 };
});
export const rung = (i, n) => { const x = (i - (RUNGS - 1) / 2) * .235, a = helix(x, 0), d = add(helix(x, 1), a, -1), l = fade(x) * .91; return Array.from({ length: n }, (_, j) => ({ a: add(a, d, j / n), b: add(a, d, (j + 1) / n), o: [j / n, (j + 1) / n], l, r0: j ? 0 : 2.4, r1: j < n - 1 ? 0 : 2.4 })); };
const sides = f => [0, 1].flatMap(k => Array.from({ length: STRANDS }, (_, s) => f(k, s)).flat());
export const dna = n => [...sides((k, s) => strand(k, s, n)), ...Array.from({ length: RUNGS }, (_, i) => rung(i, RUNG)).flat()];
export function nucleus(n) {
  const thread = (t, h) => { const q = t * TAU, r = .74; const p = [r * sin(q * 7 + h) * cos(q * 3 + h * 2), r * sin(q * 5 + 1.3 + h), r * cos(q * 6 + h) * cos(q * 2 + .4)], l = hypot(...p); return p.map(x => x * .84 * Math.tanh(l / .84) / (l || 1)); }; // never out of the wall
  const wound = (h, s) => { const out = []; run(out, n, v => { const t = (Math.floor(s / 3) + v) / (STRANDS / 3); return add(thread(t, h * 1.7), [sin(t * 90 + s % 3 * 2), cos(t * 80 + s % 3 * 2), sin(t * 70 + s % 3)], .014); }, i => ({ o: h, l: .62, f: i / n * 2 + s * .07 })); return out; };
  const wall = []; ball(wall, 9, 5, RUNG * 2, { o: 0, l: .3 }, .015);
  const halves = Array.from({ length: RUNGS }, (_, i) => wall.slice(i * RUNG, (i + 1) * RUNG)).sort((p, q) => p[RUNG / 2].a[1] - q[RUNG / 2].a[1]); // from the lowest up, like the rungs
  return [...sides(wound), ...halves.flat()];
}
