/* 3D furniture models + furnished room, built from primitives. Units: metres. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { woodTexture, fabricTexture, floorTexture, rugTexture, artTexture, skyTexture } from './textures.js';
import { FINISHES, FABRICS } from './data.js';

/* ---------- materials ---------- */
const shared = {
  linen:   new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, envMapIntensity: 0.5 }),
  brass:   new THREE.MeshStandardMaterial({ color: 0xc09a5e, metalness: 0.9, roughness: 0.32 }),
  dark:    new THREE.MeshStandardMaterial({ color: 0x1b1714, roughness: 0.85 }),
  ceramic: new THREE.MeshStandardMaterial({ color: 0xe9e3d8, roughness: 0.4 }),
  stone:   new THREE.MeshStandardMaterial({ color: 0x7a7066, roughness: 0.7 }),
  leaf:    new THREE.MeshStandardMaterial({ color: 0x4d6a3c, roughness: 0.75, side: THREE.DoubleSide }),
  soil:    new THREE.MeshStandardMaterial({ color: 0x2d241c, roughness: 1 }),
  mustard: new THREE.MeshStandardMaterial({ color: 0xc79a54, roughness: 0.9 }),
  book1:   new THREE.MeshStandardMaterial({ color: 0x3e4a3d, roughness: 0.8 }),
  book2:   new THREE.MeshStandardMaterial({ color: 0xd9cbb3, roughness: 0.8 }),
  screen:  new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.22, metalness: 0.3 }),
  shade:   new THREE.MeshStandardMaterial({ color: 0xf4ead9, emissive: 0xffd9a8, emissiveIntensity: 0.7, roughness: 1, side: THREE.DoubleSide }),
};
shared.linen.map = fabricTexture('#f3efe8');

const matCache = new Map();
export function getMaterials(finishId, fabricId) {
  const key = `${finishId}|${fabricId}`;
  if (matCache.has(key)) return matCache.get(key);
  const f = FINISHES.find((x) => x.id === finishId) || FINISHES[0];
  const fb = FABRICS.find((x) => x.id === fabricId) || FABRICS[0];
  const m = {
    ...shared,
    tint: new THREE.Color(f.tint || '#ffffff'),
    wood: new THREE.MeshStandardMaterial({ map: woodTexture(f.base, f.grain, f.seed), roughness: f.rough, envMapIntensity: 0.7 }),
    fabric: new THREE.MeshStandardMaterial({ map: fabricTexture(fb.color), roughness: 0.93, envMapIntensity: 0.45 }),
  };
  matCache.set(key, m);
  return m;
}

const tintCache = new Map();
const baseMats = new Map(); // uuid → original material (userData is JSON-copied on clone)
export function applyMaterials(obj, mats) {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.tint && mats.tint) { // tint a real model's own wood texture
      const base = baseMats.get(o.userData.baseMat); if (!base) return; const key = base.uuid + mats.tint.getHexString();
      if (!tintCache.has(key)) { const m = base.clone(); m.color.copy(base.color).multiply(mats.tint); tintCache.set(key, m); }
      o.material = tintCache.get(key);
    } else if (o.userData.mat && mats[o.userData.mat]) o.material = mats[o.userData.mat];
  });
}

/* ---------- helpers ---------- */
const geoCache = new Map();
function rb(w, h, d, r = 0.02, seg = 4) {
  const key = `rb${w}|${h}|${d}|${r}|${seg}`;
  if (!geoCache.has(key)) geoCache.set(key, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)));
  return geoCache.get(key);
}
function mesh(geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, shared.dark);
  m.userData.mat = mat; m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
const cyl = (rt, rbm, h, s = 24, open = false) => new THREE.CylinderGeometry(rt, rbm, h, s, 1, open);

