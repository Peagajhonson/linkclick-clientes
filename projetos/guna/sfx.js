// Guna · sons sintetizados e PRÉ-RENDERIZADOS (OfflineAudioContext): cada toque só dispara um buffer pronto, sem picotar.
const SFX = (() => {
  let ctx, bus, ready = false, on = localStorage.getItem("guna-som") !== "0";
  const buf = {}, SR = 44100;
  const noise = (n) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; return a; };
  async function render(dur, build) {
    const oc = new OfflineAudioContext(1, Math.ceil(SR * dur), SR); build(oc, oc.destination); return oc.startRendering();
  }
  function nz(oc, dur) { const b = oc.createBuffer(1, Math.ceil(SR * dur), SR); b.copyToChannel(noise(b.length), 0); const s = oc.createBufferSource(); s.buffer = b; return s; }
  function env(oc, g, a, peak, d, t0 = 0) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); }
  const RECIPES = {
    // baque pesado + chiado (carne na chapa)
    carne: [0.9, (oc, out) => { const o = oc.createOscillator(), g = oc.createGain(); o.frequency.setValueAtTime(140, 0); o.frequency.exponentialRampToValueAtTime(48, 0.18); env(oc, g, 0.004, 0.9, 0.22); o.connect(g).connect(out); o.start(); o.stop(0.3);
      const n = nz(oc, 0.9), f = oc.createBiquadFilter(), g2 = oc.createGain(); f.type = "highpass"; f.frequency.value = 3800; env(oc, g2, 0.03, 0.22, 0.8, 0.05); n.connect(f).connect(g2).connect(out); n.start(0.05); }],
    crocante: [0.35, (oc, out) => { for (let i = 0; i < 6; i++) { const n = nz(oc, 0.05), f = oc.createBiquadFilter(), g = oc.createGain(); f.type = "bandpass"; f.frequency.value = 2500 + Math.random() * 3000; f.Q.value = 3; env(oc, g, 0.002, 0.5, 0.04, i * 0.035); n.connect(f).connect(g).connect(out); n.start(i * 0.035); } }],
    molho: [0.3, (oc, out) => { const o = oc.createOscillator(), g = oc.createGain(); o.type = "sine"; o.frequency.setValueAtTime(420, 0); o.frequency.exponentialRampToValueAtTime(140, 0.16); env(oc, g, 0.01, 0.45, 0.2); o.connect(g).connect(out); o.start(); o.stop(0.3); }],
    folha: [0.3, (oc, out) => { const n = nz(oc, 0.3), f = oc.createBiquadFilter(), g = oc.createGain(); f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 0.8; env(oc, g, 0.04, 0.3, 0.22); n.connect(f).connect(g).connect(out); n.start(); }],
    queijo: [0.35, (oc, out) => { const o = oc.createOscillator(), g = oc.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(300, 0); o.frequency.exponentialRampToValueAtTime(90, 0.25); env(oc, g, 0.01, 0.35, 0.28); o.connect(g).connect(out); o.start(); o.stop(0.35); }],
    pao: [0.4, (oc, out) => { const o = oc.createOscillator(), g = oc.createGain(); o.frequency.setValueAtTime(220, 0); o.frequency.exponentialRampToValueAtTime(70, 0.2); env(oc, g, 0.005, 0.6, 0.3); o.connect(g).connect(out); o.start(); o.stop(0.4); }],
    tap: [0.08, (oc, out) => { const o = oc.createOscillator(), g = oc.createGain(); o.frequency.value = 880; env(oc, g, 0.002, 0.25, 0.05); o.connect(g).connect(out); o.start(); o.stop(0.08); }],
    sino: [1.4, (oc, out) => { [1320, 1980, 2640].forEach((f, i) => { const o = oc.createOscillator(), g = oc.createGain(); o.frequency.value = f; env(oc, g, 0.004, 0.3 / (i + 1), 1.2); o.connect(g).connect(out); o.start(); o.stop(1.4); }); }],
    whoosh: [0.4, (oc, out) => { const n = nz(oc, 0.4), f = oc.createBiquadFilter(), g = oc.createGain(); f.type = "bandpass"; f.frequency.setValueAtTime(400, 0); f.frequency.exponentialRampToValueAtTime(3000, 0.3); env(oc, g, 0.15, 0.3, 0.2); n.connect(f).connect(g).connect(out); n.start(); }],
    sacola: [0.5, (oc, out) => { [660, 990].forEach((f, i) => { const o = oc.createOscillator(), g = oc.createGain(); o.type = "triangle"; o.frequency.value = f; env(oc, g, 0.004, 0.35, 0.25, i * 0.09); o.connect(g).connect(out); o.start(i * 0.09); o.stop(0.5); }); }],
  };
  async function init() {
    if (ready || !on) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    bus = ctx.createGain(); bus.gain.value = 0.7; bus.connect(ctx.destination);
    await Promise.all(Object.entries(RECIPES).map(async ([k, [d, b]]) => (buf[k] = await render(d, b))));
    ready = true;
  }
  let voices = 0;
  function play(name, { vol = 1, rate = 1 } = {}) {
    if (!on) return; if (!ready) { init(); return; }
    if (ctx.state === "suspended") ctx.resume();
    if (voices > 8 || !buf[name]) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[name]; s.playbackRate.value = rate * (0.94 + Math.random() * 0.12); g.gain.value = vol;
    s.connect(g).connect(bus); voices++; s.onended = () => voices--; s.start();
  }
  const unlock = () => { init(); removeEventListener("pointerdown", unlock); };
  addEventListener("pointerdown", unlock);
  return { play, init, get on() { return on; }, set on(v) { on = v; localStorage.setItem("guna-som", v ? "1" : "0"); if (v) init(); } };
})();
window.SFX = SFX;
