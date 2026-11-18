// Guna · motor 3D (three.js r170). Tudo em METROS, escala real: o mesmo modelo serve ao cardápio, ao montador e ao AR.
// Medidas estimadas pelas mãos nos reels do @gunahamburgueria (ver docs/medidas.md). Ajustar aqui quando vierem as oficiais.
import * as THREE from "three";
import { RoomEnvironment } from "./vendor/three/environments/RoomEnvironment.js";

// luz de estúdio (reflexo suave em tudo): um mapa de ambiente por renderer
const envCache = new WeakMap();
export function studio(renderer, scene, intensity = 0.85) {
  let t = envCache.get(renderer);
  if (!t) { const pm = new THREE.PMREMGenerator(renderer); t = pm.fromScene(new RoomEnvironment(), 0.035).texture; pm.dispose(); envCache.set(renderer, t); }
  scene.environment = t; scene.environmentIntensity = intensity;
  return t;
}
// ---------------------------------------------------------------- utilidades
export const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const CM = 0.01;
const texCache = new Map();
function canvasTex(key, w, h, draw, repeat) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); draw(g, w, h, rng(key.length * 977 + w));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.userData.mimeType = "image/jpeg"; // GLB do AR menor (texturas opacas)
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  texCache.set(key, t); return t;
}
const matCache = new Map();
export function mat(key, o) {
  if (matCache.has(key)) return matCache.get(key);
  // físico (sheen do pão, clearcoat de molho/queijo/carne suculenta); continua exportável em GLB/USDZ
  const phys = o && (o.sheen != null || o.clearcoat != null);
  const m = new (phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ roughness: 0.7, metalness: 0, ...o });
  m.name = key; matCache.set(key, m); return m;
}
// ruído de valor 3D + fbm (relevo de pão, crosta de carne, borda irregular)
function hash3(x, y, z) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), s = (t) => t * t * (3 - 2 * t);
  const u = s(x - xi), v = s(y - yi), w = s(z - zi); let r = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) r += hash3(xi + a, yi + b, zi + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  return r;
}
export const fbm = (x, y, z = 0) => vnoise(x, y, z) * 0.5 + vnoise(x * 2.03, y * 2.03, z * 2.03 + 7) * 0.28 + vnoise(x * 4.1, y * 4.1, z * 4.1 + 13) * 0.14 + vnoise(x * 8.3, y * 8.3, z * 8.3 + 21) * 0.08;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => a + (b - a) * t;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixc = (A, B, t) => [mix(A[0], B[0], t), mix(A[1], B[1], t), mix(A[2], B[2], t)];
// relevo → normal map (GLB e USDZ entendem normal map; bump map não). Sobel no canal de altura.
const nmCache = new Map();
function toNormal(bump, strength = 2) {
  const key = bump.uuid + strength; if (nmCache.has(key)) return nmCache.get(key);
  const src = bump.image, w = src.width, h = src.height, sd = src.getContext("2d").getImageData(0, 0, w, h).data;
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), im = g.createImageData(w, h), d = im.data;
  const H = (x, y) => sd[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.userData.mimeType = "image/jpeg";
  nmCache.set(key, t); return t;
}
const nrm = (bump, strength, scale = 1) => ({ normalMap: toNormal(bump, strength), normalScale: new THREE.Vector2(scale, scale) });
// textura pixel a pixel. cyl=true: costura invisível ao dar a volta (UV de lathe/cilindro)
function pixTex(key, w, h, fn, cyl = false, sc = 6) {
  return canvasTex(key, w, h, (g) => {
    const im = g.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = 1 - y / h;
      const n = cyl ? fbm(Math.cos(u * 6.2832) * sc * 0.3 + 9, Math.sin(u * 6.2832) * sc * 0.3 + 9, v * sc) : fbm(u * sc, v * sc, 3.3);
      const c = fn(u, v, n, x, y), i = (y * w + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
}
function speckle(base, dots, n = 1400, rmin = 1, rmax = 3, alpha = 0.5) {
  return (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.globalAlpha = alpha * r(); g.fillStyle = dots[Math.floor(r() * dots.length)]; g.beginPath(); g.arc(r() * w, r() * h, rmin + r() * (rmax - rmin), 0, 7); g.fill(); }
    g.globalAlpha = 1;
  };
}
// junta várias geometrias (posição/normal/uv) numa só: menos draw calls e compatível com o exportador USDZ
function merge(list) {
  const pos = [], nor = [], uv = [];
  for (const { geo, m } of list) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    uv.push(...(g.attributes.uv ? g.attributes.uv.array : new Float32Array((g.attributes.position.count) * 2)));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return out;
}
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const mesh = (geo, material, cast = true) => { const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = true; return m; };
// disco "orgânico": borda ondulada com semente (carne, alface, queijo derretido)
function blobDisc(R, H, seed, wob = 0.08, segs = 48, bevel = 0.35) {
  const r = rng(seed), ph = [r() * 6, r() * 6, r() * 6];
  const shape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const k = 1 + wob * (0.5 * Math.sin(a * 3 + ph[0]) + 0.3 * Math.sin(a * 5 + ph[1]) + 0.2 * Math.sin(a * 9 + ph[2]));
    const x = Math.cos(a) * R * k, y = Math.sin(a) * R * k;
    i ? shape.lineTo(x, y) : shape.moveTo(x, y);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: H * (1 - bevel), bevelEnabled: true, bevelThickness: H * bevel * 0.5, bevelSize: H * bevel * 0.5, bevelSegments: 3, curveSegments: segs });
  g.rotateX(-Math.PI / 2); g.translate(0, H * bevel * 0.5, 0);
  // uv planar de cima (para as texturas de carne/queijo)
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2.4 * R), 0.5 + p.getZ(i) / (2.4 * R));
  return g;
}
// fatia que "derrete": plano subdividido com as pontas caindo (queijo)
function drapeSlice(size, H, seed, drop = 0.018, round = false) {
  const g = new THREE.BoxGeometry(size, H, size, 18, 1, 18), p = g.attributes.position, r = rng(seed);
  const ph = r() * 6;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = round ? Math.hypot(x, z) : Math.max(Math.abs(x), Math.abs(z)) * 1.05;
    const over = Math.max(0, d - size * 0.36);
    p.setY(i, p.getY(i) - over * over * (drop / (size * size * 0.02)) * (0.8 + 0.4 * Math.sin(Math.atan2(z, x) * 3 + ph)));
  }
  g.computeVertexNormals(); g.translate(0, H / 2, 0); g.rotateY(r() * Math.PI);
  return g;
}

