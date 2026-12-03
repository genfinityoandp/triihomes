/* Motion layer: intro loader, text splitting + reveals, cursor, magnetic buttons, scroll FX.
   Everything animates transform/opacity only, so scrolling stays smooth. */
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
export const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- text splitting ---------- */
export function splitLetters(el) {
  const text = el.textContent.trim();
  el.setAttribute('aria-label', text);
  el.innerHTML = [...text].map((c, i) => `<span class="ch-m" aria-hidden="true"><span class="ch" style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span></span>`).join('');
}

export function splitWords(el) {
  let i = 0;
  const walk = (node, wrapTag) => {
    const out = document.createDocumentFragment();
    node.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { out.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const wi = document.createElement('span'); wi.className = 'wi'; wi.style.setProperty('--i', i++);
          if (wrapTag) { const t = document.createElement(wrapTag); t.textContent = part; wi.appendChild(t); } else wi.textContent = part;
          w.appendChild(wi); out.appendChild(w);
        });
      } else if (n.nodeName === 'BR') out.appendChild(document.createElement('br'));
      else out.appendChild(walk(n, n.nodeName.toLowerCase()));
    });
    return out;
  };
  const frag = walk(el, null);
  el.innerHTML = ''; el.appendChild(frag); el.classList.add('split');
}

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
export function observe(root = document) { $$('.reveal, .split, .rv-clip', root).forEach((el) => { if (!el.classList.contains('in')) io.observe(el); }); }

/* ---------- intro loader ---------- */
export function intro(onReady) {
  const t0 = performance.now();
  return () => {
    const wait = Math.max(0, 1500 - (performance.now() - t0));
    setTimeout(() => {
      $('#loader')?.classList.add('out');
      document.documentElement.classList.remove('is-loading');
      document.body.classList.add('ready');
      onReady?.();
      setTimeout(() => $('#loader')?.remove(), 1400);
    }, wait);
  };
}

/* ---------- custom cursor ---------- */
export function cursor() {
  if (!finePointer || reduceMotion) return;
  document.documentElement.classList.add('has-cursor');
  const c = $('#cursor'), dot = $('#cursorDot'), label = $('#cursorLabel');
  let x = -100, y = -100, rx = x, ry = y, running = false;
  const loop = () => {
    rx += (x - rx) * 0.2; ry += (y - ry) * 0.2;
    c.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    if (Math.abs(x - rx) + Math.abs(y - ry) > 0.2) requestAnimationFrame(loop); else running = false;
  };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    document.body.classList.remove('cursor-out');
    if (!running) { running = true; requestAnimationFrame(loop); }
  }, { passive: true });
  document.addEventListener('mouseleave', () => document.body.classList.add('cursor-out'));
  addEventListener('pointerdown', () => c.classList.add('press'));
  addEventListener('pointerup', () => c.classList.remove('press'));
  document.addEventListener('pointerover', (e) => {
    const t = e.target;
    const link = t.closest('a, button, [role="button"], select, label, summary');
    const field = t.closest('input, textarea');
    let mode = '', text = '';
    if (field) mode = 'text';
    else if (link) mode = 'link';
    else if (t.closest('#roomStage canvas')) { mode = 'drag'; text = 'Look'; }
    else if (t.closest('#studioCanvas, #qvCanvas, .seq-layer')) { mode = 'drag'; text = 'Drag'; }
    else if (t.closest('.qv-track')) { mode = 'drag'; text = 'Drag'; }
    else if (t.closest('.gallery-main')) { mode = 'drag'; text = 'View'; }
    else if (t.closest('.feature-track')) { mode = 'drag'; text = 'Scroll'; }
    c.dataset.mode = mode; label.textContent = text;
  });
}

/* ---------- magnetic buttons ---------- */
export function magnetic(root = document) {
  if (!finePointer || reduceMotion) return;
  $$('.btn, .round-btn', root).forEach((b) => {
    if (b.dataset.mag) return; b.dataset.mag = 1;
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      const mx = e.clientX - r.left - r.width / 2, my = e.clientY - r.top - r.height / 2;
      b.style.transform = `translate3d(${mx * 0.18}px, ${my * 0.3}px, 0)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
}

/* ---------- scroll-driven effects (one rAF per scroll) ---------- */
export function scrollFx() {
  const content = $('.hero-content'), meta = $('.hero-meta'), canvas = $('#heroCanvas'), prog = $('#progress'), shade = $('.hero-shade');
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = scrollY, h = innerHeight;
    if (!reduceMotion && y < h * 1.2) {
      const k = Math.min(1, y / h);
      content.style.transform = `translate3d(0, ${y * 0.38}px, 0)`;
      content.style.opacity = String(1 - k * 1.4);
      meta.style.opacity = String(1 - k * 2.2);
      canvas.style.transform = `translate3d(0, ${y * 0.22}px, 0) scale(${1 + k * 0.1})`;
      shade.style.opacity = String(1 + k * 0.6);
    }
    const max = document.documentElement.scrollHeight - h;
    prog.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

/* ---------- split all headings ---------- */
export function splitAll() {
  $$('[data-split]').forEach(splitWords);
  const t = $('#heroTitle'); if (t) splitLetters(t);
}
