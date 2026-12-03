/* Shop grid + product popup (quick view).
   - Cards: filter chips, hover shows a second angle, whole card opens the popup.
   - Popup: swipeable photos from every side, optional 3D tab (products with view360),
     sizes, wood tones, assembly facts, accordions, "complete the look", WhatsApp + share.
   - Desktop: centred dialog. Mobile: bottom sheet you can drag down to close.
   - Deep links: #product/<id> opens the popup, so a product can be shared. */
import { PRODUCTS, FINISHES, CONTACT, SHOW_PRICES } from './data.js';
import { StudioViewer } from './viewer.js';

const $ = (s, e = document) => e.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
const fromPrice = (p) => (p.sizes?.length ? Math.min(...p.sizes.map((s) => s.price)) : p.price);

/* camera angles used for the rendered "photos" of every product */
const ANGLES = [
  { yaw: 32, elev: 16, label: 'Three-quarter view' },
  { yaw: -35, elev: 10, label: 'From the other side' },
  { yaw: 0, elev: 8, label: 'Front' },
  { yaw: 90, elev: 6, label: 'Side profile' },
  { yaw: 155, elev: 18, label: 'Back' },
  { yaw: 25, elev: 55, label: 'From above' },
];
const angleShot = (p, i, finish) => {
  const { label, ...a } = ANGLES[i];
  const s = { model: p.model, ...a, fill: p.category === 'Beds' ? 0.8 : 0.95 };
  if (finish) s.finish = finish;
  return s;
};
/* the list of slides for a product: real photos if given, otherwise rendered angles */
const slidesFor = (p, finish) => (p.photos?.length
  ? p.photos.map((src, i) => ({ item: { src }, label: `Photo ${i + 1}` }))
  : ANGLES.map((a, i) => ({ item: { shot: angleShot(p, i, finish) }, label: a.label })));

const ICONS = {
  time: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  people: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M15.8 14.2c2.3.2 4 1.8 4.6 4.8"/></svg>',
  box: '<svg viewBox="0 0 24 24"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3 5 6v5.5c0 4.2 2.9 7.8 7 9.5 4.1-1.7 7-5.3 7-9.5V6z"/><path d="m9 12 2 2 4-4"/></svg>',
};

