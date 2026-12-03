/* Viewers: 360° studio turntable, look-around room, photo-sequence 360, and snapshot renderer. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

/* Real HDRI lighting (Poly Haven, CC0). Scenes start with a built-in environment
   and switch to the HDRI as soon as it has loaded. */
let hdrPromise = null;
export function useHDR(url) {
  hdrPromise = new RGBELoader().loadAsync(url).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; return t; }).catch((e) => { console.warn('HDRI failed', e); return null; });
  return hdrPromise;
}
const hdrEnv = new WeakMap();
function applyHDR(renderer, scene, intensity = 1) {
  hdrPromise?.then((tex) => {
    if (!tex) return;
    if (!hdrEnv.has(renderer)) { const pm = new THREE.PMREMGenerator(renderer); hdrEnv.set(renderer, pm.fromEquirectangular(tex).texture); pm.dispose(); }
    scene.environment = hdrEnv.get(renderer);
    if ('environmentIntensity' in scene) scene.environmentIntensity = intensity;
    if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
  });
}
import { buildModel, applyMaterials, getMaterials, buildRoom } from './models.js';

export function createRenderer(canvas, { preserve = false, dpr } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: preserve });
  r.setPixelRatio(dpr || Math.min(window.devicePixelRatio, 1.5));
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  return r;
}

const envCache = new WeakMap();
function getEnv(renderer) {
  if (!envCache.has(renderer)) {
    const pm = new THREE.PMREMGenerator(renderer);
    envCache.set(renderer, pm.fromScene(new RoomEnvironment(renderer), 0.04).texture);
    pm.dispose();
  }
  return envCache.get(renderer);
}

export function buildStudio(renderer, dark = false) {
  const bg = new THREE.Color(dark ? 0x12100d : 0xece7df);
  const scene = new THREE.Scene();
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, dark ? 6 : 8, dark ? 13 : 18);
  scene.environment = getEnv(renderer);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ color: dark ? 0x1d1915 : 0xe6e0d6, roughness: 0.92 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight(0xffffff, dark ? 0x1a1612 : 0xb9a990, dark ? 0.15 : 0.45));
  const key = dark ? new THREE.SpotLight(0xffe2bf, 220, 0, 0.52, 0.75, 2) : new THREE.DirectionalLight(0xfff0dc, 2.1);
  key.position.set(dark ? 2.2 : 3.5, dark ? 6.5 : 6, dark ? 3.2 : 4);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  if (!dark) Object.assign(key.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: 1, far: 20 });
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffe6c7, dark ? 1.4 : 0.7); rim.position.set(-4, 3, -5); scene.add(rim);
  const pivot = new THREE.Group(); scene.add(pivot);
  applyHDR(renderer, scene);
  return { scene, pivot };
}

function fitDistance(radius, camera, fill = 1) {
  const vf = THREE.MathUtils.degToRad(camera.fov) / 2;
  const hf = Math.atan(Math.tan(vf) * camera.aspect);
  return (radius / Math.sin(Math.min(vf, hf))) * fill;
}

