/* The drawn things of the story, all in one style: nodes, lines and dark faces that hide what is behind.
   The room in the tower with the portrait at its desk, and the spine with its nerves. A Shape has lines (format: see js/scenes.js) and faces. */
import { PHONE } from './graph-theme.js';
const { sin, cos, PI, hypot, min, max, abs, sign } = Math, TAU = PI * 2;
const add = (a, b, t = 1) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t], sub = (a, b) => add(a, b, -1), mix = (a, b, t) => a + (b - a) * t, unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rnd = (i, k) => { const x = sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export class Shape {
  lines = []; pos = []; idx = []; tint = []; // tint: colour of the points that get an outline
  line(points, look = {}) { points.slice(1).forEach((b, i) => this.lines.push({ a: points[i], b, o: 0, l: .7, ...look, ...(look.f === undefined ? {} : { f: look.f + i / (points.length - 1) }) })); return this; }
  dot(p, r, o = 1, l = .9) { this.lines.push({ a: p, b: add(p, [1e-3, 0, 0]), o, l, r0: r }); return this; }
  // a skin over a list of rings { c, a, b, n }: c the middle, a and b the two half axes, n how square (2 = round); or p its points and m the middle of each. bare: how many rings at the start stay without lines
  loft(rings, seg, { o = 0, glow = () => 1, faces = true, net = true, dots = true, bare = 0, edge: outline = false } = {}) {
    const colour = typeof o === 'function' ? o : () => o, P = rings.map(({ c, a, b, n = 2, p }) => p ?? Array.from({ length: seg }, (_, i) => { const q = i / seg * TAU, x = cos(q), y = sin(q), e = 2 / n; return add(add(c, a, sign(x) * abs(x) ** e), b, sign(y) * abs(y) ** e); }));
    const N = P.map((ring, j) => ring.map((p, i) => unit(sub(p, rings[j].m?.[i] ?? rings[j].c)))), seen = new Set(), dot = (j, i) => { const k = j * seg + i; return !dots || seen.has(k) ? 0 : (seen.add(k), -1); };
    const edge = (j, i, k, m) => { i %= seg; m %= seg; const a = P[j][i], b = P[k][m]; this.lines.push({ a, b, na: N[j][i], nb: N[k][m], o: [colour(a), colour(b)], l: [-glow(a), -glow(b)], r0: dot(j, i), r1: dot(k, m) }); };
    rings.forEach((_, j) => { if (j >= bare) for (let i = 0; i < seg; i++) { if (net) edge(j, i, j, i + 1); if (j + 1 < rings.length) { edge(j, i, j + 1, i); if (net) (i + j) % 2 ? edge(j, i, j + 1, i + 1) : edge(j, i + 1, j + 1, i); } } });
    if (faces) { const base = this.pos.length / 3, last = rings.length - 1; P.flat().forEach((p, i) => { this.pos.push(...p); if (outline) this.tint[base + i] = colour(p); }); const [p, q, r] = [P[0][0], P[0][1], P[1][0]], turn = cross(sub(q, p), sub(r, p)).reduce((s, v, m) => s + v * N[0][0][m], 0) < 0; for (let j = 0; j < last; j++) for (let i = 0; i < seg; i++) { const a = base + j * seg + i, b = base + j * seg + (i + 1) % seg; this.idx.push(...(turn ? [b, a, a + seg, b + seg, b, a + seg] : [a, b, a + seg, b, b + seg, a + seg])); }
      if (!outline) for (const j of [0, last]) for (let i = 1; i + 1 < seg; i++) this.idx.push(base + j * seg, base + j * seg + i, base + j * seg + i + 1); }
    return this;
  }
  box([x, y, z], [w, h, d], { o = 0, l = .6, floors = 0, faces = true, lean = 0 } = {}) {
    const at = (i, j, k) => [x + (i - .5) * w, y + (j - .5) * h, z + (k - .5) * d + (j - .5) * lean], c = [0, 1].flatMap(j => [at(0, j, 0), at(1, j, 0), at(1, j, 1), at(0, j, 1)]);
    for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) this.lines.push({ a: c[i], b: c[j], o, l, r0: i < 4 ? 0 : 1.1 });
    for (let f = 1; f <= floors; f++) { const j = f / (floors + 1); this.line([at(0, j, 0), at(1, j, 0), at(1, j, 1), at(0, j, 1), at(0, j, 0)], { o, l: l * .45 }); }
    if (faces) { const b = this.pos.length / 3; c.forEach(p => this.pos.push(...p)); for (const [i, j, k, m] of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) this.idx.push(b + i, b + j, b + k, b + i, b + k, b + m); }
    return this;
  }
  solid(positions, index, at) { const b = this.pos.length / 3; for (let i = 0; i < positions.length; i += 3) this.pos.push(...at([positions[i], positions[i + 1], positions[i + 2]])); for (const i of index) this.idx.push(b + i); return this; }
}

