/* The way through the page in stops: one gesture of the wheel, or one press of a button, is one stop.
   Touch screens and the keyboard still scroll freely; the buttons, the index and the bar are there for them too. */
(() => {
  const steer = document.querySelector('.steer'), index = document.getElementById('index'), bar = document.querySelector('.how-far'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const top = el => el.getBoundingClientRect().top + scrollY, end = () => document.documentElement.scrollHeight - innerHeight;
  const stops = () => { // read again at every move: the sections change height with the window
    const H = innerHeight, walk = document.querySelector('.walk.sideways'), list = [{ y: 0 }];
    for (const el of document.querySelectorAll('[data-stop], section.content')) {
      if (!el.offsetHeight) continue; // without the pictures there are no words about them
      if (el.dataset.stop) { list.push({ y: document.body.classList.contains('no-scenes') ? top(el) - 76 : top(el.parentElement) + el.dataset.stop * H, id: el.id }); continue; } // still pictures: the words are where they are
      const climb = el.querySelector('.cert-climb.climbing'); if (climb) { list.push({ y: top(el), id: el.id }, { y: top(climb) + .76 * H, id: el.id }); continue; } // the title, then the whole spine with its cards
      const start = walk?.contains(el) ? walk.topOf(el) : top(el), pad = getComputedStyle(el), rest = el.offsetHeight - H - parseFloat(pad.paddingBottom) + 76 /* the last line stops above the buttons */, small = rest <= Math.max(0, parseFloat(pad.paddingTop) - 72), y = start + (small ? Math.max(0, rest) : 0), parts = small ? 0 : Math.ceil(rest / (.75 * H)); // one stop if the title stays below the bar
      for (let i = 0; i <= parts; i++) list.push({ y: y + (parts && rest * i / parts), id: el.id });
      if (walk && el.id === 'education') list.push({ y: y + el.offsetHeight + .22 * H, id: el.id }); // the whole city, before the projects
    }
    return list.map(s => ({ ...s, y: Math.round(Math.min(s.y, end())) })).sort((a, b) => a.y - b.y).filter((s, i, all) => !i || s.y - all[i - 1].y > 8);
  };

  let going = 0, goal = null, arrived = 0; // goal: where the page is moving to
  const halt = () => { cancelAnimationFrame(going); goal = null; };
  const go = y => {
    halt();
    if (calm.matches) return scrollTo({ top: y, behavior: 'instant' });
    const from = scrollY, way = y - from, time = Math.min(2200, 700 + 500 * Math.abs(way) / innerHeight); let start;
    goal = y;
    const move = now => {
      start ??= now; const t = Math.min(1, (now - start) / time), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      scrollTo({ top: from + way * e, behavior: 'instant' });
      if (t < 1) going = requestAnimationFrame(move); else { goal = null; arrived = performance.now(); }
    };
    going = requestAnimationFrame(move);
  };
  const step = dir => { const y = goal ?? scrollY, all = stops(), next = dir > 0 ? all.find(s => s.y > y + 8) : all.findLast(s => s.y < y - 8); if (next) go(next.y); };

  let last = 0, size = 0;
  addEventListener('wheel', e => {
    if (e.ctrlKey || calm.matches || Math.abs(e.deltaY) <= Math.abs(e.deltaX) || document.body.classList.contains('splash-on') || index.contains(e.target)) return;
    e.preventDefault();
    const now = performance.now(), d = Math.abs(e.deltaY), fresh = now - last > 150 || d > size * 1.5 + 4 || now - arrived > 700; // a touchpad keeps sending the tail of the same gesture
    last = now; size = d;
    if (goal === null && fresh) step(Math.sign(e.deltaY));
  }, { capture: true, passive: false }); // capture: the 3D map keeps the wheel for itself
  for (const type of ['keydown', 'pointerdown']) addEventListener(type, e => { if (!steer.contains(e.target)) halt(); }, { capture: true, passive: true }); // your hand wins

  steer.querySelector('.back').onclick = () => step(-1);
  steer.querySelector('.next').onclick = () => step(1);
  document.addEventListener('click', e => { if (e.target.closest('a[href^="#"], #panel-close')) halt(); }, true);
  index.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return;
    e.preventDefault(); e.stopPropagation(); index.hidePopover();
    go(stops().find(s => s.id === a.hash.slice(1)).y);
  });
  index.addEventListener('beforetoggle', e => { // the pictures that are not there have no entry; the one you are at is marked
    if (e.newState !== 'open') return;
    const all = stops(), here = all.findLast(s => s.y <= scrollY + .3 * innerHeight)?.id;
    for (const a of index.querySelectorAll('a')) { const id = a.hash.slice(1); a.hidden = !all.some(s => s.id === id); id === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }
  });

  const progress = () => { bar.style.transform = `scaleX(${Math.min(1, scrollY / Math.max(1, end()))})`; };
  for (const type of ['scroll', 'resize']) addEventListener(type, progress, { passive: true });
  progress();
})();
