"use strict";

// Sons do Brasa: tudo sintetizado na hora com Web Audio (sem arquivos). Mesmo motor do workspace (../../sfx.js),
// com outra paleta: fogo (estalo, ignição), grelha (chiado), cozinha (baque de camada, crocante, molho, espátula)
// e o sino de "pedido pronto". O navegador só libera áudio depois de um toque/tecla; até lá, play() não faz nada.
(() => {
  const KEY = "lc-sound";
  let muted = false;
  try { muted = localStorage.getItem(KEY) === "off"; } catch { /* sem storage: começa com som */ }

  let ctx = null, master = null, verb = null, noiseBuf = null;
  const last = {};
  const VOL = 0.55;
  // celular: buffer maior, agenda um pouco à frente e limita vozes (evita estalos)
  const MOBILE = matchMedia("(pointer: coarse)").matches;
  const AHEAD = MOBILE ? 0.04 : 0.012;
  const MAX_VOICES = MOBILE ? 16 : 32;
  let voices = 0;
  const unlockFns = new Set();

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC({ latencyHint: MOBILE ? "playback" : "interactive" }); } catch { ctx = new AC(); }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : VOL;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    comp.attack.value = 0.003;
    comp.release.value = 0.2;
    master.connect(comp).connect(ctx.destination);
    // reverb de cozinha: curto e seco
    const len = Math.floor(ctx.sampleRate * (MOBILE ? 0.6 : 1.1));
    const chans = MOBILE ? 1 : 2;
    const ir = ctx.createBuffer(chans, len, ctx.sampleRate);
    for (let c = 0; c < chans; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    verb = ctx.createConvolver();
    verb.buffer = ir;
    const vg = ctx.createGain();
    vg.gain.value = 0.3;
    verb.connect(vg).connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  function unlock() {
    init();
    if (ctx && ctx.state === "suspended") ctx.resume().then(() => unlockFns.forEach((fn) => fn())).catch(() => {});
    else if (ctx) unlockFns.forEach((fn) => fn());
  }
  ["pointerdown", "keydown", "touchstart"].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  const ready = () => ctx && ctx.state === "running" && !muted;

  // ---------- primitivas ----------
  function route(node, o) {
    const made = [];
    let n = node;
    if (o.pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      n.connect(p);
      made.push(p);
      n = p;
    }
    n.connect(master);
    if (o.wet) {
      const w = ctx.createGain();
      w.gain.value = o.wet;
      n.connect(w).connect(verb);
      made.push(w);
    }
    return made;
  }
  function env(param, t0, a, d, peak) {
    param.setValueAtTime(0.0001, t0);
    param.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    param.exponentialRampToValueAtTime(0.0001, t0 + d);
  }
  // solta os nós quando a voz termina (o Safari do iPhone acumula se não soltar)
  function track(src, nodes) {
    voices++;
    src.onended = () => {
      voices--;
      nodes.forEach((n) => { try { n.disconnect(); } catch { /* já solto */ } });
    };
  }
  function tone(o) {
    if (voices >= MAX_VOICES) return;
    const t0 = ctx.currentTime + AHEAD + (o.t || 0);
    const osc = ctx.createOscillator();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + (o.glide ?? o.d));
    const g = ctx.createGain();
    env(g.gain, t0, o.a ?? 0.005, o.d, o.g ?? 0.2);
    const nodes = [osc, g];
    let n = osc;
    if (o.filt) {
      const f = ctx.createBiquadFilter();
      f.type = o.ft || "lowpass";
      f.frequency.setValueAtTime(o.filt, t0);
      if (o.filt2) f.frequency.exponentialRampToValueAtTime(o.filt2, t0 + o.d);
      f.Q.value = o.q ?? 1;
      osc.connect(f);
      nodes.push(f);
      n = f;
    }
    n.connect(g);
    nodes.push(...route(g, o));
    track(osc, nodes);
    osc.start(t0);
    osc.stop(t0 + o.d + 0.05);
  }
  function noise(o) {
    if (voices >= MAX_VOICES) return;
    const t0 = ctx.currentTime + AHEAD + (o.t || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.ft || "bandpass";
    f.frequency.setValueAtTime(o.f || 1000, t0);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t0 + (o.glide ?? o.d));
    f.Q.value = o.q ?? 1;
    const g = ctx.createGain();
    env(g.gain, t0, o.a ?? 0.005, o.d, o.g ?? 0.2);
    src.connect(f).connect(g);
    track(src, [src, f, g, ...route(g, o)]);
    src.start(t0, Math.random());
    src.stop(t0 + o.d + 0.05);
  }
  // grãos: muitos estalinhos curtos espalhados no tempo (fogo, crocante, chiado)
  function grains(n, span, o) {
    for (let i = 0; i < n; i++) {
      const k = Math.random();
      noise({ f: o.f0 + Math.random() * (o.f1 - o.f0), d: o.d0 + Math.random() * (o.d1 - o.d0), g: o.g0 + Math.random() * (o.g1 - o.g0), q: o.q ?? 3, a: 0.001, t: (o.t || 0) + Math.pow(k, o.curve || 1) * span, pan: o.pan, ft: o.ft });
    }
  }

  // ---------- sons ----------
  const S = {
    // fogo
    crackle: (o = {}) => grains(o.n || 14, o.d || 1.2, { f0: 900, f1: 4200, d0: 0.006, d1: 0.025, g0: 0.03, g1: 0.16, q: 2.5, t: o.t, pan: o.pan }),
    ignite: () => {
      noise({ f: 180, f2: 2600, d: 1.1, a: 0.45, g: 0.16, ft: "lowpass", q: 0.8, wet: 0.3 });
      tone({ f: 55, f2: 110, d: 1, a: 0.3, g: 0.08, type: "sawtooth", filt: 260 });
      grains(16, 1.1, { f0: 1200, f1: 4000, d0: 0.006, d1: 0.02, g0: 0.03, g1: 0.12, t: 0.25 });
    },
    burn: () => {
      noise({ f: 300, f2: 3800, d: 1.1, a: 0.6, g: 0.12, q: 0.8, wet: 0.35 });
      grains(22, 1.1, { f0: 1000, f1: 5000, d0: 0.005, d1: 0.02, g0: 0.03, g1: 0.14 });
      tone({ f: 70, f2: 40, d: 0.9, a: 0.4, g: 0.12 });
    },
    // grelha: chiado da carne encostando na brasa
    sizzle: (o = {}) => {
      noise({ f: 5200, d: o.d || 1.3, a: 0.02, g: 0.06, ft: "highpass", q: 0.7, pan: o.pan, wet: 0.15 });
      grains(26, o.d || 1.2, { f0: 4000, f1: 9000, d0: 0.01, d1: 0.05, g0: 0.015, g1: 0.05, q: 1.5, curve: 1.6, pan: o.pan });
    },
    // camadas caindo no pão: baque (mais grave quanto mais pesada)
    drop: (o = {}) => {
      const w = o.w ?? 0.5;
      tone({ f: 170 - w * 80, f2: 48, d: 0.22 + w * 0.12, glide: 0.18, g: 0.18 + w * 0.14, pan: o.pan });
      noise({ f: 420 - w * 160, d: 0.09, g: 0.07 + w * 0.05, ft: "lowpass", q: 0.7, pan: o.pan });
    },
    bun: (o = {}) => {
      tone({ f: 120, f2: 60, d: 0.2, glide: 0.15, g: 0.16, pan: o.pan });
      noise({ f: 700, d: 0.06, g: 0.05, ft: "lowpass", pan: o.pan });
    },
    crunch: (o = {}) => grains(9, 0.16, { f0: 1500, f1: 3800, d0: 0.012, d1: 0.04, g0: 0.04, g1: 0.1, q: 2.2, pan: o.pan }),
    sauce: (o = {}) => {
      tone({ f: 300, f2: 110, d: 0.18, glide: 0.16, g: 0.08, pan: o.pan });
      noise({ f: 1100, f2: 300, d: 0.16, g: 0.05, q: 2, pan: o.pan });
      tone({ f: 620, f2: 940, d: 0.06, t: 0.1, g: 0.03, pan: o.pan });
    },
    cheese: (o = {}) => { tone({ f: 230, f2: 140, d: 0.16, g: 0.1, pan: o.pan }); noise({ f: 600, d: 0.08, g: 0.04, ft: "lowpass", pan: o.pan }); },
    leaf: (o = {}) => { noise({ f: 3200, f2: 6400, d: 0.2, a: 0.04, g: 0.05, ft: "highpass", pan: o.pan }); grains(5, 0.12, { f0: 3000, f1: 6000, d0: 0.01, d1: 0.03, g0: 0.02, g1: 0.05, pan: o.pan }); },
    soft: (o = {}) => { tone({ f: 260, f2: 180, d: 0.12, g: 0.08, pan: o.pan }); noise({ f: 1400, d: 0.05, g: 0.03, pan: o.pan }); },
    // voo do ingrediente até o pão
    fly: (o = {}) => noise({ f: 500, f2: 3200, d: 0.42, a: 0.28, g: 0.06, q: 1.3, pan: o.pan, wet: 0.2 }),
    remove: (o = {}) => { noise({ f: 3000, f2: 500, d: 0.35, a: 0.05, g: 0.06, q: 1.2, pan: o.pan }); tone({ f: 520, f2: 260, d: 0.2, g: 0.05, pan: o.pan }); },
    // anel 3D: detente de madeira a cada ingrediente que passa na frente
    tick: (o = {}) => { noise({ f: 2600, d: 0.014, g: 0.06, q: 6, a: 0.001, pan: o.pan }); tone({ f: 1250, d: 0.02, g: 0.02, type: "triangle", pan: o.pan }); },
    pick: (o = {}) => tone({ f: 380, f2: 760, d: 0.11, glide: 0.06, g: 0.1, type: "sine", pan: o.pan, wet: 0.15 }),
    // metal: espátula / tampa
    clink: (o = {}) => [1870, 2840, 4130].forEach((f, i) => tone({ f: f * (o.k || 1), d: 0.5 - i * 0.12, a: 0.001, g: 0.035 - i * 0.008, type: "sine", pan: o.pan, wet: 0.35 })),
    slam: () => { tone({ f: 72, f2: 38, d: 0.6, glide: 0.4, g: 0.38 }); noise({ f: 900, d: 0.22, g: 0.12, ft: "lowpass" }); noise({ f: 5000, d: 0.08, g: 0.04, ft: "highpass" }); },
    // sino de balcão: "pedido pronto!"
    bell: () => { [[1950, 1.6, 0.08], [5380, 0.9, 0.03], [10500, 0.4, 0.012]].forEach(([f, d, g]) => tone({ f, d, g, a: 0.002, type: "sine", wet: 0.45 })); noise({ f: 6000, d: 0.03, g: 0.05, ft: "highpass" }); },
    stamp: () => { tone({ f: 110, f2: 55, d: 0.2, g: 0.22 }); noise({ f: 1300, d: 0.06, g: 0.12, q: 1.5 }); },
    count: (o = {}) => tone({ f: 1400 + (o.i || 0) * 60, d: 0.03, g: 0.03, type: "triangle" }),
    // interface
    tap: () => { noise({ f: 2200, d: 0.02, g: 0.05, q: 4, a: 0.001 }); tone({ f: 420, d: 0.05, g: 0.04, type: "triangle" }); },
    pill: () => tone({ f: 300, f2: 620, d: 0.28, glide: 0.12, g: 0.07, type: "sine", wet: 0.2 }),
    open: () => { noise({ f: 400, f2: 3600, d: 0.42, a: 0.24, g: 0.06, wet: 0.3 }); tone({ f: 587, d: 0.35, t: 0.18, g: 0.04, type: "triangle", wet: 0.4 }); },
    close: () => { noise({ f: 3200, f2: 400, d: 0.32, a: 0.05, g: 0.05, wet: 0.2 }); tone({ f: 440, f2: 294, d: 0.28, g: 0.04 }); },
    ding: () => { tone({ f: 1175, d: 0.5, g: 0.045, type: "sine", wet: 0.5 }); tone({ f: 1760, d: 0.4, t: 0.05, g: 0.02, type: "sine", wet: 0.5 }); },
    error: () => { tone({ f: 190, d: 0.12, g: 0.1, type: "square", filt: 900 }); tone({ f: 150, d: 0.18, t: 0.13, g: 0.1, type: "square", filt: 800 }); },
    success: () => [440, 554, 659, 880].forEach((f, i) => tone({ f, d: 0.45, t: i * 0.07, g: 0.06, type: "triangle", wet: 0.45 })),
    whoosh: () => { noise({ f: 300, f2: 5000, d: 0.7, a: 0.45, g: 0.1, q: 0.8, wet: 0.35 }); },
  };
  // intervalo mínimo entre repetições (ms)
  const GAP = MOBILE ? { tick: 55, tap: 60, count: 60, crackle: 120, pick: 60, crunch: 50 } : { tick: 28, tap: 40, count: 35, crackle: 80, pick: 40, crunch: 30 };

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

  // ---------- botão de som ----------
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
      btn.classList.toggle("off", m);
    };
    paint(muted);
    listeners.add(paint);
    btn.addEventListener("click", () => {
      unlock();
      setMuted(!muted);
      if (!muted) setTimeout(() => play("ding"), 30);
    });
  }

  window.SFX = {
    play, unlock, panOf, bindToggle,
    onUnlock: (fn) => unlockFns.add(fn),
    get muted() { return muted; }, get voices() { return voices; }, get running() { return ready(); },
  };
})();