/* ---------- products ---------- */
function bed() {
  const g = new THREE.Group();
  const legH = 0.12, frameH = 0.26, frameTop = legH + frameH;
  g.add(mesh(rb(1.98, frameH, 2.04, 0.035, 5), 'wood', 0, legH + frameH / 2, 0));
  const legGeo = cyl(0.034, 0.022, legH, 20);
  for (const [x, z] of [[-0.9, -0.93], [0.9, -0.93], [-0.9, 0.93], [0.9, 0.93]]) g.add(mesh(legGeo, 'wood', x, legH / 2, z));

  const mT = 0.24; const mattY = frameTop - 0.04 + mT / 2; const top = frameTop - 0.04 + mT;
  g.add(mesh(rb(1.86, mT, 1.94, 0.07, 6), 'linen', 0, mattY, 0.03));

  // headboard: wooden frame + upholstered vertical channels
  const hbH = 1.18, hbZ = -1.06;
  g.add(mesh(rb(2.06, hbH, 0.09, 0.035, 5), 'wood', 0, hbH / 2, hbZ));
  const n = 9, pw = 1.86, cw = pw / n;
  const ch = rb(cw - 0.01, 0.56, 0.08, 0.036, 5);
  for (let i = 0; i < n; i++) g.add(mesh(ch, 'fabric', -pw / 2 + cw / 2 + i * cw, 0.86, hbZ + 0.06));

  // bedding
  g.add(mesh(rb(1.94, 0.07, 1.5, 0.035, 6), 'linen', 0, top + 0.03, 0.27));
  g.add(mesh(rb(1.94, 0.09, 0.26, 0.045, 6), 'linen', 0, top + 0.06, -0.42));
  for (const s of [-1, 1]) g.add(mesh(rb(0.03, 0.2, 1.5, 0.012, 2), 'linen', s * 0.965, top - 0.07, 0.27));
  g.add(mesh(rb(1.94, 0.2, 0.03, 0.012, 2), 'linen', 0, top - 0.07, 1.03));
  g.add(mesh(rb(1.98, 0.025, 0.5, 0.012, 3), 'fabric', 0, top + 0.078, 0.72));
  g.add(mesh(rb(1.98, 0.24, 0.025, 0.012, 2), 'fabric', 0, top - 0.04, 1.06));

  // pillows
  for (const x of [-0.46, 0.46]) { const p = mesh(rb(0.72, 0.17, 0.44, 0.085, 7), 'linen', x, top + 0.18, -0.71); p.rotation.x = -0.5; g.add(p); }
  for (const s of [-1, 1]) { const p = mesh(rb(0.46, 0.15, 0.44, 0.075, 7), 'fabric', s * 0.32, top + 0.17, -0.5); p.rotation.set(-0.38, 0, s * 0.06); g.add(p); }

  g.userData.hotspots = [
    { id: 'hb', label: 'Channel-tufted headboard', text: 'High-density foam, removable washable cover in 5 fabrics.', pos: new THREE.Vector3(0.55, 1.0, -0.97), product: 'bed' },
    { id: 'frame', label: 'Solid Sheesham frame', text: 'Kiln-dried solid wood with concealed steel bolts. 10-year warranty.', pos: new THREE.Vector3(0.99, 0.27, 0.35), product: 'bed' },
  ];
  return g;
}

function nightstand() {
  const g = new THREE.Group(); const legH = 0.16, W = 0.52, D = 0.42, H = 0.38;
  g.add(mesh(rb(W, H, D, 0.022, 4), 'wood', 0, legH + H / 2, 0));
  const lg = cyl(0.02, 0.014, legH, 16);
  for (const [x, z] of [[-0.22, -0.17], [0.22, -0.17], [-0.22, 0.17], [0.22, 0.17]]) g.add(mesh(lg, 'wood', x, legH / 2, z));
  for (let i = 0; i < 2; i++) {
    const y = legH + 0.1 + i * 0.185;
    g.add(mesh(rb(W - 0.04, 0.168, 0.02, 0.006, 2), 'wood', 0, y, D / 2 + 0.004));
    g.add(mesh(rb(0.13, 0.014, 0.022, 0.006, 2), 'brass', 0, y + 0.045, D / 2 + 0.024));
  }
  g.add(mesh(new THREE.BoxGeometry(W - 0.04, 0.008, 0.006), 'dark', 0, legH + 0.1925, D / 2 + 0.002, false));
  return g;
}

