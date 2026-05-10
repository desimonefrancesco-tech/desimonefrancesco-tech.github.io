/* ================================================================
   Francesco De Simone — Portfolio
   Node-graph background + nav interactions
   ================================================================ */

// ─── 0. Cert modal data ───────────────────────────────────────────
const CERTS = {
  'notion-advanced': {
    issuer:  'Notion Academy',
    title:   'Notion Advanced Badge',
    date:    'maggio 2026 · scadenza maggio 2028',
    desc:    'Certificazione avanzata Notion che attesta competenze nella progettazione di workspace complessi, database relazionali avanzati, automazioni, ottimizzazione dei processi e strutturazione di sistemi scalabili.',
    skills:  ['Notion', 'Database', 'Strutture dati', 'Agile Project Management', 'Project Management', 'Programmazione', 'Ottimizzazione dei processi'],
    verify:  'https://verify.skilljar.com/c/iexbmkurs5cn',
    id:      'iexbmkurs5cn',
  },
  'notion-workflows': {
    issuer:  'Notion Academy',
    title:   'Notion Workflows Badge',
    date:    'aprile 2026 · scadenza aprile 2028',
    desc:    'Certificazione focalizzata sulla creazione di workflow automatizzati in Notion: database relazionali, automazioni, knowledge base e workspace scalabili per gestione di progetti e operazioni.',
    skills:  ['Notion', 'Database', 'Agile Project Management', 'Project Management', 'Programmazione', 'Strutture dati', 'Ottimizzazione dei processi'],
    verify:  'https://verify.skilljar.com/c/22o3mtnjrazb',
    id:      '22o3mtnjrazb',
  },
  'notion-essentials': {
    issuer:  'Notion Academy',
    title:   'Notion Essentials Badge',
    date:    'aprile 2026 · scadenza aprile 2028',
    desc:    'Certificazione base che attesta la comprensione dei fondamenti di Notion: gestione di contenuti, database e flussi di lavoro digitali.',
    skills:  ['Notion', 'Database', 'Strutture dati', 'Informatica', 'Project Management'],
    verify:  'https://verify.skilljar.com/c/srw88pnp3629',
    id:      'srw88pnp3629',
  },
  'claude-101': {
    issuer:  'Anthropic',
    title:   'Certificate of Completion: Claude 101',
    date:    'aprile 2026',
    desc:    'Corso introduttivo a Claude di Anthropic: funzionalità fondamentali dell\'assistente AI, prompt engineering, utilizzo dei modelli LLM e strumenti di intelligenza artificiale generativa.',
    skills:  ['Intelligenza artificiale', 'Prompt Engineering', 'Large Language Models (LLM)', 'Generative AI Studio', 'Strumenti di AI Generativa'],
    verify:  'https://verify.skilljar.com/c/d5kns788oygv',
    id:      'd5kns788oygv',
  },
  'ai-fluency': {
    issuer:  'Anthropic',
    title:   'AI Fluency for Students',
    date:    '4 maggio 2026',
    desc:    'Certificazione rivolta agli studenti che attesta la comprensione dei concetti fondamentali dell\'intelligenza artificiale generativa, dei modelli LLM e delle applicazioni pratiche degli strumenti AI.',
    skills:  ['Intelligenza artificiale', 'Prompt Engineering', 'Large Language Models (LLM)', 'Generative AI Studio', 'Strumenti di AI Generativa'],
    verify:  'https://verify.skilljar.com/c/ii2cgefqp4jy',
    id:      'ii2cgefqp4jy',
  },
  'english-b2': {
    issuer:  'Università di Modena e Reggio Emilia (CLA)',
    title:   'English B2 — Reading and Listening',
    date:    'dicembre 2025',
    desc:    'Open Badge che attesta il raggiungimento del livello B2 del CEFR (Common European Framework of Reference) per le abilità di Reading e Listening, rilasciato dal CLA di UNIMORE nell\'ambito del progetto Idoneità Linguistica.',
    skills:  ['Lingua inglese'],
    verify:  'https://bestr.it/award/show/O5FaUlwURQiTI27UbSWmfQ',
    id:      'O5FaUlwURQiTI27UbSWmfQ',
  },
};

