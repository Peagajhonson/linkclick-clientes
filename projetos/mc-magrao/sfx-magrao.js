"use strict";

// Sons do MC Magrão: sintetizados com Web Audio (sem arquivos), paleta de rua: spray, carimbo, 808, rabisco, papel rasgando.
// Mesmo motor das outras páginas (SFX.play / onUnlock / bindToggle). Também expõe o AudioContext para o player
// ligar a música no analisador (o cubo e o visualizador pulsam com o grave).
(() => {
  const KEY = "lc-sound";
  let muted = false;
  try { muted = localStorage.getItem(KEY) === "off"; } catch { /* sem storage: começa com som */ }

  let ctx = null, master = null, verb = null, noiseBuf = null;
  const last = {};
  const VOL = 0.5;
  const MOBILE = matchMedia("(pointer: coarse)").matches;
  const AHEAD = MOBILE ? 0.04 : 0.012;
  const MAX_VOICES = MOBILE ? 14 : 28;
  let voices = 0;
  const unlockFns = new Set();
  let unlocked = false;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC({ latencyHint: MOBILE ? "playback" : "interactive" }); } catch { ctx = new AC(); }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : VOL;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
    master.connect(comp).connect(ctx.destination);
    // reverb de quadra: médio
    const len = Math.floor(ctx.sampleRate * (MOBILE ? 0.7 : 1.3));
    const chans = MOBILE ? 1 : 2;
    const ir = ctx.createBuffer(chans, len, ctx.sampleRate);
    for (let c = 0; c < chans; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
    }
    verb = ctx.createConvolver();
    verb.buffer = ir;
    const vg = ctx.createGain();
    vg.gain.value = 0.28;
    verb.connect(vg).connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  function fire() {
    if (unlocked) return;
    unlocked = true;
    unlockFns.forEach((fn) => { try { fn(); } catch { /* ok */ } });
  }
  function unlock() {
    init();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume().then(fire).catch(() => {});
    else fire();
  }
  ["pointerdown", "keydown", "touchstart"].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  const ready = () => ctx && ctx.state === "running" && !muted;

  // ---------- primitivas ----------
  function out(node, o) {
    const made = [];
    let n = node;
    if (o.pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      n.connect(p); made.push(p); n = p;
    }
    n.connect(master);
    if (o.wet) { const w = ctx.createGain(); w.gain.value = o.wet; n.connect(w).connect(verb); made.push(w); }
    return made;
  }
  function env(param, t0, a, d, peak) {
    param.setValueAtTime(0.0001, t0);
    param.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    param.exponentialRampToValueAtTime(0.0001, t0 + d);
  }
  function track(src, nodes) {
    voices++;
    src.onended = () => { voices--; nodes.forEach((n) => { try { n.disconnect(); } catch { /* ok */ } }); };
  }
  function tone(o) {
    if (voices >= MAX_VOICES) return;
    const t0 = ctx.currentTime + AHEAD + (o.t || 0);
    const osc = ctx.createOscillator();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + (o.glide || o.d));
    const g = ctx.createGain();
    env(g.gain, t0, o.a || 0.004, o.d, o.g || 0.1);
    let n = osc.connect(g);
    const nodes = [g];
    if (o.filt) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.filt; n = n.connect(f); nodes.push(f); }
    nodes.push(...out(n, o));
    track(osc, nodes);
    osc.start(t0); osc.stop(t0 + o.d + 0.05);
  }
  function noise(o) {
    if (voices >= MAX_VOICES) return;
    const t0 = ctx.currentTime + AHEAD + (o.t || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = o.ft || "bandpass";
    f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f, t0);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t0 + o.d);
    const g = ctx.createGain();
    env(g.gain, t0, o.a || 0.005, o.d, o.g || 0.1);
    const nodes = [f, g, ...out(src.connect(f).connect(g), o)];
    track(src, nodes);
    src.start(t0, Math.random()); src.stop(t0 + o.d + 0.05);
  }

  // ---------- paleta ----------
  const S = {
    tap: (o = {}) => tone({ f: 1400, f2: 900, d: 0.06, g: 0.05, type: "triangle", pan: o.pan }),
    tick: () => tone({ f: 2400, d: 0.03, g: 0.025, type: "square", filt: 3000 }),
    // spray: chiado que abre
    spray: () => { noise({ f: 6000, f2: 9000, d: 0.75, a: 0.08, g: 0.07, q: 0.7, ft: "highpass" }); noise({ f: 2500, f2: 5000, d: 0.6, a: 0.05, g: 0.04, q: 2 }); },
    // 808 + clap: carimbo das letras
    stamp: (o = {}) => { tone({ f: 120, f2: 42, d: 0.55, glide: 0.4, g: 0.32, type: "sine", pan: o.pan }); noise({ f: 1800, d: 0.12, g: 0.12, q: 0.9, wet: 0.35, pan: o.pan }); },
    slam: (o = {}) => { tone({ f: 160, f2: 60, d: 0.22, g: 0.2, type: "sine", pan: o.pan }); noise({ f: 3000, f2: 1200, d: 0.07, g: 0.09, q: 1.2, pan: o.pan }); },
    // rabisco do marcador
    scribble: () => { for (let i = 0; i < 6; i++) noise({ f: 1800 + Math.random() * 2400, d: 0.09, t: i * 0.07, a: 0.01, g: 0.03, q: 4 }); },
    // papel rasgando (saída da abertura)
    tear: () => { for (let i = 0; i < 9; i++) noise({ f: 900 + i * 260, d: 0.08, t: i * 0.035, a: 0.005, g: 0.06, q: 3 }); tone({ f: 70, f2: 38, d: 0.7, g: 0.25, t: 0.25 }); },
    // troca de clima (faixa nova)
    swap: () => { noise({ f: 400, f2: 6000, d: 0.5, a: 0.3, g: 0.07, q: 0.8, wet: 0.3 }); tone({ f: 55, f2: 40, d: 0.5, g: 0.22, t: 0.3 }); },
    whoosh: () => noise({ f: 300, f2: 5000, d: 0.6, a: 0.4, g: 0.08, q: 0.8, wet: 0.3 }),
    ding: () => { tone({ f: 988, d: 0.45, g: 0.05, wet: 0.5 }); tone({ f: 1480, d: 0.35, t: 0.05, g: 0.025, wet: 0.5 }); },
  };
  const GAP = { tick: MOBILE ? 50 : 25, tap: 40, slam: 30 };

  function play(name, opts) {
    if (!ready() || !S[name]) return;
    const now = performance.now();
    if (GAP[name] && now - (last[name] || 0) < GAP[name]) return;
    last[name] = now;
    try { S[name](opts); } catch { /* som nunca quebra a página */ }
  }
  const panOf = (el) => {
    const r = el?.getBoundingClientRect?.();
    return r ? (((r.left + r.width / 2) / innerWidth) * 2 - 1) * 0.7 : 0;
  };

  const listeners = new Set();
  function setMuted(m) {
    muted = m;
    try { localStorage.setItem(KEY, m ? "off" : "on"); } catch { /* ok */ }
    if (master) master.gain.setTargetAtTime(m ? 0 : VOL, ctx.currentTime, 0.05);
    listeners.forEach((fn) => fn(m));
  }
  function bindToggle(btn) {
    const paint = (m) => {
      btn.setAttribute("aria-pressed", String(!m));
      btn.setAttribute("aria-label", m ? "Ligar som" : "Desligar som");
    };
    paint(muted);
    listeners.add(paint);
    btn.addEventListener("click", () => { unlock(); setMuted(!muted); if (!muted) setTimeout(() => play("ding"), 30); });
  }

  window.SFX = {
    play, unlock, panOf, bindToggle, setMuted,
    onUnlock: (fn) => (unlocked ? fn() : unlockFns.add(fn)),
    onMute: (fn) => listeners.add(fn),
    get ctx() { init(); return ctx; },
    get muted() { return muted; }, get running() { return ready(); },
  };
})();