function lamp(withLight) {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.07, 0.08, 0.03, 32), 'brass', 0, 0.015, 0));
  g.add(mesh(cyl(0.008, 0.008, 0.32, 12), 'brass', 0, 0.19, 0));
  g.add(mesh(cyl(0.11, 0.15, 0.2, 40, true), 'shade', 0, 0.4, 0, false));
  if (withLight) { const pl = new THREE.PointLight(0xffcf94, 1.6, 3.5, 2); pl.position.y = 0.38; g.add(pl); }
  return g;
}

function sidetable() {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.25, 0.25, 0.03, 56), 'wood', 0, 0.565, 0));
  g.add(mesh(cyl(0.035, 0.05, 0.52, 24), 'wood', 0, 0.29, 0));
  g.add(mesh(cyl(0.17, 0.19, 0.035, 48), 'wood', 0, 0.018, 0));
  g.add(mesh(new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.065, 0.06], [0.04, 0.16], [0.028, 0.2], [0, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 32), 'ceramic', -0.06, 0.58, 0.03));
  return g;
}

function coffee() {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.48, 0.48, 0.04, 72), 'wood', 0, 0.42, 0));
  g.add(mesh(cyl(0.4, 0.4, 0.025, 64), 'wood', 0, 0.14, 0));
  const lg = cyl(0.026, 0.018, 0.4, 16);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.add(mesh(lg, 'wood', Math.cos(a) * 0.36, 0.2, Math.sin(a) * 0.36)); }
  g.add(mesh(rb(0.28, 0.035, 0.2, 0.006, 2), 'book1', 0.14, 0.458, 0.06));
  const b2 = mesh(rb(0.24, 0.03, 0.17, 0.006, 2), 'book2', 0.14, 0.49, 0.06); b2.rotation.y = 0.25; g.add(b2);
  g.add(mesh(new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.09, 0.08], [0.06, 0.2], [0.035, 0.26], [0.04, 0.28], [0, 0.28]].map(([x, y]) => new THREE.Vector2(x, y)), 36), 'ceramic', -0.2, 0.44, -0.08));
  return g;
}

