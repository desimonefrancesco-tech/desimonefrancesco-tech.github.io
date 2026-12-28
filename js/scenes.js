/* One set of small lines behind the page. They start as the home map, come apart, and build the next picture as you scroll.
   Every [data-scene] element says what and where. Same nodes, lines and two colours as the map.
   The story: into the About planet, which is the Earth; down into the sea; a cell; its nucleus; the DNA; the person. The person at a desk, in a room, in a tower:
   the eye moves out to the city, where each job has its tower, and along the street to the right, where the schools have theirs. The towers fall in line and become the candles. The heart slides beside the spine, tied to it by its nerves; the eye moves back to all of it, one nerve
   for every certificate, then goes up to the brain with the skills; then the brain goes into the head of the person, traced from a picture, who stays while another arm arrives; the end is only the two arms.
   Drawn things have dark faces behind their lines (js/organs.js, js/figure.js), so what is behind stays hidden.
   Phones and small windows (tight): the picture stays behind the whole page and the text passes over it. */
import * as THREE from 'three';
import { PHONE } from './graph-theme.js';
import { COAST, LAND } from './earth.js';
import { SEA } from './sea.js';
import { cell as livingCell, nucleus, dna as helix, strand, rung, STRANDS, RUNGS, RUNG, LONG } from './body.js';
import { load, organ, net, register, painter, NOD } from './organs.js';
import { office, BUST, ME, DESK, backbone, BRAIN, HEART, inSpine } from './figure.js';
import { PORTRAIT } from './portrait.js';
import { ARM } from './arms.js';
import { POINTING } from './pointing.js';

const N = 18432, COLS = 1024, BLOCK = Math.ceil(N / COLS); // lines (the portrait with its room and city needs the most); size of the data texture
const { sin, cos, exp, min, max, abs, hypot, floor, ceil, PI } = Math, TAU = PI * 2;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const hash = (i, k) => { const x = sin(i * 127.1 + k * 311.7) * 43758.5453; return x - floor(x); };

/* ── Pictures: lists of lines { a, b, o, l, r0, r1, na, nb, f }
   a, b ends · o 0 grey, 1 orange (or one per end) · l brightness (none: from the normals na, nb) · r0, r1 size of the dots at the ends, -1 like the meshes · f place along a thread, for the light running on it */
const fromMesh = (name, change = p => p) => NODE_SHAPES[name].parts().flatMap(({ links }, o) => {
  const seen = new Set(), dot = p => (seen.has(p) ? 0 : (seen.add(p), -1)), at = p => change([p.x, p.y, p.z]);
  return links.map(([p, q]) => ({ a: at(p), b: at(q), o, l: p.light === undefined ? undefined : [p.light, q.light], r0: dot(p), r1: dot(q), na: p.n, nb: q.n }));
});
const circle = (c, r, n, look) => Array.from({ length: n }, (_, i) => { const p = k => [c[0] + cos(k / n * TAU) * r, c[1], c[2] + sin(k / n * TAU) * r]; return { a: p(i), b: p(i + 1), f: i / n, ...look }; });
const side = x => 1 / (1 + exp(-x * 9)); // half grey, half orange: the hybrid
// a traced picture { p nodes, l links, c strokes } as lines: a net, and the strokes over it. size: numbers for each point of a stroke
function trace({ p, l, c }, size, place, colour, net = .62) {
  const out = [], dots = new Set(), dot = i => (dots.has(i) ? 0 : (dots.add(i), -1));
  for (let i = 0; i < l.length; i += 2) { const a = p[l[i]], b = p[l[i + 1]]; out.push({ a: place(a), b: place(b), o: [colour(a), colour(b)], l: [a[3] * net, b[3] * net], r0: dot(l[i]), r1: dot(l[i + 1]) }); }
  for (const v of c) for (let i = 0; i + size * 2 <= v.length; i += size) { const a = v.slice(i, i + size), b = v.slice(i + size, i + size * 2); out.push({ a: place(a), b: place(b), o: [colour(a), colour(b)], l: [a[3], b[3]] }); }
  return out;
}
const drawn = (name, shape, tone) => { register(name, shape, tone); return shape.lines; }; // its faces are kept, its lines returned
const towers = () => { // and the street in front of them
  const out = ['skyline', 'campus'].flatMap(name => fromMesh(name, ([x, y, z]) => [x, y * 1.25 + .2, z])), y = -2.86, road = (x0, x1, z, l) => out.push({ a: [x0, y, z], b: [x1, y, z], o: 0, l });
  for (const z of [1.7, 3.1]) for (let x = -8; x < 13.5; x += 1.8) road(x, x + 1.8, z, .5);
  for (let x = -7.8; x < 13.4; x += .9) road(x, x + .45, 2.4, .6);
  for (let x = -7.1; x < 13.5; x += 1.8) { out.push({ a: [x, y, 1.62], b: [x, y + .8, 1.62], o: 0, l: .5 }, { a: [x, y + .8, 1.62], b: [x, y + .82, 1.85], o: 1, l: .8, r1: 2 }); } // lamps
  return out;
};
const PLACE = [[-7.2, .4], [-5.5, -.5], [-3.7, .5], [-2.1, -.4], [0, .3], [2.1, -.5], [3.9, .5], [5.6, -.4], [7.2, .4], [9, -.4], [10.8, .4], [12.5, -.4]], STEP = 1.35; // where the twelve towers stand; the distance between two candles
// the spine follows the list of certificates: two columns beside it. tight: little room, the text comes first and every picture stays behind it (the same condition is in scenes.css)
const list = document.querySelectorAll('.cert-card').length, tight = matchMedia('(max-width: 999px), (max-height: 619px)');
const SPINE = { top: .1, tall: 2.45 + list };
// one tower for each job, by where it stands: SFC MoRe, JEMORE, MoRe Modena Racing, Errevi
const JOBS = { 'exp-sfc': [-.95, .95], 'exp-jemore': [1.3, 2.9], 'exp-mmr': [-2.9, -1.3], 'exp-errevi': [-6.25, -4.75] };
// and the towers of the schools, which stay lit together; the eye leans towards the one you are reading
const SCHOOLS = { 'edu-unimore': 10.1, 'edu-datalab': 10.7, 'edu-pascal': 11.3 }, LIT = [8, 13.4], isCity = name => name === 'skyline' || name === 'campus';
// the five groups of skills on five places of the brain
const GROUPS = [['01 Finanza', '01 Finance'], ['02 Dati', '02 Data'], ['03 Codice', '03 Code'], ['04 Digitale', '04 Digital'], ['05 Soft skills', '05 Soft skills']];
const AREAS = [[.45, .3, .85], [.55, .62, .2], [.6, .3, -.55], [.68, -.12, .3], [.5, -.2, -.6]];
// a point of the globe: longitude and latitude in degrees, 0° 0° facing you
const globe = (lon, lat, r = 1) => { const a = lon * PI / 180, b = lat * PI / 180; return [cos(b) * sin(a) * r, sin(b) * r, cos(b) * cos(a) * r]; };
const DIVE = [11.6, 39.9]; // the Tyrrhenian Sea, between Sardinia and Naples
// one heartbeat every quarter of the line: a small wave, the spike, a wider wave
const pulse = f => { const q = f * 4 % 1, bump = (m, w, h) => h * exp(-(((q - m) / w) ** 2)); return [-8.4 + f * 16.8, -4.4 + bump(.3, .035, .28) + bump(.44, .012, -.35) + bump(.475, .014, 1.9) + bump(.51, .013, -.6) + bump(.68, .05, .42), -.6]; };
const beat = t => 1 + .035 * exp(-((((.5 + t * .1) * 4 - .475) % 1 + 1) % 1) * 7);
const thump = t => { const q = t / 1.05 % 1; return exp(-(((q - .08) / .05) ** 2)) + .55 * exp(-(((q - .27) / .06) ** 2)); }; // the heart: strong, weak, rest
const CUT = floor((N - RUNGS * RUNG) / STRANDS / 2); // pieces of each strand of the DNA
const SCENES = {
  dna: { fit: r => r.height / 5.2, screen: true, stand: PHONE ? 1.42 : 1.15, wheel: .0032, roll: .2, push: 1, halo: .55, woven: true, lines: () => helix(CUT) },
  // the drawn towers and candles: rigid, they only turn a little to the left and right with the pointer
  // one drawing for the portrait, the room around it and the city around that. town: how many of these layers are there
  self: { same: 'office', organ: 'office', solid: true, town: 0, after: .25, fit: r => min(r.width / 2.7, r.height / 3.05) / BUST, screen: true, focus: ME, sway: .1, follow: .2, push: .3, halo: .4 }, // on its own, before the eye moves away
  room: { same: 'office', organ: 'office', solid: true, town: 1, fit: r => (PHONE ? r.width / .62 : min(r.width / .95, r.height / .6)), screen: true, focus: DESK, yaw: -.42, pitch: .42, sway: .06, follow: .12, halo: .15 },
  skyline: { same: 'office', organ: 'office', solid: true, fit: r => min(r.width / 16.8, r.height / 7), yaw: -.5, pitch: .16, follow: .2, halo: .1 },
  office: { lines: () => drawn('office', office(towers(), trace(PORTRAIT, 4, v => v.slice(0, 3), v => side(v[0])), PORTRAIT, side)) },
  // the same city, further to the right: the three schools. Tight: from closer by, and the view goes down to the street while you read
  campus: { same: 'office', organ: 'office', solid: true, fit: r => (PHONE ? r.width / 5 : tight.matches ? min(r.width / 5.6, r.height / 6) : min(r.width / 7.2, r.height / 7.4)), yaw: -.42, pitch: .1, sway: .04, follow: .2, halo: .12 },
  candles: { get after() { return tight.matches ? -.1 : -.15; }, get span() { return tight.matches ? .8 : .6; }, fit: r => min(r.width / 17.6, r.height / 9), yaw: -.35, pitch: .1, follow: .3, halo: .1, beat: true, lines: () => [...fromMesh('candles', ([x, y, z]) => [x, y * 1.5, z]),
    ...[-2.3, 0, 2.3, 4.6].map(y => ({ a: [-8.4, y, -.6], b: [8.4, y, -.6], o: 0, l: .12 })),
    ...Array.from({ length: 280 }, (_, i) => ({ a: pulse(i / 280), b: pulse((i + 1) / 280), o: 1, l: .8, f: i / 280 }))] }, // the light that runs along it sets the beat
  // one drawing for the whole ending: the person, and the other arm. gap: how far that arm still is. The person stays while it arrives, then the eye closes in on the two arms
  guide: { same: 'meeting', gap: 45, stay: true, span: .7, get after() { return tight.matches ? -.15 : -.55; }, // the person is whole before the title of the languages is in the middle
    fit: r => min(r.width / 18.9, r.height / 12), focus: [-9.3, .5, 0], sway: .05, push: .35, halo: .3, bright: 1.6 },
  reach: { same: 'meeting', gap: 6, fit: r => (PHONE ? r.width / 25 : min(r.width / 34, r.height / 14)), screen: true, focus: PHONE ? [-5.4, .3, 0] : [-3, .3, 0], push: .35, halo: .3, bright: 1.6 },
  hands: { same: 'meeting', gap: 0, crop: 1, fit: r => (PHONE ? r.width / 14 : min(r.width / 25, r.height / 6.3)), focus: [0, 0, 0], push: .35, halo: .3, bright: 1.6 }, // close on the two arms, the person fades out
  meeting: { lines: () => { // both traced from pictures; the fingertips meet at 0. Skin and jacket orange, shirt and the other arm grey
    const TIP = [9.9, -.52], mine = v => [min(-.01, v[0] - TIP[0]), v[1] - TIP[1], v[2]], other = v => [max(.01, .06 + v[0] * .413), (v[1] - .32) * .413, v[2] * .4];
    const out = [...trace(POINTING, 5, mine, v => v[4]), ...trace(ARM, 4, other, () => 0)];
    for (const [x, y] of POINTING.b) { const a = mine([x, y, 1.1]); out.push({ a, b: [a[0] + .001, a[1], a[2]], o: 1, l: .9, r0: PHONE ? 1.6 : 2.4 }); }
    return out;
  } },
  heart: { span: 1.1, organ: 'heart', solid: true, thumps: true, fit: r => min(r.width, r.height) / 2.2, yaw: -.15, pitch: .1, sway: .35, follow: .4, halo: .2, lines: () => net('heart').lines },
  // the same drawing as the spine: the eye arrives at its top, and goes around it
  brain: { same: 'spine', organ: 'spine', solid: true, span: .75, get after() { return tight.matches ? -.15 : -.2; }, fit: r => min(r.width / 2.4, r.height / 2.1) / BRAIN.big, get focus() { return [0, BRAIN.top, 0]; }, yaw: PI - .95, pitch: .16, sway: .28, follow: .4, halo: .2, labels: () => AREAS.map((p, i) => ({ p: () => inSpine(p), t: GROUPS[i], main: true, from: () => inSpine([0, .1, 0]) })) },
  spine: { same: 'spine', organ: 'spine', solid: true, fit: r => (tight.matches ? min((r.height - 100) / SPINE.tall, r.width / 8) : r.height / SPINE.tall), get screen() { return tight.matches; }, get rise() { return tight.matches ? -.06 : -.02; }, focus: [0, SPINE.top - SPINE.tall / 2, 0], halo: .25, lines: () => drawn('spine', backbone(list, net('brain'), organ('heart') && net('heart').pos)) },
  nucleus: { fit: r => min(r.width, r.height) * .38, screen: true, solid: true, spin: .12, push: .5, halo: .35, woven: true, lines: () => nucleus(CUT) },
  cell: { halo: .35, lines: livingCell },
  earth: { halo: .25, lines: () => {
    const out = [], edge = (a, b, look) => out.push({ a, b, na: a, nb: b, ...look }), skip = PHONE ? 4 : 1;
    for (const line of COAST) for (let i = 0; i + 3 < line.length; i += 2) edge(globe(line[i] / 10, line[i + 1] / 10), globe(line[i + 2] / 10, line[i + 3] / 10), { o: 0 });
    for (let i = 0; i < LAND.length; i += 2 * skip) { const p = globe(LAND[i] / 10, LAND[i + 1] / 10); edge(p, p.map(v => v * 1.004), { o: 1, r0: PHONE ? 1.2 : 1.5 }); }
    const net = PHONE ? 15 : 7.5; // meridians and parallels, barely there: the light is in the length of the normal
    if (!PHONE) for (let lat = -60; lat <= 60; lat += 30) for (let lon = -180; lon < 180; lon += net) out.push({ a: globe(lon, lat), b: globe(lon + net, lat), o: 0, l: .1 });
    return out;
  } },
  // between two pictures: almost nothing, a few specks across the screen
  dust: { fit: () => innerHeight / 2, screen: true, halo: 0, lines: () => Array.from({ length: N }, (_, i) => { const a = [(hash(i, 1) - .5) * 5, (hash(i, 2) - .5) * 2.2, 0]; return { a, b: [a[0] + .004, a[1], 0], o: +(hash(i, 3) < .5), l: i % 44 ? 0 : .5, r0: i % 44 ? 0 : 1.3 }; }) },
  map: { fit: () => 1, halo: .2, push: .6 }, // read from the real map, in pixels
};
for (const [name, rise] of Object.entries({ self: 0, room: 0, skyline: .17, campus: .1, candles: .17, heart: .15, brain: .15, guide: .13, hands: .17 })) { // tight: behind the page, the wide ones in the clear stretch above the titles
  const s = SCENES[name], { screen, fit } = s;
  Object.defineProperties(s, { screen: { get: () => screen || tight.matches }, rise: { get: () => (tight.matches ? rise - (innerWidth > 600 ? .05 : 0) : 0) }, fit: { value: r => fit(tight.matches && !screen ? { ...r, height: .45 * r.height } : r) } });
}

