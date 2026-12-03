import { CONTACT, FINISHES, FABRICS, PRODUCTS, PROJECTS, FEATURES, SPECS, CRAFT, DECOR, HDRI } from './data.js';
import * as motion from './motion.js';
import { StudioViewer, RoomViewer, SequencePlayer, Snapshotter, useHDR } from './viewer.js';
import { woodTexture, fabricTexture } from './textures.js';
import { preloadModels, modelInfo } from './models.js';
import { initShop } from './shop.js';

const $ = (s, el = document) => el.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const isMobile = () => window.innerWidth < 900;

/* ===================== Snapshot queue ===================== */
// Renders "photos" from the 3D models without blocking the page.
const hdrReady = useHDR(HDRI); // start loading real studio lighting first
const snap = new Snapshotter();
const queue = [];
let pumping = false;
function requestShot(item, imgEl, priority = false) {
  const wrap = imgEl.closest('.shot');
  if (item.src) { imgEl.onload = () => wrap?.classList.add('loaded'); imgEl.src = item.src; return; }
  const job = { item, imgEl, wrap };
  priority ? queue.unshift(job) : queue.push(job);
  if (!pumping) { pumping = true; setTimeout(waitForCalm, 300); }
}
function pump() {
  pumping = true;
  const job = queue.shift();
  if (!job) { pumping = false; return; }
  const s = job.item.shot;
  const project = s.room ? PROJECTS.find((p) => p.id === s.room) : null;
  try {
    job.imgEl.src = snap.shot(s, project);
    job.imgEl.decode?.().catch(() => {}).finally(() => job.wrap?.classList.add('loaded'));
  } catch (e) { console.warn('snapshot failed', e); }
  setTimeout(waitForCalm, 60);
}
// never render snapshots while the user is scrolling
let lastScroll = 0;
addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
function waitForCalm() {
  if (!allModelsReady) { setTimeout(waitForCalm, 250); return; }
  if (performance.now() - lastScroll < 400) { setTimeout(waitForCalm, 200); return; }
  (window.requestIdleCallback || ((f) => setTimeout(f, 16)))(pump, { timeout: 1500 });
}
const shotWrap = (cls = '') => { const w = el('div', `shot ${cls}`); const img = el('img'); img.alt = ''; img.decoding = 'async'; w.appendChild(img); return [w, img]; };

motion.splitAll();
const finishIntro = motion.intro(() => hero.dolly?.());

/* ===================== Header / nav ===================== */
$('#year').textContent = new Date().getFullYear();
const menuBtn = $('#menuToggle'), mainNav = $('#mainNav');
menuBtn.addEventListener('click', () => { const o = mainNav.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', o); });
mainNav.addEventListener('click', (e) => { if (e.target.tagName === 'A') { mainNav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false); } });

const navLinks = [...document.querySelectorAll('#subNavLinks a')];
const spy = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${en.target.id}`));
    // centre the active link inside the horizontal nav strip only (never scroll the page)
    const act = navLinks.find((a) => a.classList.contains('active'));
    const strip = $('#subNavLinks');
    if (act && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: act.offsetLeft - strip.clientWidth / 2 + act.offsetWidth / 2, behavior: 'smooth' });
  });
}, { rootMargin: '-45% 0px -50% 0px' });
navLinks.forEach((a) => { const s = $(a.getAttribute('href')); if (s) spy.observe(s); });


/* ===================== Your .glb models (loaded during the intro) ===================== */
// only the hero bed holds the intro; the rest stream in behind it
// never let a slow or broken model block the page: fall back to built-in models
const timeout = (ms) => new Promise((r) => setTimeout(r, ms));
let modelsLoaded = Promise.resolve();
try {
  const res = await Promise.race([preloadModels([...PRODUCTS, ...DECOR], ['bed']), timeout(15000).then(() => null)]);
  if (res) modelsLoaded = res.all;
} catch (e) { console.warn('Model preload failed — using built-in models', e); }
const modelsAll = Promise.race([Promise.all([modelsLoaded, hdrReady]).catch(() => {}), timeout(30000)]);
let allModelsReady = false;

/* ===================== Hero ===================== */
const hero = new StudioViewer($('#heroCanvas'), { dark: true, interactive: false, swing: { center: -0.55, amp: 0.5, speed: 0.22 }, elev: 13, fill: 1.12, offsetX: () => (isMobile() ? 0 : 0.62) });
hero.setModel('bed', 'walnut', 'linen');
hero.pivot.rotation.y = -1.4;
requestAnimationFrame(() => requestAnimationFrame(finishIntro));

/* ===================== Why Trii (bento) ===================== */
const counter = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return; counter.unobserve(e.target);
  const span = e.target; const to = +span.dataset.count; const t0 = performance.now();
  const step = (t) => { const k = Math.min(1, (t - t0) / 1400); span.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}), { threshold: 0.6 });
document.querySelectorAll('#bento [data-count]').forEach((s) => counter.observe(s));
requestShot({ shot: { model: 'bed', yaw: 34, elev: 20, fill: 0.74 } }, $('#whyImg'), true);
// soft spotlight that follows the pointer across the cards
document.querySelectorAll('.bento-card').forEach((c) => c.addEventListener('pointermove', (e) => {
  const r = c.getBoundingClientRect();
  c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`);
}));