/* ── The person at a desk, in a room, in the tallest tower. One drawing in three layers (far): 0 the portrait (-.5 what turns orange and brighter when you move away, -.7 orange and fainter, -1 what fades; -.3 and -.9 the same for the shirt, which turns white), 1 the room, 2 the city; the eye moves away and finds them one after the other.
   bust: the lines of the portrait, face: its nodes and links, side: its colour from left to right; the towers come already in place */
const ROOM = .3, FLOOR = .22, HEAD = .2, SEAT = 1.04; // size and height of the room in the city; size and height of the portrait in the room
export const BUST = ROOM * HEAD, ME = [0, FLOOR + SEAT * ROOM, .3], DESK = [0, FLOOR + .205, .29];
export function office(towers, bust, face, side) {
  const s = new Shape(), grey = { o: 0, l: .5 }, line = (...p) => s.line(p, grey), sit = ([x, y, z]) => [x * HEAD, SEAT + y * HEAD, z * HEAD];
  // the surface of the portrait, a little behind its lines
  const { n, x: X, y: Y, d: D, z: deep, s: border } = face.g, spot = new Map(), skin = [], tris = []; for (let i = 0; i < border.length; i += 3) spot.set(border[i], border.slice(i + 1, i + 3));
  const id = deep.map((z, i) => (z === null ? -1 : skin.push([...(spot.get(i) ?? [X + i % n * D, Y - Math.floor(i / n) * D]), z / 500 - .018]) - 1));
  for (let i = 0; i + n + 1 < id.length; i++) if (i % n < n - 1) { const [a, b, c, d] = [id[i], id[i + 1], id[i + n], id[i + n + 1]]; if (min(a, b, c, d) >= 0) tris.push(a, c, b, b, c, d); }
  s.solid(skin.flat(), tris, sit);
  // the body around it: soft tubes along a path of { point, width, depth }. rim: a net that is brighter towards the edge, and an outline
  const rim = (o, l = .95) => ({ o, glow: () => 1 + l, dots: false, edge: true }), ease = (k, i, t) => { const [a, b, c, d] = [-1, 0, 1, 2].map(n => k[min(k.length - 1, max(0, i + n))]); return b.map((_, m) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3)); };
  const tube = (keys, look, { seg = 9, n = 2, fine = 2 } = {}) => {
    const path = keys.slice(1).flatMap((_, i) => Array.from({ length: fine }, (_, t) => ease(keys, i, t / fine))).concat([keys[keys.length - 1]]);
    s.loft(path.map((c, i) => { const d = unit(sub(path[min(i + 1, path.length - 1)], path[max(i - 1, 0)])), b = unit(cross(d, [1, 0, 0])), a = cross(b, d); return { c: c.slice(0, 3), a: a.map(v => v * c[3]), b: b.map(v => v * c[4]), n }; }), seg, look);
  };
  const stack = (rings, seg, look, n = 2) => s.loft(rings.map(([y, a, b, z]) => ({ c: [0, y, z], a: [a, 0, 0], b: [0, 0, b], n })), seg, look), up = v => SEAT + v * HEAD;
  // the head behind the face, with its curls, and the neck: they belong to the portrait
  const half = p => side(p[0] / HEAD);
  const SKULL = [[0, .2, .22], [.2, .36, .42], [.45, .41, .52], [.7, .46, .55], [.88, .43, .49], [1, .34, .38], [1.08, .2, .22], [1.12, .05, .05]];
  stack(SKULL.map(([y, a, b]) => [up(y), a * HEAD, b * HEAD, -.1 * HEAD]), 14, rim(half, .25)); stack([[-.6, .34, .3], [-.3, .29, .27], [.1, .27, .25]].map(([y, a, b]) => [up(y), a * HEAD, b * HEAD, -.12 * HEAD]), 12, rim(half, .4));
  for (let i = 0; i < 70; i++) {
    const q = PI + (i * 2.399) % TAU, h = .45 + .63 * Math.sqrt((i + .5) / 70), size = .045 + rnd(i, 3) * .035, turn = rnd(i, 4) * TAU, way = rnd(i, 5) > .5 ? 1 : -1; if (sin(q) > .35) continue; // the front is the face's own hair
    s.line(Array.from({ length: 8 }, (_, t) => { const g = turn + way * t * .8, r = size * (1 - t * .07), y = min(1.11, h + sin(g) * r), k = max(1, SKULL.findIndex(v => v[0] >= y)), [A, B] = [SKULL[k - 1], SKULL[k]], m = (y - A[0]) / (B[0] - A[0]), w = q + cos(g) * r / max(.12, mix(A[1], B[1], m)); return [cos(w) * mix(A[1], B[1], m) * 1.05 * HEAD, up(y + .03), (-.1 + sin(w) * mix(A[2], B[2], m) * 1.05) * HEAD]; }), { o: 0, l: 1 });
  }
  for (const l of s.lines) { l.o = [half(l.a), half(l.b)]; l.far = -.5; } const mine = s.pos.length / 3;
  // the open jacket, the waistcoat and the white shirt inside it: broad at the chest, narrow at the waist. It passes behind the portrait above y = .872 and in front of it below
  const COAT = [[.965, .06, .03, -.05], [.935, .13, .036, -.048], [.9, .19, .062, -.032], [.872, .203, .078, -.028], [.84, .21, .096, -.025], [.79, .207, .108, -.022], [.73, .194, .111, -.021], [.67, .182, .112, -.02], [.61, .178, .114, -.02], [.55, .184, .12, -.02], [.49, .198, .128, -.02], [.44, .208, .132, -.02]], open = y => .05 + max(0, .74 - y) * .07, shirt = y => max(0, y - .765) * .49;
  stack(COAT, 22, rim(p => +(p[2] < 0 || abs(p[0]) > shirt(p[1])), .6), 2.4);
  const on = (x, y) => { const i = max(1, COAT.findIndex(r => r[0] <= y)), [, w, d, z] = COAT[i].map((v, m) => mix(COAT[i - 1][m], v, (y - COAT[i - 1][0]) / (COAT[i][0] - COAT[i - 1][0]))); return [x, y, z + d * max(0, 1 - (abs(x) / w) ** 2.4) ** (1 / 2.4) + .004]; }, sewn = (points, l = 1) => s.line(points.map(([x, y]) => on(x, y)), { o: 1, l });
  // round a limb: from one angle to another, on a circle across its direction. A button: a ring with two holes
  const round = (c, d, r, from, to, look, n = 10) => { const b = unit(cross(d, abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), a = cross(b, d); s.line(Array.from({ length: n + 1 }, (_, i) => { const q = mix(from, to, i / n); return add(add(c, b, cos(q) * r), a, sin(q) * r); }), look); };
  const button = (c, d, r, o = 1) => { round(c, d, r, 0, TAU, { o, l: 1 }, 10); round(c, d, r * .62, 0, TAU, { o, l: .8 }, 6); for (const k of [-1, 1]) s.dot(add(c, [k * r * .35, 0, .001]), .5, o); }, front = [0, 0, 1];
  const LAPEL = [[.143, .872], [.128, .835], [.106, .785], [.079, .725], [.056, .672]]; // it rolls down to the button
  for (const k of [-1, 1]) {
    const edge = [.866, .83, .79, .74, .68, .62, .56, .5, .45]; sewn(edge.map(y => [k * open(y), y])); sewn(LAPEL.map(([x, y]) => [k * x, y])); // front edge, lapel
    for (let i = 0; i < 4; i++) for (const t of [.05, .3, .55, .8]) { const at = v => { const [x, y] = LAPEL[i].map((c, m) => mix(c, LAPEL[i + 1][m], v)); return [k * (x - .009), y]; }; sewn([at(t), at(t + .13)], .85); } for (let y = .85; y > .47; y -= .018) sewn([[k * (open(y) + .008), y], [k * (open(y) + .008), y - .01]], .85); // stitches
    s.line([.872, .84, .8, .765].map(y => on(k * shirt(y), y)), { o: 0, l: 1 }); // the shirt closes in a V
    sewn([.8, .73, .66, .6].map((y, i) => [k * (.13 - i * .006), y]), .55); sewn([[.095, .6], [.13, .603], [.162, .609], [.162, .585], [.13, .579], [.095, .576], [.095, .6]].map(([x, y]) => [k * x, y]), .9); // dart, pocket
  }
  for (const y of [.853, .81]) button(on(0, y), front, .007, 0); for (const y of [.745, .7, .655, .61]) { button(on(0, y), front, .0085); sewn([[.01, y], [.02, y]]); } button(on(-.07, .662), front, .011); sewn([.765, .7, .62, .54, .46].map(y => [-.014, y]), .9); // the buttonholes and the edge of the waistcoat
  for (const w of [[[.108, .832], [.15, .843]], [[.112, .833], [.12, .862], [.127, .852], [.137, .874], [.148, .843]], [[.12, .862], [.124, .836]], [[.127, .852], [.133, .839]], [[.137, .874], [.134, .84]], [[.137, .874], [.142, .841]]]) s.line(w.map(([x, y]) => on(x, y)), { o: 0, l: 1 }); // handkerchief
  sewn([[.108, .83], [.151, .841], [.152, .829], [.11, .818], [.108, .83]]); sewn([[.098, .866], [.114, .857]]); sewn([[.099, .863], [.113, .8545]]); // its pocket, the buttonhole on the lapel
  for (const k of [-1, 1]) {
    // shoulder, biceps, elbow, forearm, wrist
    const ARMS = [[k * .209, .917, -.008, .016, .018], [k * .212, .906, -.005, .036, .041], [k * .217, .884, .001, .05, .057], [k * .226, .853, .02, .057, .064], [k * .243, .818, .08, .056, .061], [k * .262, .787, .15, .052, .056], [k * .27, .776, .212, .048, .051], [k * .253, .788, .285, .05, .048], [k * .222, .797, .365, .045, .042], [k * .185, .8, .44, .038, .036], [k * .166, .799, .474, .037, .034]];
    tube(ARMS, { ...rim(1), bare: 3 }, { seg: 10 }); // its top lies under the shoulder of the jacket
    s.line([[.212, .921, .012], [.194, .905, .036], [.18, .88, .053], [.174, .85, .062], [.178, .818, .068], [.19, .785, .066]].map(([x, y, z]) => [k * x, y, z]), { o: 1, l: 1 }); // the seam where it is sewn on
    const fold = (i, t, from, to, l = .8) => { const c = ease(ARMS, i, t), d = unit(sub(ease(ARMS, i, min(1, t + .1)), ease(ARMS, i, max(0, t - .1)))); round(c.slice(0, 3), d, max(c[3], c[4]) + .002, from, to, { o: 1, l }, 7); };
    fold(5, .2, .3, 1.7); fold(5, .75, .1, 1.5); fold(6, .3, .5, 2.1); fold(4, .5, 1, 2.2, .6); // the cloth folds at the elbow
    if (k > 0) for (let i = 0; i < 3; i++) { const c = ease(ARMS, 8, .35 + i * .3), n = unit([k * .8, .1, .5]); button(add(c.slice(0, 3), n, c[3] + .003), n, .0068); }
    tube([[k * .164, .797, .474, .039, .034], [k * .146, .795, .515, .035, .029]], rim(0, 1), { fine: 1 }); { const d = unit([k * -.018, -.002, .041]); round([k * .164, .797, .476], d, .039, 0, TAU, { o: 0, l: 1 }, 14); round([k * .146, .795, .515], d, .035, 0, TAU, { o: 0, l: 1 }, 14); } // cuff
    const HAND = [[k * .15, .795, .503, .023, .019], [k * .141, .799, .53, .031, .021], [k * .128, .803, .565, .04, .02], [k * .118, .802, .598, .043, .015]];
    tube(HAND, rim(1), { seg: 10, fine: 1 });
    for (let i = 0; i < 4; i++) { // from the forefinger to the little finger: knuckle, two joints, tip
      const v = i - 1.5, x = .116 + v * .0215, l = [.94, 1.06, 1, .8][i], z = .596 - abs(v - .2) * .005, at = (t, y, r) => [k * (x + v * .0035 * t - .004 * t), y, z + .092 * l * t, r, r * .94], joint = [at(0, .805, .0108), at(.28, .812, .0098), at(.5, .811, .0102), at(.76, .798, .0088), at(.95, .783, .0078), at(1, .778, .004)];
      tube(joint, rim(1), { seg: 6, fine: 1 });
      for (const [n, r] of [[2, .0112], [3, .0098]]) for (const e of [-.0018, .0018]) round([joint[n][0], joint[n][1], joint[n][2] + e], unit(sub(joint[n + 1], joint[n - 1])), r, .35, PI - .35, { o: 1, l: .8 }, 4); // the creases of the joints
      s.line([[mix(HAND[1][0], joint[0][0], .15), .8215, .535], [mix(HAND[2][0], joint[0][0], .7), .8245, .568], [joint[0][0], .818, .594]], { o: 1, l: .75 }); // tendon
    }
    tube([[k * .125, .795, .53, .014, .013], [k * .096, .793, .563, .0125, .0115], [k * .079, .789, .592, .0108, .0098], [k * .072, .782, .617, .0088, .0078], [k * .071, .779, .624, .004, .004]], rim(1), { seg: 6, fine: 1 }); // thumb
    const leg = rim(1, 1), hem = (y, r) => s.line(Array.from({ length: 15 }, (_, i) => [k * .145 + cos(i / 14 * TAU) * r, y, .405 + sin(i / 14 * TAU) * r * 1.12]), { o: 1, l: 1 });
    tube([[k * .095, .5, 0, .1, .09], [k * .115, .51, .16, .102, .094], [k * .135, .505, .31, .09, .086], [k * .145, .475, .42, .078, .078], [k * .147, .385, .455, .069, .07], [k * .147, .285, .438, .067, .071], [k * .146, .175, .418, .064, .068], [k * .145, .085, .405, .063, .068]], leg, { seg: 12 });
    s.line([[.41, .532], [.36, .533], [.285, .525], [.175, .49], [.09, .472]].map(([y, z]) => [k * .147, y, z]), { o: 1, l: .9 }); // crease
    hem(.085, .064); hem(.1, .065);
    // shoe: t from heel to toe, m the side, h from the sole 0 to the ridge 1
    const curve = (keys, t) => { const i = min(keys.length - 1, max(1, keys.findIndex(v => v[0] >= t))), [a, b] = [keys[i - 1], keys[i]]; return mix(a[1], b[1], (t - a[0]) / (b[0] - a[0])); }, WIDE = [[0, 0], [.02, .019], [.06, .031], [.14, .038], [.32, .036], [.48, .043], [.68, .053], [.82, .049], [.92, .036], [.98, .018], [1, 0]], TALL = [[0, .062], [.12, .08], [.3, .092], [.42, .083], [.55, .067], [.7, .051], [.85, .038], [.95, .026], [1, .014]];
    const sole = t => .016 * (1 - min(1, max(0, (t - .27) / .25))), foot = (t, m, h, out = 0) => { const q = h * PI / 2, z = .328 + .35 * t; return [k * (.145 + (z - .33) * .07) + m * (curve(WIDE, t) * cos(q) ** .7 + out), sole(t) + .013 + curve(TALL, t) * sin(q) ** .9, z + (t > .5 ? 1 : -1) * out * (t < .03 || t > .97 ? 1 : 0)]; };
    const SEG = 20, turn = (n, f) => Array.from({ length: n }, (_, i) => { const q = i / n * TAU; return f((1 - cos(q)) / 2, i % (n / 2) ? sign(sin(q)) : 0); }), axis = turn(SEG, t => { const p = foot(t, 0, 0); return [p[0], p[1] + curve(TALL, t) * .2, p[2]]; });
    s.loft([0, .22, .45, .7, 1].map(h => ({ p: turn(SEG, (t, m) => foot(t, m, h)), m: axis })), SEG, leg);
    const rand = (h, end = 1) => turn(36, (t, m) => { const p = foot(t * end, m, 0, .005); return [p[0], h < 0 ? 0 : p[1] - .013 * (1 - h), p[2]]; }), slab = (a, b) => { s.loft([a, b].map(p => ({ p, c: [k * .155, .01, .5] })), 36, { ...leg, net: false, glow: () => 1.5 }); for (const r of [a, b]) s.line([...r, r[0]], { o: 1, l: 1 }); };
    slab(rand(0), rand(1)); // the sole, with its stitches
    const HEEL = v => [...Array.from({ length: 13 }, (_, i) => { const t = .27 * (1 - i / 12); return [t, 1]; }), ...Array.from({ length: 12 }, (_, i) => [.27 * (i + 1) / 12, -1])].map(([t, m]) => { const p = foot(t, t ? m : 0, 0, .004); return [p[0], v, p[2]]; });
    { const a = HEEL(0), b = HEEL(.016); s.loft([a, b].map(p => ({ p, c: [k * .147, .008, .37] })), 25, { ...leg, net: false }); for (const r of [a, b]) s.line([...r, r[0]], { o: 1, l: 1 }); }
    const seam = (points, m = 1, l = 1) => s.line(points.map(([t, h]) => { const p = foot(t, h > 1 ? -m : m, h > 1 ? 2 - h : h); return [p[0] + (h > 1 ? -m : m) * .0015, p[1] + .0015, p[2]]; }), { o: 1, l });
    for (let i = 0; i < 4; i++) { const t = .455 + i * .046, bar = [.66, .8, 1, 1.2, 1.34], e = .016; seam([...bar.map(h => [t, h]), ...bar.map(h => [t + e, h]).reverse(), [t, bar[0]]]); } // laces
    for (const m of [1, -1]) { seam([[.43, .74], [.53, .74], [.635, .76]], m); seam([[.635, .76], [.655, .6], [.672, .42], [.6, .43], [.53, .52], [.46, .56], [.39, .47], [.33, .28], [.3, .08]], m); seam([[.02, .8], [.1, .74], [.2, .72], [.3, .78]], m); } // eyelets, quarter, collar
    seam([[.635, .76], [.655, .9], [.66, 1], [.655, 1.1], [.635, 1.24]]); // tongue
  }
  for (let x = -2.1; x < 2.2; x += .84) line([x, 0, -2], [x, 0, 2]); for (let z = -2; z <= 2; z += 1) line([-2.1, 0, z], [2.1, 0, z]);
  for (const x of [-2.1, 2.1]) s.line([[x, 0, -2], [x, 2.5, -2]], { o: 0, l: .8 }); s.line([[-2.1, 2.5, 2], [-2.1, 2.5, -2], [2.1, 2.5, -2], [2.1, 2.5, 2]], { o: 0, l: .8 });
  for (let i = 0; i <= 4; i++) s.line([[-1.6 + i * .8, .7, -2], [-1.6 + i * .8, 2.2, -2]], { o: 1, l: .7 }); for (const y of [.7, 1.45, 2.2]) s.line([[-1.6, y, -2], [1.6, y, -2]], { o: 1, l: .7 }); // window
  s.box([0, .72, .72], [1.7, .05, .8], { l: .95 }); for (const x of [-.78, .78]) for (const z of [.4, 1.05]) s.box([x, .35, z], [.05, .7, .05], { l: .5 }); // desk
  s.box([0, .755, .68], [.36, .02, .25], { o: 1, l: .9 }); s.box([0, .87, .835], [.36, .22, .015], { o: 1, l: .95, lean: .07 }); // laptop
  s.box([.6, .77, .62], [.24, .03, .32], { l: .7 }); s.box([.6, .8, .62], [.22, .03, .3], { o: 1, l: .7 }); s.box([-.62, .8, .6], [.07, .1, .07], { l: .8 }); // books, cup
  for (const k of [-1, 1]) { s.box([k * .225, .18, .2], [.045, .36, .045], { l: .75 }); s.box([k * .225, .18, -.24], [.045, .36, .045], { l: .75 }); s.box([k * .225, .17, -.025], [.025, .03, .405], { l: .5 }); } s.box([0, .39, -.02], [.5, .06, .5], { l: .8 }); s.box([0, .78, -.26], [.52, .62, .05], { l: .8 }); // chair
  for (let i = 0; i < 4; i++) { s.box([-1.87, .3 + i * .5, -.6], [.4, .04, 1.6], { l: .6 }); for (let k = 0; k < 6; k++) s.box([-1.87, .3 + i * .5 + .15, -1.28 + k * .2 + rnd(i, k) * .06], [.24, .2 + rnd(k, i) * .08, .1], { o: rnd(i * 7, k) > .6 ? 1 : 0, l: .55, faces: false }); } // shelf
  s.box([1.6, .2, -1.4], [.36, .4, .36], { l: .7 }); for (let i = 0; i < 9; i++) { const q = i / 9 * TAU, r = .3 + rnd(i, 1) * .2; s.line([0, .35, .7, 1].map(t => [1.6 + cos(q) * r * t, .4 + (1 - (1 - t) ** 2) * (.5 + rnd(i, 2) * .4), -1.4 + sin(q) * r * t]), { o: 1, l: .7 }); } // plant
  const white = ([x, y]) => y < -.09 && abs(x) < .365 + y * .1 && abs(x - .036) > .3 + (y + .11) * .55; // the shirt: inside the jacket, outside the neck
  const lit = v => [].concat(v).map(l => -abs(l)); // the portrait keeps its light from every side
  s.lines = [...bust.map((l, i) => ({ ...l, a: sit(l.a), b: sit(l.b), l: lit(l.l), far: i < face.l.length / 2 || l.a[1] < -.86 || abs(l.a[0]) > 1.08 ? (white(l.a) && white(l.b) ? -.9 : -1) : white(l.a) && white(l.b) || max(...l.l) > .47 && l.a[1] < -.17 && l.b[1] < -.17 && max(abs(l.a[0]), abs(l.b[0])) < .33 ? -.3 : max(...l.l) < .47 ? -.7 : -.5 })), ...s.lines.map(l => ({ far: 1, ...l }))]; s.far = i => (i >= mine ? 1 : i >= skin.length ? 0 : .4 * min(1, max(0, (-.72 - skin[i][1]) / .4))); // under .5: the portrait, fading out at the chest
  const at = ([x, y, z]) => [x * ROOM, FLOOR + y * ROOM, .3 + z * ROOM]; for (const l of s.lines) { l.a = at(l.a); l.b = at(l.b); } for (let i = 0; i < s.pos.length; i += 3) [s.pos[i], s.pos[i + 1], s.pos[i + 2]] = at(s.pos.slice(i, i + 3));
  // the floor of the tower where the room is stays open
  for (const l of towers) { const { a, b } = l, y = (a[1] + b[1]) / 2, inside = p => abs(p[0]) < .87 && abs(p[2] - .3) < .87, corner = abs(a[0] - b[0]) < .01 && abs(a[2] - b[2]) < .01 && abs(abs(a[0]) - .85) < .02 && abs(abs(a[2] - .3) - .85) < .02; if (corner || !(inside(a) && inside(b) && y > FLOOR - .02 && y < 1.12)) s.lines.push({ ...l, far: 2 }); }
  return s;
}