// ---------------------------------------------------------------- texturas
const T = {
  carne: () => canvasTex("carne", 256, 256, (g, w, h, r) => { speckle("#5a2f1c", ["#2b140a", "#7a4428", "#3d1d10", "#8c5634"], 2200, 1, 4, 0.8)(g, w, h, r); g.strokeStyle = "rgba(20,8,4,.75)"; g.lineWidth = 10; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-20, 30 + i * 50); g.lineTo(w + 20, i * 50 - 10); g.stroke(); } }),
  smash: () => canvasTex("smash", 256, 256, speckle("#4a2414", ["#24100a", "#7a3c1e", "#9a5a2a", "#1a0a04"], 3000, 1, 5, 0.9)),
  picanha: () => canvasTex("picanha", 256, 256, (g, w, h, r) => { speckle("#5e2a1a", ["#2a120a", "#8a3a2a", "#a0503a"], 2000, 1, 4, 0.8)(g, w, h, r); g.strokeStyle = "rgba(25,10,4,.8)"; g.lineWidth = 9; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-20, 20 + i * 52); g.lineTo(w + 20, i * 52 + 20); g.stroke(); } }),
  grao: () => canvasTex("grao", 256, 256, speckle("#c89a4a", ["#8a6020", "#e8c070", "#6a8a30", "#a07028"], 2500, 1, 4, 0.8)),
  lentilha: () => canvasTex("lentilha", 256, 256, speckle("#7a5a34", ["#4a3418", "#9a7a44", "#5a6a2a", "#3a2a14"], 2500, 1, 4, 0.8)),
  frango: () => canvasTex("frango", 256, 256, (g, w, h, r) => { speckle("#d89a4c", ["#b06a22", "#f0c070", "#8a4a14"], 1500, 1, 4, 0.6)(g, w, h, r); g.strokeStyle = "rgba(70,30,8,.7)"; g.lineWidth = 8; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-10, i * 46); g.lineTo(w + 10, i * 46 + 30); g.stroke(); } }),
  // casca do pão no UV do lathe: v=0 embaixo (borda), v=1 no topo da cúpula. Mais tostado no alto, claro na lateral.
  paoTop: (cor, k) => pixTex("paoTop" + k, 512, 512, (u, v, n) => {
    const C = cor.map(hex), t = clamp01((v - 0.12) / 0.88);
    let c = t < 0.35 ? mixc(C[0], C[1], t / 0.35) : mixc(C[1], C[2], (t - 0.35) / 0.65);
    c = mixc(c, C[2], clamp01((n - 0.55) * 1.6) * 0.5 * t);           // manchas de forno
    c = c.map((x) => x * (0.9 + n * 0.2));
    if (k === "pao" && n > 0.66 && t > 0.45) c = mixc(c, [246, 238, 222], clamp01((n - 0.66) * 6) * 0.55); // farinha (pouca)
    if (k === "pao_int") c = mixc(c, [70, 40, 20], clamp01((n - 0.6) * 5) * 0.6);
    if (v < 0.1) c = mixc(hex("#e6c48c"), c, v / 0.1);                 // fundo da tampa
    return c;
  }, true, 9),
  paoBump: (k) => pixTex("paoBump" + k, 256, 256, (u, v, n) => { const x = (k === "brioche" ? 0.6 : 1) * (n * 255); return [x, x, x]; }, true, 22),
  miolo: (k, tost) => pixTex("miolo" + k + (tost ? "t" : ""), 256, 256, (u, v, n) => {
    const base = hex(k === "pao_int" ? "#c49a68" : k === "pao_bd" ? "#f0bf74" : k === "brioche" ? "#f2c47e" : "#f4dcae");
    const d = Math.hypot(u - 0.5, v - 0.5) * 2; // centro → borda
    let c = base.map((x) => x * (0.86 + n * 0.28));
    if (tost) c = mixc(c, hex("#b06a2a"), clamp01(0.25 + (n - 0.4) * 1.2) * 0.75); // chapeado na chapa
    c = mixc(c, hex(k === "pao_int" ? "#7a4a22" : "#c58a48"), clamp01((d - 0.86) * 7));
    return c;
  }, false, 14),
  carneT: (base, crust) => pixTex("carneT" + base + crust, 512, 512, (u, v, n) => {
    const A = hex(base), B = hex(crust);
    let c = mixc(A, B, clamp01((n - 0.35) * 1.7));
    const m = fbm(u * 40, v * 40, 5); if (m > 0.66) c = mixc(c, [150, 92, 60], (m - 0.66) * 2.2); // gordura/caramelo
    return c.map((x) => x * (0.8 + n * 0.35));
  }, false, 12),
  carneBump: () => pixTex("carneBump", 256, 256, (u, v, n) => { const x = clamp01(n * 1.3 - 0.15) * 255; return [x, x, x]; }, false, 18),
  tomate: () => canvasTex("tomateF", 256, 256, (g, w, h, r) => {
    g.fillStyle = "#b5160e"; g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2; g.fillStyle = "#e0402a"; g.beginPath(); g.arc(cx, cy, w * 0.44, 0, 7); g.fill();
    g.fillStyle = "#c9281a"; g.beginPath(); g.arc(cx, cy, w * 0.4, 0, 7); g.fill();
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; g.save(); g.translate(cx + Math.cos(a) * w * 0.2, cy + Math.sin(a) * w * 0.2); g.rotate(a); g.fillStyle = "#f2774e"; g.beginPath(); g.ellipse(0, 0, w * 0.13, w * 0.085, 0, 0, 7); g.fill();
      for (let k = 0; k < 9; k++) { g.fillStyle = "#f7d28a"; g.beginPath(); g.ellipse((r() - 0.5) * w * 0.18, (r() - 0.5) * w * 0.1, 2.6, 1.6, r() * 3, 0, 7); g.fill(); } g.restore(); }
    g.fillStyle = "#e85a3a"; g.beginPath(); g.arc(cx, cy, w * 0.07, 0, 7); g.fill();
  }),
  alfaceT: () => pixTex("alfaceT", 512, 256, (u, v, n, x, y) => {
    let c = mixc(hex("#d8f08a"), hex("#4f9a22"), clamp01(v * 1.15));
    const vein = Math.abs(Math.sin(u * 6.2832 * 13 + n * 2)); if (vein > 0.96) c = mixc(c, [235, 248, 190], 0.7);
    return c.map((x) => x * (0.88 + n * 0.24));
  }, true, 10),
  clara: () => pixTex("claraT", 256, 256, (u, v, n) => {
    const d = Math.hypot(u - 0.5, v - 0.5) * 2;
    let c = [250, 248, 240].map((x) => x * (0.95 + n * 0.08));
    return mixc(c, hex("#c88a3a"), clamp01((d - 0.72 + (n - 0.5) * 0.25) * 5) * 0.85); // borda rendada e tostada
  }, false, 10),
  tortilla: () => canvasTex("tortilla", 256, 256, (g, w, h, r) => { speckle("#f0d8a0", ["#c89a50", "#e8c27a", "#a8742e"], 260, 2, 9, 0.55)(g, w, h, r); g.strokeStyle = "rgba(120,70,20,.35)"; g.lineWidth = 7; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * 50, -10); g.lineTo(i * 50 - 40, h + 10); g.stroke(); } }),
  recheio: () => canvasTex("recheio", 256, 256, (g, w, h, r) => { g.fillStyle = "#efe6cf"; g.fillRect(0, 0, w, h); const cs = ["#5a2f1c", "#c8301e", "#79b043", "#f4f0e4", "#e8c040", "#4a8a2a"]; for (let i = 0; i < 700; i++) { g.fillStyle = cs[Math.floor(r() * cs.length)]; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 9, 2 + r() * 6, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }),
  xadrez: () => canvasTex("xadrez", 256, 256, (g, w, h) => { g.fillStyle = "#fbf6ee"; g.fillRect(0, 0, w, h); g.fillStyle = "#e3262f"; const s = w / 8; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2 === 0) g.fillRect(x * s, y * s, s, s); g.fillStyle = "rgba(227,38,47,.35)"; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2 === 1 && y % 2 === 0) g.fillRect(x * s, y * s, s, s); }),
  madeira: () => canvasTex("madeira", 256, 256, (g, w, h, r) => { g.fillStyle = "#a8743e"; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${90 + r() * 40},${50 + r() * 20},20,${0.25 + r() * 0.3})`; g.lineWidth = 1 + r() * 3; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + r() * 8 - 4, w * 0.6, y + r() * 8 - 4, w, y); g.stroke(); } }),
  embrulho: () => canvasTex("embrulho", 512, 128, (g, w, h) => { g.fillStyle = "#2b78c8"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffff"; g.font = "italic 900 46px Georgia, serif"; g.textBaseline = "middle"; for (let i = 0; i < 4; i++) { g.save(); g.translate(20 + i * 130, h / 2); g.rotate(-0.12); g.fillText(i % 2 ? "guna" : "love", 0, 0); g.restore(); } }),
  gorgonzola: () => canvasTex("gorgonzola", 128, 128, speckle("#f6efdc", ["#4a6a8a", "#2e4a66", "#6a8aa0"], 220, 1, 4, 0.8)),
  brie: () => canvasTex("brie", 128, 128, speckle("#f8f0dc", ["#ffffff", "#e8dcc0"], 300, 1, 3, 0.6)),
  chocolate: () => canvasTex("choc", 128, 128, speckle("#3a1e10", ["#2a140a", "#4e2a16", "#5a3420"], 400, 1, 4, 0.6)),
};
export function label(text, bg, fg = "#fff", sub = "") {
  return canvasTex("lbl" + text + bg + sub, 512, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(0, h * 0.72, w, h * 0.06);
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    let fs = 64; g.font = `900 ${fs}px Inter, Arial, sans-serif`;
    while (g.measureText(text).width > w * 0.42 && fs > 22) { fs -= 4; g.font = `900 ${fs}px Inter, Arial, sans-serif`; }
    g.fillText(text, w * 0.25, h * 0.46); g.fillText(text, w * 0.75, h * 0.46);
    if (sub) { g.font = "700 26px Inter, Arial, sans-serif"; g.fillText(sub, w * 0.25, h * 0.66); g.fillText(sub, w * 0.75, h * 0.66); }
  });
}

// ---------------------------------------------------------------- pães (Ø 11,5 cm pão branco; Ø 10 cm batata-doce/brioche — ver medidas)
const PAES = {
  pao: { n: "Pão branco", R: 5.75 * CM, top: 3.6 * CM, bot: 2.0 * CM, cor: ["#f0d39c", "#dcac64", "#b97a38"], flour: true },
  pao_int: { n: "Pão integral", R: 5.6 * CM, top: 3.4 * CM, bot: 2.0 * CM, cor: ["#a8703a", "#8a5428", "#5e3416"] },
  pao_bd: { n: "Pão de batata-doce", R: 5.0 * CM, top: 3.2 * CM, bot: 1.8 * CM, cor: ["#f0a84a", "#d9822a", "#a85a16"] },
  brioche: { n: "Pão brioche", R: 5.0 * CM, top: 3.3 * CM, bot: 1.8 * CM, cor: ["#e89a48", "#c2681e", "#8a3e0e"] },
  tapioca: { n: "Tapioca", R: 6.5 * CM, top: 0.5 * CM, bot: 0.5 * CM, cor: ["#fbf7ee", "#f2ead8", "#e4d8bc"], flat: true },
};
// material da casca: sheen dá o "veludo" do pão; brioche/batata-doce com brilho de ovo (clearcoat)
function cascaMat(k) {
  const p = PAES[k] || PAES.pao, glaze = k === "brioche" || k === "pao_bd";
  return mat("casca-" + k, { map: T.paoTop(p.cor, k), ...nrm(T.paoBump(k), glaze ? 2 : 4), roughness: p.flour ? 0.88 : glaze ? 0.42 : 0.6,
    sheen: p.flour ? 0.3 : 0.2, sheenRoughness: 0.8, sheenColor: new THREE.Color(p.flour ? "#f6dcb0" : "#ffc880"), clearcoat: glaze ? 0.55 : 0, clearcoatRoughness: 0.35 });
}
// perfil da cúpula: borda arredondada, ombro cheio, topo achatado (como o pão de hambúrguer da foto)
function domePts(R, H, n = 18) {
  const pts = [new THREE.Vector2(R * 0.9, 0), new THREE.Vector2(R * 0.975, H * 0.025), new THREE.Vector2(R * 1.0, H * 0.09)];
  for (let i = 1; i <= n; i++) { const t = i / n, a = (t * Math.PI) / 2; pts.push(new THREE.Vector2(Math.max(0.00005, R * Math.pow(Math.cos(a), 0.62)), H * (0.09 + 0.91 * Math.pow(Math.sin(a), 0.82)))); }
  return pts;
}
// desloca a cúpula com ruído (pão não é esfera perfeita) e grava UV v pelo perfil
function bumpLathe(g, R, amp, seed) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.hypot(x, z); if (d < 1e-5) continue;
    const a = Math.atan2(z, x), k = 1 + amp * (fbm(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6, y * 30) - 0.5);
    p.setX(i, x * k); p.setZ(i, z * k); p.setY(i, y * (1 + amp * 0.6 * (fbm(x * 30 + seed, z * 30, 2) - 0.5)));
  }
  g.computeVertexNormals(); return g;
}
function bunTop(k) {
  const p = PAES[k] || PAES.pao;
  if (p.flat) return mesh(blobDisc(p.R, p.top, 11, 0.03), mat("tapioca", { map: canvasTex("tapioca", 128, 128, speckle("#fbf7ee", ["#efe2c6", "#fff"], 500, 1, 4, 0.5)), roughness: 0.9, sheen: 0.4, sheenRoughness: 0.8 }));
  const grp = new THREE.Group();
  const g = bumpLathe(new THREE.LatheGeometry(domePts(p.R, p.top), 48), p.R, 0.05, k.length);
  grp.add(mesh(g, cascaMat(k)));
  const base = mesh(new THREE.CircleGeometry(p.R * 0.91, 48), mat("miolo-" + k, { map: T.miolo(k), roughness: 0.95, sheen: 0.5, sheenRoughness: 0.9 }));
  base.rotation.x = Math.PI / 2; base.position.y = 0.0004; grp.add(base);
  if (k === "pao_bd" || k === "brioche") grp.add(gergelim(p, k === "pao_bd" ? 90 : 0));
  return grp;
}
// gergelim de verdade (geometria), deitado na superfície da cúpula
function gergelim(p, n) {
  if (!n) return new THREE.Group();
  const r = rng(77), parts = [], seed = new THREE.SphereGeometry(0.16 * CM, 5, 3); seed.scale(1, 0.35, 0.55);
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const t = 0.18 + r() * 0.78, a = (t * Math.PI) / 2, th = r() * Math.PI * 2;
    const rad = p.R * Math.pow(Math.cos(a), 0.62), y = p.top * (0.09 + 0.91 * Math.pow(Math.sin(a), 0.82));
    const nrm = new THREE.Vector3(Math.cos(a) * Math.cos(th), Math.sin(a) + 0.3, Math.cos(a) * Math.sin(th)).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(up, nrm).multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * 6));
    parts.push({ geo: seed, m: new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(th) * rad, y + 0.03 * CM, Math.sin(th) * rad), q, new THREE.Vector3(1, 1, 1)) });
  }
  return mesh(merge(parts), mat("gergelim", { color: "#fbeccb", roughness: 0.5 }), false);
}
function bunBot(k) {
  const p = PAES[k] || PAES.pao;
  if (p.flat) return mesh(blobDisc(p.R, p.bot, 12, 0.03), mat("tapioca", {}));
  const B = p.bot, R = p.R;
  const pts = [new THREE.Vector2(0.00005, 0), new THREE.Vector2(R * 0.84, 0), new THREE.Vector2(R * 0.95, B * 0.12), new THREE.Vector2(R * 0.995, B * 0.38), new THREE.Vector2(R, B * 0.7), new THREE.Vector2(R * 0.985, B * 0.92), new THREE.Vector2(R * 0.955, B)];
  const grp = new THREE.Group();
  grp.add(mesh(bumpLathe(new THREE.LatheGeometry(pts, 48), R, 0.035, k.length + 3), cascaMat(k)));
  const c = mesh(new THREE.CircleGeometry(R * 0.958, 48), mat("miolo-t-" + k, { map: T.miolo(k, true), ...nrm(T.paoBump(k), 5), roughness: 0.9, sheen: 0.4, sheenRoughness: 0.9 }));
  c.rotation.x = -Math.PI / 2; c.position.y = B + 0.0003; grp.add(c);
  return grp;
}
// hambúrguer com crosta: lathe com anéis no topo (dá para deslocar), borda irregular e bolhas de chapa
function patty(R, H, seed, o = {}) {
  const wob = o.wob ?? 0.06, bump = o.bump ?? 0.14;
  const prof = [new THREE.Vector2(0.00005, 0)];
  for (const k of [0.3, 0.55, 0.75, 0.9]) prof.push(new THREE.Vector2(R * k * 0.97, 0));
  prof.push(new THREE.Vector2(R * 0.985, H * 0.08), new THREE.Vector2(R * 1.0, H * 0.35), new THREE.Vector2(R * 1.0, H * 0.65), new THREE.Vector2(R * 0.985, H * 0.9), new THREE.Vector2(R * 0.95, H));
  for (const k of [0.85, 0.7, 0.55, 0.4, 0.25, 0.1]) prof.push(new THREE.Vector2(R * k, H * (1 + 0.025 * (1 - k))));
  prof.push(new THREE.Vector2(0.00005, H * 1.025));
  const g = new THREE.LatheGeometry(prof, 56), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    // borda irregular (só depende do ângulo: nada de listras) + leve rugosidade lateral
    const k = 1 + wob * 2 * (fbm(Math.cos(a) * 2.2 + seed, Math.sin(a) * 2.2 + seed, 0.5) - 0.5) + 0.012 * (fbm(Math.cos(a) * 14, Math.sin(a) * 14, y * 300) - 0.5);
    let ny = y;
    if (y > H * 0.6) ny += bump * H * 1.6 * (fbm(x / R * 4 + seed, z / R * 4, 1) - 0.5) * Math.min(1, (y / H - 0.6) * 2.5);
    if (y < H * 0.05) ny -= bump * H * 0.4 * fbm(x / R * 3, z / R * 3 + seed, 9);
    p.setXYZ(i, x * k, ny, z * k);
    // topo/fundo: projeção de cima; lateral: em volta (senão a textura estica e vira listra)
    const side = y > H * 0.04 && y < H * 0.97 && Math.hypot(x, z) > R * 0.93;
    if (side) uv.setXY(i, uv.getX(i), 0.5 + (y / R) * 0.5); else uv.setXY(i, 0.5 + (x * k) / (2.3 * R), 0.5 + (z * k) / (2.3 * R));
  }
  g.computeVertexNormals();
  return g;
}
const carneMat = (key, base, crust, o = {}) => mat(key, { map: T.carneT(base, crust), ...nrm(T.carneBump(), 7), roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.45, ...o });

// ---------------------------------------------------------------- camadas
// h = altura que a camada ocupa na pilha (cm); preço do adicional vem do data (Anota AI); "kind" decide som/partícula.
// molho: poça brilhante com gotas escorrendo pela borda
const sauce = (cor, rough = 0.18, R = 4.6) => (s) => {
  const r = rng(s), parts = [{ geo: blobDisc(R * CM, 0.32 * CM, s, 0.2, 36, 0.85), m: M4() }];
  const n = R >= 4.4 ? 3 + Math.floor(r() * 3) : 0;
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, len = (0.25 + r() * 0.45) * CM, rad = (0.22 + r() * 0.12) * CM;
    const g = new THREE.CapsuleGeometry(rad, len, 2, 6);
    parts.push({ geo: g, m: M4(Math.cos(a) * R * CM * 1.02, 0.15 * CM - len * 0.45, Math.sin(a) * R * CM * 1.02, 0, 0, 0, 1, 1, 0.8) });
  }
  return mesh(merge(parts), mat("molho" + cor, { color: cor, roughness: rough, clearcoat: 0.9, clearcoatRoughness: 0.12 }), false);
};
const queijoMat = (key, cor) => mat(key, { color: cor, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.3 });
export const ING = {
  carne: { n: "Burger de carne 130 g", h: 1.5, kind: "carne", make: (s) => mesh(patty(5.5 * CM, 1.5 * CM, s), carneMat("carne", "#6a3420", "#2a1209")) },
  carne_jr: { n: "Burger Jr (pequeno)", h: 1.2, kind: "carne", make: (s) => mesh(patty(4.9 * CM, 1.2 * CM, s), carneMat("carne", "#6a3420", "#2a1209")) },
  picanha: { n: "Burger de picanha", h: 1.7, kind: "carne", make: (s) => mesh(patty(5.6 * CM, 1.7 * CM, s, { bump: 0.18 }), carneMat("picanha", "#74301c", "#2c0f07")) },
  smash: { n: "Smash de carne 65 g", h: 0.65, kind: "carne", make: (s) => mesh(patty(5.4 * CM, 0.65 * CM, s, { wob: 0.16, bump: 0.3 }), carneMat("smash", "#5a2a14", "#1e0c05", nrm(T.carneBump(), 10))) },
  grao: { n: "Burger de grão-de-bico", h: 1.5, kind: "carne", make: (s) => mesh(patty(5.3 * CM, 1.5 * CM, s, { bump: 0.1 }), carneMat("grao", "#d4a456", "#8a5a20", { clearcoat: 0.1 })) },
  lentilha: { n: "Burger de lentilha", h: 1.5, kind: "carne", make: (s) => mesh(patty(5.3 * CM, 1.5 * CM, s, { bump: 0.1 }), carneMat("lentilha", "#8a6238", "#3a2410", { clearcoat: 0.1 })) },
  frango: { n: "Frango grelhado", h: 1.3, kind: "carne", make: (s) => mesh(patty(5.4 * CM, 1.3 * CM, s, { wob: 0.22, bump: 0.2 }), carneMat("frango", "#e0a24e", "#8a4a14", { clearcoat: 0.25 })) },
  cheddar: { n: "Queijo cheddar", h: 0.3, kind: "queijo", make: (s) => mesh(drapeSlice(8.4 * CM, 0.25 * CM, s, 0.016), queijoMat("cheddar", "#f7a21a")) },
  mussarela: { n: "Queijo mussarela", h: 0.3, kind: "queijo", make: (s) => mesh(drapeSlice(8.4 * CM, 0.25 * CM, s, 0.016), queijoMat("mussarela", "#fbeec4")) },
  brie: { n: "Queijo brie", h: 0.45, kind: "queijo", make: (s) => brieSlices(s) },
  gorgonzola: { n: "Queijo gorgonzola", h: 0.4, kind: "queijo", make: (s) => mesh(blobDisc(4.6 * CM, 0.4 * CM, s, 0.18, 40, 0.8), mat("gorgonzola", { map: T.gorgonzola(), roughness: 0.6 })) },
  sem_lactose: { n: "Queijo sem lactose", h: 0.3, kind: "queijo", make: (s) => mesh(drapeSlice(8.4 * CM, 0.25 * CM, s, 0.016), queijoMat("semlac", "#fce690")) },
  bacon: { n: "Bacon", h: 0.55, kind: "crocante", make: (s) => bacon(s) },
  ovo: { n: "Ovo", h: 0.8, kind: "molho", make: (s) => ovo(s) },
  alface: { n: "Alface", h: 0.7, kind: "folha", make: (s) => alface(s) },
  rucula: { n: "Rúcula", h: 0.5, kind: "folha", make: (s) => leaves(s, "#3f7d24", 14, 2.4) },
  broto: { n: "Broto", h: 0.5, kind: "folha", make: (s) => broto(s) },
  tomate: { n: "Tomate", h: 0.6, kind: "folha", make: (s) => tomate(s) },
  cebola_roxa: { n: "Cebola roxa", h: 0.35, kind: "folha", make: (s) => rings(s, "#9a3c8a", "#e8cfe8") },
  picles_cebola: { n: "Picles de cebola roxa", h: 0.3, kind: "folha", make: (s) => rings(s, "#c0408a", "#f2b8d8", 0.8) },
  picles: { n: "Picles de pepino", h: 0.3, kind: "folha", make: (s) => discs(s, "#8aa83a", 1.6, 5) },
  cebola_chap: { n: "Cebola chapeada", h: 0.45, kind: "crocante", make: (s) => strands(s, ["#a8601c", "#c88030", "#7a3e10"]) },
  abacate: { n: "Abacate", h: 0.7, kind: "folha", make: (s) => abacate(s) },
  abacaxi: { n: "Abacaxi grelhado", h: 0.9, kind: "folha", make: (s) => abacaxi(s) },
  shitake: { n: "Cogumelo shitake", h: 0.6, kind: "crocante", make: (s) => shitake(s) },
  farofa: { n: "Farofa de tortilha", h: 0.3, kind: "crocante", make: (s) => diced(s, ["#f0c050", "#d89a30", "#f8d880"], 60, 0.4) },
  aioli: { n: "Aioli Guna", h: 0.15, kind: "molho", make: sauce("#f3e3a0", 0.2) },
  ketchup: { n: "Ketchup", h: 0.12, kind: "molho", make: sauce("#b3140e", 0.2, 4.4) },
  geleia: { n: "Geleia de pimenta", h: 0.15, kind: "molho", make: sauce("#c8261a", 0.12, 4.0) },
  geleia_tom: { n: "Geleia de tomate", h: 0.15, kind: "molho", make: sauce("#d0381c", 0.15, 4.0) },
  salsa: { n: "Salsa picante", h: 0.2, kind: "molho", make: (s) => diced(s, ["#c8201a", "#3e8a2a", "#e8401e"], 40, 0.45) },
  maio_vegana: { n: "Maionese vegana", h: 0.15, kind: "molho", make: sauce("#f6f0d8", 0.25) },
  maio_bacon: { n: "Maionese de bacon", h: 0.15, kind: "molho", make: sauce("#efcf9a", 0.25) },
  pesto: { n: "Pesto de rúcula", h: 0.15, kind: "molho", make: sauce("#4a7a28", 0.4) },
  chimi: { n: "Molho chimichurri", h: 0.15, kind: "molho", make: (s) => diced(s, ["#3a6a1e", "#8a2a12", "#5a8a2a"], 50, 0.35) },
  siracha: { n: "Molho sriracha", h: 0.12, kind: "molho", make: sauce("#d8301a", 0.2, 3.6) },
  bbq: { n: "Barbecue", h: 0.15, kind: "molho", make: sauce("#5a1a0a", 0.2, 4.2) },
};
// pães também entram como "ingrediente" (para cartões e escolha)
for (const k in PAES) ING[k] = { n: PAES[k].n, h: PAES[k].bot / CM, kind: "pao", pao: true, make: () => { const g = new THREE.Group(); const b = bunBot(k); g.add(b); const t = bunTop(k); t.position.y = PAES[k].bot / 1 + 1.2 * CM; g.add(t); return g; } };

function brieSlices(s) {
  const r = rng(s), parts = [];
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + r(); const g = new THREE.CylinderGeometry(2.3 * CM, 2.3 * CM, 0.45 * CM, 3, 1, false, 0, 1.05); parts.push({ geo: g, m: M4(Math.cos(a) * 1.6 * CM, 0.22 * CM, Math.sin(a) * 1.6 * CM, 0, a, 0) }); }
  return mesh(merge(parts), mat("brie", { map: T.brie(), roughness: 0.55 }));
}
function bacon(s) {
  const r = rng(s), grp = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const g = new THREE.BoxGeometry(10 * CM, 0.22 * CM, 2.3 * CM, 30, 1, 2), p = g.attributes.position, ph = r() * 6;
    for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) + Math.sin(p.getX(k) * 120 + ph) * 0.18 * CM + 0.2 * CM);
    g.computeVertexNormals();
    const m = mesh(g, mat("bacon", { map: pixTex("baconT", 512, 128, (u, v, n) => {
      // faixas de carne e gordura ao longo da tira, tostadas nas pontas da ondulação
      const band = Math.sin(v * 9.5 + n * 3), fat = clamp01((band - 0.35) * 2.5);
      let c = mixc(hex("#8a2414"), hex("#e8b98c"), fat * 0.85);
      c = mixc(c, hex("#3a1206"), clamp01((n - 0.5) * 2.2) * 0.75);
      return c.map((x) => x * (0.85 + n * 0.3));
    }, false, 10), ...nrm(T.carneBump(), 5), roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.3 }));
    m.position.set(0, i * 0.08 * CM, (i - 1) * 2.0 * CM); m.rotation.y = (r() - 0.5) * 0.5; grp.add(m);
  }
  return grp;
}
function ovo(s) {
  const grp = new THREE.Group();
  grp.add(mesh(blobDisc(5.4 * CM, 0.35 * CM, s, 0.22, 64, 0.8), mat("clara", { map: T.clara(), roughness: 0.28, clearcoat: 0.4, clearcoatRoughness: 0.3 })));
  const y = mesh(new THREE.SphereGeometry(1.7 * CM, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat("gema", { color: "#f8a010", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }));
  y.scale.y = 0.6; y.position.set(0.6 * CM, 0.3 * CM, -0.4 * CM); grp.add(y);
  return grp;
}
// alface americana: duas saias franzidas com nervuras, verde-claro no miolo
function alface(s) {
  const grp = new THREE.Group(), m = mat("alface", { map: T.alfaceT(), roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.4, side: THREE.DoubleSide });
  grp.add(mesh(ruffle(6.1 * CM, 0.5 * CM, s), m));
  const b = mesh(ruffle(5.5 * CM, 0.4 * CM, s + 5), m); b.position.y = 0.15 * CM; b.rotation.y = 0.7; grp.add(b);
  return grp;
}
// rodelas de tomate: casca vermelha na lateral, polpa com sementes no corte
function tomate(s) {
  const r = rng(s), grp = new THREE.Group();
  const side = mat("tomateCasca", { color: "#c41a10", roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  const face = mat("tomateFace", { map: T.tomate(), roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.15 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + r() * 0.5;
    // sem multimaterial (o USDZ do iPhone ignora): casca aberta + duas faces
    const m = new THREE.Group();
    m.add(mesh(new THREE.CylinderGeometry(3.1 * CM, 3.1 * CM, 0.5 * CM, 32, 1, true), side));
    for (const sy of [1, -1]) { const f = mesh(new THREE.CircleGeometry(3.1 * CM, 32), face); f.rotation.x = -sy * Math.PI / 2; f.position.y = sy * 0.25 * CM; m.add(f); }
    m.position.set(Math.cos(a) * 2.3 * CM, 0.25 * CM + i * 0.06 * CM, Math.sin(a) * 2.3 * CM); m.rotation.set((r() - 0.5) * 0.12, r() * 6, (r() - 0.5) * 0.12); grp.add(m);
  }
  return grp;
}
// folha franzida: disco fino em anéis (dá para ondular a borda com frequência alta, como alface de verdade)
function ruffle(R, H, s) {
  const r = rng(s), ph = r() * 6, prof = [new THREE.Vector2(0.00005, 0)];
  for (let i = 1; i <= 8; i++) prof.push(new THREE.Vector2((R * i) / 8, H * 0.15 * Math.sin((i / 8) * Math.PI)));
  prof.push(new THREE.Vector2(R * 1.0, H), new THREE.Vector2(R * 0.9, H * 0.9));
  for (let i = 7; i >= 1; i--) prof.push(new THREE.Vector2((R * 0.9 * i) / 8, H * 0.6 + H * 0.15 * Math.sin((i / 8) * Math.PI)));
  prof.push(new THREE.Vector2(0.00005, H * 0.6));
  const g = new THREE.LatheGeometry(prof, 72), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), d = Math.hypot(x, z), e = Math.pow(d / R, 2.2);
    const w = Math.sin(a * 17 + ph) * 0.45 + Math.sin(a * 9 + ph * 2) * 0.35 + (fbm(Math.cos(a) * 3 + s, Math.sin(a) * 3, 1) - 0.5) * 1.2;
    p.setY(i, p.getY(i) + w * 0.75 * CM * e - 0.25 * CM * e);
    const k = 1 + w * 0.07 * e; p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.computeVertexNormals(); g.translate(0, H / 2, 0); return g;
}
function leaves(s, cor, n, len) {
  const r = rng(s), parts = [];
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = r() * 3.8 * CM; const g = new THREE.SphereGeometry(len * CM * 0.5, 8, 4); parts.push({ geo: g, m: M4(Math.cos(a) * d, 0.25 * CM + r() * 0.2 * CM, Math.sin(a) * d, r() * 0.4, a, 0, 1, 0.12, 0.38) }); }
  return mesh(merge(parts), mat("folha" + cor, { color: cor, roughness: 0.6 }));
}
function broto(s) {
  const r = rng(s), parts = [];
  for (let i = 0; i < 60; i++) { const a = r() * Math.PI * 2, d = r() * 4.2 * CM; const g = new THREE.CylinderGeometry(0.04 * CM, 0.04 * CM, 2.2 * CM, 4); parts.push({ geo: g, m: M4(Math.cos(a) * d, 0.2 * CM, Math.sin(a) * d, Math.PI / 2 + (r() - 0.5) * 0.4, r() * 6, 0) }); }
  return mesh(merge(parts), mat("broto", { color: "#e6efc8", roughness: 0.6 }));
}
function diced(s, cores, n, size) {
  const r = rng(s), grp = new THREE.Group(), by = {};
  for (let i = 0; i < n; i++) { const c = cores[i % cores.length]; const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 4.6 * CM, k = size * CM * (0.7 + r() * 0.6); (by[c] = by[c] || []).push({ geo: new THREE.BoxGeometry(k, k * 0.8, k), m: M4(Math.cos(a) * d, k * 0.4 + r() * 0.1 * CM, Math.sin(a) * d, r() * 3, r() * 3, r() * 3) }); }
  for (const c in by) grp.add(mesh(merge(by[c]), mat("dice" + c, { color: c, roughness: 0.4 })));
  return grp;
}
function rings(s, cor, inner, k = 1) {
  const r = rng(s), parts = [];
  for (let i = 0; i < 7; i++) { const a = r() * Math.PI * 2, d = r() * 2.8 * CM, R = (1.3 + r() * 1.4) * CM * k; parts.push({ geo: new THREE.TorusGeometry(R, 0.2 * CM, 6, 28), m: M4(Math.cos(a) * d, 0.2 * CM, Math.sin(a) * d, Math.PI / 2 + (r() - 0.5) * 0.2, 0, 0) }); }
  return mesh(merge(parts), mat("anel" + cor, { color: cor, roughness: 0.4 }));
}
function discs(s, cor, R, n) {
  const r = rng(s), parts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r() * 0.4, d = 2.6 * CM; parts.push({ geo: new THREE.CylinderGeometry(R * CM, R * CM, 0.25 * CM, 20), m: M4(Math.cos(a) * d, 0.12 * CM, Math.sin(a) * d, (r() - 0.5) * 0.2, 0, 0) }); }
  return mesh(merge(parts), mat("disco" + cor, { color: cor, roughness: 0.35, map: canvasTex("picles", 64, 64, speckle("#8aa83a", ["#d8e8a0", "#5a7a20"], 80, 1, 3, 0.7)) }));
}
function strands(s, cores) {
  const r = rng(s), by = {};
  for (let i = 0; i < 40; i++) { const c = cores[i % cores.length]; const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 4 * CM; (by[c] = by[c] || []).push({ geo: new THREE.CylinderGeometry(0.13 * CM, 0.13 * CM, 2.6 * CM, 5), m: M4(Math.cos(a) * d, 0.2 * CM, Math.sin(a) * d, Math.PI / 2, r() * 6, 0) }); }
  const grp = new THREE.Group(); for (const c in by) grp.add(mesh(merge(by[c]), mat("str" + c, { color: c, roughness: 0.45 }))); return grp;
}
function abacate(s) {
  const r = rng(s), parts = [];
  for (let i = 0; i < 5; i++) { const sh = new THREE.Shape(); sh.absellipse(0, 0, 3.2 * CM, 1.3 * CM, 0, Math.PI, false); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.5 * CM, bevelEnabled: false, curveSegments: 16 }); parts.push({ geo: g, m: M4((i - 2) * 1.5 * CM, 0.05 * CM, (r() - 0.5) * 1.5 * CM, -Math.PI / 2, (r() - 0.5) * 0.3 + Math.PI / 2, 0) }); }
  return mesh(merge(parts), mat("abacate", { color: "#b7d65a", roughness: 0.45, map: canvasTex("abac", 64, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#e8ef9a"); gr.addColorStop(0.75, "#a8cc48"); gr.addColorStop(1, "#3a6a1e"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
}
function abacaxi(s) {
  const g = new THREE.TorusGeometry(3.4 * CM, 1.5 * CM, 10, 40); g.scale(1, 1, 0.3); g.rotateX(Math.PI / 2); g.translate(0, 0.45 * CM, 0);
  return mesh(g, mat("abacaxi", { roughness: 0.4, map: canvasTex("abacaxiT", 128, 128, (c, w, h, r) => { c.fillStyle = "#f6c83a"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(120,60,10,.7)"; c.lineWidth = 6; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, 16 + i * 32); c.lineTo(w, i * 32); c.stroke(); } }) }));
}
function shitake(s) {
  const r = rng(s), parts = [];
  for (let i = 0; i < 9; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 3.6 * CM; const g = new THREE.SphereGeometry(1.4 * CM, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); parts.push({ geo: g, m: M4(Math.cos(a) * d, 0.1 * CM, Math.sin(a) * d, (r() - 0.5) * 0.6, r() * 6, (r() - 0.5) * 0.6, 1, 0.3, 0.75) }); }
  return mesh(merge(parts), mat("shitake", { color: "#6a4024", roughness: 0.5, map: canvasTex("shitT", 64, 64, speckle("#6a4024", ["#3a200e", "#8a5a34"], 100, 1, 3, 0.6)) }));
}

// ordem natural de montagem (de baixo para cima)
const RANK = { aioli: 10, maio_vegana: 10, maio_bacon: 10, pesto: 10, alface: 20, rucula: 22, tomate: 25, cebola_roxa: 30, picles_cebola: 31, picles: 32, broto: 33, PROT: 50, bacon: 60, cebola_chap: 62, shitake: 64, ovo: 66, abacaxi: 68, abacate: 70, farofa: 72, ketchup: 80, geleia: 81, geleia_tom: 81, salsa: 82, chimi: 83, bbq: 84, siracha: 85 };
const isProt = (id) => /^(carne|carne_jr|picanha|smash|grao|lentilha|frango)$/.test(id);
const isCheese = (id) => ING[id]?.kind === "queijo";
export function ordem(list) {
  const prot = list.filter(isProt), chs = list.filter(isCheese), rest = list.filter((x) => !isProt(x) && !isCheese(x) && !ING[x]?.pao);
  const lower = rest.filter((x) => (RANK[x] ?? 75) < 50).sort((a, b) => RANK[a] - RANK[b]);
  const upper = rest.filter((x) => (RANK[x] ?? 75) >= 50).sort((a, b) => (RANK[a] ?? 75) - (RANK[b] ?? 75));
  const mid = [];
  prot.forEach((p, i) => { mid.push(p); if (chs[i]) mid.push(chs[i]); });
  if (!prot.length) mid.push(...chs); else mid.push(...chs.slice(prot.length));
  return [...lower, ...mid, ...upper];
}

// ---------------------------------------------------------------- pilha viva (montador + AR)
// Cada camada entra no lugar certo: o que está acima sobe, ela cai do alto, amassa e assenta.
export class Stack extends THREE.Group {
  constructor(pao = "pao", layers = [], opt = {}) {
    super();
    this.pao = pao; this.items = []; this.seed = 1; this.tweens = []; this.onLand = opt.onLand || (() => {});
    this.bot = bunBot(pao); this.add(this.bot);
    this.top = bunTop(pao); this.add(this.top);
    for (const id of ordem(layers)) this._push(id, false);
    this.layout(true);
  }
  _make(id) { const o = new THREE.Group(); o.add(ING[id].make(this.seed++ * 31 + id.length)); o.userData.id = id; return o; }
  _push(id, anim) { const o = this._make(id); this.items.push(o); this.add(o); return o; }
  ids() { return this.items.map((o) => o.userData.id); }
  height() { return this._yOf(this.items.length) + PAES[this.pao].top; }
  _yOf(i) { let y = PAES[this.pao].bot; for (let k = 0; k < i; k++) y += ING[this.items[k].userData.id].h * CM; return y; }
  layout(instant) {
    this.items.forEach((o, i) => this._to(o, this._yOf(i), instant));
    this._to(this.top, this._yOf(this.items.length), instant);
  }
  _to(o, y, instant, dur = 0.38, ease = easeOutBack) { if (instant) { o.position.y = y; return; } this.tween(o.position, "y", y, dur, ease); }
  setPao(k) {
    if (!PAES[k] || k === this.pao) return;
    this.pao = k;
    this.remove(this.bot, this.top);
    this.bot = bunBot(k); this.top = bunTop(k); this.add(this.bot, this.top);
    this.layout(true); squash(this, this.bot, 0.5);
  }
  insert(id) {
    const list = ordem([...this.ids(), id]);
    // índice da nova camada: primeira posição onde a nova ordem difere da antiga
    const old = this.ids(); let idx = list.length - 1;
    for (let i = 0; i < list.length; i++) if (list[i] !== old[i]) { idx = i; break; }
    const o = this._make(id);
    this.items.splice(idx, 0, o); this.add(o);
    // o que está acima sobe e "abre a vaga"
    this.items.forEach((it, i) => { if (it !== o) this._to(it, this._yOf(i) + (i > idx ? 0.035 : 0), false, 0.22, easeOut); });
    this._to(this.top, this._yOf(this.items.length) + 0.045, false, 0.22, easeOut);
    const land = this._yOf(idx);
    o.position.set(0, land + 0.22, 0); o.rotation.y = Math.random() * 2;
    this.tween(o.position, "y", land, 0.42, easeInQuad, 0.1, () => {
      squash(this, o, 1); this.onLand(id, o);
      this.items.forEach((it, i) => { if (i > idx) this._to(it, this._yOf(i), false, 0.32, easeOutBack); });
      this._to(this.top, this._yOf(this.items.length), false, 0.36, easeOutBack);
    });
    return idx;
  }
  removeId(id) {
    const i = this.ids().lastIndexOf(id); if (i < 0) return false;
    const o = this.items.splice(i, 1)[0];
    this.tween(o.position, "x", (Math.random() > 0.5 ? 1 : -1) * 0.16, 0.35, easeInQuad);
    this.tween(o.scale, "x", 0.01, 0.35, easeInQuad); this.tween(o.scale, "y", 0.01, 0.35, easeInQuad); this.tween(o.scale, "z", 0.01, 0.35, easeInQuad, 0, () => this.remove(o));
    this.layout(false);
    return true;
  }
  setAll(ids, pao) { for (const o of this.items) this.remove(o); this.items = []; if (pao) this.setPao(pao); for (const id of ordem(ids)) this._push(id); this.layout(true); }
  explode(k) { this.items.forEach((o, i) => (o.position.y = this._yOf(i) + k * (i + 1) * 0.022)); this.top.position.y = this._yOf(this.items.length) + k * (this.items.length + 1) * 0.022; }
  tween(obj, prop, to, dur, ease = easeOut, delay = 0, done) { this.tweens = this.tweens.filter((t) => !(t.obj === obj && t.prop === prop)); this.tweens.push({ obj, prop, from: obj[prop], to, dur, ease, t: -delay, done }); }
  tick(dt) {
    if (!this.tweens.length) return false;
    for (const t of this.tweens) { t.t += dt; if (t.t < 0) continue; const k = Math.min(1, t.t / t.dur); t.obj[t.prop] = t.from + (t.to - t.from) * t.ease(k); if (k >= 1) t.end = true; }
    const ended = this.tweens.filter((t) => t.end); this.tweens = this.tweens.filter((t) => !t.end); ended.forEach((t) => t.done && t.done());
    return true;
  }
}
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const easeInQuad = (k) => k * k;
const easeOutBack = (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const elastic = (k) => (k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1);
function squash(stack, o, amt) {
  o.scale.set(1 + 0.12 * amt, 1 - 0.35 * amt, 1 + 0.12 * amt);
  stack.tween(o.scale, "x", 1, 0.7, elastic); stack.tween(o.scale, "y", 1, 0.7, elastic); stack.tween(o.scale, "z", 1, 0.7, elastic);
}

// ---------------------------------------------------------------- cenário: cestinha com papel xadrez, embrulho "love guna"
export function cesta(w = 22 * CM, d = 15 * CM, h = 4 * CM) {
  const g = new THREE.Group(), wood = mat("madeira", { map: T.madeira(), roughness: 0.8 });
  const t = 0.8 * CM;
  const add = (x, y, z, sx, sy, sz) => { const m = mesh(new THREE.BoxGeometry(sx, sy, sz), wood); m.position.set(x, y, z); g.add(m); };
  add(0, t / 2, 0, w, t, d); add(0, h / 2, d / 2 - t / 2, w, h, t); add(0, h / 2, -d / 2 + t / 2, w, h, t); add(w / 2 - t / 2, h / 2, 0, t, h, d); add(-w / 2 + t / 2, h / 2, 0, t, h, d);
  const papel = new THREE.PlaneGeometry(w * 1.25, d * 1.4, 24, 16), p = papel.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const ex = Math.max(0, Math.abs(x) - w * 0.42), ey = Math.max(0, Math.abs(y) - d * 0.4); p.setZ(i, Math.min(5 * CM, (ex + ey) * 0.9) + Math.sin(x * 90 + y * 70) * 0.15 * CM); }
  papel.computeVertexNormals(); papel.rotateX(-Math.PI / 2);
  const pm = mesh(papel, mat("xadrez", { map: T.xadrez(), roughness: 0.9, side: THREE.DoubleSide })); pm.position.y = t + 0.1 * CM; g.add(pm);
  g.userData.floor = t + 0.3 * CM;
  return g;
}
function embrulho(R, H) {
  const g = new THREE.CylinderGeometry(R * 1.04, R * 1.0, H, 48, 6, true, Math.PI * 0.15, Math.PI * 1.7), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) + (p.getY(i) > 0 ? Math.sin(a * 6) * 0.5 * CM : 0)); }
  g.computeVertexNormals(); g.translate(0, H / 2, 0);
  return mesh(g, mat("embrulho", { map: T.embrulho(), roughness: 0.85, side: THREE.DoubleSide }));
}
// pote de molho (aioli, guacamole, sour cream)
export function pote(R = 2.8 * CM, H = 3.6 * CM, cor = "#f3e3a0", nome = "pote") {
  const g = new THREE.Group();
  const pts = [new THREE.Vector2(0.0001, 0), new THREE.Vector2(R * 0.8, 0), new THREE.Vector2(R, H), new THREE.Vector2(R * 0.96, H)];
  g.add(mesh(new THREE.LatheGeometry(pts, 32), mat("potePlast", { color: "#f6f6f2", roughness: 0.3, transparent: true, opacity: 0.55, side: THREE.DoubleSide })));
  const f = mesh(new THREE.CylinderGeometry(R * 0.95, R * 0.8, H * 0.86, 28), mat(nome, { color: cor, roughness: 0.3 })); f.position.y = H * 0.43; g.add(f);
  const dome = mesh(new THREE.SphereGeometry(R * 0.93, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(nome, {})); dome.scale.y = 0.25; dome.position.y = H * 0.86; g.add(dome);
  return g;
}
// lathe genérico de garrafa (perfil em cm: [raio, altura])
function garrafa(perfil, vidro, liquido, nivel, rotulo, tampa = "#c8c8c8") {
  const g = new THREE.Group();
  const pts = perfil.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r * CM), y * CM));
  g.add(mesh(new THREE.LatheGeometry(pts, 36), mat("vidro" + vidro, { color: vidro, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.55 })));
  if (liquido) { const lp = perfil.filter(([, y]) => y <= nivel).map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r * 0.93 * CM), y * CM)); lp.push(new THREE.Vector2(0.0001, nivel * CM)); g.add(mesh(new THREE.LatheGeometry(lp, 30), mat("liq" + liquido, { color: liquido, roughness: 0.15, transparent: true, opacity: 0.88 }))); }
  if (rotulo) { const [y0, y1, R] = rotulo.at; const l = mesh(new THREE.CylinderGeometry(R * CM * 1.01, R * CM * 1.01, (y1 - y0) * CM, 36, 1, true), mat("rot" + rotulo.key, { map: rotulo.tex, roughness: 0.5 })); l.position.y = ((y0 + y1) / 2) * CM; g.add(l); }
  const top = perfil[perfil.length - 1]; const c = mesh(new THREE.CylinderGeometry(top[0] * CM * 1.15, top[0] * CM * 1.15, 1 * CM, 20), mat("tampa" + tampa, { color: tampa, metalness: 0.5, roughness: 0.3 })); c.position.y = top[1] * CM; g.add(c);
  return g;
}
function lata(nome, cor) {
  const g = new THREE.Group(), R = 3.3 * CM, H = 12.2 * CM;
  const corpo = mesh(new THREE.CylinderGeometry(R, R, H - 1.4 * CM, 40, 1, true), mat("lata" + nome, { map: label(nome.replace(/ lata$/i, "").toUpperCase(), cor, "#fff", "350 ml"), metalness: 0.35, roughness: 0.35 }));
  corpo.position.y = H / 2; g.add(corpo);
  const al = mat("aluminio", { color: "#d8dadc", metalness: 0.9, roughness: 0.25 });
  const b = mesh(new THREE.CylinderGeometry(R, R * 0.82, 0.7 * CM, 40), al); b.position.y = 0.35 * CM; g.add(b);
  const t = mesh(new THREE.CylinderGeometry(R * 0.86, R, 0.7 * CM, 40), al); t.position.y = H - 0.35 * CM; g.add(t);
  const cap = mesh(new THREE.CylinderGeometry(R * 0.86, R * 0.86, 0.1 * CM, 40), al); cap.position.y = H; g.add(cap);
  return g;
}
function cor(nome) {
  const n = nome.toLowerCase();
  if (/zero/.test(n) && /coca/.test(n)) return "#1a1a1a"; if (/coca/.test(n)) return "#d8141e"; if (/sprite/.test(n)) return "#1a9a4a";
  if (/guaran/.test(n)) return /zero/.test(n) ? "#0a5a2a" : "#1e8a3a"; if (/citrus/.test(n)) return "#e8c41a"; if (/t[oô]nica/.test(n)) return "#c8c8c8";
  return "#00ACE8";
}
function fritas(n, area, seed) {
  const r = rng(seed), parts = [];
  // batata rústica: meia-lua com casca (foto oficial da Batata Madê)
  for (let i = 0; i < n; i++) { const R = (1.7 + r() * 0.7) * CM; const g = new THREE.CylinderGeometry(R, R, 0.9 * CM, 14, 1, false, 0, Math.PI); parts.push({ geo: g, m: M4((r() - 0.5) * area[0], 0.8 * CM + r() * area[2], (r() - 0.5) * area[1], (r() - 0.5) * 1.6, r() * 6, (r() - 0.5) * 1.6) }); }
  return mesh(merge(parts), mat("batata", { color: "#e8a640", roughness: 0.55, map: canvasTex("batT", 64, 64, speckle("#e8a640", ["#b06a1a", "#f8d080", "#7a4410"], 160, 1, 3, 0.6)) }));
}
function prato(R = 13.5 * CM) {
  const pts = [new THREE.Vector2(0.0001, 0), new THREE.Vector2(R * 0.7, 0), new THREE.Vector2(R * 0.74, 0.6 * CM), new THREE.Vector2(R, 1.6 * CM), new THREE.Vector2(R * 0.98, 1.8 * CM), new THREE.Vector2(R * 0.72, 0.9 * CM), new THREE.Vector2(0.0001, 0.9 * CM)];
  return mesh(new THREE.LatheGeometry(pts, 48), mat("louca", { color: "#f4f1ea", roughness: 0.25 }));
}
function tigela(R, H, corT = "#f4f1ea") {
  const pts = [new THREE.Vector2(0.0001, 0), new THREE.Vector2(R * 0.45, 0), new THREE.Vector2(R * 0.82, H * 0.45), new THREE.Vector2(R, H), new THREE.Vector2(R * 0.95, H), new THREE.Vector2(R * 0.78, H * 0.48), new THREE.Vector2(R * 0.42, 0.6 * CM), new THREE.Vector2(0.0001, 0.6 * CM)];
  return mesh(new THREE.LatheGeometry(pts, 48), mat("tigela" + corT, { color: corT, roughness: 0.35 }));
}
function chipsHeap(n, R, y0, seed) {
  const r = rng(seed), parts = [];
  const tri = new THREE.Shape(); tri.moveTo(0, 2.6 * CM); tri.lineTo(-2.2 * CM, -1.4 * CM); tri.lineTo(2.2 * CM, -1.4 * CM); tri.lineTo(0, 2.6 * CM);
  for (let i = 0; i < n; i++) { const g = new THREE.ExtrudeGeometry(tri, { depth: 0.18 * CM, bevelEnabled: false }); const a = r() * 6.28, d = Math.sqrt(r()) * R; parts.push({ geo: g, m: M4(Math.cos(a) * d, y0 + r() * 2.6 * CM * (1 - d / R), Math.sin(a) * d, -Math.PI / 2 + (r() - 0.5) * 1.1, r() * 6.28, (r() - 0.5) * 0.9) }); }
  return mesh(merge(parts), mat("chips", { color: "#f0c040", roughness: 0.5, map: canvasTex("chipsT", 64, 64, speckle("#f0c040", ["#c88a1a", "#f8e080"], 120, 1, 3, 0.6)) }));
}
function blob(R, H, cor, seed, nome) { return mesh(blobDisc(R, H, seed, 0.25, 40, 0.9), mat(nome || "blob" + cor, { color: cor, roughness: 0.4 })); }

// ---------------------------------------------------------------- monta qualquer item do cardápio
// opts: { cheese, wrap (embrulho), tray (cestinha), extras: [] }
export function buildItem(item, opts = {}) {
  const root = new THREE.Group(); root.name = item.n;
  const k = item.kind, n = item.n.toLowerCase(), s = item.id.length * 13;
  const put = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; root.add(o); return o; };
  const cheese = opts.cheese || "cheddar";
  const burgerLayers = (L) => (L || []).map((id) => (id === "QUEIJO" ? cheese : id)).filter((id) => ING[id] && !ING[id].pao);
  const paoOf = (L) => (L || []).find((id) => PAES[id]) || "pao";
  if (k === "burger") {
    const L = burgerLayers(item.L).concat(opts.extras || []);
    const st = new Stack(opts.pao || paoOf(item.L), L); root.userData.stack = st;
    if (opts.tray) { const c = put(cesta(18 * CM, 14 * CM)); st.position.y = c.userData.floor; }
    root.add(st);
    if (opts.wrap) { const w = embrulho(PAES[st.pao].R, st.height() * 0.55); w.position.y = st.position.y; root.add(w); }
    return root;
  }
  if (k === "combo_smash" || k === "combo_kids") {
    const c = put(cesta(26 * CM, 17 * CM));
    const L = k === "combo_kids" ? ["carne_jr", cheese] : burgerLayers(item.L);
    const st = new Stack(k === "combo_kids" ? "pao" : "pao_bd", L); st.position.set(-5 * CM, c.userData.floor, 0); root.add(st); root.userData.stack = st;
    put(fritas(k === "combo_kids" ? 16 : 22, [8 * CM, 10 * CM, 1.6 * CM], s), 6.5 * CM, c.userData.floor);
    put(pote(2.6 * CM, 3.2 * CM, "#f3e3a0", "aioliPote"), 7 * CM, c.userData.floor, 5 * CM);
    if (k === "combo_kids") { put(copoKids(), 17 * CM, 0, -2 * CM); }
    else if (/coca/i.test(item.n)) put(lata("Coca-Cola", "#d8141e"), 17 * CM, 0, 0);
    else put(garrafa([[3, 0], [3.1, 1], [3.1, 15], [2.4, 17.5], [1.4, 19.5], [1.4, 20.5]], "#e8f0f0", "#e8d870", 15, { key: "maat", tex: label("MAAT", "#2a6a3a", "#fff", "mate + limão"), at: [4, 12, 3.1] }), 17 * CM, 0, 0);
    return root;
  }
  if (k === "burrito") {
    const p = prato(13 * CM); put(p);
    const tort = mat("tortilla", { map: T.tortilla(), roughness: 0.75 }), rech = mat("recheio", { map: T.recheio(), roughness: 0.6 });
    [-1, 1].forEach((sd, i) => {
      const half = new THREE.Group();
      const body = mesh(new THREE.CylinderGeometry(3.3 * CM, 3.3 * CM, 10 * CM, 32, 1, true), tort); body.rotation.z = Math.PI / 2; body.position.x = sd * 5 * CM; half.add(body);
      const cap = mesh(new THREE.SphereGeometry(3.3 * CM, 24, 12, 0, Math.PI), tort); cap.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2; cap.position.x = sd * 10 * CM; half.add(cap);
      const cut = mesh(new THREE.CircleGeometry(3.25 * CM, 32), rech); cut.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2; half.add(cut);
      half.position.set(sd * 1.2 * CM, 4.2 * CM, i ? 2 * CM : -2 * CM); half.rotation.y = sd * 0.25; half.rotation.z = sd * 0.2; root.add(half);
    });
    return root;
  }
  if (k === "quesadilla") {
    put(prato(13.5 * CM));
    const tort = mat("tortilla", { map: T.tortilla(), roughness: 0.7 });
    for (let i = 0; i < 4; i++) {
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.absarc(0, 0, 11 * CM, 0, Math.PI / 2.3, false); sh.lineTo(0, 0);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 1.6 * CM, bevelEnabled: true, bevelThickness: 0.3 * CM, bevelSize: 0.3 * CM, bevelSegments: 2 }); g.rotateX(-Math.PI / 2);
      const m = mesh(g, tort); m.rotation.y = i * Math.PI / 2 + 0.3; m.position.set(Math.cos(i * Math.PI / 2 + 0.9) * 1.2 * CM, 1.2 * CM, -Math.sin(i * Math.PI / 2 + 0.9) * 1.2 * CM); root.add(m);
    }
    put(pote(2.8 * CM, 3.4 * CM, "#7ab83e", "guac"), 7 * CM, 1.2 * CM, 9 * CM); put(pote(2.8 * CM, 3.4 * CM, "#f8f6ee", "sour"), -1 * CM, 1.2 * CM, 10.5 * CM);
    return root;
  }
  if (k === "nachos" || k === "chips") {
    const R = k === "chips" ? 7.5 * CM : 9 * CM;
    put(tigela(R, 7 * CM, "#2b3131"));
    put(chipsHeap(k === "chips" ? 34 : 46, R * 0.58, 4.4 * CM, s));
    if (k === "nachos") {
      const prot = /frango/.test(n) ? "#d89a4c" : /shitake|veggie/.test(n) ? "#6a4024" : "#5a2f1c";
      put(blob(3.6 * CM, 1.6 * CM, prot, s + 1, "nprot"), 0, 6.2 * CM, 0);
      put(blob(2.2 * CM, 1.2 * CM, "#7ab83e", s + 2, "guacB"), 2.4 * CM, 7.2 * CM, 1.4 * CM);
      put(blob(2.0 * CM, 1.1 * CM, "#f8f6ee", s + 3, "sourB"), -2.2 * CM, 7.3 * CM, -1.2 * CM);
    }
    return root;
  }
  if (k === "pote_guac") return put(pote(3.6 * CM, 4.2 * CM, "#7ab83e", "guac")), root;
  if (k === "pote_sour") return put(pote(3.6 * CM, 4.2 * CM, "#f8f6ee", "sour")), root;
  if (k === "pote_aioli") return put(pote(2.8 * CM, 3.6 * CM, "#f3e3a0", "aioliPote")), root;
  if (k === "extra") {
    const map = { "geleia": "geleia", "salsa": "salsa", "abacate": "abacate", "carne": "carne", "lentilha": "lentilha", "grao": "grao", "frango": "frango", "shitake": "shitake" };
    const key = Object.keys(map).find((x) => n.normalize("NFKD").replace(/[̀-ͯ]/g, "").includes(x.replace("grao", "grao de bico")) || n.includes(x)) || "carne";
    if (/geleia|salsa/.test(key)) { put(pote(2.8 * CM, 3.6 * CM, key === "geleia" ? "#c8261a" : "#c84a1a", "pote" + key)); return root; }
    put(prato(8 * CM)); const l = ING[map[key]].make(s); l.position.y = 1 * CM; root.add(l); return root;
  }
  if (k === "bife" || k === "pf") {
    put(prato(14 * CM));
    if (k === "bife") { const b = mesh(blobDisc(6.5 * CM, 2.4 * CM, s, 0.12), mat("bife", { map: T.picanha(), roughness: 0.6 })); b.scale.z = 0.72; put(b, -3 * CM, 0.9 * CM, 0); put(pote(2.6 * CM, 3 * CM, "#f0c860", "molhoQueijo"), 6 * CM, 0.9 * CM, -5.5 * CM); put(pote(2.6 * CM, 3 * CM, "#c8261a", "potegeleia"), 7.5 * CM, 0.9 * CM, 0); }
    else {
      const prot = /frango/.test(n) ? "frango" : /gr[aã]o/.test(n) ? "grao" : /lentilha/.test(n) ? "lentilha" : "carne";
      const p = ING[prot].make(s); put(p, -4 * CM, 0.9 * CM, -2 * CM);
      put(ING.ovo.make(s), -4.5 * CM, 2.5 * CM, -2 * CM);
      const sal = ING.alface.make(s); sal.scale.setScalar(0.7); put(sal, 4 * CM, 0.9 * CM, -5 * CM);
      put(ING.abacate.make(s), 5 * CM, 1.6 * CM, -4 * CM); put(ING.shitake.make(s), 6 * CM, 1.8 * CM, 1 * CM);
      put(pote(2.4 * CM, 3 * CM, "#f3e3a0", "aioliPote"), -9 * CM, 0.9 * CM, 5 * CM);
    }
    put(fritas(14, [9 * CM, 6 * CM, 1.2 * CM], s + 7), 1 * CM, 0.9 * CM, 6 * CM);
    return root;
  }
  if (k === "batata_m" || k === "batata_g") {
    const g = k === "batata_g"; const c = put(cesta(g ? 22 * CM : 16 * CM, g ? 15 * CM : 11 * CM));
    put(fritas(g ? 60 : 30, [g ? 17 * CM : 12 * CM, g ? 10 * CM : 7 * CM, g ? 3.6 * CM : 2.6 * CM], s), 0, c.userData.floor);
    put(pote(2.8 * CM, 3.6 * CM, "#f3e3a0", "aioliPote"), (g ? 13.5 : 10.5) * CM, 0, 3 * CM);
    if (g) put(pote(2.8 * CM, 3.6 * CM, "#f3e3a0", "aioliPote"), 13.5 * CM, 0, -3.6 * CM);
    return root;
  }
  if (k === "salada") {
    put(tigela(11 * CM, 7.5 * CM));
    const a = ING.alface.make(s); a.scale.set(1.5, 2.2, 1.5); put(a, 0, 3 * CM);
    put(leaves(s, "#3f7d24", 30, 3.6), 0, 5.2 * CM);
    put(diced(s, ["#d8261a"], 18, 1.1), 0, 6.2 * CM); put(diced(s + 1, ["#e8c27a"], 14, 1.4), 2 * CM, 6.4 * CM, 1 * CM);
    put(ING.shitake.make(s), -2 * CM, 6.5 * CM); put(brieSlices(s), 1.5 * CM, 6.6 * CM, -2 * CM); put(ING.broto.make(s), 0, 7.1 * CM);
    return root;
  }
  if (k === "pudim") {
    put(garrafa([[3.2, 0], [3.4, 0.4], [3.75, 8.6], [3.8, 9]], "#eef4f4", null, 0, null, "#eef4f4"));
    const f = mesh(new THREE.CylinderGeometry(3.55 * CM, 3.15 * CM, 6.4 * CM, 32), mat("pudim", { color: "#f2c45a", roughness: 0.25 })); f.position.y = 3.4 * CM; root.add(f);
    const cal = mesh(new THREE.CylinderGeometry(3.6 * CM, 3.55 * CM, 1.4 * CM, 32), mat("calda", { color: "#7a3a10", roughness: 0.08 })); cal.position.y = 7.3 * CM; root.add(cal);
    return root;
  }
  if (k === "alfajor") {
    const c = /branco/.test(n) ? "#f4ead6" : "#3a1e10";
    const g = mesh(new THREE.CylinderGeometry(3.5 * CM, 3.5 * CM, 2.8 * CM, 40), mat("alf" + c, { color: c, roughness: 0.35, ...(/branco/.test(n) ? {} : { map: T.chocolate() }) })); g.position.y = 1.4 * CM; root.add(g);
    const top = mesh(new THREE.SphereGeometry(3.5 * CM, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat("alf" + c, {})); top.scale.y = 0.15; top.position.y = 2.8 * CM; root.add(top);
    return root;
  }
  if (k === "brownie") {
    const g = new THREE.BoxGeometry(7 * CM, 3.5 * CM, 7 * CM, 8, 2, 8), p = g.attributes.position, r = rng(s);
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + (r() - 0.5) * 0.4 * CM);
    g.computeVertexNormals(); const m = mesh(g, mat("brownie", { map: T.chocolate(), roughness: 0.75 })); m.position.y = 1.75 * CM; root.add(m);
    return root;
  }
  if (k === "lata") return put(lata(item.n, cor(item.n))), root;
  if (k === "longneck") {
    const verde = /stella|schornstein|guna/.test(n), clara = /corona|coronita/.test(n);
    const h = /coronita/.test(n) ? 0.7 : 1;
    const perfil = [[3, 0], [3.05, 1], [3.05, 14], [2.6, 16.5], [1.45, 19.5], [1.35, 22], [1.45, 23]].map(([r, y]) => [r * (h < 1 ? 0.85 : 1), y * h]);
    put(garrafa(perfil, clara ? "#f4f2e0" : verde ? "#2e6a2a" : "#5a3410", "#e8b030", 16.5 * h, { key: item.id, tex: label(item.n.split(/ long| \d|\|/i)[0].toUpperCase().slice(0, 14), clara ? "#f4f0e0" : "#1a2a4a", clara ? "#1a3a8a" : "#fff"), at: [3 * h, 10 * h, 3.06 * (h < 1 ? 0.85 : 1)] }, "#d8b020"));
    return root;
  }
  if (k === "garrafa_cha") {
    const c = /kombucha/.test(n) ? "#e88a6a" : /maat/.test(n) ? "#d8d070" : "#f0a0a0";
    put(garrafa([[3.1, 0], [3.2, 1], [3.2, 13.5], [2.5, 16], [1.4, 18.5], [1.4, 20]], "#eef4f4", c, 15, { key: item.id, tex: label(item.n.split(" ").slice(0, 2).join(" ").toUpperCase(), "#00ACE8", "#fff"), at: [4, 11, 3.22] }));
    return root;
  }
  if (k === "agua") { put(garrafa([[3.2, 0], [3.3, 1], [3.3, 15], [2.2, 18], [1.3, 20], [1.3, 21]], "#d8eef8", "#e8f6fc", 17.5, { key: "agua" + /g[aá]s/.test(n), tex: label("ÁGUA", /com g/.test(n) ? "#1a5a9a" : "#3aa0e0", "#fff", /com g/.test(n) ? "com gás" : "sem gás"), at: [6, 11, 3.32] }, /com g/.test(n) ? "#1a5a9a" : "#3aa0e0")); return root; }
  if (k === "coco") { put(garrafa([[3.2, 0], [3.3, 1], [3.3, 15], [2.2, 17.5], [1.3, 19], [1.3, 20]], "#f0f6ee", "#f4f6ea", 16, { key: "coco", tex: label("COCO", "#2a8a3a", "#fff", "água de coco"), at: [4, 11, 3.32] }, "#2a8a3a")); return root; }
  if (k === "suco") {
    const c = /uva/.test(n) ? "#5a1a4a" : /ma[cç][aã]/.test(n) ? "#e8c860" : "#f59a1a";
    put(garrafa([[3, 0], [3.1, 0.8], [3.1, 12], [2.5, 14], [2.3, 16.5]], "#f2f6f6", c, 15.5, null, "#f2f6f6"));
    const canudo = mesh(new THREE.CylinderGeometry(0.3 * CM, 0.3 * CM, 20 * CM, 10), mat("canudo", { color: "#2a9ae0", roughness: 0.4 })); canudo.position.set(0.8 * CM, 12 * CM, 0); canudo.rotation.z = -0.12; root.add(canudo);
    return root;
  }
  if (k === "vinho") {
    const c = /branco/.test(n) ? "#d8e0a0" : /ros[eé]/.test(n) ? "#f0a0a8" : "#3a0a14";
    const vidro = /branco|ros[eé]/.test(n) ? "#cfe0c0" : "#1a2a16";
    put(garrafa([[3.7, 0], [3.75, 1], [3.75, 19], [3.2, 22], [1.5, 25], [1.45, 30]], vidro, c, 21, { key: item.id, tex: label(item.n.replace(/vinho|750ml/gi, "").trim().split(" ").slice(0, 2).join(" ").toUpperCase(), "#f4efe2", "#3a1a1a"), at: [6, 15, 3.78] }, "#5a1a1a"));
    return root;
  }
  if (k === "doacao") {
    // item simbólico (doação ao Instituto Ser Humano Surf): uma ficha com onda, sem tamanho físico real
    const g = mesh(new THREE.CylinderGeometry(3 * CM, 3 * CM, 0.5 * CM, 40), mat("doacao", { map: label("ONDA", "#00ACE8", "#fff", "solidária"), roughness: 0.4 })); g.position.y = 3 * CM; g.rotation.x = Math.PI / 2; root.add(g);
    return root;
  }
  // fallback: burger simples
  root.add(new Stack("pao", ["carne", "cheddar"])); return root;
}
function copoKids() {
  const g = new THREE.Group();
  const pts = [new THREE.Vector2(0.0001, 0), new THREE.Vector2(2.9 * CM, 0), new THREE.Vector2(3.9 * CM, 11 * CM), new THREE.Vector2(3.85 * CM, 11 * CM)];
  g.add(mesh(new THREE.LatheGeometry(pts, 36), mat("copoKids", { roughness: 0.1, transparent: true, opacity: 0.45, color: "#fff", side: THREE.DoubleSide })));
  const lp = [new THREE.Vector2(0.0001, 0.2 * CM), new THREE.Vector2(2.8 * CM, 0.2 * CM), new THREE.Vector2(3.6 * CM, 9.5 * CM), new THREE.Vector2(0.0001, 9.5 * CM)];
  g.add(mesh(new THREE.LatheGeometry(lp, 30), mat("sucoLaranja", { color: "#f59a1a", roughness: 0.2, map: canvasTex("copoArte", 256, 128, (c, w, h) => { c.fillStyle = "#f59a1a"; c.fillRect(0, 0, w, h); c.font = "italic 900 34px Georgia, serif"; c.fillStyle = "#e3262f"; c.fillText("guna", 20, 70); c.fillText("guna", 150, 70); c.strokeStyle = "#2a8a3a"; c.lineWidth = 3; c.beginPath(); c.arc(110, 40, 14, 0, 7); c.stroke(); }) })));
  const tampa = mesh(new THREE.CylinderGeometry(4.0 * CM, 4.0 * CM, 1 * CM, 36), mat("tampaKids", { color: "#f7c81a", roughness: 0.4 })); tampa.position.y = 11.3 * CM; g.add(tampa);
  const c = mesh(new THREE.CylinderGeometry(0.4 * CM, 0.4 * CM, 7 * CM, 12), mat("tampaKids", {})); c.position.y = 14.5 * CM; g.add(c);
  return g;
}

// ---------------------------------------------------------------- medidas (do próprio modelo: L × P × A em cm)
export function medidas(obj) {
  obj.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(obj, true), s = new THREE.Vector3(); b.getSize(s);
  return { l: +(s.x / CM).toFixed(1), p: +(s.z / CM).toFixed(1), a: +(s.y / CM).toFixed(1) };
}

// ---------------------------------------------------------------- miniaturas (cartões do montador) renderizadas do próprio 3D
let thumbR = null;
export function thumb(obj, size = 160, dist = 1) {
  if (!thumbR) { thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); thumbR.setPixelRatio(1); thumbR.outputColorSpace = THREE.SRGBColorSpace; thumbR.toneMapping = THREE.NeutralToneMapping; thumbR.toneMappingExposure = 1.1; }
  thumbR.setSize(size, size, false);
  const sc = new THREE.Scene(); studio(thumbR, sc, 0.9); sc.add(new THREE.HemisphereLight(0xfff4e0, 0x403020, 0.8)); const d = new THREE.DirectionalLight(0xfff2dc, 2.2); d.position.set(0.3, 0.6, 0.4); sc.add(d);
  sc.add(obj);
  const b = new THREE.Box3().setFromObject(obj), c = new THREE.Vector3(), sz = new THREE.Vector3(); b.getCenter(c); b.getSize(sz);
  const R = Math.max(sz.x, sz.y, sz.z) * 0.62 * dist + 0.004;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.001, 10); cam.position.set(c.x, c.y + R * 1.6, c.z + R * 3.2); cam.lookAt(c);
  thumbR.render(sc, cam); sc.remove(obj);
  return thumbR.domElement.toDataURL("image/png");
}

export { THREE, PAES, CM };