/* ---------------- Studio turntable (exterior-style 360) ---------------- */
export class StudioViewer {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.opts = { dark: false, interactive: true, autoRotate: true, speed: 0.0028, elev: 15, fill: 0.86, offsetX: 0, ...opts };
    this.renderer = createRenderer(canvas);
    Object.assign(this, buildStudio(this.renderer, this.opts.dark));
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.05, 80);
    this.target = new THREE.Vector3();
    this.models = {}; this.vel = 0; this.lastInteract = -1e9; this.visible = true;
    if (this.opts.interactive) this._bindDrag();
    new ResizeObserver(() => this._resize()).observe(canvas.parentElement);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this._start(); }).observe(canvas);
    this._resize();
  }
  setModel(type, finish, fabric) {
    if (this.current) this.pivot.remove(this.current);
    if (!this.models[type]) this.models[type] = buildModel(type);
    this.current = this.models[type]; this.type = type;
    this.pivot.add(this.current);
    this.setFinish(finish, fabric);
    const box = new THREE.Box3().setFromObject(this.current);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    this.radius = sphere.radius; this.centerY = sphere.center.y;
    this._frame();
  }
  setFinish(finish, fabric) { this.finish = finish; this.fabric = fabric; if (this.current) applyMaterials(this.current, getMaterials(finish, fabric)); }
  _frame() {
    if (!this.radius) return;
    const d = fitDistance(this.radius, this.camera, this.opts.fill);
    const e = THREE.MathUtils.degToRad(this.opts.elev);
    const ox = typeof this.opts.offsetX === 'function' ? this.opts.offsetX() : this.opts.offsetX;
    this.target.set(-ox * this.radius, this.centerY * 0.85, 0);
    this.camGoal = new THREE.Vector3(this.target.x, this.target.y + Math.sin(e) * d, Math.cos(e) * d);
    if (!this.camInit) { this.camInit = true; this.camera.position.copy(this.camGoal); this.dolly(1.5); }
  }
  /* cinematic push-in: start further away and ease to the framed position */
  dolly(k = 1.3) {
    if (!this.camGoal) return;
    this.camera.position.copy(this.camGoal).sub(this.target).multiplyScalar(k).add(this.target);
    this.camera.position.y += 0.4 * (k - 1) * this.radius;
  }
  _resize() {
    const p = this.canvas.parentElement; const w = p.clientWidth, h = p.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this._frame();
  }
  _bindDrag() {
    const c = this.canvas; let lastX = 0;
    c.addEventListener('pointerdown', (e) => { this.dragging = true; lastX = e.clientX; c.setPointerCapture(e.pointerId); this.vel = 0; this.lastInteract = performance.now(); this.onInteract?.(); });
    c.addEventListener('pointermove', (e) => { if (!this.dragging) return; const d = (e.clientX - lastX) * 0.008; lastX = e.clientX; this.pivot.rotation.y += d; this.vel = d; this.lastInteract = performance.now(); });
    const up = () => { this.dragging = false; this.lastInteract = performance.now(); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }
  rotateBy(rad) { this.vel = rad / 12; this.lastInteract = performance.now(); }
  _start() {
    if (this.running) return; this.running = true;
    const tick = () => {
      if (!this.visible) { this.running = false; return; }
      if (this.opts.swing) { // gentle sway that always keeps the front in view
        const t = performance.now() / 1000;
        this.pivot.rotation.y = this.opts.swing.center + Math.sin(t * this.opts.swing.speed) * this.opts.swing.amp;
      } else if (!this.dragging) {
        this.pivot.rotation.y += this.vel; this.vel *= 0.93;
        if (this.opts.autoRotate && performance.now() - this.lastInteract > 3000) this.pivot.rotation.y += this.opts.speed;
      }
      if (this.camGoal) { this.camera.position.lerp(this.camGoal, 0.045); this.camera.lookAt(this.target); }
      this.onFrame?.();
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

/* ---------------- Room look-around (interior-style 360) ---------------- */
export class RoomViewer {
  constructor(canvas, hotspotLayer, opts = {}) {
    this.canvas = canvas; this.layer = hotspotLayer; this.opts = opts;
    this.renderer = createRenderer(canvas);
    this.renderer.toneMappingExposure = 0.88;
    this.renderer.shadowMap.autoUpdate = false; // room is static: compute shadows once per room
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x111111);
    this.scene.environment = getEnv(this.renderer);
    applyHDR(this.renderer, this.scene);
    this.camera = new THREE.PerspectiveCamera(68, 1, 0.05, 200); this.camera.rotation.order = 'YXZ';
    this.yaw = 0; this.pitch = 0; this.vy = 0; this.vp = 0; this.auto = true; this.lastInteract = -1e9;
    this.rooms = {}; this.hotspots = []; this.visible = true;
    this._bind();
    new ResizeObserver(() => this._resize()).observe(canvas.parentElement);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this._start(); }).observe(canvas);
    this._resize();
  }
  async load(project) {
    if (this.current) this.scene.remove(this.current.group);
    let room = this.rooms[project.id];
    if (!room) {
      if (project.panorama) {
        const tex = await new THREE.TextureLoader().loadAsync(project.panorama);
        tex.colorSpace = THREE.SRGBColorSpace;
        const geo = new THREE.SphereGeometry(50, 64, 40); geo.scale(-1, 1, 1);
        const grp = new THREE.Group(); grp.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex })));
        room = { group: grp, hotspots: [], camera: { pos: [0, 0, 0], yaw: 0, pitch: 0 } };
      } else room = buildRoom(project);
      this.rooms[project.id] = room;
    }
    this.current = room; this.scene.add(room.group);
    this.renderer.shadowMap.needsUpdate = true;
    this.camera.position.set(...room.camera.pos); this.yaw = room.camera.yaw; this.pitch = room.camera.pitch;
    this.camera.fov = 68; this.camera.updateProjectionMatrix();
    this._makeHotspots(room.hotspots);
  }
  _makeHotspots(list) {
    this.layer.innerHTML = '';
    this.hotspots = list.map((h) => {
      const b = document.createElement('button');
      b.className = 'hotspot'; b.type = 'button'; b.setAttribute('aria-label', h.label);
      b.innerHTML = '<span class="hs-dot"></span>';
      b.addEventListener('click', (e) => { e.stopPropagation(); this.opts.onHotspot?.(h, b); });
      this.layer.appendChild(b);
      return { ...h, el: b };
    });
  }
  zoom(dir) { this.camera.fov = THREE.MathUtils.clamp(this.camera.fov + dir * 8, 38, 80); this.camera.updateProjectionMatrix(); }
  _bind() {
    const c = this.canvas; let lx = 0, ly = 0;
    c.addEventListener('pointerdown', (e) => { this.dragging = true; lx = e.clientX; ly = e.clientY; c.setPointerCapture(e.pointerId); this.vy = this.vp = 0; this.lastInteract = performance.now(); this.opts.onInteract?.(); });
    c.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const k = 0.0042 * (this.camera.fov / 68);
      const dy = (e.clientX - lx) * k, dp = (e.clientY - ly) * k; lx = e.clientX; ly = e.clientY;
      this.yaw += dy; this.pitch += dp; this.vy = dy; this.vp = dp; this.lastInteract = performance.now();
    });
    const up = () => { this.dragging = false; this.lastInteract = performance.now(); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }
  _resize() {
    const p = this.canvas.parentElement; const w = p.clientWidth, h = p.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.w = w; this.h = h;
  }
  _start() {
    if (this.running) return; this.running = true;
    const v = new THREE.Vector3();
    const tick = () => {
      if (!this.visible) { this.running = false; return; }
      if (!this.dragging) {
        this.yaw += this.vy; this.pitch += this.vp; this.vy *= 0.92; this.vp *= 0.92;
        if (this.auto && performance.now() - this.lastInteract > 3500) this.yaw += 0.0011;
      }
      this.pitch = THREE.MathUtils.clamp(this.pitch, -0.75, 0.6);
      this.camera.rotation.set(this.pitch, this.yaw, 0);
      this.camera.updateMatrixWorld();
      for (const h of this.hotspots) {
        v.copy(h.pos).applyMatrix4(this.camera.matrixWorldInverse);
        if (v.z > -0.2) { h.el.style.opacity = 0; h.el.style.pointerEvents = 'none'; continue; }
        v.copy(h.pos).project(this.camera);
        const x = (v.x * 0.5 + 0.5) * this.w, y = (-v.y * 0.5 + 0.5) * this.h;
        const on = x > 10 && x < this.w - 10 && y > 10 && y < this.h - 10;
        h.el.style.opacity = on ? 1 : 0; h.el.style.pointerEvents = on ? 'auto' : 'none';
        h.el.style.transform = `translate(${x}px, ${y}px)`;
      }
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

/* ---------------- Real-photo 360 (image sequence, like car configurators) ---------------- */
export class SequencePlayer {
  constructor(stage, img) {
    this.stage = stage; this.img = img; this.frames = []; this.i = 0;
    let sx = 0, si = 0, down = false;
    stage.addEventListener('pointerdown', (e) => { down = true; sx = e.clientX; si = this.i; stage.setPointerCapture(e.pointerId); });
    stage.addEventListener('pointermove', (e) => {
      if (!down || !this.frames.length) return;
      const step = stage.clientWidth / (this.frames.length * 1.4);
      this.show(si - Math.round((e.clientX - sx) / step));
    });
    stage.addEventListener('pointerup', () => { down = false; });
  }
  load(frames) { this.frames = frames; frames.forEach((f) => { const i = new Image(); i.src = f; }); this.show(0); }
  show(i) { const n = this.frames.length; if (!n) return; this.i = ((i % n) + n) % n; this.img.src = this.frames[this.i]; }
}

/* ---------------- Snapshot renderer: generates "photos" from any angle ---------------- */
export class Snapshotter {
  constructor(w = 1400, h = 934) {
    this.w = w; this.h = h;
    this.canvas = document.createElement('canvas'); this.canvas.width = w; this.canvas.height = h;
    this.renderer = createRenderer(this.canvas, { preserve: true, dpr: 1 });
    this.renderer.setSize(w, h, false);
    this.studio = buildStudio(this.renderer, false);
    this.roomScene = new THREE.Scene(); this.roomScene.environment = getEnv(this.renderer);
    applyHDR(this.renderer, this.roomScene);
    this.camera = new THREE.PerspectiveCamera(32, w / h, 0.05, 100);
    this.models = {}; this.rooms = {}; this.cache = new Map();
  }
  shot(s, project) {
    const key = JSON.stringify(s);
    if (this.cache.has(key)) return this.cache.get(key);
    const cam = this.camera;
    let scene;
    if (s.room) {
      if (!this.rooms[s.room]) this.rooms[s.room] = buildRoom(project).group;
      this.roomScene.clear(); this.roomScene.add(this.rooms[s.room]); scene = this.roomScene;
      cam.fov = s.fov || 60; cam.updateProjectionMatrix();
      cam.position.set(...s.pos); cam.lookAt(new THREE.Vector3(...s.target));
      this.renderer.toneMappingExposure = 0.88;
    } else {
      const { pivot } = this.studio; scene = this.studio.scene;
      pivot.clear();
      if (!this.models[s.model]) this.models[s.model] = buildModel(s.model);
      const m = this.models[s.model]; pivot.add(m); applyMaterials(m, getMaterials(s.finish || 'walnut', s.fabric || 'linen'));
      cam.fov = s.fov || 32; cam.updateProjectionMatrix();
      const sphere = new THREE.Box3().setFromObject(m).getBoundingSphere(new THREE.Sphere());
      const t = s.target ? new THREE.Vector3(...s.target) : new THREE.Vector3(0, sphere.center.y * 0.9, 0);
      const d = s.dist || fitDistance(sphere.radius, cam, s.fill || 0.82);
      const yaw = THREE.MathUtils.degToRad(s.yaw || 0), el = THREE.MathUtils.degToRad(s.elev ?? 15);
      cam.position.set(t.x + Math.sin(yaw) * Math.cos(el) * d, t.y + Math.sin(el) * d, t.z + Math.cos(yaw) * Math.cos(el) * d);
      cam.lookAt(t);
      this.renderer.toneMappingExposure = 1.0;
    }
    this.renderer.render(scene, cam);
    const url = this.canvas.toDataURL('image/jpeg', 0.86);
    this.cache.set(key, url);
    return url;
  }
}
