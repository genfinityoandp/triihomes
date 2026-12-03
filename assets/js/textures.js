/* Procedural textures (wood grain, fabric, floor, rug, art, sky) drawn on canvas. */
import * as THREE from 'three';

const cache = new Map();

function rng(seed) {
  let s = (seed * 9301 + 49297) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s % 1000000) / 1000000; };
}
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

function noise(g, w, h, amt, r) {
  const d = g.getImageData(0, 0, w, h); const p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (r() - 0.5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  g.putImageData(d, 0, 0);
}

function finish(c, repeat = [1, 1]) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  return t;
}

function drawGrain(g, x0, y0, w, h, B, G, r, lines = 160) {
  for (let i = 0; i < 26; i++) { // broad tonal bands
    g.fillStyle = rgba(r() > 0.5 ? G : shade(B, 1.12), 0.05 + r() * 0.08);
    g.fillRect(x0, y0 + r() * h, w, 6 + r() * h * 0.08);
  }
  for (let i = 0; i < lines; i++) {
    const y = y0 + r() * h, a1 = 1 + r() * 6, f1 = 0.002 + r() * 0.006, ph = r() * 6.28, a2 = r() * 2, f2 = 0.02 + r() * 0.03;
    g.beginPath();
    for (let x = x0; x <= x0 + w; x += 6) {
      const yy = y + Math.sin(x * f1 + ph) * a1 + Math.sin(x * f2) * a2;
      x === x0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
    }
    g.strokeStyle = rgba(G, 0.06 + r() * 0.3);
    g.lineWidth = 0.4 + r() * 2.2;
    g.stroke();
  }
}

export function woodTexture(base, grain, seed = 7) {
  const key = `wood${base}${grain}${seed}`;
  if (cache.has(key)) return cache.get(key);
  const W = 1024, H = 1024; const [c, g] = canvas(W, H); const r = rng(seed);
  const B = hex(base), G = hex(grain);
  g.fillStyle = rgba(B); g.fillRect(0, 0, W, H);
  drawGrain(g, 0, 0, W, H, B, G, r, 240);
  for (let k = 0; k < 2; k++) { // a couple of soft knots
    const x = r() * W, y = r() * H;
    for (let i = 10; i > 0; i--) { g.beginPath(); g.ellipse(x, y, i * 7, i * 2.2, 0, 0, 6.28); g.strokeStyle = rgba(G, 0.08); g.lineWidth = 1.4; g.stroke(); }
  }
  noise(g, W, H, 14, r);
  const t = finish(c); cache.set(key, t); return t;
}

export function fabricTexture(color, seed = 3) {
  const key = `fab${color}`;
  if (cache.has(key)) return cache.get(key);
  const W = 256; const [c, g] = canvas(W, W); const r = rng(seed); const C = hex(color);
  g.fillStyle = rgba(C); g.fillRect(0, 0, W, W);
  for (let y = 0; y < W; y += 2) { g.fillStyle = rgba(shade(C, 0.9), 0.25); g.fillRect(0, y, W, 1); }
  for (let x = 0; x < W; x += 2) { g.fillStyle = rgba(shade(C, 1.08), 0.2); g.fillRect(x, 0, 1, W); }
  noise(g, W, W, 18, r);
  const t = finish(c, [6, 6]); cache.set(key, t); return t;
}

export function floorTexture(base, grain, seed = 5) {
  const key = `floor${base}${grain}`;
  if (cache.has(key)) return cache.get(key);
  const W = 1024, rows = 8, ph = W / rows; const [c, g] = canvas(W, W); const r = rng(seed);
  const B = hex(base), G = hex(grain);
  for (let row = 0; row < rows; row++) {
    let x = -r() * 400;
    while (x < W) {
      const len = 280 + r() * 360; const tone = shade(B, 0.88 + r() * 0.24);
      g.save(); g.beginPath(); g.rect(x, row * ph, len, ph); g.clip();
      g.fillStyle = rgba(tone); g.fillRect(x, row * ph, len, ph);
      drawGrain(g, x, row * ph, len, ph, tone, G, r, 22);
      g.restore();
      g.fillStyle = rgba(shade(G, 0.6), 0.55); g.fillRect(x, row * ph, 2, ph);
      x += len;
    }
    g.fillStyle = rgba(shade(G, 0.55), 0.6); g.fillRect(0, row * ph, W, 2);
  }
  noise(g, W, W, 10, r);
  const t = finish(c, [2.2, 2.2]); cache.set(key, t); return t;
}

export function rugTexture(color, accent) {
  const key = `rug${color}${accent}`;
  if (cache.has(key)) return cache.get(key);
  const W = 512, H = 640; const [c, g] = canvas(W, H); const r = rng(9);
  const C = hex(color), A = hex(accent);
  g.fillStyle = rgba(C); g.fillRect(0, 0, W, H);
  g.strokeStyle = rgba(A, 0.9); g.lineWidth = 10; g.strokeRect(26, 26, W - 52, H - 52);
  g.lineWidth = 3; g.strokeRect(48, 48, W - 96, H - 96);
  g.strokeStyle = rgba(A, 0.35); g.lineWidth = 2;
  for (let y = 90; y < H - 90; y += 46) for (let x = 90; x < W - 70; x += 46) {
    g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 14, y); g.lineTo(x, y + 14); g.lineTo(x - 14, y); g.closePath(); g.stroke();
  }
  noise(g, W, H, 26, r);
  const t = finish(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; cache.set(key, t); return t;
}

export function artTexture(palette = ['#e9dfcf', '#b4664b', '#d1a46b', '#3b4a3f', '#8c9b82']) {
  const key = `art${palette.join()}`;
  if (cache.has(key)) return cache.get(key);
  const W = 512, H = 660; const [c, g] = canvas(W, H); const r = rng(17);
  g.fillStyle = palette[0]; g.fillRect(0, 0, W, H);
  g.fillStyle = palette[2]; g.beginPath(); g.arc(W * 0.62, H * 0.36, 120, 0, 6.28); g.fill();
  g.fillStyle = palette[1]; g.beginPath(); g.arc(W * 0.38, H * 0.72, 170, Math.PI, 0); g.fill();
  g.fillStyle = palette[3]; g.fillRect(W * 0.18, H * 0.72, W * 0.64, 10);
  g.strokeStyle = palette[4]; g.lineWidth = 14; g.beginPath(); g.arc(W * 0.32, H * 0.3, 70, 0.4, 3.6); g.stroke();
  noise(g, W, H, 18, r);
  const t = finish(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; cache.set(key, t); return t;
}

export function skyTexture() {
  if (cache.has('sky')) return cache.get('sky');
  const W = 512, H = 512; const [c, g] = canvas(W, H); const r = rng(29);
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#cfe3f2'); grd.addColorStop(0.6, '#f3efe6'); grd.addColorStop(1, '#e9e4d6');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.filter = 'blur(10px)';
  for (let i = 0; i < 26; i++) { // soft greenery outside
    g.fillStyle = `rgba(${90 + r() * 40},${120 + r() * 40},${80 + r() * 30},0.55)`;
    g.beginPath(); g.arc(r() * W, H * 0.7 + r() * H * 0.35, 40 + r() * 70, 0, 6.28); g.fill();
  }
  g.filter = 'none';
  const t = finish(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; cache.set('sky', t); return t;
}
