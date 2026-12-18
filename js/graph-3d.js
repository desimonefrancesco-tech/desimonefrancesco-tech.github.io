/* 3D portfolio map: the same graph as the 2D one (js/graph-data.js), as a rotating scene.
   Like a solar system: me in the centre, the sections on one circle around me, and each section
   a small sun of its own with its items circling it. Everything in one plane, turning clockwise.
   Links across sections are faint dashes with signals travelling along them. */
import * as THREE from 'three';
import ForceGraph3D from 'https://esm.sh/3d-force-graph@1.81.0?external=three';
import SpriteText from 'https://esm.sh/three-spritetext@1.10.0?external=three';
import { THEMES } from './graph-theme.js';

if (document.body.classList.contains('mode-3d')) init();

function init() {
  const { MAIN, SUB, CROSS } = window.GRAPH_DATA;
  const box = document.getElementById('graph3d');
  const narrow = matchMedia('(max-width: 700px)');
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
    all.push({ id, kind: 'sub', label, category, content, href, depth: 2 }));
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
  function meSprite() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d'), tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const draw = () => {
      ctx.clearRect(0, 0, 256, 256);
      ctx.save(); ctx.beginPath(); ctx.arc(128, 128, 116, 0, Math.PI * 2); ctx.closePath();
      ctx.fillStyle = THEME.me; ctx.fill(); ctx.clip();
      ctx.fillStyle = THEME.meText; ctx.font = `700 84px ${THEME.fontDisplay}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FDS', 128, 134);
      ctx.restore();
      ctx.lineWidth = 10; ctx.strokeStyle = THEME.meRing;
      ctx.beginPath(); ctx.arc(128, 128, 118, 0, Math.PI * 2); ctx.stroke();
      tex.needsUpdate = true;
    };
    document.fonts.ready.then(() => draw());
    draw();
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    s.scale.set(42, 42, 1);
    return s;
  }
  function nodeObject(n) {
    const g = new THREE.Group();
    if (n.kind === 'me') { g.add(meSprite()); return g; }
    const r = n.kind === 'main' ? 6 : 3.4;
    const mat = new THREE.MeshLambertMaterial({
      color: n.kind === 'main' ? THEME.category : THEME.leaf, transparent: true,
      emissive: n.kind === 'main' ? THEME.category : THEME.leafGlow, emissiveIntensity: n.kind === 'main' ? 0.35 : 0.25,
    });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat);
    const label = new SpriteText(text(n), n.kind === 'main' ? 8.5 : 6.5, n.kind === 'main' ? THEME.label : THEME.labelSoft);
    label.fontFace = THEME.fontBody; label.fontWeight = n.kind === 'main' ? '700' : '500';
    label.material.depthWrite = false;
    label.position.y = -(r + 5);
    g.add(ball, label);
    parts.set(n.id, { mat, label, kind: n.kind });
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
      p.mat.opacity = o; p.label.material.opacity = o;
    });
    graph.linkColor(linkColor);
    links.forEach(l => { if (l.kind === 'cross' && l.__lineObj) l.__lineObj.material.opacity = !hover ? 0.18 : lit(l) ? 0.5 : 0.04; });
  }

  // ── Click: open the panel, or the link / certificate
  function activate(n) {
    if (n.kind === 'me') return openPanel('about', null, true);
    if (n.href) return n.href.startsWith('http') ? window.open(n.href, '_blank', 'noopener') : (location.href = n.href);
    const cert = n.category === 'certs' && n.content && n.content.match(/data-cert="([^"]+)"/);
    const certLink = cert && typeof CERT_DATA !== 'undefined' && CERT_DATA[cert[1]] && CERT_DATA[cert[1]].link;
    if (certLink) return window.open(certLink, '_blank', 'noopener');
    openPanel(n.kind === 'main' ? n.id : n.category, n.content, true);
  }

  const graph = ForceGraph3D({ controlType: 'orbit' })(box)
    .backgroundColor(THEME.bg)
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
  // Light / dark: the scene follows the site's theme button
  function recolor() {
    THEME = palette();
    graph.backgroundColor(THEME.bg);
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
  controls.enableZoom = false; // the wheel scrolls the page down to the sections
  graph.renderer().shadowMap.enabled = false; // no shadows anywhere, phones included
  const fit = () => {
    graph.width(box.clientWidth).height(box.clientHeight);
    // desktop: fill the box (map is ~0.775·height wide at far=1, about 1.3:1)
    const w = box.clientWidth, h = box.clientHeight;
    const far = narrow.matches ? 1.12 : Math.max(0.55, 0.775 * h / (0.92 * Math.min(w, h * 1.4)));
    // flatter view on desktop: the map spreads wider than tall
    graph.cameraPosition(narrow.matches ? { x: 0, y: 430 * far, z: 570 * far } : { x: 0, y: 300 * far, z: 650 * far });
  };
  fit();
  narrow.addEventListener('change', fit);
  addEventListener('resize', fit);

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