/* ===================== 360 Showroom ===================== */
const SHOWROOM = PRODUCTS.filter((p) => p.view360);
const state = { product: SHOWROOM[0], finish: FINISHES[0].id, fabric: FABRICS[0].id };
const studio = new StudioViewer($('#studioCanvas'), { elev: 14, fill: 0.9 });
const seq = new SequencePlayer($('#seqLayer'), $('#seqImg'));
const dragHint = $('#dragHint');
studio.onInteract = () => dragHint.classList.add('hide');
const degEl = $('#v360Deg'); let lastDeg = -1;
studio.onFrame = () => {
  const d = Math.round(((studio.pivot.rotation.y * 180 / Math.PI) % 360 + 360) % 360);
  if (d !== lastDeg) { lastDeg = d; degEl.textContent = String(d).padStart(3, '0'); }
};
const stage = $('#v360Stage');
const flash = () => { stage.classList.remove('flash'); void stage.offsetWidth; stage.classList.add('flash'); };

const productTabs = $('#productTabs');
SHOWROOM.forEach((p) => {
  const b = el('button', '', p.name); b.setAttribute('role', 'tab'); b.dataset.id = p.id;
  b.addEventListener('click', () => selectProduct(p.id));
  productTabs.appendChild(b);
});

function swatchImg(tex) { return tex.image.toDataURL('image/jpeg', 0.7); }
const finishWrap = $('#finishSwatches'), fabricWrap = $('#fabricSwatches');
FINISHES.forEach((f) => {
  const b = el('button', 'swatch', `<i style="background-image:url(${swatchImg(woodTexture(f.base, f.grain, f.seed))})"></i>`);
  b.title = f.name; b.setAttribute('aria-label', f.name); b.dataset.id = f.id;
  b.addEventListener('click', () => { if (state.finish !== f.id) flash(); state.finish = f.id; updateShowroom(); });
  finishWrap.appendChild(b);
});
FABRICS.forEach((f) => {
  const b = el('button', 'swatch', `<i style="background:${f.color}"></i>`);
  b.title = f.name; b.setAttribute('aria-label', f.name); b.dataset.id = f.id;
  b.addEventListener('click', () => { if (state.fabric !== f.id) flash(); state.fabric = f.id; updateShowroom(); });
  fabricWrap.appendChild(b);
});

function selectProduct(id, scroll = false) {
  state.product = SHOWROOM.find((p) => p.id === id) || SHOWROOM[0];
  studio.setModel(state.product.model, state.finish, state.fabric);
  studio.pivot.rotation.y = -1.1; studio.vel = 0.035; studio.dolly();
  updateShowroom();
  if (scroll) $('#view360').scrollIntoView({ behavior: 'smooth' });
}
function updateShowroom() {
  const p = state.product;
  const f = FINISHES.find((x) => x.id === state.finish), fb = FABRICS.find((x) => x.id === state.fabric);
  studio.setFinish(state.finish, state.fabric);
  [...productTabs.children].forEach((b) => b.setAttribute('aria-selected', b.dataset.id === p.id));
  [...finishWrap.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === state.finish));
  [...fabricWrap.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === state.fabric));
  const info = modelInfo(p.model); // set when a .glb is used
  const showFinish = !info || (!info.keep && info.hasWood);
  const showFabric = p.hasFabric && (!info || (!info.keep && info.hasFabric));
  $('#finishGroup').hidden = !showFinish;
  $('#fabricGroup').hidden = !showFabric;
  $('#v360Category').textContent = p.category;
  $('#v360Product').textContent = p.name;
  $('#v360Finish').textContent = [showFinish && f.name, showFabric && fb.name].filter(Boolean).join(' · ');
  $('#finishName').textContent = f.name; $('#fabricName').textContent = fb.name;
  // real-photo 360 takes over when frames exist for this finish
  const frames = p.frames?.[state.finish];
  $('#seqLayer').hidden = !(frames && frames.length);
  if (frames && frames.length) seq.load(frames);
  $('#v360Enquire').onclick = () => prefillEnquiry(p.name, p.hasFabric ? `${f.name}, ${fb.name}` : f.name);
}
$('#rotLeft').addEventListener('click', () => { studio.rotateBy(-Math.PI / 4); dragHint.classList.add('hide'); });
$('#rotRight').addEventListener('click', () => { studio.rotateBy(Math.PI / 4); dragHint.classList.add('hide'); });
selectProduct(SHOWROOM[0].id);