(function initCertModal() {
  const modal    = document.getElementById('cert-modal');
  const backdrop = modal.querySelector('.cert-modal-backdrop');
  const closeBtn = modal.querySelector('.cert-modal-close');

  function open(key) {
    const c = CERTS[key];
    if (!c) return;
    modal.querySelector('#cert-modal-issuer').textContent = c.issuer;
    modal.querySelector('#cert-modal-title').textContent  = c.title;
    modal.querySelector('#cert-modal-date').textContent   = c.date;
    modal.querySelector('#cert-modal-desc').textContent   = c.desc;

    const skillsEl = modal.querySelector('#cert-modal-skills');
    skillsEl.innerHTML = c.skills.map(s => `<span>${s}</span>`).join('');

    const actionsEl = modal.querySelector('#cert-modal-actions');
    actionsEl.innerHTML = `
      <a class="btn-verify" href="${c.verify}" target="_blank" rel="noopener">Verifica credenziale ↗</a>
      <div class="cert-modal-id">
        <span class="cert-modal-id-label">ID</span>
        <span class="cert-modal-id-value">${c.id}</span>
      </div>
    `;

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }

  function close() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  document.querySelectorAll('.cert-clickable').forEach(card => {
    card.addEventListener('click', () => open(card.dataset.cert));
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') open(card.dataset.cert); });
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
  });

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) close(); });
})();

// ─── 1. Anno dinamico ─────────────────────────────────────────────
document.getElementById('year').textContent = new Date().getFullYear();

// ─── 1b. Numerazione dinamica sezioni ─────────────────────────────
document.querySelectorAll('.section-label').forEach((el, i) => {
  const n = String(i + 1).padStart(2, '0');
  el.textContent = `${n} — ${el.textContent}`;
});

// ─── 2. Mobile menu toggle ────────────────────────────────────────
const toggle = document.querySelector('.nav-toggle');
const links = document.querySelector('.nav-links');

toggle.addEventListener('click', () => {
  const isOpen = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', isOpen);
});

document.querySelectorAll('.nav-links a').forEach(link => {
  link.addEventListener('click', () => {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  });
});

// ─── 3. Active link su scroll ─────────────────────────────────────
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-links a');

const scrollObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const id = entry.target.getAttribute('id');
      navLinks.forEach(link => {
        link.style.color = '';
        if (link.getAttribute('href') === `#${id}`) {
          link.style.color = 'var(--text)';
        }
      });
    }
  });
}, { rootMargin: '-40% 0px -50% 0px' });

sections.forEach(s => scrollObserver.observe(s));

// ─── 4. Hero node-graph background ────────────────────────────────
// Ispirato al brand book: nodi blu/arancio + edge connessi (knowledge graph)
(function nodeGraph() {
  const canvas = document.getElementById('node-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const COLORS = {
    orange: '#F5820D',
    blue:   '#1A4F8A',
    edge:   'rgba(26, 79, 138, 0.18)',
  };

  let W, H, dpr;
  let points = [];

  const resize = () => {
    dpr = window.devicePixelRatio || 1;
    W = canvas.offsetWidth;
    H = canvas.offsetHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);
  };

  const initPoints = () => {
    const density = Math.min(60, Math.floor((W * H) / 18000));
    points = Array.from({ length: density }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      r: Math.random() * 2 + 1,
      col: Math.random() > 0.72 ? COLORS.orange : COLORS.blue,
    }));
  };

  const draw = () => {
    ctx.clearRect(0, 0, W, H);

    // Update positions
    points.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
    });

    // Draw edges
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const a = points[i], b = points[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 130) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(26, 79, 138, ${0.18 * (1 - d / 130)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    // Draw nodes
    points.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.col + 'CC';
      ctx.fill();
    });

    requestAnimationFrame(draw);
  };

  // Respect reduced motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  resize();
  initPoints();
  draw();

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      initPoints();
    }, 150);
  });
})();
