"use strict";
// Sons da Los' Alves: tudo sintetizado (Web Audio), sem arquivo. Paleta "barbearia": navalha (ruído filtrado que varre),
// tesoura (dois cliques metálicos), máquina (zumbido curto), baque grave, carimbo e impressora da comanda.
// Os efeitos são renderizados UMA vez em buffers (OfflineAudioContext) e só disparados: não engasga no celular.
(() => {
  const KEY = "lc-sound";
  let muted = false;
  try { muted = localStorage.getItem(KEY) === "off"; } catch { /* sem storage */ }
  const MOBILE = matchMedia("(pointer: coarse)").matches;
  const MAX_VOICES = MOBILE ? 10 : 20;
  let ctx = null, master = null, voices = 0;
  const bufs = {}, last = {}, unlockFns = [];
  const SR = 44100;

  // ---------- receitas (desenhadas num OfflineAudioContext) ----------
  const noise = (c, d) => { const b = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate); const x = b.getChannelData(0); let s = 7; for (let i = 0; i < x.length; i++) { s = (s * 16807) % 2147483647; x[i] = (s / 2147483647) * 2 - 1; } return b; };
  const env = (p, t, a, d, peak) => { p.setValueAtTime(0.0001, t); p.exponentialRampToValueAtTime(peak, t + a); p.exponentialRampToValueAtTime(0.0001, t + d); };
  function osc(c, out, { type = "sine", f, f2, t = 0, a = 0.005, d = 0.2, g = 0.3, filt, q = 1 }) {
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    const v = c.createGain(); env(v.gain, t, a, d, g); let n = o;
    if (filt) { const fl = c.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = filt; fl.Q.value = q; o.connect(fl); n = fl; }
    n.connect(v).connect(out); o.start(t); o.stop(t + d + 0.05);
  }
  function nz(c, out, { t = 0, d = 0.2, a = 0.004, g = 0.3, type = "bandpass", f = 2000, f2, q = 1 }) {
    const s = c.createBufferSource(); s.buffer = noise(c, d + 0.1);
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = q;
    const v = c.createGain(); env(v.gain, t, a, d, g); s.connect(fl).connect(v).connect(out); s.start(t); s.stop(t + d + 0.1);
  }
  const R = {
    // navalha: varredura aguda de ruído + brilho metálico
    swish: [0.5, (c, o) => { nz(c, o, { d: 0.42, a: 0.12, g: 0.5, f: 900, f2: 7000, q: 1.6 }); osc(c, o, { type: "sine", f: 3400, f2: 5200, t: 0.18, d: 0.25, g: 0.05 }); }],
    // tesoura: dois "tic" metálicos
    snip: [0.32, (c, o) => { [0, 0.11].forEach((t, i) => { nz(c, o, { t, d: 0.05, g: 0.55, type: "highpass", f: 3500 + i * 600, q: 0.7 }); osc(c, o, { type: "triangle", f: 2600 + i * 300, t, d: 0.09, g: 0.09 }); }); }],
    // máquina: zumbido com batimento
    buzz: [0.5, (c, o) => { osc(c, o, { type: "sawtooth", f: 118, t: 0, a: 0.03, d: 0.42, g: 0.14, filt: 1400, q: 3 }); osc(c, o, { type: "square", f: 236, t: 0, a: 0.03, d: 0.4, g: 0.04, filt: 2200 }); nz(c, o, { d: 0.42, a: 0.03, g: 0.1, f: 4000, q: 2 }); }],
    // baque grave (logo assentando)
    thump: [0.7, (c, o) => { osc(c, o, { f: 120, f2: 42, d: 0.55, g: 0.8 }); nz(c, o, { d: 0.12, g: 0.25, type: "lowpass", f: 900 }); osc(c, o, { type: "triangle", f: 587.33, t: 0.02, d: 0.6, g: 0.06 }); osc(c, o, { type: "sine", f: 880, t: 0.04, d: 0.7, g: 0.04 }); }],
    // brilho dourado (acorde ré maior)
    gold: [1.1, (c, o) => { [587.33, 739.99, 880, 1174.66].forEach((f, i) => osc(c, o, { type: "sine", f, t: i * 0.05, a: 0.01, d: 0.9, g: 0.08 })); }],
    tap: [0.12, (c, o) => { osc(c, o, { type: "triangle", f: 1400, f2: 900, d: 0.07, g: 0.18 }); }],
    sel: [0.3, (c, o) => { osc(c, o, { type: "sine", f: 880, d: 0.18, g: 0.22 }); osc(c, o, { type: "sine", f: 1318.5, t: 0.05, d: 0.22, g: 0.14 }); }],
    unsel: [0.2, (c, o) => { osc(c, o, { type: "sine", f: 740, f2: 520, d: 0.14, g: 0.16 }); }],
    step: [0.32, (c, o) => { nz(c, o, { d: 0.26, a: 0.06, g: 0.16, f: 600, f2: 2400, q: 0.8 }); osc(c, o, { type: "sine", f: 660, f2: 990, d: 0.2, g: 0.06 }); }],
    // impressora da comanda: cliques rápidos
    print: [0.9, (c, o) => { for (let i = 0; i < 18; i++) nz(c, o, { t: i * 0.045, d: 0.025, g: 0.22 - i * 0.004, type: "bandpass", f: 2600, q: 3 }); osc(c, o, { type: "sawtooth", f: 90, d: 0.82, a: 0.05, g: 0.04, filt: 500 }); }],
    stamp: [0.5, (c, o) => { osc(c, o, { f: 160, f2: 60, d: 0.3, g: 0.7 }); nz(c, o, { d: 0.09, g: 0.4, type: "lowpass", f: 1800 }); }],
    tick: [0.06, (c, o) => { nz(c, o, { d: 0.02, g: 0.12, type: "highpass", f: 5000 }); }],
  };

  async function render() {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) return;
    for (const [name, [dur, fn]] of Object.entries(R)) {
      try {
        const c = new OAC(1, Math.ceil(SR * dur), SR);
        const out = c.createGain(); out.connect(c.destination); fn(c, out);
        bufs[name] = await c.startRendering();
      } catch { /* sem esse som */ }
    }
  }
  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC({ latencyHint: MOBILE ? "playback" : "interactive" }); } catch { ctx = new AC(); }
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.6;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
  }
  let unlocked = false;
  function unlock() {
    init();
    if (ctx && ctx.state === "suspended") ctx.resume();
    if (!unlocked && ctx) { unlocked = true; unlockFns.splice(0).forEach((f) => { try { f(); } catch { /* ok */ } }); }
  }
  ["pointerdown", "keydown", "touchstart"].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  render();

  function play(name, { gain = 1, rate = 1, gap = 40, delay = 0 } = {}) {
    if (!ctx || ctx.state !== "running" || muted) return;
    const b = bufs[name]; if (!b) return;
    const now = performance.now();
    if (last[name] && now - last[name] < gap) return;
    last[name] = now;
    if (voices >= MAX_VOICES) return;
    const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
    const g = ctx.createGain(); g.gain.value = gain;
    s.connect(g).connect(master); voices++;
    s.onended = () => { voices--; try { s.disconnect(); g.disconnect(); } catch { /* ok */ } };
    s.start(ctx.currentTime + (MOBILE ? 0.03 : 0.005) + delay);
  }
  function setMuted(m) {
    muted = m;
    try { localStorage.setItem(KEY, m ? "off" : "on"); } catch { /* ok */ }
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.6, ctx.currentTime, 0.05);
  }
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (unlocked) ctx.resume(); });
  window.SFX = { play, setMuted, get muted() { return muted; }, get unlocked() { return unlocked; }, onUnlock: (f) => (unlocked ? f() : unlockFns.push(f)) };
})();