function consoleUnit() {
  const g = new THREE.Group(); const W = 1.8, D = 0.42, H = 0.46, legH = 0.14;
  g.add(mesh(rb(W, H, D, 0.02, 4), 'wood', 0, legH + H / 2, 0));
  const fl = cyl(0.012, 0.012, H - 0.06, 10); const n = 44;
  for (let i = 0; i < n; i++) g.add(mesh(fl, 'wood', -W / 2 + 0.05 + i * (W - 0.1) / (n - 1), legH + H / 2, D / 2 + 0.003, false));
  const lg = cyl(0.024, 0.016, legH, 16);
  for (const [x, z] of [[-0.82, -0.16], [0.82, -0.16], [-0.82, 0.16], [0.82, 0.16]]) g.add(mesh(lg, 'wood', x, legH / 2, z));
  g.add(mesh(new THREE.LatheGeometry([[0, 0], [0.07, 0], [0.1, 0.1], [0.05, 0.26], [0.05, 0.3], [0, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 36), 'ceramic', 0.6, legH + H, 0));
  g.add(mesh(rb(0.3, 0.04, 0.22, 0.006, 2), 'book1', -0.55, legH + H + 0.02, 0));
  g.add(mesh(rb(0.26, 0.035, 0.2, 0.006, 2), 'book2', -0.55, legH + H + 0.058, 0));
  return g;
}

function armchair() {
  const g = new THREE.Group();
  g.add(mesh(rb(0.84, 0.07, 0.74, 0.02, 3), 'wood', 0, 0.26, 0));
  g.add(mesh(rb(0.7, 0.15, 0.66, 0.06, 5), 'fabric', 0, 0.37, 0.02));
  const back = mesh(rb(0.7, 0.52, 0.14, 0.06, 5), 'fabric', 0, 0.64, -0.3); back.rotation.x = -0.16; g.add(back);
  for (const s of [-1, 1]) g.add(mesh(rb(0.07, 0.04, 0.7, 0.015, 3), 'wood', s * 0.4, 0.56, 0));
  for (const s of [-1, 1]) for (const z of [-0.3, 0.3]) g.add(mesh(cyl(0.018, 0.018, 0.3, 12), 'wood', s * 0.4, 0.41, z));
  const lg = cyl(0.024, 0.016, 0.23, 14);
  for (const [x, z] of [[-0.38, -0.32], [0.38, -0.32], [-0.38, 0.32], [0.38, 0.32]]) g.add(mesh(lg, 'wood', x, 0.115, z));
  return g;
}

function plant() {
  const g = new THREE.Group(); const r = mulberry(4);
  g.add(mesh(cyl(0.17, 0.13, 0.38, 32), 'ceramic', 0, 0.19, 0));
  g.add(mesh(cyl(0.155, 0.155, 0.01, 24), 'soil', 0, 0.37, 0));
  const lf = new THREE.SphereGeometry(0.1, 12, 8);
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.28, h = 0.55 + r() * 0.75, d = 0.06 + r() * 0.2;
    const l = mesh(lf, 'leaf', Math.cos(a) * d, h, Math.sin(a) * d);
    l.scale.set(0.9, 2.2, 0.15); l.rotation.set(r() - 0.5, a, (r() - 0.5) * 1.4); g.add(l);
    g.add(mesh(cyl(0.006, 0.006, h - 0.35, 5), 'leaf', Math.cos(a) * d * 0.5, 0.35 + (h - 0.35) / 2, Math.sin(a) * d * 0.5, false));
  }
  return g;
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const BUILDERS = { bed, nightstand, sidetable, coffee, console: consoleUnit, armchair };

/* ---------- your own .glb models ---------- */
const glbCache = {};
const WOOD_RE = /wood|timber|frame|leg|oak|teak|walnut|sheesham|rosewood|base|body|top|drawer/i;
const FABRIC_RE = /fabric|cloth|uphol|headboard|cushion|velvet|linen|seat|pad|textile/i;

const refOf = {};
/* Loads every product's .glb. Resolves once the `priority` types are ready;
   the returned `all` promise resolves when everything has finished. */
export async function preloadModels(products, priority = [], onProgress) {
  products.forEach((p) => { if (p.ref) refOf[p.model] = p.ref; });
  const list = products.filter((p) => p.glb);
  if (!list.length) return { all: Promise.resolve() };
  const loader = new GLTFLoader();
  const draco = new DRACOLoader(); draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
  loader.setDRACOLoader(draco); loader.setMeshoptDecoder(MeshoptDecoder);
  let done = 0;
  const load = async (p) => {
    try {
      const gltf = await loader.loadAsync(p.glb);
      glbCache[p.model] = prepareGLB(gltf.scene, p);
    } catch (e) { console.warn(`Trii Homes: could not load ${p.glb} — using the built-in model instead.`, e); }
    onProgress?.(++done / list.length);
  };
  const first = list.filter((p) => priority.includes(p.model));
  await Promise.all(first.map(load));
  const all = Promise.all(list.filter((p) => !first.includes(p)).map(load));
  return { all };
}

function prepareGLB(scene, p) {
  const ref = (BUILDERS[p.model] || BUILDERS[p.ref] || (() => new THREE.Group()))();
  ref.userData.hotspots = ref.userData.hotspots || [];                       // demo model = size reference
  const refSize = new THREE.Box3().setFromObject(ref).getSize(new THREE.Vector3());
  const root = new THREE.Group();
  const inner = new THREE.Group(); inner.add(scene); root.add(inner);
  scene.rotation.y += THREE.MathUtils.degToRad(p.rotateY || 0);
  // fit to real-world size: given width, else the demo model's width
  let box = new THREE.Box3().setFromObject(inner); const size = box.getSize(new THREE.Vector3());
  const targetW = p.widthMeters || refSize.x;
  const s = p.native ? 1 : (size.x > 0 ? targetW / size.x : 1);   // native = keep real-world size
  inner.scale.setScalar(s);
  box = new THREE.Box3().setFromObject(inner); const c = box.getCenter(new THREE.Vector3());
  inner.position.set(-c.x, -box.min.y, -c.z);                    // centred, standing on the floor
  let hasWood = false, hasFabric = false;
  inner.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    if (p.tint && !Array.isArray(o.material)) { o.userData.tint = true; o.userData.baseMat = o.material.uuid; baseMats.set(o.material.uuid, o.material); hasWood = true; }
    if (p.keepMaterials) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const name = `${mats.map((m) => m?.name || '').join(' ')} ${o.name}`;
    if (FABRIC_RE.test(name)) { o.userData.mat = 'fabric'; hasFabric = true; }
    else if (WOOD_RE.test(name)) { o.userData.mat = 'wood'; hasWood = true; }
  });
  // scale demo hotspots to the new model's footprint
  if (!BUILDERS[p.model] && !BUILDERS[p.ref]) { root.userData.glb = { hasWood, hasFabric, keep: !!p.keepMaterials }; root.userData.hotspots = []; return root; }
  const fit = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
  const k = new THREE.Vector3(fit.x / refSize.x, fit.y / refSize.y, fit.z / refSize.z);
  root.userData.hotspots = (ref.userData.hotspots || []).map((h) => ({ ...h, pos: h.pos.clone().multiply(k) }));
  root.userData.glb = { hasWood, hasFabric, keep: !!p.keepMaterials && !p.tint };
  return root;
}