/* ===================== Homes we've furnished (room 360) ===================== */
const hsCard = $('#hsCard'); let activeHotspot = null;
const room = new RoomViewer($('#roomCanvas'), $('#hotspots'), {
  onInteract: () => $('#roomHint').classList.add('hide'),
  onHotspot: (h, btn) => {
    document.querySelectorAll('.hotspot.active').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active'); activeHotspot = h;
    $('#hsTitle').textContent = h.label; $('#hsText').textContent = h.text;
    $('#hsView').hidden = !h.product; hsCard.hidden = false;
  },
});
$('#hsClose').addEventListener('click', () => { hsCard.hidden = true; document.querySelectorAll('.hotspot.active').forEach((b) => b.classList.remove('active')); });
$('#hsView').addEventListener('click', () => shop.open(activeHotspot.product));
$('#roomZoomIn').addEventListener('click', () => room.zoom(-1));
$('#roomZoomOut').addEventListener('click', () => room.zoom(1));
$('#roomAuto').addEventListener('click', (e) => {
  room.auto = !room.auto; const b = e.currentTarget;
  b.setAttribute('aria-pressed', room.auto); b.innerHTML = room.auto ? '&#10074;&#10074;' : '&#9654;';
  b.setAttribute('aria-label', room.auto ? 'Pause auto-rotate' : 'Start auto-rotate');
});
$('#roomFull').addEventListener('click', () => {
  const st = $('#roomStage');
  document.fullscreenElement ? document.exitFullscreen() : st.requestFullscreen?.();
});

const projectList = $('#projectList'); let currentProject = null;
PROJECTS.forEach((p, i) => {
  const b = el('button', 'project'); b.dataset.id = p.id; b.setAttribute('aria-pressed', 'false');
  const [w, img] = shotWrap();
  const info = el('div', '', `<span class="pin">${p.place} · ${p.year}</span><h3>${p.title}</h3><p>${p.items}</p>`);
  b.append(w, info);
  b.addEventListener('click', () => loadProject(p.id));
  projectList.appendChild(b);
  const thumb = p.photos?.[0] ? { src: p.photos[0] } : { shot: { room: p.id, pos: [1.7, 1.45, 1.6], target: [-0.1, 0.8, -1.6], fov: 60 } };
  requestShot(thumb, img, i === 0);
});
async function loadProject(id) {
  const p = PROJECTS.find((x) => x.id === id); currentProject = id;
  [...projectList.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
  hsCard.hidden = true;
  const veil = $('#roomVeil'); veil.classList.add('on');
  await new Promise((r) => setTimeout(r, currentProject && room.current ? 280 : 0));
  $('#roomCaption').innerHTML = `<div><span>${p.place} · ${p.year}</span><strong>${p.title}</strong></div>`;
  await room.load(p);
  requestAnimationFrame(() => veil.classList.remove('on'));
  const ph = $('#projectPhotos'); ph.innerHTML = '';
  ph.hidden = !(p.photos && p.photos.length);
  (p.photos || []).forEach((src) => { const i = el('img'); i.src = src; i.alt = `${p.title}, ${p.place}`; i.loading = 'lazy'; i.addEventListener('click', () => openLightbox(src)); ph.appendChild(i); });
}
$('#roomVeil').classList.add('on');
modelsAll.then(() => {
  allModelsReady = true;
  loadProject(PROJECTS[0].id);
  studio.models = {}; selectProduct(state.product.id); // swap in any model that finished late
});

/* ===================== Features ===================== */
const fTrack = $('#featureTrack');
FEATURES.forEach((f, i) => {
  const c = el('article', 'feature'); const [w, img] = shotWrap();
  c.append(w, el('span', 'num', String(i + 1).padStart(2, '0')), el('h3', '', f.title), el('p', '', f.text));
  w.classList.add('rv-clip'); c.style.setProperty('--d', `${i * 80}ms`);
  fTrack.appendChild(c); requestShot(f, img);
});
const fStep = () => (fTrack.firstElementChild?.offsetWidth || 400) + 20;
$('#fPrev').addEventListener('click', () => fTrack.scrollBy({ left: -fStep(), behavior: 'smooth' }));
$('#fNext').addEventListener('click', () => fTrack.scrollBy({ left: fStep(), behavior: 'smooth' }));
const fBar = $('#fBar');
const fUpdate = () => { const m = fTrack.scrollWidth - fTrack.clientWidth; const vis = fTrack.clientWidth / fTrack.scrollWidth; fBar.style.width = `${vis * 100}%`; fBar.style.transform = `translateX(${m > 0 ? (fTrack.scrollLeft / m) * (1 / vis - 1) * 100 : 0}%)`; };
fTrack.addEventListener('scroll', () => requestAnimationFrame(fUpdate), { passive: true }); addEventListener('resize', fUpdate); fUpdate();
{ // drag-to-scroll with the mouse
  let down = false, sx = 0, sl = 0, moved = false;
  fTrack.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = fTrack.scrollLeft; fTrack.classList.add('dragging'); });
  addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; fTrack.scrollLeft = sl - dx; });
  addEventListener('pointerup', () => { if (!down) return; down = false; fTrack.classList.remove('dragging'); });
  fTrack.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
}