export function initShop({ requestShot, prefillEnquiry, observe, magnetic }) {
  /* ===================== Grid ===================== */
  const grid = $('#shopGrid'), chips = $('#shopChips');
  const cats = ['all', ...new Set(PRODUCTS.map((p) => p.category))];
  let filter = 'all';
  cats.forEach((c) => {
    const n = c === 'all' ? PRODUCTS.length : PRODUCTS.filter((p) => p.category === c).length;
    const b = el('button', 'chip', `${c === 'all' ? 'All' : c}<sup>${n}</sup>`);
    b.setAttribute('role', 'tab'); b.dataset.cat = c; b.setAttribute('aria-selected', c === 'all');
    b.addEventListener('click', () => setFilter(c));
    chips.appendChild(b);
  });

  const cards = PRODUCTS.map((p, i) => {
    const c = el('button', 'pcard reveal'); c.type = 'button'; c.dataset.id = p.id; c.dataset.cat = p.category;
    c.style.setProperty('--d', `${(i % 4) * 90}ms`);
    c.style.viewTransitionName = `pc-${p.id}`;
    c.setAttribute('aria-label', `${p.name}, view details`);
    const media = el('div', 'pcard-media shot rv-clip');
    const a = el('img', 'a'); a.alt = ''; a.decoding = 'async';
    const b = el('img', 'b'); b.alt = ''; b.decoding = 'async';
    b.onload = () => b.classList.add('ok');
    media.append(a, b);
    const badges = el('div', 'pbadges');
    if (p.view360) badges.appendChild(el('span', 'pbadge dark', '3D'));
    if (p.isNew) badges.appendChild(el('span', 'pbadge', 'New'));
    media.append(badges, el('span', 'pcard-quick', 'Quick view <i>+</i>'));
    const body = el('div', 'pcard-body', `
      <div class="pcard-row"><span class="card-cat">${p.category}</span>${p.assembly ? `<span class="pcard-meta">${ICONS.time}${p.assembly}</span>` : ''}</div>
      <h3>${p.name}</h3>
      ${SHOW_PRICES && fromPrice(p) ? `<span class="pcard-price">${p.sizes?.length ? '<small>from</small> ' : ''}${inr(fromPrice(p))}</span>` : ''}`);
    c.append(media, body);
    c.addEventListener('click', () => open(p.id));
    // warm the popup's photos when someone shows intent
    c.addEventListener('pointerenter', () => warm(p), { once: true });
    grid.appendChild(c);
    const first = slidesFor(p)[0].item;
    requestShot(p.photo ? { src: p.photo } : first, a);
    requestShot(p.photos?.[1] ? { src: p.photos[1] } : { shot: angleShot(p, 1) }, b);
    return c;
  });

  function setFilter(cat) {
    if (!cats.includes(cat)) cat = 'all';
    if (cat === filter) return;
    filter = cat;
    const apply = () => {
      [...chips.children].forEach((b) => b.setAttribute('aria-selected', b.dataset.cat === cat));
      cards.forEach((c) => { c.hidden = !(cat === 'all' || c.dataset.cat === cat); c.classList.add('in'); });
    };
    // smooth re-layout where the browser supports view transitions
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(apply);
    else apply();
  }
  // header / footer links like "Beds" filter the shop
  document.querySelectorAll('a[data-filter]').forEach((a) => a.addEventListener('click', () => setFilter(a.dataset.filter)));

  /* ===================== Popup ===================== */
  const qv = $('#qv'), panel = $('#qvPanel'), track = $('#qvTrack'), thumbs = $('#qvThumbs'), body = $('#qvBody');
  let cur = null, size = null, finish = null, slide = 0, mode = 'photos', viewer = null, lastFocus = null, isOpen = false;

  const warm = (p) => slidesFor(p).slice(0, 3).forEach((s) => { if (s.item.shot) requestShot(s.item, new Image()); });

  function renderSlides() {
    const list = slidesFor(cur, cur.tint ? finish : undefined);
    track.innerHTML = ''; thumbs.innerHTML = '';
    list.forEach((s, i) => {
      const w = el('div', 'qv-slide shot'); const img = el('img'); img.alt = `${cur.name}: ${s.label}`; img.decoding = 'async';
      w.appendChild(img); track.appendChild(w);
      requestShot(s.item, img, i < 2);
      const t = el('button', 'qv-thumb shot'); t.setAttribute('aria-label', s.label);
      const ti = el('img'); ti.alt = ''; t.appendChild(ti);
      img.addEventListener('load', () => { ti.src = img.src; t.classList.add('loaded'); }, { once: true });
      if (s.item.src) { ti.src = s.item.src; t.classList.add('loaded'); }
      t.addEventListener('click', () => go(i));
      thumbs.appendChild(t);
    });
    track.scrollLeft = 0; slide = 0; syncSlide();
  }
  const slideCount = () => track.children.length;
  function go(i, smooth = true) {
    const n = slideCount(); if (!n) return;
    slide = (i + n) % n;
    track.scrollTo({ left: slide * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
    syncSlide();
  }
  function syncSlide() {
    [...thumbs.children].forEach((t, k) => t.setAttribute('aria-current', k === slide));
    const list = slidesFor(cur);
    $('#qvCap').innerHTML = `<b>${String(slide + 1).padStart(2, '0')}</b> / ${String(slideCount()).padStart(2, '0')} · ${list[slide]?.label || ''}`;
  }
  let st = 0;
  track.addEventListener('scroll', () => {
    clearTimeout(st);
    st = setTimeout(() => { const i = Math.round(track.scrollLeft / track.clientWidth); if (i !== slide) { slide = i; syncSlide(); } }, 60);
  }, { passive: true });
  $('#qvPrev').addEventListener('click', () => go(slide - 1));
  $('#qvNext').addEventListener('click', () => go(slide + 1));
  // mouse drag on desktop (touch already swipes natively)
  {
    let down = false, sx = 0, sl = 0, moved = false;
    track.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; track.classList.add('dragging'); });
    addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; track.scrollLeft = sl - dx; });
    addEventListener('pointerup', (e) => {
      if (!down) return; down = false; track.classList.remove('dragging');
      const dx = e.clientX - sx;
      go(moved && Math.abs(dx) > 60 ? slide + (dx < 0 ? 1 : -1) : slide);
    });
  }

  /* --- 3D tab --- */
  function setMode(m) {
    mode = cur.view360 ? m : 'photos';
    $('#qvMode').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    qv.classList.toggle('is-3d', mode === '3d');
    $('#qv3d').hidden = mode !== '3d';
    if (mode === '3d') {
      if (!viewer) {
        viewer = new StudioViewer($('#qvCanvas'), { elev: 14, fill: cur.category === 'Beds' ? 0.95 : 1.05 });
        viewer.onInteract = () => $('#qvHint').classList.add('hide');
      }
      viewer.opts.fill = cur.category === 'Beds' ? 0.95 : 1.05;
      viewer.setModel(cur.model, finish || 'walnut', 'linen');
      viewer.pivot.rotation.y = -0.6; viewer.vel = 0.03; viewer.dolly(1.25);
    }
  }
  $('#qvMode').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); });

  /* --- info column --- */
  function renderInfo() {
    const p = cur, idx = PRODUCTS.indexOf(p);
    $('#qvCat').textContent = p.category;
    $('#qvPos').textContent = `${idx + 1} / ${PRODUCTS.length}`;
    $('#qvName').textContent = p.name;
    $('#qvDesc').textContent = p.desc || '';
    $('#qvMode').hidden = !p.view360;

    // sizes
    const sz = $('#qvSizes'); sz.innerHTML = '';
    if (p.sizes?.length) {
      sz.append(el('span', 'qv-label', `Size <b>${size.label}</b>`));
      const row = el('div', 'seg-opts');
      p.sizes.forEach((s) => {
        const b = el('button', '', `${s.label}<small>${s.note}</small>`); b.setAttribute('aria-pressed', s.id === size.id);
        b.addEventListener('click', () => { size = s; renderInfo(); });
        row.appendChild(b);
      });
      sz.appendChild(row);
    }
    // wood tones (only for all-wood products the swatches can tint)
    const fn = $('#qvFinishes'); fn.innerHTML = '';
    if (p.tint) {
      const f = FINISHES.find((x) => x.id === finish);
      fn.append(el('span', 'qv-label', `Wood tone <b>${f.name}</b>`));
      const row = el('div', 'tone-opts');
      FINISHES.forEach((x) => {
        const b = el('button', 'tone', `<i style="background:linear-gradient(135deg, ${x.base}, ${x.grain})"></i>`);
        b.title = x.name; b.setAttribute('aria-label', x.name); b.setAttribute('aria-pressed', x.id === finish);
        b.addEventListener('click', () => {
          if (finish === x.id) return;
          finish = x.id; renderInfo(); renderSlides();
          if (mode === '3d' && viewer) viewer.setFinish(finish, 'linen');
        });
        row.appendChild(b);
      });
      fn.appendChild(row);
    }
    // price
    const price = size ? size.price : p.price;
    $('#qvPrice').innerHTML = SHOW_PRICES && price ? `${inr(price)} <small>incl. GST · free delivery</small>` : '';
    $('#qvPrice').hidden = !(SHOW_PRICES && price);

    // facts
    const facts = [
      p.assembly && [ICONS.time, p.assembly, 'to assemble'],
      p.people && [ICONS.people, `${p.people} ${p.people > 1 ? 'people' : 'person'}`, 'recommended'],
      p.boxes && [ICONS.box, `${p.boxes} ${p.boxes > 1 ? 'boxes' : 'box'}`, 'flat-packed'],
      p.warranty && [ICONS.shield, p.warranty, 'warranty'],
    ].filter(Boolean);
    $('#qvFacts').innerHTML = facts.map(([i, v, l]) => `<div class="fact">${i}<b>${v}</b><span>${l}</span></div>`).join('');

    // accordions
    const acc = [
      p.highlights && ['Highlights', `<ul>${p.highlights.map((h) => `<li>${h}</li>`).join('')}</ul>`],
      p.dims && ['Dimensions', p.dims.map(([a, b]) => `<div class="spec-row"><span>${a}</span><b>${b}</b></div>`).join('')],
      p.inBox && ["What's in the box", `<ul>${p.inBox.map((h) => `<li>${h}</li>`).join('')}</ul>`],
      ['Delivery & assembly', '<p>Free flat-pack delivery to your door. Every part is numbered and comes with a picture-only guide. Prefer not to build it yourself? Ask us for our assembly team.</p>'],
    ].filter(Boolean);
    $('#qvAcc').innerHTML = acc.map(([t, h], i) => `<details ${i === 0 ? 'open' : ''}><summary>${t}</summary><div class="acc-body">${h}</div></details>`).join('');

    // complete the look: other categories first
    const rel = PRODUCTS.filter((x) => x !== p).sort((a, b) => (a.category === p.category) - (b.category === p.category)).slice(0, 3);
    const rw = $('#qvRelated'); rw.innerHTML = '';
    rel.forEach((r) => {
      const b = el('button', 'rel'); b.type = 'button';
      const w = el('div', 'shot'); const img = el('img'); img.alt = ''; w.appendChild(img);
      b.append(w, el('span', '', `<b>${r.name}</b>${SHOW_PRICES && fromPrice(r) ? `<small>${inr(fromPrice(r))}</small>` : ''}`));
      b.addEventListener('click', () => open(r.id));
      rw.appendChild(b);
      requestShot(r.photo ? { src: r.photo } : slidesFor(r)[0].item, img);
    });

    // WhatsApp enquiry with the chosen options
    const opts = [size && `${size.label} ${size.note}`, p.tint && FINISHES.find((x) => x.id === finish)?.name].filter(Boolean).join(', ');
    const url = `${location.origin}${location.pathname}#product/${p.id}`;
    const msg = `Hi Trii Homes! I'm interested in the ${p.name}${opts ? ` (${opts})` : ''}.${SHOW_PRICES && price ? `\nPrice shown: ${inr(price)}` : ''}\n${url}`;
    $('#qvWa').href = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(msg)}`;
    $('#qvWa').onclick = () => prefillEnquiry(p.name, opts);
  }

  /* --- open / close --- */
  function show(id) {
    const p = PRODUCTS.find((x) => x.id === id); if (!p) return false;
    const switching = isOpen && cur !== p;
    cur = p; size = p.sizes?.[p.sizes.length - 1] || null; finish = p.tint ? 'walnut' : null;
    if (switching) { panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap'); body.scrollTop = 0; $('.qv-info').scrollTop = 0; }
    renderInfo(); renderSlides(); setMode('photos');
    if (!isOpen) {
      isOpen = true; lastFocus = document.activeElement;
      const sb = innerWidth - document.documentElement.clientWidth;
      document.documentElement.style.setProperty('--sb', `${sb}px`);
      document.documentElement.classList.add('qv-lock');
      qv.hidden = false; panel.style.transform = '';
      requestAnimationFrame(() => requestAnimationFrame(() => qv.classList.add('open')));
      setTimeout(() => $('#qvClose').focus({ preventScroll: true }), 60);
      magnetic?.(qv);
    }
    return true;
  }
  function hide() {
    if (!isOpen) return;
    isOpen = false; panel.style.transform = ''; qv.classList.remove('open');
    setTimeout(() => {
      if (isOpen) return;
      qv.hidden = true; qv.classList.remove('is-3d'); $('#qv3d').hidden = true;
      document.documentElement.classList.remove('qv-lock');
      lastFocus?.focus?.({ preventScroll: true });
    }, 480);
  }
  const hashId = () => (location.hash.match(/^#product\/([\w-]+)/) || [])[1];
  function open(id) {
    if (!PRODUCTS.some((p) => p.id === id)) return;
    if (isOpen) history.replaceState({ qv: id }, '', `#product/${id}`);
    else history.pushState({ qv: id }, '', `#product/${id}`);
    show(id);
  }
  function close() {
    if (history.state?.qv) history.back(); // popstate hides it, and the back button works the same way
    else { history.replaceState(null, '', location.pathname + location.search); hide(); }
  }
  addEventListener('popstate', () => { const id = hashId(); if (id) show(id); else hide(); });

  qv.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
  $('#qvClose').addEventListener('click', close);
  const step = (d) => { const i = PRODUCTS.indexOf(cur); open(PRODUCTS[(i + d + PRODUCTS.length) % PRODUCTS.length].id); };
  $('#qvPrevP').addEventListener('click', () => step(-1));
  $('#qvNextP').addEventListener('click', () => step(1));

  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && mode === 'photos' && !e.target.closest('input, textarea, select')) { e.preventDefault(); go(slide + (e.key === 'ArrowRight' ? 1 : -1)); }
    if (e.key === 'Tab') { // keep focus inside the popup
      const f = [...panel.querySelectorAll('button, a[href], summary, [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  // share: native share sheet on phones, copy link elsewhere
  const toast = (t) => { const x = $('#toast'); x.textContent = t; x.classList.add('show'); clearTimeout(x._t); x._t = setTimeout(() => x.classList.remove('show'), 2200); };
  $('#qvShare').addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}#product/${cur.id}`;
    try {
      if (navigator.share) await navigator.share({ title: `${cur.name} · Trii Homes`, text: cur.desc, url });
      else { await navigator.clipboard.writeText(url); toast('Link copied'); }
    } catch (err) { if (err?.name !== 'AbortError') toast(url); }
  });

  // mobile bottom sheet: drag the handle (or the top of the sheet when scrolled up) down to close
  {
    let y0 = 0, dy = 0, dragging = false;
    const startDrag = (e) => {
      if (innerWidth >= 900) return;
      if (e.currentTarget === body && (body.scrollTop > 0 || e.target.closest('.qv-track, .qv-3d, button, a, summary'))) return;
      dragging = true; y0 = e.touches[0].clientY; dy = 0; panel.style.transition = 'none';
    };
    const moveDrag = (e) => {
      if (!dragging) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      if (dy > 0) { panel.style.transform = `translate3d(0, ${dy}px, 0)`; if (e.cancelable) e.preventDefault(); }
    };
    const endDrag = () => {
      if (!dragging) return; dragging = false; panel.style.transition = '';
      if (dy > 110) close(); else panel.style.transform = '';
    };
    [$('#qvGrab'), body].forEach((t) => t.addEventListener('touchstart', startDrag, { passive: true }));
    addEventListener('touchmove', moveDrag, { passive: false });
    addEventListener('touchend', endDrag);
  }

  // open straight away if the page was loaded from a shared product link
  // (the page itself goes underneath in history, so closing or pressing back stays on the site)
  if (hashId() && PRODUCTS.some((p) => p.id === hashId())) {
    const id = hashId();
    history.replaceState(null, '', location.pathname + location.search);
    history.pushState({ qv: id }, '', `#product/${id}`);
    show(id);
  }

  observe?.(grid);
  return { open, setFilter };
}