/* ── The spine, seen from behind: 1 = the distance between two certificates, the first one on top. Brain above; the nerves leave between two vertebrae, one of them reaches the card.
   BRAIN: size and height of the brain; FOOT: where the sacrum starts; HEART: size and place of the heart beside the spine, at the height of the chest (js/scenes.js draws it, so that it can beat) */
export const BRAIN = { big: 1.25, top: 1.75 }, HEART = { big: 1, x: 2.1, y: -5 }; const FOOT = count => -(count + .5);
export const inSpine = p => { const { big, top } = BRAIN; return [-p[0] * big, top + p[1] * big, -p[2] * big]; }; // a point of the brain in this drawing
export function backbone(count, brain, heart) { // heart: the points of its net
  const s = new Shape(), P = 1, reach = 3.7, foot = FOOT(count), place = p => inSpine(p);
  s.lines.push(...brain.lines.map(l => ({ ...l, a: place(l.a), b: place(l.b), na: l.na && [-l.na[0], l.na[1], -l.na[2]], nb: l.nb && [-l.nb[0], l.nb[1], -l.nb[2]] }))); s.solid(brain.pos, brain.idx, place);
  let low = [0, 9, 0]; for (let i = 0; i < brain.pos.length; i += 3) if (brain.pos[i + 1] < low[1]) low = brain.pos.slice(i, i + 3);
  const stem = place(low), down = v => max(0, min(1, (v - stem[1]) / (foot - stem[1]))), wide = v => .46 * (.55 + .45 * min(1, down(v) * 1.15)); // narrow at the neck, broad at the loins
  const axis = v => { const t = down(v), k = min(1, t * 7); return [mix(stem[0], .05 * sin(t * 7), k), v, mix(stem[2], .2 * sin(t * TAU * 1.1), k)]; };
  const bone = (l, dots = false) => ({ o: 0, glow: () => 1 + l, dots, edge: true });
  const limb = (keys, look, seg = 5) => s.loft(keys.map((c, i) => { const d = unit(sub(keys[min(i + 1, keys.length - 1)], keys[max(i - 1, 0)]).slice(0, 3)), b = unit(cross(d, abs(d[0]) > .8 ? [0, 1, 0] : [1, 0, 0])), a = cross(b, d); return { c: c.slice(0, 3), a: a.map(v => v * c[3]), b: b.map(v => v * c[4]) }; }), seg, look);
  // the cord, from the brain down through every arch
  for (let k = 0; k < 4; k++) s.line(Array.from({ length: 110 }, (_, i) => { const v = mix(stem[1] + .05, foot - .8 * P, i / 109), c = axis(v), r = wide(v), q = v * 4 + k * 1.57; return [c[0] + cos(q) * r * .13, v, c[2] + sin(q) * r * .13 + r * .5]; }), { o: 1, l: .8, f: k * .25 });
  for (let v = Math.floor((stem[1] - .3 * P) / P) * P; v > foot; v -= P) {
    const c = axis(v), R = wide(v), at = (x, y, z, w, h) => [c[0] + x * R, v + y * P, c[2] + z * R, w * R, (h ?? w) * R], slab = (z, rows, seg, look) => s.loft(rows.map(([y, k]) => ({ c: [...axis(v + y * P).slice(0, 2), c[2] + z * R], a: [R * k, 0, 0], b: [0, 0, R * k * .72], n: 2.4 })), seg, look);
    slab(-.3, [[-.33, .5], [-.33, .98], [-.17, .8], [.17, .8], [.33, .98], [.33, .5]], 10, bone(.45, true)); // the body, with its waist
    slab(-.3, [[-.665, .5], [-.62, .98], [-.38, .98], [-.335, .5]], 10, { o: 1, glow: () => 1.9, dots: false, edge: true }); // the disc below it, whole
    for (const x of [-1, 1]) {
      limb([at(x * .4, .1, .5, .05), at(x * .5, .11, .48, .2, .2), at(x * 1.05, .15, .36, .13, .15), at(x * 1.55, .22, .24, .17, .14), at(x * 1.68, .24, .2, .03)], bone(.7)); // the wing
      limb([at(x * .66, .46, .5, .03), at(x * .62, .36, .52, .17), at(x * .46, .04, .6, .14), at(x * .4, -.28, .66, .17), at(x * .38, -.38, .66, .03)], bone(.55)); // the joints with the next two
      limb([at(x * .5, .1, .1, .17, .16), at(x * .52, .08, .62, .15, .15)], bone(.5), 4); // from the body to the arch
      limb([at(x * .5, .06, .6, .16, .2), at(0, -.02, .84, .13, .2)], bone(.5)); // the arch
    }
    limb([at(0, .16, .72, .05), at(0, .06, .92, .17, .16), at(0, -.2, 1.2, .12, .14), at(0, -.46, 1.42, .16, .12), at(0, -.56, 1.44, .03)], bone(.8)); // the tip you feel under the skin
  }
  { const v = (Math.floor((stem[1] - .3 * P) / P) * P + .34 * P + stem[1]) / 2 + .04 * P, R = wide(v); s.loft([[-.13, .5], [-.12, 1], [.12, .92], [.13, .4]].map(([y, k]) => ({ c: [...axis(v).slice(0, 2), axis(v)[2] + R * .1].map((c, i) => c + (i === 1 ? y * P : 0)), a: [R * k * 1.15, 0, 0], b: [0, 0, R * k] })), 10, bone(.6, true)); } // the first bone of the neck, a ring under the brain
  // the stem of the brain goes down into that ring
  { const seg = 12; s.loft([[-.66, .15, -.25], [-.8, .16, -.24], [-.92, .19, -.23], [-1.02, .27, -.22]].map(([y, w, z]) => { const c = place([0, y, z]); return { c, m: Array(seg).fill(c), p: Array.from({ length: seg }, (_, i) => place([cos(i / seg * TAU) * w, y, z + sin(i / seg * TAU) * w])) }; }), seg, bone(.9, true)); }
  // the sacrum and the tail bone close it
  { const R = wide(foot), c = axis(foot), rows = [[.1, .5], [.02, 1.15], [-.22, 1.42], [-.5, 1.2], [-.8, .86], [-1.05, .5], [-1.2, .24], [-1.34, .24], [-1.46, .15], [-1.6, .15], [-1.74, .02]];
    s.loft(rows.map(([y, k]) => ({ c: [c[0], foot + y * P, c[2] + R * (.1 + .35 * sin(-y * 1.8))], a: [R * k, 0, 0], b: [0, 0, R * .34 * min(1, k * 1.4)] })), 12, bone(.6, true));
    for (let i = 0; i < 4; i++) for (const x of [-1, 1]) s.dot([c[0] + x * R * (.52 - i * .09), foot - (.2 + i * .24) * P, c[2] + R * .85], 2.6, 1, .9); }
  // a fibre: brighter where it starts, thinner towards its end
  const fibre = (points, l0, l1, f) => points.slice(1).forEach((b, i) => { const n = points.length - 1; s.lines.push({ a: points[i], b, o: 1, l: [mix(l0, l1, i / n), mix(l0, l1, (i + 1) / n)], ...(f === undefined ? {} : { f: f + i / n }) }); });
  const ease = t => t * t * (3 - 2 * t);
  for (let i = 0; i < count; i++) for (const side of i === 4 ? [-1] : [-1, 1]) { // the fifth has the heart on its right
    const mine = (i % 2 ? 1 : -1) === side, v = -(i + 1), y0 = v + .5 * P, c = axis(y0), R = wide(y0), from = [c[0] + side * R * .62, y0, c[2] + R * .1], end = mine ? [side * reach, v, .1] : [side * reach * .4, v + .3, .1];
    const trunk = (t, k, r) => { const q = k * 1.26 + t * 5, w = r * (.35 + sin(t * PI)); return [mix(from[0], end[0], t), mix(from[1], end[1], ease(t)) + cos(q) * w, mix(from[2], end[2], t) + sin(q) * w]; }, r = .035; // twisted like a cord, not open like a leaf
    for (let k = 0; k < 5; k++) fibre(Array.from({ length: 13 }, (_, n) => trunk(n / 12, k, r)), mine ? .85 : .6, mine ? .85 : .12, mine ? k * .05 + i * .13 : undefined);
    s.dot([from[0] + side * R * .22, trunk(.12, 0, 0)[1], from[2] + .02], 3, 1, mine ? .9 : .5); // the knot of the root
    for (let k = 0; k < (mine ? 6 : 7); k++) { const t0 = (mine ? .22 : .3) + rnd(i * 2 + side, k) * .5, p = trunk(t0, k, r), up = k % 2 ? 1 : -1, size = .34 * (.6 + rnd(i, k + 9) * .7), lean = up * (.5 + rnd(i + side, k + 3) * .6);
      const twig = (t, way) => [p[0] + side * size * t * cos(lean * (.4 + t * way)), p[1] + size * t * sin(lean * (.4 + t * way)), p[2]];
      fibre(Array.from({ length: 7 }, (_, n) => twig(n / 6, .9)), .55, .03); const m = twig(.5, .9); fibre(Array.from({ length: 5 }, (_, n) => { const t = n / 4 * size * .5; return [m[0] + side * t * .95, m[1] - up * t * (.1 + n * .12), m[2]]; }), .35, .02); }
    if (mine) s.dot(end, 5);
  }
  // the nerves that go from the side of the vertebrae to the heart beside them; each ends on a point of the heart's own net
  if (heart) { const { big, x, y } = HEART, far = 1.4;
    [[-.6, .75, .1], [-.5, .42, .4], [-.75, .15, .3], [-.5, -.1, .8], [-.8, -.35, .5], [-.6, -.65, .5]].forEach((want, i) => {
      let near = null, gap = 9; for (let n = 0; n < heart.length; n += 3) { const q = heart.slice(n, n + 3), d = hypot(...sub(q, want)); if (d < gap) { gap = d; near = q; } }
      const y0 = y + far * (1 - i / 2.5), c = axis(y0), R = wide(y0), from = [c[0] + R * .62, y0, c[2] + R * .3], to = [x + near[0] * big, y + near[1] * big, near[2] * big + .02], sag = .2 * (1 - i / 2.5); // they open like a fan
      for (let k = 0; k < 4; k++) fibre(Array.from({ length: 17 }, (_, n) => { const t = n / 16, q = t * 7 + k * 1.26 + i, w = .035 * sin(t * PI); return [mix(from[0], to[0], t), mix(from[1], to[1], ease(t)) + sag * sin(t * PI) + cos(q) * w, mix(from[2], to[2], t) + .3 * sin(t * PI) + sin(q) * w]; }), .85, .85, i * .11 + k * .04);
      s.dot(from, 3, 1, .9); s.dot(to, 3.4); }); }
  s.far = () => 1; // its outlines keep their own colour
  return s;
}