/* ===================== Craft sticky story ===================== */
const craftSteps = $('#craftSteps'), craftVisual = $('#craftVisual'), craftRing = $('#craftRing');
const ringLen = 2 * Math.PI * 54; craftRing.style.strokeDasharray = ringLen; craftRing.style.strokeDashoffset = ringLen;
const craftImgs = CRAFT.map((c, i) => {
  const li = el('li', 'craft-step', `<span class="step-no">${String(i + 1).padStart(2, '0')}</span><h3>${c.title}</h3><p>${c.text}</p>`);
  craftSteps.appendChild(li);
  const [w, img] = shotWrap('craft-img'); craftVisual.insertBefore(w, craftVisual.firstChild);
  requestShot(c, img);
  return { li, w };
});
const setCraft = (i) => {
  craftImgs.forEach((c, k) => { c.li.classList.toggle('active', k === i); c.w.classList.toggle('active', k === i); });
  $('#craftNum').textContent = String(i + 1).padStart(2, '0');
  craftRing.style.strokeDashoffset = ringLen * (1 - (i + 1) / CRAFT.length);
};
const craftIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setCraft(craftImgs.findIndex((c) => c.li === e.target)); }), { rootMargin: '-48% 0px -48% 0px' });
craftImgs.forEach((c) => craftIO.observe(c.li)); setCraft(0);

/* ===================== Shop + product popup ===================== */
const shop = initShop({ requestShot, prefillEnquiry: (...a) => prefillEnquiry(...a), observe: motion.observe, magnetic: motion.magnetic });

/* ===================== Specs ===================== */
const vTabs = $('#variantTabs'), specBody = $('#specBody');
['queen', 'king'].forEach((k) => {
  const b = el('button', '', `${SPECS[k].label} <small style="opacity:.6;font-weight:500">${SPECS[k].mattress}</small>`);
  b.setAttribute('role', 'tab'); b.dataset.id = k; b.addEventListener('click', () => showSpecs(k)); vTabs.appendChild(b);
});
function showSpecs(k) {
  [...vTabs.children].forEach((b) => b.setAttribute('aria-selected', b.dataset.id === k));
  const groups = [{ title: 'Dimensions', rows: SPECS[k].dims }, ...SPECS.common];
  specBody.innerHTML = groups.map((g, i) => `<details class="spec-group" ${i < 2 ? 'open' : ''}><summary>${g.title}</summary><div class="spec-rows">${g.rows.map(([a, b]) => `<div class="spec-row"><span>${a}</span><b>${b}</b></div>`).join('')}</div></details>`).join('');
}
showSpecs('king');

/* ===================== Enquiry ===================== */
const sel = $('#fProduct');
sel.innerHTML = PRODUCTS.map((p) => `<option>${p.name}</option>`).join('') + '<option>Full room / custom</option>';
function prefillEnquiry(product, finish) {
  sel.value = product;
  if (finish) $('#fMsg').value = `Options: ${finish}`;
}
$('#contactList').innerHTML = `
  <li><span>Phone</span><a href="tel:${CONTACT.phone.replace(/\s/g, '')}">${CONTACT.phone}</a></li>
  <li><span>Email</span><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></li>
  <li><span>Workshop</span>${CONTACT.address}</li>`;
$('#enquiryForm').addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target; let ok = true;
  ['name', 'phone'].forEach((n) => { const inp = f.elements[n]; const bad = !inp.value.trim(); inp.parentElement.classList.toggle('invalid', bad); if (bad) ok = false; });
  if (!ok) { $('#formNote').textContent = 'Please add your name and phone number.'; return; }
  const text = `Hi Trii Homes! I'm ${f.elements.name.value}${f.elements.city.value ? ` from ${f.elements.city.value}` : ''}.\nInterested in: ${sel.value}\n${f.elements.message.value}\nPhone: ${f.elements.phone.value}`;
  window.open(`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  $('#formNote').textContent = 'Opening WhatsApp… thank you!';
});

/* ===================== Lightbox ===================== */
const lb = $('#lightbox');
function openLightbox(src) { $('#lbImg').src = src; lb.hidden = false; }
lb.addEventListener('click', (e) => { if (e.target !== $('#lbImg')) lb.hidden = true; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lb.hidden = true; });

motion.observe();
motion.cursor();
motion.magnetic();
motion.scrollFx();
