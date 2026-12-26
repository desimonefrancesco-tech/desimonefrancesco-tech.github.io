/* Shapes made of nodes and links, like the map: hands (contact), towers (experience), candles (projects).
   Each is two halves, grey and orange, that slide together the first time they are seen. */
(() => {
  const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
  // boxes and lines as a grid of nodes, joined along the grid and once across each square
  const mesh = () => {
    const pts = [], links = [];
    return { pts, links,
      line(a, b) {
        const n = Math.max(1, Math.round(hyp(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.25)); let last;
        for (let i = 0; i <= n; i++) {
          const [x, y, z] = [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * i / n), p = { x, y, z, n: [0, 0, 1], light: 0.9 };
          pts.push(p); if (last) links.push([last, p]); last = p;
        }
      },
      box(cx, y0, cz, w, h, d, step) {
        const N = [w, h, d].map(v => Math.max(1, Math.round(v / step))), at = {};
        for (let i = 0; i <= N[0]; i++) for (let j = 0; j <= N[1]; j++) for (let k = 0; k <= N[2]; k++) {
          const n = [i, j, k].map((v, a) => (v === N[a]) - (v === 0)), l = hyp(...n);
          if (l) pts.push(at[[i, j, k]] = { x: cx + (i / N[0] - 0.5) * w, y: y0 + j / N[1] * h, z: cz + (k / N[2] - 0.5) * d, n: n.map(v => v / l), side: n });
        }
        for (const key in at) for (const [i, j, k] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1], [1, 0, 1]]) {
          const q = key.split(','), a = at[key], b = at[[+q[0] + i, +q[1] + j, +q[2] + k]];
          if (b && a.side.some((v, f) => v && v === b.side[f])) links.push([a, b]); // both on one face
        }
      } };
  };

  const SHAPES = {
    hands: { swap: true, from: 3.2, view: [26, 8.4], phone: 14, touch: 0, parts: () => PHOTO_HANDS.map(({ p, l }) => {
      const pts = p.map(([x, y, z, light]) => ({ x, y, z, light: Math.max(light, 0.26), n: [0, 0, 1] })), links = [];
      for (let i = 0; i < l.length; i += 2) links.push([pts[l[i]], pts[l[i + 1]]]);
      return { pts, links };
    }) },
    // candlestick chart, [open, close, low, high]: falling candles grey, rising ones orange
    candles: { from: 2.6, view: [18.5, 6.8], phone: 15.5, yaw: -0.4, pitch: 0.1, parts: () => {
      const days = [[-1.2, -2.0, -2.6, -0.8], [-2.0, -0.9, -2.5, -0.5], [-0.9, -1.6, -2.3, -0.4], [-1.6, -2.3, -2.9, -1.2], [-2.3, -0.8, -2.6, -0.3], [-0.8, 0.3, -1.2, 0.8],
        [0.3, -0.6, -1.2, 0.7], [-0.6, 0.9, -0.9, 1.3], [0.9, 0.3, -0.3, 1.6], [0.3, 1.5, -0.1, 2.0], [1.5, 0.8, 0.2, 2.2], [0.8, 2.4, 0.5, 3.0]];
      const out = [mesh(), mesh()];
      days.forEach(([open, close, low, high], i) => {
        const x = (i - 5.5) * 1.35, m = out[+(close > open)], top = Math.max(open, close), end = Math.min(open, close);
        m.box(x, end, 0, 0.62, top - end, 0.62, 0.3); m.line([x, top, 0], [x, high, 0]); m.line([x, end, 0], [x, low, 0]);
      });
      return out;
    } },
    // financial district: two blocks of towers sliding together
    skyline: { from: 2.6, view: [18.5, 6.8], phone: 15.5, yaw: -0.5, pitch: 0.12, parts: () => {
      const out = [mesh(), mesh()], base = -2.45;
      const tower = (g, x, z, w, ...tiers) => { // tiers: heights, each one narrower
        let y = base;
        tiers.forEach((h, i) => { const k = w * (1 - i * 0.28); out[g].box(x, y, z, k, h, k, 0.42); y += h; });
        return y;
      };
      tower(0, -7.2, 0.4, 1.3, 1.5); tower(0, -5.5, -0.5, 1.4, 2.3, 0.7); tower(0, -3.7, 0.5, 1.3, 1.9); tower(0, -2.1, -0.4, 1.5, 3.0, 0.8);
      const spire = tower(1, 0, 0.3, 1.7, 3.3, 0.9, 0.5); out[1].line([0, spire, 0.3], [0, spire + 0.8, 0.3]);
      tower(1, 2.1, -0.5, 1.5, 3.6); tower(1, 3.9, 0.5, 1.4, 2.1, 0.6); tower(1, 5.6, -0.4, 1.3, 2.9); tower(1, 7.2, 0.4, 1.3, 1.6);
      return out;
    } },
  };

  // three more towers at the end of the city, one for each school: university, foundation, high school. Only for js/scenes.js
  SHAPES.campus = { parts: () => {
    const m = mesh(), base = -2.45;
    for (const [x, z, w, ...tiers] of [[9, -0.4, 1.6, 3.1, 0.8], [10.8, 0.4, 1.4, 2.2, 0.6], [12.5, -0.4, 1.4, 3.4]]) {
      let y = base; tiers.forEach((h, i) => { const k = w * (1 - i * 0.28); m.box(x, y, z, k, h, k, 0.42); y += h; });
      if (w > 1.5) m.line([x, y, z], [x, y + 0.7, z]);
      const f = z + w / 2; m.line([x - 0.2, base, f], [x - 0.2, base + 0.45, f]); m.line([x - 0.2, base + 0.45, f], [x + 0.2, base + 0.45, f]); m.line([x + 0.2, base + 0.45, f], [x + 0.2, base, f]); // the door
    }
    return [m];
  } };
  window.NODE_SHAPES = SHAPES; // js/scenes.js builds them out of the map's lines; drawn here only without WebGL
  window.nodeShape = (canvas, name, reduced) => {
    const ctx = canvas.getContext('2d');
    const shape = SHAPES[name], parts = shape.parts();
    let visible = false, W, H, start = null, raf = 0, last = 0, pointer = [0, 0], yaw = 0, pitch = 0;
    const signals = Array.from({ length: canvas.clientWidth < 600 ? 6 : 14 }, (_, i) => ({ part: i % 2, link: parts[i % 2].links[(i * 97) % parts[i % 2].links.length], t: i / 14 }));
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!raf) frame(performance.now());
    };
    function frame(now) {
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.1)); last = now;
      if (start === null) start = now;
      // the first animation frame can carry a time just before `start`
      const t = reduced ? 1 : Math.max(0, Math.min((now - start) / 2200, 1)), ease = 1 - (1 - t) ** 3;
      const k = 1 - Math.exp(-3 * dt), idle = reduced ? 0 : Math.sin(now / 2600) * 0.05;
      yaw += (pointer[0] * 0.28 + idle - yaw) * k; pitch += (pointer[1] * 0.14 - pitch) * k;
      const Y = yaw + (shape.yaw || 0), P = pitch + (shape.pitch || 0), cy = Math.cos(Y), sy = Math.sin(Y), cp = Math.cos(P), sp = Math.sin(P);
      // phones: closer in, the arms run off the edges
      const s = Math.min(W / (W < 700 && shape.phone || shape.view[0]), H / shape.view[1]);
      const dark = document.body.dataset.theme === 'dark', INK = [dark ? '225,225,230' : '40,40,46', dark ? '245,130,13' : '212,100,0']; if (shape.swap) INK.reverse(); // the man is the orange one
      ctx.clearRect(0, 0, W, H);
      parts.forEach(({ pts, links }, g) => {
        const shift = (g ? 1 : -1) * shape.from * (1 - ease);
        for (const p of pts) {
          const x = p.x + shift, X = x * cy + p.z * sy, Z = p.z * cy - x * sy, Y = p.y * cp - Z * sp;
          const nz = (p.n[2] * cy - p.n[0] * sy) * cp + p.n[1] * sp;
          p.sx = W / 2 + X * s; p.sy = H * 0.47 - Y * s;
          p.a = (p.light ?? (nz > 0 ? 0.4 + nz * 0.6 : 0.07)) * Math.min(1, t * 3); // the side facing you is brighter
        }
        // links in a few brightness steps, one path each: fast enough for phones
        const steps = [[], [], [], [], []];
        for (const l of links) steps[Math.min(4, Math.floor((l[0].a + l[1].a) / 2 * 5))].push(l);
        ctx.lineWidth = 0.8;
        steps.forEach((list, i) => {
          ctx.strokeStyle = `rgba(${INK[g]},${0.04 + i * 0.11})`; ctx.beginPath();
          for (const [a, b] of list) { ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); }
          ctx.stroke();
        });
        for (const p of pts) {
          ctx.fillStyle = `rgba(${INK[g]},${p.a})`;
          ctx.beginPath(); ctx.arc(p.sx, p.sy, (0.7 + p.a * 1.1) * Math.min(1, s / 41), 0, 7); ctx.fill();
        }
      });
      // signals walking along the links, as on the map
      if (!reduced && t > 0.5) for (const q of signals) {
        q.t += dt * 2.2;
        if (q.t >= 1) {
          const next = parts[q.part].links.filter(l => l[0] === q.link[1] || l[1] === q.link[1]);
          const l = next[Math.floor(Math.random() * next.length)];
          q.link = l[0] === q.link[1] ? l : [l[1], l[0]]; q.t = 0;
        }
        const [a, b] = q.link, x = a.sx + (b.sx - a.sx) * q.t, y = a.sy + (b.sy - a.sy) * q.t;
        ctx.fillStyle = q.part ? (dark ? '#fff' : '#0B0B0C') : '#F5820D';
        ctx.beginPath(); ctx.arc(x, y, 2.2 * Math.min(1, s / 32), 0, 7); ctx.fill();
      }
      // the contact point lights up
      if (t > 0.9 && shape.touch !== undefined) {
        const x = W / 2, y = H * 0.47 - shape.touch * cp * s, r = s * (0.75 + (reduced ? 0 : Math.sin(now / 500) * 0.1)) * (t - 0.9) * 10;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, 'rgba(255,190,110,0.95)'); glow.addColorStop(0.25, 'rgba(245,130,13,0.5)'); glow.addColorStop(1, 'rgba(245,130,13,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      }
      raf = visible && !reduced ? requestAnimationFrame(frame) : 0;
    }
    // runs only while it can be seen; the shapes come together the first time
    size(); new ResizeObserver(size).observe(canvas);
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
      if (!visible) { cancelAnimationFrame(raf); raf = 0; if (start !== null && performance.now() - start < 2200) start = null; }
    }, { threshold: 0.35 }).observe(canvas);
    if (!reduced) addEventListener('pointermove', e => { pointer = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; });
    new MutationObserver(() => { if (!raf) frame(performance.now()); }).observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
  };
})();
