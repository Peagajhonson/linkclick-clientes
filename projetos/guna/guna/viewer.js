// Guna · palco 3D: gira com o dedo (inércia), zoom em pinça, sombra de contato, régua em cm e comparação com mão/cartão.
// Um WebGLRenderer por palco; o loop só roda com o palco visível.
import { THREE, CM, studio } from "./engine3d.js";

export class Viewer {
  constructor(canvas, opt = {}) {
    this.canvas = canvas; this.opt = opt;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }));
    r.setPixelRatio(Math.min(2, devicePixelRatio)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.92;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.005, 20);
    // estúdio: ambiente PBR (reflexos), luz-chave quente com sombra macia, contra-luz azul Guna e preenchimento amarelo de sol
    studio(r, this.scene, opt.env ?? 0.8);
    this.scene.add(new THREE.HemisphereLight(0xfff1dc, 0x1a1420, 0.5));
    const sun = (this.sun = new THREE.DirectionalLight(0xfff0dc, 2.0)); sun.position.set(0.3, 0.7, 0.4); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -0.3, right: 0.3, top: 0.3, bottom: -0.3, near: 0.05, far: 2 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.002; sun.shadow.radius = 6;
    this.scene.add(sun);
    const rim = new THREE.DirectionalLight(0x5fd0ff, 2.2); rim.position.set(-0.45, 0.35, -0.55); this.scene.add(rim);
    const fill = new THREE.DirectionalLight(0xffd65a, 0.7); fill.position.set(0.5, 0.1, -0.2); this.scene.add(fill);
    // chão que só recebe sombra
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.ShadowMaterial({ opacity: 0.42 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);
    this.pivot = new THREE.Group(); this.scene.add(this.pivot);
    this.extras = new THREE.Group(); this.scene.add(this.extras);
    this.yaw = -0.5; this.pitch = 0.42; this.vel = 0; this.zoom = 1; this.auto = opt.auto ?? true; this.dist = 0.4; this.target = new THREE.Vector3();
    this._bind(); this._resize();
    new ResizeObserver(() => this._resize()).observe(canvas);
    this.visible = false;
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this._loop(); }, { rootMargin: "80px" }).observe(canvas);
    this.last = performance.now(); this.ticks = new Set();
  }
  _resize() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dirty = true; }
  _bind() {
    const c = this.canvas; let p = null, pts = new Map(), pinch0 = 0, z0 = 1;
    c.style.touchAction = "pan-y";
    c.addEventListener("pointerdown", (e) => { pts.set(e.pointerId, e); c.setPointerCapture(e.pointerId); this.auto = false; this.vel = 0; p = { x: e.clientX, y: e.clientY, t: performance.now() }; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); z0 = this.zoom; } });
    c.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); this.zoom = Math.min(2.2, Math.max(0.5, z0 * (pinch0 / d))); this.dirty = true; return; }
      if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y, dt = Math.max(8, performance.now() - p.t);
      this.yaw -= dx * 0.008; this.pitch = Math.min(1.25, Math.max(0.05, this.pitch + dy * 0.005)); this.vel = (-dx * 0.008) / (dt / 16);
      p = { x: e.clientX, y: e.clientY, t: performance.now() }; this.dirty = true; this._loop();
    });
    const up = (e) => { pts.delete(e.pointerId); if (!pts.size) p = null; };
    c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    c.addEventListener("wheel", (e) => { if (!e.ctrlKey && !this.opt.wheel) return; e.preventDefault(); this.zoom = Math.min(2.2, Math.max(0.5, this.zoom * (1 + e.deltaY * 0.001))); this.dirty = true; }, { passive: false });
  }
  show(obj, { fit = true, keepAngle = false } = {}) {
    this.pivot.clear(); this.obj = obj; if (!obj) return;
    this.pivot.add(obj);
    if (fit) this.fit();
    if (!keepAngle) { this.yaw = -0.5; this.pitch = 0.42; this.zoom = 1; }
    this.dirty = true; this._loop();
  }
  fit() {
    const b = new THREE.Box3().setFromObject(this.pivot), s = new THREE.Vector3(), c = new THREE.Vector3(); b.getSize(s); b.getCenter(c);
    const R = Math.max(s.x, s.y * 1.1, s.z) * 0.5 + 0.02;
    this.target.set(0, c.y * 0.9, 0); this.dist = (R / Math.sin((this.cam.fov * Math.PI) / 360)) * (this.opt.pad || 1.08) * (this.cam.aspect < 0.9 ? 1.12 : 1); this.size = s;
  }
  onTick(fn) { this.ticks.add(fn); return () => this.ticks.delete(fn); }
  // régua em cm sob o item e silhueta de mão/cartão para comparar (medidas reais: mão adulta 18,5 cm; cartão 8,56 × 5,4 cm)
  compare(mode) {
    this.extras.clear(); this.mode = mode; if (!mode || !this.size) { this.dirty = true; return; }
    const s = this.size, x0 = s.x / 2 + 0.03;
    if (mode === "regua") {
      const len = Math.ceil(Math.max(s.x, s.z) / CM / 5) * 5 * CM + 5 * CM;
      const c = document.createElement("canvas"); c.width = 1024; c.height = 96; const g = c.getContext("2d");
      g.fillStyle = "#FCD90C"; g.fillRect(0, 0, 1024, 96); g.fillStyle = "#2B3131"; const n = Math.round(len / CM);
      for (let i = 0; i <= n; i++) { const x = 8 + (i / n) * 1008; g.fillRect(x - 1, 0, 2, i % 5 ? 26 : 46); if (i % 5 === 0) { g.font = "700 26px Inter,Arial"; g.textAlign = "center"; g.fillText(String(i), Math.min(1000, Math.max(16, x)), 80); } }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.002, 2.8 * CM), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
      m.position.set(0, 0.001, s.z / 2 + 2.6 * CM); this.extras.add(m);
    } else {
      const img = new Image(); img.src = mode === "mao" ? "img/mao.svg" : "img/cartao.svg";
      const w = mode === "mao" ? 10 * CM : 8.56 * CM, h = mode === "mao" ? 18.5 * CM : 5.4 * CM;
      const t = new THREE.Texture(img); img.onload = () => { t.needsUpdate = true; this.dirty = true; }; t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x0 + w / 2, 0.001, 0); this.extras.add(m);
    }
    this.dirty = true; this._loop();
  }
  _loop() {
    if (this._raf) return;
    const f = (t) => {
      this._raf = 0; if (!this.visible) return;
      const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
      let busy = false;
      for (const fn of this.ticks) busy = fn(dt) || busy;
      if (this.auto) { this.yaw += dt * 0.35; busy = true; }
      else if (Math.abs(this.vel) > 0.0004) { this.yaw += this.vel; this.vel *= 0.94; busy = true; }
      if (busy || this.dirty) {
        const d = this.dist * this.zoom;
        this.cam.position.set(this.target.x + Math.sin(this.yaw) * Math.cos(this.pitch) * d, this.target.y + Math.sin(this.pitch) * d, this.target.z + Math.cos(this.yaw) * Math.cos(this.pitch) * d);
        this.cam.lookAt(this.target);
        this.renderer.render(this.scene, this.cam); this.dirty = false;
      }
      this._raf = requestAnimationFrame(f);
    };
    this.last = performance.now(); this._raf = requestAnimationFrame(f);
  }
  snapshot() { this.renderer.render(this.scene, this.cam); return this.canvas.toDataURL("image/png"); }
}