/* info about a loaded .glb (null when the demo model is used) */
export const modelInfo = (type) => glbCache[type]?.userData.glb || null;
export const hasModel = (type) => !!glbCache[type];

export function buildModel(type) {
  let g;
  if (glbCache[type]) {
    g = glbCache[type].clone(true);
    g.userData = glbCache[type].userData; // clone() would JSON-copy and break the Vector3 hotspots
  } else g = (BUILDERS[type] || BUILDERS[refOf[type]] || bed)();
  g.name = type;
  return g;
}

/* ---------- furnished room ---------- */
export function buildRoom(p) {
  const g = new THREE.Group();
  const mats = getMaterials(p.finish, p.fabric);
  const X = 3, ZB = -2.5, ZF = 3.3, H = 2.9, D = ZF - ZB;
  const wallMat = new THREE.MeshStandardMaterial({ color: p.wall, roughness: 0.95, envMapIntensity: 0.25 });
  const fl = FINISHES.find((f) => f.id === p.floor) || FINISHES[2];
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTexture(fl.base, fl.grain), roughness: 0.6, envMapIntensity: 0.4 });

  const plane = (w, h, mat, pos, rot) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(...pos); m.rotation.set(...rot); m.receiveShadow = true; g.add(m); return m; };
  plane(2 * X, D, floorMat, [0, 0, (ZB + ZF) / 2], [-Math.PI / 2, 0, 0]);
  plane(2 * X, D, new THREE.MeshStandardMaterial({ color: 0xf5f2ed, roughness: 1 }), [0, H, (ZB + ZF) / 2], [Math.PI / 2, 0, 0]);
  plane(2 * X, H, wallMat, [0, H / 2, ZB], [0, 0, 0]);
  plane(2 * X, H, wallMat, [0, H / 2, ZF], [0, Math.PI, 0]);
  plane(D, H, wallMat, [X, H / 2, (ZB + ZF) / 2], [0, -Math.PI / 2, 0]);

  // left wall with a window opening
  const wz0 = -0.55, wz1 = 1.35, wy0 = 0.65, wy1 = 2.35;
  const lw = (z0, z1, y0, y1) => plane(z1 - z0, y1 - y0, wallMat, [-X, (y0 + y1) / 2, (z0 + z1) / 2], [0, Math.PI / 2, 0]);
  lw(ZB, ZF, 0, wy0); lw(ZB, ZF, wy1, H); lw(ZB, wz0, wy0, wy1); lw(wz1, ZF, wy0, wy1);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2), new THREE.MeshBasicMaterial({ map: skyTexture() }));
  sky.position.set(-X - 0.25, 1.5, 0.4); sky.rotation.y = Math.PI / 2; g.add(sky);
  const wf = (w, h, d, x, y, z) => g.add(mesh(new THREE.BoxGeometry(w, h, d), 'wood', x, y, z, false));
  wf(0.12, 0.06, wz1 - wz0 + 0.12, -X + 0.02, wy0, 0.4); wf(0.08, 0.06, wz1 - wz0 + 0.12, -X, wy1, 0.4);
  wf(0.08, wy1 - wy0, 0.06, -X, 1.5, wz0); wf(0.08, wy1 - wy0, 0.06, -X, 1.5, wz1); wf(0.05, wy1 - wy0, 0.04, -X, 1.5, 0.4);
  // curtains
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0xf5efe5, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
  for (const zc of [wz0 - 0.32, wz1 + 0.32]) {
    const cg = new THREE.PlaneGeometry(0.62, 2.5, 30, 1); const pa = cg.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 32) * 0.035);
    cg.computeVertexNormals();
    const c = new THREE.Mesh(cg, curtainMat); c.position.set(-X + 0.12, 1.32, zc); c.rotation.y = Math.PI / 2; c.receiveShadow = true; g.add(c);
  }
  const rod = mesh(cyl(0.012, 0.012, 3.0, 10), 'brass', -X + 0.12, 2.6, 0.4, false);
  rod.rotation.x = Math.PI / 2; g.add(rod);

  // slatted accent wall behind the bed
  g.add(mesh(new THREE.BoxGeometry(3.5, 2.6, 0.02), 'dark', 0, 1.3, ZB + 0.01, false));
  const slat = new THREE.BoxGeometry(0.046, 2.6, 0.035);
  for (let i = 0; i < 35; i++) g.add(mesh(slat, 'wood', -1.7 + i * 0.1, 1.3, ZB + 0.04, false));

  // furniture
  const bedM = buildModel('bed'); bedM.position.set(0, 0, -1.32); g.add(bedM);
  for (const s of [-1, 1]) {
    const ns = buildModel('nightstand'); ns.position.set(s * 1.38, 0, -2.2); g.add(ns);
    const nsTop = new THREE.Box3().setFromObject(ns).max.y;
    if (glbCache.pendant) { // real glass pendant above each bedside table
      const pd = buildModel('pendant'); const ph = new THREE.Box3().setFromObject(pd).max.y;
      pd.position.set(s * 1.38, H - ph, -2.15); g.add(pd);
      pd.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      const pl = new THREE.PointLight(0xffd6a0, 1.8, 4, 2); pl.position.set(s * 1.38, H - ph + 0.12, -2.15); g.add(pl);
    } else { const lp = lamp(true); lp.position.set(s * 1.38 + s * 0.05, nsTop, -2.24); g.add(lp); }
    if (s < 0 && glbCache.vase) { const v = buildModel('vase'); v.scale.setScalar(0.7); v.position.set(s * 1.38 - 0.08, nsTop, -2.2); g.add(v); }
  }
  const ac = buildModel('armchair'); ac.position.set(-2.15, 0, 2.0); ac.rotation.y = 2.35; g.add(ac);
  const st = buildModel('sidetable'); st.position.set(-2.55, 0, 1.1); g.add(st);
  const pl = glbCache.plant_tall ? buildModel('plant_tall') : plant(); pl.position.set(2.45, 0, -2.0); g.add(pl);
  if (glbCache.plant_round) { const p2 = buildModel('plant_round'); p2.position.set(-2.5, 0, 2.85); g.add(p2); }
  const cu = buildModel('console'); cu.position.set(0, 0, ZF - 0.26); cu.rotation.y = Math.PI; g.add(cu);
  if (glbCache.vase) { const v = buildModel('vase'); v.position.set(-0.6, new THREE.Box3().setFromObject(cu).max.y, ZF - 0.26); g.add(v); }
  g.add(mesh(rb(1.5, 0.86, 0.04, 0.01, 2), 'screen', 0, 1.42, ZF - 0.03, false));
  // rug
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 3.5), new THREE.MeshStandardMaterial({ map: rugTexture(p.rug, p.rugAccent), roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.004, -0.75); rug.receiveShadow = true; g.add(rug);
  // art on the right wall
  g.add(mesh(rb(0.05, 1.32, 1.02, 0.008, 2), 'wood', X - 0.03, 1.6, 0.5, false));
  const art = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.22), new THREE.MeshStandardMaterial({ map: artTexture(['#ece3d4', p.rugAccent, '#d1a46b', '#3b4a3f', '#8c9b82']), roughness: 0.9 }));
  art.position.set(X - 0.058, 1.6, 0.5); art.rotation.y = -Math.PI / 2; g.add(art);
  // skirting
  const sk = new THREE.MeshStandardMaterial({ color: 0xf2eee8, roughness: 0.6 });
  for (const [w, x, z, ry] of [[2 * X, 0, ZB + 0.006, 0], [2 * X, 0, ZF - 0.006, 0], [D, X - 0.006, (ZB + ZF) / 2, Math.PI / 2], [D, -X + 0.006, (ZB + ZF) / 2, Math.PI / 2]]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.012), sk); s.position.set(x, 0.04, z); s.rotation.y = ry; g.add(s);
  }

  applyMaterials(g, mats);

  // lights
  g.add(new THREE.HemisphereLight(0xfff6ea, 0x8a7560, 0.9));
  const sun = new THREE.DirectionalLight(0xfff0da, 2.4);
  sun.position.set(-6, 4.5, 1.2); sun.target.position.set(0.5, 0, -0.8);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 0.5, far: 16 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  g.add(sun, sun.target);
  for (const [x, z] of [[0, -0.6], [0, 1.9]]) { const c = new THREE.PointLight(0xfff1de, 3.2, 7, 2); c.position.set(x, 2.7, z); g.add(c); }

  const W = (v, off) => v.clone().add(off);
  const bedOff = new THREE.Vector3(0, 0, -1.32);
  const hotspots = [
    ...bedM.userData.hotspots.map((h) => ({ ...h, pos: W(h.pos, bedOff) })),
    { id: 'ns', label: 'Kosa Bedside Table', text: 'Two soft-close drawers with solid brass pulls, matched to the bed.', pos: new THREE.Vector3(1.38, 0.42, -1.98), product: 'nightstand' },
    { id: 'chair', label: 'Sukoon Lounge Chair', text: 'Solid wood frame with deep-seat cushions in the same fabric as the headboard.', pos: new THREE.Vector3(-2.15, 0.72, 2.0), product: 'armchair' },
    { id: 'console', label: 'Lahar TV Console', text: 'Fluted front, hidden cable channel, 1.8 m wide.', pos: new THREE.Vector3(0.5, 0.42, ZF - 0.45), product: 'console' },
    { id: 'side', label: 'Bindu Side Table', text: 'Turned pedestal side table — perfect beside a reading chair.', pos: new THREE.Vector3(-2.55, 0.62, 1.1), product: 'sidetable' },
  ];

  return { group: g, hotspots, camera: { pos: [0.35, 1.5, 2.25], yaw: 0.08, pitch: -0.14 } };
}
