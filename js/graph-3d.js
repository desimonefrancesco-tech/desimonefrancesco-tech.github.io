/* 3D portfolio map: the same graph as the 2D one (js/graph-data.js), as a rotating scene.
   Like a solar system: me in the centre, the sections on one circle around me, and each section
   a small sun of its own with its items circling it. Everything in one plane, turning clockwise.
   Links across sections are faint dashes with signals travelling along them. */
import * as THREE from 'three';
// ?bundle: one file instead of ~40 small dependency requests
import ForceGraph3D from 'https://esm.sh/3d-force-graph@1.81.0?bundle&external=three';
import SpriteText from 'https://esm.sh/three-spritetext@1.10.0?external=three';
import { THEMES, PHONE } from './graph-theme.js';

if (document.body.classList.contains('mode-3d')) init();

function init() {
  const { MAIN, SUB, CROSS } = window.GRAPH_DATA;
  const box = document.getElementById('graph3d');
  const narrow = matchMedia('(max-width: 600px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const palette = () => THEMES[document.body.dataset.theme === 'dark' ? 'dark' : 'light'];
  let THEME = palette();
  const ORBIT = 190;                    // sections around me
  const MOON = 44;                      // items around their section
  const TURN = (Math.PI * 2) / 120;     // sections: one full turn every 120 s
  const MOON_TURN = (Math.PI * 2) / 40; // items: one turn around their section every 40 s

  const all = [{ id: 'me', kind: 'me', label: 'Francesco De Simone', depth: 0, fx: 0, fy: 0, fz: 0 }];
  MAIN.forEach(([id, key, label]) => all.push({ id, kind: 'main', key, label, category: id, depth: 1 }));
  SUB.forEach(([id, label, category, content, href]) =>
    all.push({ id, kind: 'sub', key: 'map.' + id, label, category, content, href, depth: 2 }));
  // Sections evenly spaced around me; each section's items evenly spaced around it.
  const byId = Object.fromEntries(all.map(n => [n.id, n]));
  MAIN.forEach(([cat], i) => {
    byId[cat].angle = (i / MAIN.length) * Math.PI * 2;
    const items = all.filter(n => n.kind === 'sub' && n.category === cat);
    items.forEach((n, k) => { n.angle = (k / items.length) * Math.PI * 2; });
  });
  // y is up and the camera looks down from above, so a growing angle turns clockwise on screen.
  function place(time) {
    for (const n of all) {
      if (n.kind !== 'main') continue;
      const a = n.angle + time * TURN;
      n.fx = n.x = Math.cos(a) * ORBIT; n.fy = n.y = 0; n.fz = n.z = Math.sin(a) * ORBIT;
    }
    for (const n of all) {
      if (n.kind !== 'sub') continue;
      const c = byId[n.category], a = n.angle + time * MOON_TURN;
      n.fx = n.x = c.x + Math.cos(a) * MOON; n.fy = n.y = 0; n.fz = n.z = c.z + Math.sin(a) * MOON;
    }
    moonRings.forEach(([ring, c]) => ring.position.set(c.x, 0, c.z));
  }
  let moonRings = [];
  place(0);
  const nodes = all; // phones too: the camera just sits further back
  const shown = new Set(nodes.map(n => n.id));
  const links = [
    ...MAIN.map(([id]) => ({ source: 'me', target: id, kind: 'main' })),
    ...SUB.map(([id, , cat]) => ({ source: cat, target: id, kind: 'sub' })),
    ...CROSS.map(([a, b]) => ({ source: a, target: b, kind: 'cross' })),
  ].filter(l => shown.has(l.source) && shown.has(l.target));
  const nb = new Map(nodes.map(n => [n.id, new Set([n.id])]));
  links.forEach(l => { nb.get(l.source).add(l.target); nb.get(l.target).add(l.source); });

  const lang = () => document.body.dataset.lang || 'it';
  const text = n => (n.key && lang() === 'en' && typeof EN !== 'undefined' && EN[n.key]) || n.label;


  // ── Node objects
  const parts = new Map();
  // The nav-bar FDS "data" logo, recoloured light, as an image for the centre badge
  const logo = new Image();
  {
    const svg = document.querySelector('.nav-brand-mark svg').cloneNode(true);
    svg.setAttribute('width', '320'); svg.setAttribute('height', '160');
    logo.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.outerHTML.replaceAll('currentColor', '#F4F4F5'));
  }
  function meSprite() {
    const S = 512, C = S / 2, R = 196;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const ctx = c.getContext('2d'), tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const draw = () => {
      ctx.clearRect(0, 0, S, S);
      // soft orange→blue halo
      const halo = ctx.createRadialGradient(C, C, R * 0.8, C, C, C);
      halo.addColorStop(0, 'rgba(245,130,13,0.35)'); halo.addColorStop(0.5, 'rgba(212,212,216,0.18)'); halo.addColorStop(1, 'rgba(212,212,216,0)');
      ctx.fillStyle = halo; ctx.fillRect(0, 0, S, S);
      // disc: lighter blue at the top-left, deep navy at the edge
      const disc = ctx.createRadialGradient(C - R * 0.35, C - R * 0.4, R * 0.1, C, C, R);
      disc.addColorStop(0, '#3F3F46'); disc.addColorStop(0.6, THEME.me); disc.addColorStop(1, '#000000');
      ctx.beginPath(); ctx.arc(C, C, R, 0, Math.PI * 2); ctx.fillStyle = disc; ctx.fill();
      // ring: orange fading into light blue
      const ring = ctx.createLinearGradient(C - R, C - R, C + R, C + R);
      ring.addColorStop(0, '#F5820D'); ring.addColorStop(0.55, '#F5A04D'); ring.addColorStop(1, '#D4D4D8');
      ctx.lineWidth = 16; ctx.strokeStyle = ring;
      ctx.beginPath(); ctx.arc(C, C, R, 0, Math.PI * 2); ctx.stroke();
      if (logo.complete && logo.naturalWidth) ctx.drawImage(logo, C - R * 0.78, C - R * 0.39, R * 1.56, R * 0.78);
      tex.needsUpdate = true;
    };
    logo.onload = draw;
    draw();
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    s.scale.set(76, 76, 1);
    return s;
  }
  // Soft glow sprite behind each ball, one shared texture per colour
  const glowTex = col => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const ctx = c.getContext('2d'), g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const GLOW = { main: glowTex('rgba(245,130,13,0.75)'), sub: glowTex('rgba(212,212,216,0.7)') };
  function nodeObject(n) {
    const g = new THREE.Group();
    if (n.kind === 'me') { g.add(meSprite()); return g; }
    const r = n.kind === 'main' ? 6 : 3.4;
    // Phong: a shiny highlight and darker side give each ball depth
    const mat = new THREE.MeshPhongMaterial({
      color: n.kind === 'main' ? THEME.category : THEME.leaf, transparent: true, shininess: 70,
      specular: n.kind === 'main' ? '#FFE2C2' : '#E4E4E7',
      emissive: n.kind === 'main' ? THEME.category : THEME.leafGlow, emissiveIntensity: n.kind === 'main' ? 0.25 : 0.18,
    });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), mat);
    const halo = new THREE.SpriteMaterial({ map: GLOW[n.kind], transparent: true, depthWrite: false, opacity: 0.6 });
    const glow = new THREE.Sprite(halo); glow.scale.set(r * 5, r * 5, 1);
    g.add(glow);
    const label = new SpriteText(text(n), n.kind === 'main' ? 8.5 : 6.5, n.kind === 'main' ? THEME.label : THEME.labelSoft);
    label.fontFace = THEME.fontBody; label.fontWeight = n.kind === 'main' ? '700' : '500';
    label.material.depthWrite = false;
    label.position.y = -(r + 5);
    g.add(ball, label);
    parts.set(n.id, { mat, halo, label, kind: n.kind });
    return g;
  }

  // ── Dashed cross links (the default link object is a solid line)
  function dashed() {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    return new THREE.Line(geo, new THREE.LineDashedMaterial({ color: THEME.linkCross, dashSize: 2, gapSize: 3, transparent: true, opacity: 0.18 }));
  }
  function placeDashed(obj, { start, end }, l) {
    if (l.kind !== 'cross') return false;
    const p = obj.geometry.attributes.position;
    p.setXYZ(0, start.x, start.y, start.z); p.setXYZ(1, end.x, end.y, end.z); p.needsUpdate = true;
    obj.computeLineDistances();
    return true;
  }

  // ── Hover: the node and its neighbours stay lit, the rest fades
  let hover = null;
  const idOf = e => (typeof e === 'object' ? e.id : e);
  const lit = l => !hover || idOf(l.source) === hover.id || idOf(l.target) === hover.id;
  const linkColor = l => !lit(l) ? THEME.linkDim : hover ? THEME.highlight : l.kind === 'main' ? THEME.linkMain : THEME.link;
  function paint() {
    const near = hover && nb.get(hover.id);
    nodes.forEach(n => {
      const p = parts.get(n.id); if (!p) return;
      const o = !near || near.has(n.id) ? 1 : 0.15;
      p.mat.opacity = o; p.halo.opacity = o * 0.6; p.label.material.opacity = o;
    });
    graph.linkColor(linkColor);
    links.forEach(l => { if (l.kind === 'cross' && l.__lineObj) l.__lineObj.material.opacity = !hover ? 0.18 : lit(l) ? 0.5 : 0.04; });
  }

  // ── Click: open the panel, or the link / certificate
  function activate(n) {
    if (n.kind === 'me') return openPanel('about', null, true);
    if (n.href) return n.href.startsWith('http') ? window.open(n.href, '_blank', 'noopener') : (location.href = n.href);
    const cert = n.category === 'certs' && n.content && n.content.match(/data-cert="([^"]+)"/);
    if (cert) return void (location.href = 'scheda.html?id=' + cert[1]);
    openPanel(n.kind === 'main' ? n.id : n.category, n.content, true);
  }

  const graph = ForceGraph3D({ controlType: 'orbit' })(box)
    .backgroundColor('rgba(0,0,0,0)') // transparent: the particle canvas behind shows through
    .showNavInfo(false)
    .enableNodeDrag(false)
    .nodeThreeObject(nodeObject)
    .nodeLabel(() => '')
    .linkThreeObject(l => (l.kind === 'cross' ? dashed() : null))
    .linkPositionUpdate(placeDashed)
    .linkColor(linkColor)
    .linkWidth(l => (l.kind === 'main' ? 0.6 : 0))
    .linkDirectionalParticles(l => (l.kind === 'cross' ? 2 : 0)) // the "signals" between related items
    .linkDirectionalParticleSpeed(reduced ? 0 : 0.008)
    .linkDirectionalParticleWidth(2.6)
    .linkDirectionalParticleColor(() => THEME.highlight)
    .d3AlphaMin(0)
    .cooldownTicks(Infinity)
    .cooldownTime(Infinity)
    .onNodeHover(n => {
      hover = n || null;
      box.style.cursor = n ? 'pointer' : '';
      paint();
    })
    .onNodeClick(activate)
    .graphData({ nodes, links });

  // Positions come from the orbits, not from physics.
  graph.d3Force('charge', null).d3Force('center', null);
  graph.d3Force('link').strength(0);
  let time = 0, last = performance.now();
  graph.onEngineTick(() => {
    const now = performance.now();
    if (!reduced && !hover) time += (now - last) / 1000; // stops while pointing at a node, so it is easy to click
    last = now;
    place(time);
  });
  // The orbits themselves, drawn faintly
  const circle = r => {
    const pts = Array.from({ length: 97 }, (_, i) => new THREE.Vector3(Math.cos((i / 96) * Math.PI * 2) * r, 0, Math.sin((i / 96) * Math.PI * 2) * r));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: THEME.orbit, transparent: true, opacity: 0.25 }));
    graph.scene().add(line);
    return line;
  };
  const rings = [circle(ORBIT)];
  moonRings = MAIN.filter(([cat]) => SUB.some(s => s[2] === cat)).map(([cat]) => [circle(MOON), byId[cat]]);
  rings.push(...moonRings.map(([r]) => r));
  // The map runs only while it can be seen: paused behind the entry screen (two WebGL scenes at
  // once made the tubes stutter) and once you have scrolled past it
  let onScreen = true, drawn = false;
  const wake = () => {
    if (!drawn) return;
    if (!onScreen || box.style.opacity === '0' || document.body.classList.contains('splash-on')) return graph.pauseAnimation();
    last = performance.now(); graph.resumeAnimation();
  };
  // the first drawing takes ~350ms: done now, behind the entry screen, so the click on Esplora stays smooth
  const firstDraw = () => { drawn = graph.renderer().info.render.frame > 0; drawn ? wake() : setTimeout(firstDraw, 100); };
  setTimeout(firstDraw, 400);
  // where the ring around the logo is on screen (the light trail of the entry screen ends in it)
  box.ring = () => {
    const at = v => graph.graph2ScreenCoords(v.x, v.y, v.z), b = box.getBoundingClientRect();
    const c = at(new THREE.Vector3()), e = at(new THREE.Vector3(76 * 196 / 512, 0, 0).applyQuaternion(graph.camera().quaternion));
    return { x: b.left + c.x, y: b.top + c.y, r: Math.hypot(e.x - c.x, e.y - c.y) };
  };
  // the map as lines in pixels inside its box: js/scenes.js takes them apart when you scroll
  box.map = () => {
    const at = (x, y, z) => { const p = graph.graph2ScreenCoords(x, y, z); return [p.x, p.y, 0]; }, b = box.getBoundingClientRect(), ring = box.ring(), out = [];
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(graph.camera().quaternion), pos = Object.fromEntries(nodes.map(n => [n.id, at(n.x, n.y, n.z)]));
    const size = (n, r) => at(n.x + side.x * r, n.y + side.y * r, n.z + side.z * r)[0] - pos[n.id][0];
    for (const l of links) {
      const a = byId[idOf(l.source)], z = byId[idOf(l.target)], cross = l.kind === 'cross';
      out.push({ a: pos[a.id], b: pos[z.id], o: l.kind === 'main' ? 1 : 0, l: cross ? 0.15 : 0.5, r1: cross ? 0 : size(z, z.kind === 'main' ? 6 : 3.4) });
    }
    const loop = (n, point, look) => { for (let i = 0; i < n; i++) out.push({ a: point(i / n * Math.PI * 2), b: point((i + 1) / n * Math.PI * 2), ...look }); };
    loop(96, q => at(Math.cos(q) * ORBIT, 0, Math.sin(q) * ORBIT), { o: 0, l: 0.4 });
    moonRings.forEach(([, m]) => loop(48, q => at(m.x + Math.cos(q) * MOON, 0, m.z + Math.sin(q) * MOON), { o: 0, l: 0.4 }));
    loop(64, q => [ring.x - b.left + Math.cos(q) * ring.r, ring.y - b.top + Math.sin(q) * ring.r, 0], { o: 1, l: 1 });
    return out;
  };
  box.node = id => { // where a planet is inside the box, and how big it looks
    const n = byId[id], side = new THREE.Vector3(6, 0, 0).applyQuaternion(graph.camera().quaternion), p = graph.graph2ScreenCoords(n.x, n.y, n.z), q = graph.graph2ScreenCoords(n.x + side.x, n.y + side.y, n.z + side.z);
    return { x: p.x, y: p.y, r: Math.hypot(q.x - p.x, q.y - p.y) };
  };
  box.wake = wake; // js/scenes.js: once the map has come apart its own drawing rests
  document.addEventListener('fds:enter', wake, { once: true });
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; wake(); }).observe(box);
  // ── Background particles: orange and blue dots drifting behind the whole page (fixed layer),
  // joined by faint lines when two come close (a slow "data" constellation). Not on phones: one moving thing is enough
  if (!PHONE) {
    const bg = document.createElement('canvas');
    bg.className = 'graph-particles'; bg.setAttribute('aria-hidden', 'true');
    // on the entry screen they float over the tubes; it hands them back to the page when it closes
    const tubes = document.getElementById('splash-canvas');
    tubes ? tubes.after(bg) : document.body.prepend(bg);
    const ctx = bg.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    let W = 0, H = 0, P = [];
    const size = () => {
      W = bg.offsetWidth; H = bg.offsetHeight;
      bg.width = W * dpr; bg.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      P = Array.from({ length: Math.min(140, Math.round(W * H / 11000)) }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
        r: 1 + Math.random() * 1.8, o: Math.random() < 0.4,
      }));
    };
    const frame = () => {
      const dark = document.body.dataset.theme === 'dark';
      const blue = dark ? '212,212,216' : '17,17,17', orange = '245,130,13';
      ctx.clearRect(0, 0, W, H);
      for (const p of P) {
        if (!reduced) { p.x += p.vx; p.y += p.vy; }
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
      }
      ctx.lineWidth = 0.6;
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 120) continue;
        ctx.strokeStyle = `rgba(${a.o && b.o ? orange : blue},${(1 - d / 120) * (dark ? 0.22 : 0.16)})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (const p of P) {
        ctx.fillStyle = `rgba(${p.o ? orange : blue},${dark ? 0.7 : 0.45})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    };
    // hidden tab: draw nothing
    const loop = () => { if (!document.hidden) frame(); requestAnimationFrame(loop); };
    size(); new ResizeObserver(size).observe(bg);
    loop();
  }

  // Light / dark: the scene follows the site's theme button
  function recolor() {
    THEME = palette();
    rings.forEach(r => r.material.color.set(THEME.orbit));
    parts.forEach(p => {
      p.label.color = p.kind === 'main' ? THEME.label : THEME.labelSoft;
      if (p.kind === 'sub') p.mat.emissive.set(THEME.leafGlow);
    });
    links.forEach(l => { if (l.kind === 'cross' && l.__lineObj) l.__lineObj.material.color.set(THEME.linkCross); });
    paint();
  }
  new MutationObserver(recolor).observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });

  const controls = graph.controls();
  controls.autoRotate = false; // the orbits already turn the whole system
  controls.enableDamping = true;
  graph.renderer().domElement.style.touchAction = 'pan-y'; // a finger moving up/down still scrolls the page
  // zoom: pinch, or Ctrl + wheel; a plain wheel still scrolls the page down to the sections
  controls.enableZoom = true;
  // two fingers belong to the map: without this a pinch that drifts up or down scrolls the page
  box.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  controls.minDistance = 90; controls.maxDistance = 1500;
  box.addEventListener('wheel', e => { if (!e.ctrlKey) e.stopPropagation(); }, { capture: true });
  const zoomBy = k => {
    const p = graph.camera().position, d = p.length() * k;
    if (d < controls.minDistance || d > controls.maxDistance) return;
    graph.cameraPosition({ x: p.x * k, y: p.y * k, z: p.z * k }, undefined, 300);
  };
  const zb = document.createElement('div');
  zb.className = 'graph-zoom';
  zb.innerHTML = '<button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Zoom out">−</button>';
  const [zin, zout] = zb.children;
  zin.onclick = () => zoomBy(0.8); zout.onclick = () => zoomBy(1.25);
  box.after(zb);
  graph.renderer().shadowMap.enabled = false; // no shadows anywhere, phones included
  const intro = document.querySelector('.graph-intro');
  let fitted = '';
  const fit = () => {
    // desktop: the map fills the whole screen but is centred in the space right of the glass intro
    // panel: the box runs past the right edge by the panel's width (hidden by the hero's overflow)
    const home = box.parentElement;
    const panel = !narrow.matches && getComputedStyle(intro).position === 'absolute' && intro.offsetParent
      ? intro.getBoundingClientRect().right - home.getBoundingClientRect().left : 0;
    box.style.right = panel ? -panel + 'px' : '';
    graph.width(box.clientWidth).height(box.clientHeight);
    const w = box.clientWidth, h = box.clientHeight;
    // fill the free space (map is ~0.775·height wide at far=1, about 1.3:1)
    const free = w - 2 * panel;
    fitted = w + 'x' + h;
    const far = narrow.matches ? 1.3 : Math.max(0.55, 0.775 * h / (0.82 * Math.min(free, h * 1.4)));
    // flatter view on desktop: the map spreads wider than tall
    graph.cameraPosition(narrow.matches ? { x: 0, y: 430 * far, z: 570 * far } : { x: 0, y: 300 * far, z: 650 * far });
  };
  fit();
  narrow.addEventListener('change', fit);
  // phones fire resize when the address bar hides: refit only if the map's box really changed
  addEventListener('resize', () => { if (fitted !== box.clientWidth + 'x' + box.clientHeight) fit(); });
  // Glass intro panel: close it to see only the map, reopen it from the corner button
  const toggleIntro = closed => { document.body.classList.toggle('intro-closed', closed); scrollTo({ top: 0, behavior: 'instant' }); fit(); }; // back to the top, or the bar covers the map's buttons
  document.querySelector('.intro-close').addEventListener('click', () => toggleIntro(true));
  document.querySelector('.intro-open').addEventListener('click', () => toggleIntro(false));

  // ── Keyboard / screen-reader list of every node (all of them, phones included)
  const list = document.getElementById('graph-list');
  const ul = list.querySelector('ul');
  const buttons = all.map(n => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.className = 'gl-' + n.kind;
    b.addEventListener('click', () => activate(n));
    li.append(b); ul.append(li);
    return [n, b];
  });
  const relabel = () => {
    buttons.forEach(([n, b]) => { b.textContent = text(n) + (n.href ? ' ↗' : ''); });
    nodes.forEach(n => { const p = parts.get(n.id); if (p) p.label.text = text(n); });
  };
  relabel();
  new MutationObserver(relabel).observe(document.body, { attributes: true, attributeFilter: ['data-lang'] });
}