/* exactly N lines: long ones are cut into pieces, so the picture looks the same but can come apart.
   slots: which line each piece belongs to, and where it starts and ends along it */
function pack(lines, woven) { // woven: already N or fewer pieces, in the order that keeps the threads whole
  if (lines.length > N) console.warn(`${lines.length} lines, only ${N} fit: the last ones are missing`);
  const len = lines.map(({ a, b }) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])), cuts = lines.map(() => 1);
  let left = woven ? 0 : N - lines.length;
  if (left > 0) { const total = len.reduce((s, v) => s + v, 0); lines.forEach((_, i) => { const n = floor(left * len[i] / total); cuts[i] += n; }); left = N - cuts.reduce((s, v) => s + v, 0); for (let i = 0; left > 0; i = (i + 1) % lines.length, left--) cuts[i]++; }
  const slots = [];
  lines.forEach((s, i) => { for (let k = 0; k < cuts[i] && slots.length < N; k++) slots.push({ i, t0: k / cuts[i], t1: (k + 1) / cuts[i], x: mix(s.a[0], s.b[0], k / cuts[i]) }); });
  if (!woven) { let lo = Infinity, hi = -Infinity; for (const { x } of slots) { lo = min(lo, x); hi = max(hi, x); }
  slots.forEach((s, n) => { s.key = (s.x - lo) / (hi - lo || 1) + hash(n, 8) * .12; }); slots.sort((p, q) => p.key - q.key); } // left to right, so neighbours fly together
  const data = new Float32Array(COLS * BLOCK * 5 * 4), put = (n, row, x, y, z, w) => { const j = cell(n, row); data[j] = x; data[j + 1] = y; data[j + 2] = z; data[j + 3] = w; };
  slots.forEach(({ i, t0, t1 }, n) => {
    const s = lines[i], [o0, o1] = two(s.o), [l0, l1] = two(s.l ?? -1), n0 = s.na ?? FRONT, n1 = s.nb ?? n0;
    for (const [row, t] of [[0, t0], [1, t1]]) {
      put(n, row, mix(s.a[0], s.b[0], t), mix(s.a[1], s.b[1], t), mix(s.a[2], s.b[2], t), mix(o0, o1, t));
      put(n, row + 2, mix(n0[0], n1[0], t), mix(n0[1], n1[1], t), mix(n0[2], n1[2], t), mix(l0, l1, t));
    }
    put(n, 4, t0 ? 0 : s.r0 ?? 0, t1 < 1 ? 0 : s.r1 ?? 0, s.f ?? -1, s.far ?? 0);
  });
  return { data, slots };
}
const FRONT = [0, 0, 1], two = v => (Array.isArray(v) ? v : [v, v]), cell = (n, row) => ((floor(n / COLS) + row * BLOCK) * COLS + n % COLS) * 4;
// the map keeps turning while it comes apart: same pieces, new places
const follow = (data, slots, lines) => slots.forEach(({ i, t0, t1 }, n) => { const { a, b } = lines[i], p = cell(n, 0), q = cell(n, 1); data[p] = mix(a[0], b[0], t0); data[p + 1] = mix(a[1], b[1], t0); data[q] = mix(a[0], b[0], t1); data[q + 1] = mix(a[1], b[1], t1); });
const textures = {};
const toTexture = data => { const t = new THREE.DataTexture(data, COLS, BLOCK * 5, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
const texture = (name, own = SCENES[name].same ?? name) => textures[own] ??= toTexture(pack(SCENES[own].lines(), SCENES[own].woven).data);
// pieces of a thread into the slots of a group of lines, one after the other. d: the measure that says which way each line runs
function lay(out, group, pieces, d) {
  const ends = group.flatMap(g => (g[d] < 0 ? [g.b, g.a] : [g.a, g.b])), way = j => { const near = ends.slice(max(0, j * 2 - 13), j * 2 + 13); return [0, 1, 2].map(c => near.reduce((s, v) => s + v[c], 0) / near.length); };
  group.forEach((g, i) => { const s = { ...pieces[i], na: way(i), nb: way(i + 1) }; out[g.n] = g[d] < 0 ? { ...s, a: s.b, b: s.a, na: s.nb, nb: s.na, o: [...two(s.o)].reverse(), l: [...two(s.l)].reverse(), r0: s.r1, r1: s.r0 } : s; });
}
/* The heartbeat as many threads lying on one another, each in the slots of one level of the heart: the line winds around it, from the back to the front and to the back again. */
function wound() {
  const { data } = texture('heart').image, out = Array(N).fill({ a: [0, 0, 0], b: [0, 0, 0], o: 1, l: 0 }), all = [], LEVELS = 24;
  for (let n = 0; n < N; n++) { const p = cell(n, 0), q = cell(n, 1), a = [...data.subarray(p, p + 3)], b = [...data.subarray(q, q + 3)], x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2; if (data[cell(n, 2) + 3]) all.push({ n, a, b, y: a[1] + b[1], turn: Math.atan2(x, z), dt: z * (b[0] - a[0]) - x * (b[2] - a[2]) }); }
  all.sort((p, q) => p.y - q.y);
  for (let k = 0; k < LEVELS; k++) {
    const level = all.slice(floor(k * all.length / LEVELS), floor((k + 1) * all.length / LEVELS)).sort((p, q) => p.turn - q.turn), m = level.length;
    lay(out, level, level.map((_, i) => ({ a: pulse(i / m), b: pulse((i + 1) / m), o: 1, l: k ? .012 : .8, f: i / m })), 'dt'); // only one is seen while they are together
  }
  return toTexture(pack(out, true).data);
}
const NECK = () => { const { big, top } = BRAIN; return top - .64 * big; }; // the skills keep the brain and its stem, no vertebra
/* The DNA once more, cut so that each piece is already in the slot of the line of the portrait it will become. The grey strands open into the left half, the orange ones
   into the right half: each is a column of the portrait from the bottom up, as the helix stands. The rungs become level rows through the middle.
   In the place of the normals, which threads do not use: where each end passes while the thread is still whole. */
function unwound() {
  const { data } = texture('self').image, dark = { a: [0, 0, 0], b: [0, 0, 0], o: 0, l: 0 }, out = Array(N).fill(dark), all = [];
  for (let n = 0; n < N; n++) { const p = cell(n, 0), q = cell(n, 1), v = cell(n, 2), far = data[cell(n, 4) + 3]; if (far <= 0 && data[v + 3]) all.push({ n, a: [...data.subarray(p, p + 3)], b: [...data.subarray(q, q + 3)], x: (data[p] + data[q]) / 2 - ME[0], y: (data[p + 1] + data[q + 1]) / 2, dx: data[q] - data[p], dy: data[q + 1] - data[p + 1] }); }
  const share = (list, k, n) => list.slice(floor(k * list.length / n), floor((k + 1) * list.length / n));
  all.sort((p, q) => abs(p.x) - abs(q.x)); const middle = all.splice(0, RUNGS * RUNG).sort((p, q) => p.y - q.y);
  for (let i = 0; i < RUNGS; i++) { const row = share(middle, i, RUNGS).sort((p, q) => p.x - q.x); lay(out, row, rung(i, row.length), 'dx'); }
  for (const k of [0, 1]) { const half = all.filter(g => g.x > 0 === !!k); for (let s = 0; s < STRANDS; s++) { const column = share(half, s, STRANDS).sort((p, q) => p.y - q.y); lay(out, column, strand(k, s, column.length), 'dy'); } }
  return toTexture(pack(out, true).data);
}

/* The candles once more, cut so that each piece is already in the slot of a line of the city: tower after tower, from the bottom up, becomes candle after candle.
   What is not a tower fades where it is (far 0), and its slots draw the heartbeat. */
function lined() {
  const { data } = texture('campus').image, groups = PLACE.map(() => []), rest = [], out = Array(N).fill({ a: [0, 0, 0], b: [0, 0, 0], o: 0, l: 0, far: 0 }), candles = PLACE.map(() => []), other = [];
  for (let n = 0; n < N; n++) {
    const p = cell(n, 0), q = cell(n, 1), x = (data[p] + data[q]) / 2, z = (data[p + 2] + data[q + 2]) / 2, i = PLACE.findIndex(c => abs(c[0] - x) < .87 && abs(c[1] - z) < .87);
    (data[cell(n, 4) + 3] === 2 && data[cell(n, 2) + 3] && i >= 0 ? groups[i] : rest).push({ n, y: data[p + 1] + data[q + 1], d: [0, 1, 2].map(k => data[q + k] - data[p + k]) });
  }
  for (const l of SCENES.candles.lines()) (l.na ? candles[clamp(Math.round((l.a[0] + l.b[0]) / 2 / STEP + 5.5), 0, 11)] : other).push(l);
  const lay = (slots, lines, far) => {
    while (slots.length < lines.length) slots.push(rest.pop());
    const len = lines.map(l => hypot(l.a[0] - l.b[0], l.a[1] - l.b[1], l.a[2] - l.b[2])), total = len.reduce((s, v) => s + v, 0), spare = slots.length - lines.length; let k = 0, sum = 0;
    lines.forEach((l, j) => {
      const from = floor(spare * sum / total); sum += len[j]; const n = 1 + (j === lines.length - 1 ? spare : floor(spare * sum / total)) - from, [o0, o1] = two(l.o), [l0, l1] = two(l.l ?? -1), at = t => [0, 1, 2].map(c => mix(l.a[c], l.b[c], t));
      for (let i = 0; i < n; i++) {
        const g = slots[k++], u = i / n, v = (i + 1) / n, a = at(u), b = at(v), e = { a, b, o: [mix(o0, o1, u), mix(o0, o1, v)], l: [mix(l0, l1, u), mix(l0, l1, v)], na: l.na, nb: l.nb, r0: i ? 0 : l.r0, r1: i < n - 1 ? 0 : l.r1, f: l.f, far };
        out[g.n] = g.d[0] * (b[0] - a[0]) + g.d[1] * (b[1] - a[1]) + g.d[2] * (b[2] - a[2]) < 0 ? { ...e, a: b, b: a, o: e.o.reverse(), l: e.l.reverse(), na: l.nb, nb: l.na, r0: e.r1, r1: e.r0 } : e;
      }
    });
  };
  candles.forEach((lines, i) => lay(groups[i].sort((p, q) => p.y - q.y), lines.sort((p, q) => p.a[1] + p.b[1] - q.a[1] - q.b[1]), .25));
  lay(rest.splice(0, 1200), other, 0);
  return toTexture(pack(out, true).data);
}

const SHARED = `precision highp float; uniform sampler2D uA, uB; uniform mat4 uMa, uMb; uniform vec2 uSize, uPush, uLight, uHalo; uniform vec3 uMouse; uniform float uP, uTime, uDeep, uTown, uCrop, uWeave, uSink; uniform vec2 uGap, uRow[12]; uniform vec4 uSpot, uShow, uPulse; // show: from which height to which height the spine is there, the height you are reading, and how much that is lit · weave: 1 the next picture is the DNA, 2 this one is, 3 the towers become the candles, 4 this one is the heartbeat · sink: the candles go down into the line of the heartbeat · deep: lines behind the faces are hidden · gap: how far the other arm still is · crop: how much of the person's body is gone · spot: from, to, how much, on which picture
  ${NOD} attribute float aId; varying float vOrange, vAlpha, vWarm;
  float rnd(float n) { return fract(sin(n * 91.7) * 4375.5); }
  vec4 get(sampler2D s, int row) { int i = int(aId); return texelFetch(s, ivec2(i % ${COLS}, i / ${COLS} + row * ${BLOCK}), 0); }
  float light(vec4 n, mat4 m, float z) { // meshes: the side facing you is brighter; threads: what is nearer; under -1: bright at the edge, faint inside
    float nz = normalize(mat3(m) * n.xyz).z; if (n.w < -1.) return (nz > 0. ? .22 + .5 * pow(1. - nz, 1.5) : .5) * (-n.w - 1.); return n.w < 0. ? (nz > 0. ? .4 + nz * .6 : .07) * -n.w : n.w * mix(.45, 1., smoothstep(-.8, .8, z)); }
  int tower(vec3 p) { int k = 0; float best = 1e9; for (int i = 0; i < 12; i++) { float d = abs(p.x - uRow[i].x); if (d < best) { best = d; k = i; } } return k; }
  float dim(float far, float away) { return far < -.75 ? 1. - .68 * away : far < -.6 ? 1. - .5 * away : far < 0. ? 1. + .8 * away : 1.; } // the fine net of the portrait goes as you move away
  float travel(int end) { float t; if (uWeave == 3.) t = clamp((uP - .45 - .015 * float(tower(get(uA, end).xyz))) / .38, 0., 1.); else if (uWeave > 0.) { float x = (uWeave < 1.5 ? get(uB, end) : get(uA, end)).x; t = clamp(uP * 1.45 - .45 * clamp(x / (uWeave == 4. ? 16.8 : ${LONG.toFixed(1)}) + .5, 0., 1.), 0., 1.); } // threads: the same moment for ends that touch
    else t = clamp(uP * 1.55 - rnd(aId) * .3 - aId / ${N}. * .25, 0., 1.); return t * t * (3. - 2. * t); }
  float spot(inout vec4 p, float on) { float here = step(uSpot.x, p.x) * step(p.x, uSpot.y); p.w = mix(p.w, here, uSpot.z * on); return mix(1., mix(.4, 1.3, here), uSpot.z * on); }
  vec3 place(int end, float e, out float orange, out float a) {
    vec4 q = get(uB, end), k = get(uB, end + 2), p = q, n = k; q.x += uGap.y * step(0., q.x); if (uSink > 0.) q.y = mix(q.y, -4.4, smoothstep(0., 1., uSink * 1.6 - .6 * (q.x / 16.8 + .5))); bool moving = uP < 1.; if (moving) { p = get(uA, end); p.x += uGap.x * step(0., p.x); n = get(uA, end + 2); }
    float sa = spot(p, uSpot.w < 1.5 ? 1. - uSpot.w : 0.), sb = spot(q, uSpot.w > .5 && uSpot.w < 1.5 ? 1. : 0.); if (!moving) sa = sb; if (uSink > 0. && get(uB, 4).z >= 0.) sb = 0.; sb *= smoothstep(uShow.x - .5, uShow.x, q.y) * (1. - smoothstep(uShow.y - .9, uShow.y, q.y)) * mix(1., mix(.62, 1.35, exp(-pow((q.y - uShow.z) / .8, 2.))), uShow.w); if (uPulse.w > 0.) { float gone = distance(q.xy, uPulse.xy) - uPulse.z; sb *= (1. - smoothstep(-1.2, 0., gone)) * (1. + 2.2 * exp(-pow((gone + 1.4) / 1.1, 2.))); } if (uCrop > 0.) sb *= mix(1., smoothstep(-10.4, -7., q.x), uCrop); float far = get(uB, 4).w; if (far > 0.) sb *= smoothstep(far - 1., far, uTown); float away = smoothstep(0., .8, uTown); sb *= dim(far, away); if (moving && uWeave != 2.) sa *= dim(get(uA, 4).w, 1.); // what is around appears as you move away

    vec3 Q = (uMb * vec4(far < .5 ? nod(q.xyz) : q.xyz, 1.)).xyz, P = moving ? (uMa * vec4(p.xyz, 1.)).xyz : Q, r = mix(P, uWeave == 2. || uWeave == 4. ? mix((uMb * vec4(n.xyz, 1.)).xyz, Q, smoothstep(.62, 1., e)) : Q, e); // the thread stays whole, and opens into the portrait only at the end
    float m = sin(3.14159 * e), s = rnd(aId + .5) * 6.283; orange = mix(p.w, q.w, e); if (far < 0.) orange = mix(orange, far > -.4 || abs(far + .9) < .03 ? 0. : 1., away * .95);
    a = mix(light(n, uMa, P.z / uMa[3].w) * uLight.x * sa, light(k, uMb, Q.z) * uLight.y * sb, uWeave == 2. ? smoothstep(.62, 1., e) : uWeave == 4. ? smoothstep(0., .3, e) : e) + (uWeave > 0. ? 0. : m * .12 * max(uLight.x, uLight.y));
    if (uWeave == 3.) { // first the towers fall in line, slimmer, then each one becomes its candle; the rest fades out and the heartbeat fades in
      if (far > .1) { int i = tower(p.xyz); vec3 c = vec3(uRow[i].x, -2.86, uRow[i].y), w = p.xyz - c; float up = smoothstep(0., .5, uP); w.xz *= mix(1., .55, up); r = mix(mix(P, (uMb * vec4(vec3((float(i) - 5.5) * ${STEP}, -2.86, 0.) + w, 1.)).xyz, up), Q, e); }
      else { r = uP < .4 ? P : Q; a = uP < .4 ? light(n, uMa, P.z / uMa[3].w) * uLight.x * sa * smoothstep(.25, 0., uP) : light(k, uMb, Q.z) * uLight.y * sb * smoothstep(.75, 1., uP); orange = uP < .4 ? p.w : q.w; }
    } else if (uWeave > 0.) { vec4 h = uWeave < 1.5 ? q : p; r.xy += m * uSize.y * .075 * (h.w * 2. - 1.) * sin(h.x * 1.9 + uTime * .7 + e * 3.) * vec2(1., -.35); } else // the two sides cross and cross again on their way
    r.xy += m * uSize.y * vec2(cos(s) * .1 + sin(uTime * .6 + s) * .02, sin(s) * .13 + cos(uTime * .5 + s) * .02) * (.4 + rnd(aId + 9.)); // comes apart
    vec2 d = r.xy - uMouse.xy; float f = exp(-dot(d, d) / 9000.) * uMouse.z; vWarm = exp(-dot(d, d) / 26000.) * uMouse.z;
    r.xy += (d * .5 + vec2(-d.y, d.x) * .28) * f * mix(uPush.x, uPush.y, e); return r; }`;
const SHADE = `uniform vec3 uGrey, uOrange, uHot; varying float vOrange, vAlpha, vWarm; vec3 ink() { return mix(mix(uGrey, uOrange, vOrange), uHot, vWarm * .8); }`; // the pointer carries a warm light
const uniforms = { uA: { value: null }, uB: { value: null }, uMa: { value: new THREE.Matrix4() }, uMb: { value: new THREE.Matrix4() }, uSize: { value: new THREE.Vector2() }, uPush: { value: new THREE.Vector2() },
  uLight: { value: new THREE.Vector2() }, uHalo: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector3() }, uP: { value: 0 }, uTime: { value: 0 }, uDpr: { value: 1 }, uGrow: { value: 1 }, uDeep: { value: 0 }, uGap: { value: new THREE.Vector2() }, uTown: { value: 2 }, uTurn: { value: new THREE.Matrix3() }, uNeck: { value: new THREE.Vector4(ME[0], ME[1] - .15 * BUST, ME[2] - .05 * BUST, 0) }, uCrop: { value: 0 }, uWeave: { value: 0 }, uSink: { value: 0 }, uRow: { value: PLACE.map(c => new THREE.Vector2(...c)) }, uSpot: { value: new THREE.Vector4(0, 0, 0, 2) }, uShow: { value: new THREE.Vector4(-99, 99, 0, 0) }, uPulse: { value: new THREE.Vector4() },
  uGrey: { value: new THREE.Color() }, uOrange: { value: new THREE.Color() }, uHot: { value: new THREE.Color() } };
const flat = { uniforms, transparent: true, depthWrite: false };
const lineMat = new THREE.ShaderMaterial({ ...flat, side: THREE.DoubleSide,
  vertexShader: `${SHARED} attribute vec2 aCorner; varying float vSide, vHalo;
    void main() { float e = travel(0), e1 = travel(1), o0, o1, a0, a1, w; vec3 a = place(0, e, o0, a0); w = vWarm; vec3 b = place(1, e1, o1, a1); e = mix(e, e1, aCorner.x); vWarm = mix(w, vWarm, aCorner.x);
      vec2 d = b.xy - a.xy; d /= max(length(d), 1e-4); vOrange = mix(o0, o1, aCorner.x);
      float l = mix(a0, a1, aCorner.x), f = mix(get(uA, 4).z, get(uB, 4).z, step(.5, e));
      float run = f < 0. ? step(.996, fract(rnd(aId + 3.) + uTime * .05)) : smoothstep(.06, 0., abs(fract(f - uTime * .1) - .5)); // light running along
      vAlpha = (.02 + .5 * min(l, 1.)) * smoothstep(0., .05, l) * (1. + run * .9 + vWarm * .8); vHalo = mix(uHalo.x, uHalo.y, e);
      float top = min(1., (.02 + .5 * min(max(a0, a1), 1.)) * 3.4); // the glow is drawn only as far as a screen can show it
      vSide = aCorner.y * clamp(sqrt(max(0., log(max(vHalo * .22 * top, 1e-6) / .0018) / .16)), 1.2, 5.);
      vec2 p = mix(a.xy, b.xy, aCorner.x) + vec2(-d.y, d.x) * vSide; gl_Position = vec4(p / uSize * 2., max(a0, a1) > 0. ? (uDeep > 0. ? clamp(-mix(a.z, b.z, aCorner.x) / 6000. - .0011, -.98, .98) : -.99) : 2., 1.); }`,
  fragmentShader: `${SHADE} varying float vSide, vHalo;
    void main() { float s = abs(vSide); gl_FragColor = vec4(ink(), min(1., vAlpha * (smoothstep(1.15, .15, s) + vHalo * .22 * exp(-s * s * .16)))); }` });
const dotMat = new THREE.ShaderMaterial({ ...flat,
  vertexShader: `${SHARED} attribute float aEnd; uniform float uDpr, uGrow; varying float vR;
    float radius(float r, float a) { return r < 0. ? .7 + a * 1.1 : r; }
    void main() { float e = travel(int(aEnd)), o, a; vec3 p = place(int(aEnd), e, o, a); vec4 f = get(uA, 4), g = get(uB, 4); int k = int(aEnd);
      vR = mix(radius(f[k], a) * step(.01, abs(f[k])), radius(g[k], a) * step(.01, abs(g[k])), e) * uGrow; vOrange = o; vAlpha = min(1., a * (vR > 2. ? 1.6 : 1.) * (1. + vWarm * .6));
      gl_Position = vec4(p.xy / uSize * 2., uDeep > 0. ? clamp(-p.z / 6000. - .0014, -.98, .98) : -.99, 1.); gl_PointSize = vR < .1 ? 0. : (vR * (vR > 3. ? 5. : 2.) + 1.) * uDpr; if (vR < .1) gl_Position.z = 2.; }`,
  fragmentShader: `${SHADE} varying float vR;
    void main() { float d = length(gl_PointCoord - .5) * (vR * (vR > 3. ? 5. : 2.) + 1.); float a = smoothstep(vR + .5, vR - .5, d); if (vR > 3.) a = max(a, .3 * exp(-d * d / (vR * vR * 1.6)));
      if (a < .01) discard; gl_FragColor = vec4(ink(), vAlpha * a); }` });

function start() {
  const canvas = document.createElement('canvas'); canvas.id = 'fibres'; canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !PHONE }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; // the shaders write screen colours
  renderer.setClearColor(0, 0); // clear() must leave the page behind visible, or the light theme goes black
  document.body.prepend(canvas);
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  const mesh = (Type, geo, mat, data) => { for (const k in data) geo.setAttribute(k, new THREE.Float32BufferAttribute(...data[k])); const o = new Type(geo, mat); o.frustumCulled = false; scene.add(o); };
  const ids = n => Array.from({ length: N * n }, (_, i) => floor(i / n)), lines = new THREE.BufferGeometry();
  lines.setIndex(Array.from({ length: N }, (_, i) => [0, 1, 2, 1, 3, 2].map(k => i * 4 + k)).flat());
  mesh(THREE.Mesh, lines, lineMat, { aId: [ids(4), 1], aCorner: [Array.from({ length: N }, () => [0, -1, 0, 1, 1, -1, 1, 1]).flat(), 2], position: [new Float32Array(N * 12), 3] });
  mesh(THREE.Points, new THREE.BufferGeometry(), dotMat, { aId: [ids(2), 1], aEnd: [Array.from({ length: N * 2 }, (_, i) => i % 2), 1], position: [new Float32Array(N * 6), 3] });

  // the black ball of the Earth and the water: one plane over the whole screen, drawn only while there is something of them
  const water = new THREE.ShaderMaterial({ ...SEA, uniforms: { uSize: uniforms.uSize, uTime: uniforms.uTime, uDpr: uniforms.uDpr, uGrey: uniforms.uGrey, uOrange: uniforms.uOrange, uBack: { value: new THREE.Color() }, uBall: { value: new THREE.Vector4() }, uRing: { value: 0 }, uWater: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false });
  const sea = new THREE.Scene(), plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), water); plane.frustumCulled = false; sea.add(plane);
  const solids = painter(renderer, camera, { uSize: uniforms.uSize, uGrey: uniforms.uGrey, uOrange: uniforms.uOrange, uBack: water.uniforms.uBack, uTown: uniforms.uTown, uTurn: uniforms.uTurn, uNeck: uniforms.uNeck, uShow: uniforms.uShow });
  const u = uniforms, home = document.getElementById('graph3d'), eye = new THREE.Vector2(), aim = new THREE.Vector3();
  const theme = () => { const light = document.body.dataset.theme === 'light'; for (const [k, c] of [['uGrey', light ? '#28282e' : '#e1e1e6'], ['uOrange', light ? '#d46400' : '#f5820d'], ['uHot', light ? '#ff7a00' : '#ffa348']]) u[k].value.setStyle(c, THREE.LinearSRGBColorSpace); solids.uniforms.uDay.value = +light; water.uniforms.uBack.value.setStyle(getComputedStyle(document.body).getPropertyValue('--bg').trim() || '#000', THREE.LinearSRGBColorSpace); };
  const places = [...document.querySelectorAll('[data-scene]')].flatMap(el => el.dataset.scene.split(' ').map((name, late) => ({ el, name, late, box: el.closest('section, footer, .journey, .stage') })))
    .filter(s => !['heart', 'brain', 'spine'].includes(s.name) || organ(s.name === 'spine' ? 'brain' : s.name)); // a model that did not arrive is left out
  const trip = home?.map && !reduced; // the journey; without it the map comes apart straight into the DNA
  if (!trip) { places.splice(0, places.length, ...places.filter(s => !s.el.matches('.journey'))); document.querySelector('.journey').remove(); } else places.splice(places.findIndex(s => s.name === 'map'), 1);
  const jobs = [...Object.keys(JOBS), ...Object.keys(SCHOOLS)].map(id => document.getElementById(id)), tower = { x0: -9, x1: 9, on: 0, at: 10.1 };
  let W = 0, H = 0, soft = scrollY, from = 0, join = 0, frame = 0, last = 0, blank = false, spans = null, pieces = null, planet = null, leave = 0, swim = 0;

  // the label layer of a picture: plain text that follows its nodes
  for (const s of places) if (SCENES[s.name].labels) s.labels = SCENES[s.name].labels().map(({ p, t, main, from }) => { const el = document.createElement('span'); el.className = main ? 'scene-label main' : 'scene-label'; s.el.append(el); return { el, p: () => new THREE.Vector3(...p()), t, from: () => new THREE.Vector3(...from()) }; });
  const words = () => places.forEach(s => s.labels?.forEach(({ el, t }) => { el.textContent = t[+(document.body.dataset.lang === 'en')]; }));

  const rect = s => (SCENES[s.name].screen ? { left: 0, top: 0, width: W, height: H } : SCENES[s.name].stay ? hold(stay(s.el.getBoundingClientRect()), min) : HOLD[s.name] ? hold(s.el.getBoundingClientRect(), HOLD[s.name], s.name === 'spine' ? up.rest : 96) : s.el.getBoundingClientRect());
  const HOLD = { campus: max, heart: max, spine: max, candles: min, brain: min };
  const hold = ({ left, top, width, height }, limit, rest = 96) => { const y = limit(top, rest); return { left, top: y, bottom: y + height, width, height }; }; // the city and the heart stay in their places after their text has left, the candles and the brain are in theirs before their section comes
  const stay = ({ left, top, bottom, width, height }) => ({ left, top: max(top, 70), bottom: max(bottom, 70 + height), width, height }); // stops below the bar while its section scrolls away
  const matrix = (s, t, bare = false) => { // picture units → pixels from the middle of the screen
    const { fit, yaw = 0, pitch = 0, follow = 0, sway = 0, roll = 0, spin = 0, wind = 0, stand = 0, wheel = 0, solid, lift = 0, rise = 0, focus, thumps } = SCENES[s.name], r = rect(s), m = new THREE.Matrix4(), k = fit(r) * (SCENES[s.name].beat ? beat(t) : thumps ? 1 + .045 * thump(t) : 1);
    if (s.name === 'map') return m.makeScale(1, -1, 1).setPosition(r.left - W / 2, H / 2 - r.top, 0);
    m.makeRotationFromEuler(new THREE.Euler(pitch, yaw + eye.x * follow + sin(t * .3) * sway + t * spin + soft * wind, 0)); if (stand) m.multiply(new THREE.Matrix4().makeRotationZ(stand)); if (roll) m.multiply(new THREE.Matrix4().makeRotationX(t * roll + soft * wheel));
    const near = s.name === 'skyline' ? 1 + .22 * tower.on : 1, out = s.name === 'campus' ? road.out : 0, q = near * k ** (1 - out) * min(W / 25, H / 9) ** out; // the city comes closer to the tower of the job you are reading
    m.premultiply(new THREE.Matrix4().makeScale(q, q, solid ? q : 1)); const block = s.name === 'campus' && s.box.getBoundingClientRect(), at = block ? [mix(tower.at, 2.7, out), wide() ? mix(.1, .5, out) : mix(1.5, -1.7, step(0, 1, (.75 * H - block.top) / (block.height + .1 * H))), 0] : focus ?? (s.name === 'skyline' ? [(tower.x0 + tower.x1) / 2 * tower.on * .55, 0, 0] : [0, 0, 0]), e = m.elements;
    m.setPosition((r.left + r.width / 2 - W / 2) * (1 - out) - e[0] * at[0] - e[4] * at[1] - e[8] * at[2], (H / 2 - r.top - r.height * (.48 - rise)) * (1 - out) + lift * k - e[1] * at[0] - e[5] * at[1] - e[9] * at[2], -e[2] * at[0] - e[6] * at[1] - e[10] * at[2]);
    if (s.name !== 'spine' || bare || reduced) return m;
    const { k: z, P, Q } = lens(m); return m.premultiply(new THREE.Matrix4().makeScale(z, z, z).setPosition(Q.x - z * P.x, Q.y - z * P.y, 0));
  };
  /* The whole spine fits the screen. The eye starts close to the heart and moves back.
     open: 0 close, 1 all of it. lens: how much bigger, around which point P, and where Q that point is on the screen. Tight: the heart is in the clear stretch above the title, the cards pass over the spine */
  const wide = () => !tight.matches && !reduced, open = () => { const down = -track.getBoundingClientRect().top; return tight.matches ? step(-.6 * H, .1 * H, down) : step(0, .7 * H, down); };
  const lens = m => { const { x, y } = HEART, P = new THREE.Vector3(x * .6, y, 0).applyMatrix4(m), big = max(1, .125 * H / m.elements[5]), k = big ** (1 - open()), f = big > 1 ? (big - k) / (big - 1) : 1, Q = new THREE.Vector3(0, H / 2 - H * (tight.matches ? .32 : mix(.56, .72, clamp(track.getBoundingClientRect().top / (.5 * H)))), 0).lerp(P, f); return { k, P, Q }; };
  // wide: the window with the certificates stays while the eye moves back, and the cards move with the lines behind them
  const track = document.querySelector('.cert-climb'), column = track.querySelector('.cert-spine'), grid = column.querySelector('.cert-grid'), up = { way: 0, rest: 96 };
  const size = () => { column.style.setProperty('--tall', SPINE.tall); column.style.setProperty('--count', list); track.classList.toggle('climbing', wide()); up.rest = column.offsetTop; up.way = 1.3 * innerHeight; track.style.setProperty('--climb', `calc(100vh + ${up.way}px)`); };
  const climb = () => {
    if (!H) return; const spine = wide() && places.find(s => s.name === 'spine'); if (!spine) { grid.style.transform = grid.style.opacity = grid.style.pointerEvents = ''; return; }
    const { top } = track.getBoundingClientRect(), { k, P, Q } = lens(matrix(spine, 0, true)), box = column.getBoundingClientRect(), on = step(.4, .95, open()) * (1 - step(up.way - .3 * H, up.way - .05 * H, -top)); grid.style.transformOrigin = `${W / 2 + P.x - box.left - grid.offsetLeft}px ${H / 2 - P.y - box.top - grid.offsetTop}px`;
    grid.style.transform = k > 1.001 ? `translate(${Q.x - P.x}px, ${P.y - Q.y}px) scale(${k})` : ''; grid.style.opacity = on; grid.style.pointerEvents = on < .6 ? 'none' : '';
  };
  // wide: from the jobs to the schools you walk to the right. The picture stays in its place, only the text and the eye move (scenes.css)
  const walk = document.querySelector('.walk'), [work, school] = walk.querySelectorAll('section'), road = { long: 0, way: 0, at: -1, out: 0 };
  const pave = () => { walk.classList.toggle('sideways', wide()); road.way = 1.3 * innerHeight; road.long = max(0, work.offsetHeight - innerHeight); walk.style.setProperty('--tall', `${work.offsetHeight}px`); walk.style.setProperty('--way', `${road.way}px`); };
  const stroll = () => {
    road.out = wide() ? step(.35 * innerHeight, -.15 * innerHeight, school.getBoundingClientRect().bottom) : 0; // the schools' text has gone: the eye moves away, to the whole city
    const at = wide() ? step(.06, .9, (-walk.getBoundingClientRect().top - road.long) / road.way) : -1; if (at === road.at) return; road.at = at;
    walk.dataset.at = at < 0 ? '' : at > .5 ? 'schools' : 'jobs'; work.style.setProperty('--x', at > 0 ? `${-at * innerWidth}px` : '0'); school.style.setProperty('--x', at >= 0 ? `${(1 - at) * innerWidth}px` : '0');
  };
  const says = [...document.querySelectorAll('.say')].map(el => ({ el, show: el.dataset.show.split(' ').map(Number) }));
  const speak = () => { for (const { el, show: [a, b] } of says) { const k = -el.parentElement.getBoundingClientRect().top / innerHeight, on = step(a, a + .15, k) * (1 - step(b - .15, b, k)); el.style.opacity = on; el.style.transform = `translateY(${(1 - on) * (k < (a + b) / 2 ? 24 : -24)}px)`; } };
  walk.topOf = sec => scrollY + walk.getBoundingClientRect().top + (sec === school ? road.long + road.way : 0);
  walk.show = (sec, target, behavior) => { // where to scroll to see one of the two sections, or one of its items
    const y = target ? max(0, target.getBoundingClientRect().top - sec.getBoundingClientRect().top + target.offsetHeight / 2 - innerHeight / 2) : 0;
    scrollTo({ top: walk.topOf(sec) + (sec === school ? y : min(y, road.long)), behavior });
  };
  walk.addEventListener('focusin', e => { if (wide() && e.target.matches(':focus-visible')) requestAnimationFrame(() => walk.show(e.target.closest('section'), e.target.closest('.timeline-item'), 'instant')); }); // with the keyboard
  const FULL = [-99, 99, 0, 0], shown = s => { // what there is of the spine: nothing above its window, and with the skills only the brain is left
    if (s.name === 'brain') return [NECK(), 99, 0, 0]; if (s.name !== 'spine' || reduced) return FULL;
    const { top, bottom } = track.getBoundingClientRect(), e = matrix(s, 0).elements, done = tight.matches ? step(-1.3 * H, -.9 * H, -bottom) : step(up.way - .3 * H, up.way, -top);
    return [-99, (H / 2 - (tight.matches ? 80 : max(80, top)) - e[13]) / e[5] + 8 * done, 0, 0];
  };
  // the heart beside the spine, beating
  const under = t => { const { big, x, y } = HEART, k = big * (1 + .045 * thump(t)); return new THREE.Matrix4().makeScale(k, k, k).setPosition(x, y, 0); };
  const HEAD_AT = [-13.15, 4.85], inside = () => { const { big, top } = BRAIN, k = 1.95 / big; return new THREE.Matrix4().makeRotationY(PI + .6).premultiply(new THREE.Matrix4().makeScale(k, k, k)).setPosition(HEAD_AT[0], HEAD_AT[1] - top * k, -.6); }; // the brain in the head of the person who points (js/pointing.js, from the fingertip)
  const times = (a, b) => new THREE.Matrix4().multiplyMatrices(a, b);
  // a solid thing on its own: its dark faces, then the lines they do not hide
  const thing = (name, m, alpha, show = FULL) => { if (alpha <= .004) return; solids.draw(name, m, alpha, show); paint(name, m, alpha, 1, show, 1); };
  const measure = () => { // scroll positions where the change into each picture starts and ends; read again only when the page changes size
    const y = scrollY;
    leave = document.querySelector('.stage').getBoundingClientRect().top + y;
    from = PHONE && home ? max(0, home.getBoundingClientRect().top + y - 68) + .35 * H : 0; // a phone shows who I am first: the journey starts once you go past the map, not while you play with it
    join = PHONE && trip ? document.querySelector('.journey').getBoundingClientRect().top + y - .3 * H : H; // phone: a little before the journey's words, so the planet and the cell are already big where the arrows stop
    swim = join + 1.45 * H;
    pave(); stroll(); speak(); size(); climb();
    const end = document.documentElement.scrollHeight - innerHeight;
    spans = places.map((s, i) => {
      const still = getComputedStyle(s.el).position === 'sticky' || SCENES[s.name].screen, r = s.el.getBoundingClientRect();
      const to = min(still ? s.box.getBoundingClientRect().top + y + ((SCENES[s.name].after ?? 0) - .15) * H + s.late * .5 * s.box.offsetHeight : r.top + y + r.height / 2 - .62 * H, end - 2);
      if (wide() && isCity(s.name)) { const top = walk.getBoundingClientRect().top + y; return s.name === 'campus' ? [top + road.long, top + road.long + road.way] : [top - .8 * H, top - .15 * H]; }
      if (s.name === 'spine') { const { top } = track.getBoundingClientRect(); return tight.matches ? [top + y - 1.75 * H, top + y - .95 * H] : [top + y - 1.15 * H, top + y - .25 * H]; } // it is ready when the title or the window arrives
      if (s.el.matches('.journey')) return s.late ? [swim, swim + .65 * H] : [0, 0]; // nucleus, then DNA
      return [i === 1 && places[0].name === 'map' ? .03 * H : to - (SCENES[s.name].span ?? .65) * H, to];
    });
  };
  const prose = document.querySelector('.about-layout'), hush = () => { if (tight.matches || !prose) return 1; const { top, bottom } = prose.getBoundingClientRect(); return 1 - .7 * step(-H, -.5 * H, -top) * step(.25 * H, .7 * H, bottom); }; // the DNA dims while the text of About is over it
  // one picture on its own, with its own matrix
  const paint = (name, m, light, grow = 1, show = FULL, deep = 0) => {
    u.uA.value = u.uB.value = texture(name); u.uMa.value = u.uMb.value = m; u.uP.value = 1; u.uPulse.value.w = 0; u.uWeave.value = 0; u.uGrow.value = grow; u.uDeep.value = deep; u.uNeck.value.w = 0; u.uGap.value.set(0, 0); u.uTown.value = 2; u.uCrop.value = 0; u.uSpot.value.w = 2; u.uShow.value.set(...show); u.uPush.value.set(0, 0); u.uHalo.value.set(SCENES[name].halo, SCENES[name].halo); u.uLight.value.set(light, light);
    renderer.render(scene, camera);
  };
  const flood = (ball, solid, ring, amount) => { const w = water.uniforms; w.uBall.value.set(ball.x, ball.y, ball.r, solid); w.uRing.value = ring; w.uWater.value = amount; renderer.render(sea, camera); };
  const refreshMap = () => { // its lines and the place of the About planet, while it is still turning
    const lines = home.map(); planet = home.node('about');
    if (textures.map && pieces) follow(textures.map.image.data, pieces, lines);
    else { const made = pack(lines); pieces = made.slots; if (textures.map) textures.map.image.data.set(made.data); else textures.map = toTexture(made.data); }
    textures.map.needsUpdate = true;
  };
  const showMap = o => { document.body.classList.toggle('travelling', o < .9); const was = home.style.opacity; home.style.opacity = o; home.style.pointerEvents = o < .5 ? 'none' : ''; if ((was === '0') !== (o === 0)) home.wake?.(); };
  function journey(t) { // k: how many screens you have scrolled
    const k = soft < join ? (soft - from) / (join - from) : 1 + (soft - join) / H, zoom = clamp((k - .04) / .86), dive = clamp((k - 1.15) / .6), enter = clamp((k - 1.55) / .9);
    showMap(1 - step(0, .1, zoom));
    if (zoom < .12 || !planet) refreshMap();
    const r = home.getBoundingClientRect(), big = (PHONE ? .4 : .33) * min(W, H), grow = Math.pow(big / planet.r, step(0, 1, zoom) * .5 + zoom * .5), near = step(0, .8, zoom), into = step(0, 1, dive) * .5 + dive * .5;
    const x = mix(r.left + planet.x - W / 2, 0, near), y = mix(H / 2 - r.top - planet.y, 0, near), size = planet.r * grow * Math.pow(15, into);
    const night = 1 - step(.6, .95, dive), born = step(.02, .2, zoom);
    if (zoom < .8) paint('map', new THREE.Matrix4().makeScale(grow, -grow, 1).setPosition(x - planet.x * grow, y + planet.y * grow, 0), step(0, .1, zoom) * (1 - step(.4, .8, zoom)), min(3, Math.sqrt(grow)));
    flood({ x, y, r: size }, born * night, dive, step(.55, 1, dive));
    if (born && night) {
      const turn = -DIVE[0] * PI / 180 - (1 - step(0, 1, clamp(k / 1.25))) * 2.6, tilt = DIVE[1] * PI / 180 * step(.2, 1, clamp(k / 1.25));
      paint('earth', new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, turn, 0)).premultiply(new THREE.Matrix4().makeScale(size, size, size)).setPosition(x, y, 0), born * night, clamp(size / big, .25, 1.6));
    }
    if (enter) { // a cell comes up from below; you go through its wall, up to the nucleus
      const small = min(W, H), body = small * .03 * Math.pow(1.4615 / .03, enter), sink = 1 - step(0, .7, enter), cx = small * .12 * sin(t * .4) * sink, cy = -H * .16 * sink + .02 * H, seen = step(0, .12, enter), out = 1 - step(.84, 1, enter);
      flood({ x: cx, y: cy, r: body }, seen * .8 * (1 - step(.6, .95, enter)), 0, 0);
      paint('cell', new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.25, t * .1, .1)).premultiply(new THREE.Matrix4().makeScale(body, body, body)).setPosition(cx, cy, 0), seen * out, clamp(body / small * 1.6, .3, 1.5));
      const m = matrix(places[0], t), k0 = SCENES.nucleus.fit(rect(places[0])), s = body * .26 / k0; m.setPosition(0, 0, 0).premultiply(new THREE.Matrix4().makeScale(s, s, s)).setPosition(cx, cy, 0);
      paint('nucleus', m, seen, clamp(s, .3, 1));
    }
  }
  // from one view of the same lines to another: the size changes by equal steps, as when a camera moves away
  const M = [0, 1].map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }));
  const between = (a, b, e) => { [a, b].forEach((m, i) => m.decompose(M[i].p, M[i].q, M[i].s)); const [A, B] = M, k = A.s.x ** (1 - e) * B.s.x ** e, f = abs(B.s.x / A.s.x - 1) < .05 ? e : (k - A.s.x) / (B.s.x - A.s.x); return new THREE.Matrix4().compose(A.p.lerp(B.p, f), A.q.slerp(B.q, f), A.s.setScalar(k)); };
  function draw(now) {
    frame = 0;
    if (document.hidden || document.body.classList.contains('splash-on')) return;
    if (canvas.clientWidth !== W || canvas.clientHeight !== H) { W = canvas.clientWidth; H = canvas.clientHeight; const dpr = min(devicePixelRatio || 1, PHONE ? 1.5 : 2); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); u.uSize.value.set(W, H); u.uDpr.value = dpr; spans = null; }
    if (!spans) measure();
    if (PHONE && abs(scrollY - soft) < .5 && now - last < 30) return wake(); // half the frames while nobody scrolls: a cooler phone
    const dt = min(.05, (now - last) / 1000), t = reduced ? 4 : now / 1000; last = now;
    soft += (scrollY - soft) * (reduced ? 1 : 1 - exp(-dt * 8)); u.uMouse.value.lerp(aim, reduced ? 1 : 1 - exp(-dt * 7));
    eye.x += (u.uMouse.value.x / W * 2 - eye.x) * (1 - exp(-dt * 3));
    if (trip && soft < swim) {
      if (soft < from + .04 * H) { pieces = planet = null; showMap(1); if (!blank) renderer.clear(); blank = true; } else { blank = false; u.uTime.value = t; renderer.clear(); journey(t); }
      if (!(blank && abs(scrollY - soft) < .5)) wake();
      return;
    }
    if (trip) { pieces = null; showMap(0); }
    let i = 0, p = 1;
    for (let j = 1; j < places.length; j++) { const [a, b] = spans[j]; if (soft > a) { i = j; p = clamp((soft - a) / (b - a)); } }
    const B = places[i], A = places[max(0, i - 1)], sa = SCENES[A.name], sb = SCENES[B.name], atHome = B.name === 'map', r = rect(B);
    const away = atHome || (p >= 1 && soft > leave && (r.bottom < -.25 * H || r.top > 1.25 * H)); // nothing to draw: rest until the next scroll
    const wet = trip ? (1 - .6 * step(spans[2][0], spans[2][1], soft)) * (1 - step(leave - H, leave - .35 * H, soft)) : 0;
    // the job nearest to the middle of the screen lights its tower
    if (isCity(A.name) || isCity(B.name)) {
      let best = null, gap = 1e9; for (const el of jobs) { if (road.at >= 0 && (road.at > .5) !== school.contains(el)) continue; const b = el.getBoundingClientRect(), g = abs((b.top + b.bottom) / 2 - .45 * H); if (g < gap) { gap = g; best = el; } }
      const [x0, x1] = JOBS[best.id] ?? LIT, k = 1 - exp(-dt * 5); tower.x0 = mix(tower.x0, x0, k); tower.x1 = mix(tower.x1, x1, k); tower.at = mix(tower.at, SCHOOLS[best.id] ?? 10.1, k * .5); tower.on = mix(tower.on, ((isCity(B.name) && (p > .8 || isCity(A.name))) || (isCity(A.name) && B.name === 'candles' && p < .5)) && road.out < .3 ? 1 : 0, k);
    }
    // the real map is shown until its lines come apart; from there on it is these lines
    if (home && !trip) { const was = home.style.opacity, o = atHome ? 1 : A.name === 'map' ? 1 - step(0, .12, p) : 0; home.style.opacity = o; home.style.pointerEvents = o < .5 ? 'none' : ''; if ((was === '0') !== (o === 0)) home.wake?.(); }
    if (atHome) pieces = null;
    if (A.name === 'map' && !atHome && (p < .12 || !textures.map)) {
      const lines = home.map();
      if (textures.map && pieces) follow(textures.map.image.data, pieces, lines);
      else { const made = pack(lines); pieces = made.slots; if (textures.map) textures.map.image.data.set(made.data); else textures.map = toTexture(made.data); }
      textures.map.needsUpdate = true;
    }
    if (!away) for (const s of places) s.labels?.forEach(({ el, p: q, from }) => { const on = s === B ? step(.85, 1, p) : places[i - 1] === s ? 1 - step(0, .15, p) : 0; if (el.style.opacity !== '' + on) el.style.opacity = on; if (on) { const r = s.el.getBoundingClientRect(), m = matrix(s, t), v = q().applyMatrix4(m), d = from().applyMatrix4(m).sub(v), n = hypot(d.x, d.y) || 1, dx = -d.x / n, dy = d.y / n; // on the side away from its centre
      el.style.transform = `translate(${v.x + W / 2 - r.left + dx * 14}px, ${H / 2 - v.y - r.top + dy * 14}px) translate(${(dx - 1) * 50}%, ${(dy - 1) * 50}%)`; } });
    if (away) { if (!blank) renderer.clear(); blank = true; }
    else {
      blank = false; renderer.clear(); u.uTime.value = t; if (wet) flood({ x: 0, y: 0, r: 0 }, 0, 0, wet); u.uGrow.value = 1; const beaten = p < 1 && A.name === 'candles' && B.name === 'heart'; if (beaten && p < .45) { u.uSink.value = max(.001, step(0, .4, p)); paint('candles', matrix(A, t), 1 - step(.25, .45, p)); u.uSink.value = 0; } // the candles go down whole, then the line winds up
      const slide = p < 1 && A.name === 'heart' && B.name === 'spine', enter = p < 1 && A.name === 'brain' && B.name === 'guide'; // the heart slides beside the spine; the brain goes into the head of the person
      const weave = p >= 1 ? 0 : beaten ? 4 : B.name === 'dna' && A.name === 'nucleus' ? 1 : A.name === 'dna' && B.name === 'self' ? 2 : isCity(A.name) && B.name === 'candles' ? 3 : 0; u.uWeave.value = weave; u.uA.value = slide || enter ? texture(B.name) : weave === 2 ? textures.unwound ??= unwound() : weave === 4 ? textures.wound ??= wound() : texture(A.name); u.uB.value = weave === 3 ? textures.lined ??= lined() : texture(B.name); u.uMa.value = slide ? times(matrix(A, t), under(t).invert()) : matrix(A, t); u.uMb.value = matrix(B, t); u.uP.value = beaten ? clamp((p - .3) / .7) : enter ? 1 : p; u.uTime.value = t;
      u.uPush.value.set(sa.push ?? 0, sb.push ?? 0); u.uHalo.value.set(sa.halo, sb.halo); u.uLight.value.set(A.name === 'map' ? step(0, .1, p) : A.name === 'dna' ? hush() : sa.bright ?? 1, B.name === 'dna' ? hush() : sb.bright ?? 1);
      const same = p < 1 && (slide || (sa.same && sa.same === sb.same)), turn = p * p * (3 - 2 * p);
      if (same) { u.uMa.value = u.uMb.value = between(u.uMa.value, u.uMb.value, turn); u.uP.value = 1; u.uHalo.value.y = mix(sa.halo, sb.halo, turn); u.uPush.value.y = mix(sa.push ?? 0, sb.push ?? 0, turn); }
      const show = shown(B), m1 = u.uMb.value; if (same && A.name === 'spine') { show[0] = mix(-list - 3, NECK(), step(0, .7, p)); show[3] = shown(A)[3] * (1 - p); }
      if (slide) { const { y } = HEART; show[0] = mix(y + 1.2, y - 9, p); show[1] = mix(y - 1, show[1], p); }
      u.uSpot.value.set(tower.x0, tower.x1, tower.on, isCity(B.name) ? 1 : isCity(A.name) && p < 1 ? 0 : 2); u.uTown.value = same ? mix(sa.town ?? 2, sb.town ?? 2, A.name === 'self' ? step(.08, .5, p) : step(.45, .95, p)) : sb.town ?? 2; u.uNeck.value.w = sb.same === 'office' ? BUST : 0; const look = .75 * step(0, 1, u.uTown.value); u.uTurn.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-SCENES.room.pitch * look, -SCENES.room.yaw * look, 0, 'YXZ'))); u.uCrop.value = same ? mix(sa.crop ?? 0, sb.crop ?? 0, turn) : sb.crop ?? 0; u.uGap.value.set(sa.gap ?? 0, same ? mix(sa.gap ?? 0, sb.gap ?? 0, turn) : sb.gap ?? 0); // the other arm arrives
      const was = ['uA', 'uB', 'uMa', 'uMb', 'uP', 'uGrow', 'uTown', 'uCrop'].map(k => u[k].value), vectors = ['uGap', 'uSpot', 'uPush', 'uHalo', 'uLight'].map(k => u[k].value.clone()); // other things are drawn before the main one
      if (A.name === 'heart' && slide || B.name === 'spine' || (A.name === 'spine' && p < .5)) thing('heart', times(A.name === 'spine' || slide ? m1 : matrix(B, t), under(t)), A.name === 'spine' ? 1 - step(.1, .5, p) : 1);
      if (enter) thing('spine', between(matrix(A, t), times(m1, inside()), step(0, .6, p)), 1 - step(.55, .8, p), shown(A)); // the brain turns, gets small and goes into the head
      ['uA', 'uB', 'uMa', 'uMb', 'uP', 'uGrow', 'uTown', 'uCrop'].forEach((k, i) => { u[k].value = was[i]; }); ['uGap', 'uSpot', 'uPush', 'uHalo', 'uLight'].forEach((k, i) => u[k].value.copy(vectors[i])); u.uWeave.value = weave; u.uNeck.value.w = sb.same === 'office' ? BUST : 0; u.uShow.value.set(...show);
      u.uPulse.value.set(...HEAD_AT, mix(0, 18, clamp((p - .4) / .6)), +enter); // from there an impulse lights the person, down to the fingertip
      // the dark faces first, then the lines on top; lines behind the faces are hidden once the thing is whole
      if (same) solids.draw(sb.organ, u.uMb.value, 1, show); else if (!enter) { if (sa.organ && p < 1) solids.draw(sa.organ, u.uMa.value, 1 - step(0, .3, p), shown(A)); if (sb.organ) solids.draw(sb.organ, u.uMb.value, step(.6, .98, p), shown(B)); }
      u.uDeep.value = +!!(sb.organ && (same || p > .985));
      renderer.render(scene, camera);
    }
    if (B.name === 'hands') B.el.parentElement.style.setProperty('--touch', step(.9, 1, p)); // the fingertips light up
    if (!reduced && !(away && abs(scrollY - soft) < .5)) wake();
  }
  const wake = () => { frame ||= requestAnimationFrame(draw); };
  addEventListener('pointermove', e => { aim.set(e.clientX - innerWidth / 2, innerHeight / 2 - e.clientY, reduced ? 0 : 1); }, { passive: true });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => { if (e.pointerType !== 'mouse') aim.z = 0; });
  document.documentElement.addEventListener('pointerleave', () => { aim.z = 0; });
  for (const type of ['scroll', 'resize']) addEventListener(type, () => { stroll(); speak(); climb(); wake(); }, { passive: true });
  column.addEventListener('focusin', e => { if (wide() && e.target.matches(':focus-visible')) requestAnimationFrame(() => { const { top } = track.getBoundingClientRect(); if (open() < 1 || -top > up.way - .3 * H) scrollTo({ top: scrollY + top + .85 * innerHeight, behavior: 'instant' }); }); }); // with the keyboard: up to the card
  document.addEventListener('visibilitychange', wake); document.addEventListener('fds:enter', wake);
  new ResizeObserver(() => { spans = null; wake(); }).observe(document.body);
  new MutationObserver(() => { theme(); words(); spans = null; wake(); }).observe(document.body, { attributeFilter: ['data-theme', 'data-lang'] });
  theme(); words(); document.body.classList.add('fibres-on'); wake();
  if (wide() && location.hash === '#education') requestAnimationFrame(() => { pave(); stroll(); if (road.at < 1) walk.show(school, null, 'instant'); }); // the link was opened before the walk was there
  // the pictures are prepared one at a time in quiet moments, so none has to be built while you scroll
  const idle = window.requestIdleCallback ?? (f => setTimeout(f, 200)), queue = places.map(s => s.name).filter(name => name !== 'map'); if (trip) queue.unshift('earth', 'cell');
  const next = () => { const name = queue.shift(); if (!name) return; renderer.initTexture(texture(name)); if (name === 'self') renderer.initTexture(textures.unwound ??= unwound()); if (name === 'heart') renderer.initTexture(textures.wound ??= wound()); if (name === 'candles') renderer.initTexture(textures.lined ??= lined()); idle(next); };
  idle(() => { renderer.compile(scene, camera); renderer.compile(sea, camera); idle(next); });
}
// without a 3D map there is nothing to take apart: the lines gather from specks instead
if (!document.getElementById('graph3d')?.map) document.querySelector('[data-scene="map"]').dataset.scene = 'dust';
if (document.body.classList.contains('mode-2d')) flatShapes(); // the flat map is for phones the 3D does not work on: still pictures there (scenes.css)
else {
  await load(['heart', 'brain']);
  try { start(); } catch (e) { console.warn('3D scenes off:', e); document.getElementById('fibres')?.remove(); flatShapes(); }
}
