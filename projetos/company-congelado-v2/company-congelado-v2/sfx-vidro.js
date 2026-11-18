"use strict";

// Sistema sonoro do workspace: tudo sintetizado na hora com Web Audio (sem arquivos, carrega instantâneo).
// Paleta: ré maior pentatônica, timbres limpos com reverb curto ("vidro digital"); o jogo usa ondas quadradas 8-bit.
// O navegador só libera áudio depois de um toque/tecla; até lá, play() não faz nada.
(() => {
  const KEY = "lc-sound";
  let muted = false;
  try { muted = localStorage.getItem(KEY) === "off"; } catch { /* sem storage: começa com som */ }

  let ctx = null, master = null, verb = null, noiseBuf = null;
  const last = {};
  const VOL = 0.5;
  // celular: buffer de áudio maior, agenda um pouco à frente e limita vozes simultâneas (evita estalos/falhas)
  const MOBILE = matchMedia("(pointer: coarse)").matches;
  const AHEAD = MOBILE ? 0.04 : 0.012;
  const MAX_VOICES = MOBILE ? 14 : 28;
  let voices = 0;

  // ré maior pentatônica
  const N = { D2: 73.42, A2: 110, D3: 146.83, A3: 220, D4: 293.66, E4: 329.63, "F#4": 369.99, A4: 440, B4: 493.88, D5: 587.33, E5: 659.25, "F#5": 739.99, A5: 880, B5: 987.77, D6: 1174.66, E6: 1318.5, "F#6": 1479.98, A6: 1760 };
  const SCALE = [N.D5, N.E5, N["F#5"], N.A5, N.B5, N.D6, N.E6, N["F#6"], N.A6];

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC({ latencyHint: MOBILE ? "playback" : "interactive" }); } catch { ctx = new AC(); }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : VOL;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    master.connect(comp).connect(ctx.destination);
    // reverb: resposta de impulso curta gerada com ruído decaindo (no celular, mais curta e mono: custa bem menos)
    const len = Math.floor(ctx.sampleRate * (MOBILE ? 0.8 : 1.6));
    const chans = MOBILE ? 1 : 2;
    const ir = ctx.createBuffer(chans, len, ctx.sampleRate);
    for (let c = 0; c < chans; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    verb = ctx.createConvolver();
    verb.buffer = ir;
    const vg = ctx.createGain();
    vg.gain.value = MOBILE ? 0.4 : 0.32;
    verb.connect(vg).connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  function unlock() {
    init();
    if (ctx && ctx.state === "suspended") ctx.resume();
  }
  ["pointerdown", "keydown", "touchstart"].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  const ready = () => ctx && ctx.state === "running" && !muted;

  // ---------- primitivas ----------
  // liga ao master (com pan e reverb opcionais) e devolve os nós criados, para soltar depois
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
  // solta os nós do grafo assim que a voz termina (o Safari do iPhone acumula se não soltar)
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
    if (o.detune) osc.detune.value = o.detune;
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
    if (o.vib && !MOBILE) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = o.vib;
      lg.gain.value = o.vibDepth ?? 12;
      l.connect(lg).connect(osc.frequency);
      l.start(t0); l.stop(t0 + o.d + 0.1);
      nodes.push(l, lg);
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
  const chord = (fs, o) => fs.forEach((f, i) => tone({ ...o, f, t: (o.t || 0) + i * (o.strum || 0) }));

  // ---------- sons ----------
  const S = {
    // abertura
    start: () => { chord([N.D4, N.A4, N.D5, N["F#5"]], { d: 1.6, a: 0.35, g: 0.05, type: "sine", wet: 0.6, strum: 0.06 }); noise({ f: 300, f2: 3000, d: 1.2, a: 0.5, g: 0.03, q: 0.7, wet: 0.4 }); },
    morph: (o = {}) => tone({ f: o.down ? 900 : 220, f2: o.down ? 260 : 880, d: 0.32, glide: 0.26, g: 0.09, type: "sine", wet: 0.25, filt: 2400 }),
    tick: (o = {}) => tone({ f: 2400 + (o.i || 0) * 120, d: 0.03, g: 0.035, type: "square", filt: 5000, a: 0.001 }),
    pop: (o = {}) => tone({ f: o.f || 520, f2: (o.f || 520) * 1.9, d: 0.12, glide: 0.06, g: o.g ?? 0.12, type: "sine", pan: o.pan, wet: 0.15 }),
    ring: (o = {}) => { tone({ f: o.f || N.A4, d: 0.9, a: 0.02, g: 0.06, type: "triangle", wet: 0.5 }); tone({ f: (o.f || N.A4) * 2.005, d: 0.7, a: 0.03, g: 0.03, type: "sine", wet: 0.5 }); },
    thump: () => { tone({ f: 120, f2: 45, d: 0.45, glide: 0.3, g: 0.35, type: "sine" }); noise({ f: 180, d: 0.18, g: 0.08, ft: "lowpass" }); },
    sweep: (o = {}) => noise({ f: o.down ? 4000 : 400, f2: o.down ? 300 : 5000, d: o.d || 0.9, a: (o.d || 0.9) * 0.6, g: o.g ?? 0.05, q: 1.4, pan: o.pan, wet: 0.3 }),
    zap: (o = {}) => { tone({ f: 1800, f2: 300, d: 0.22, g: 0.03, type: "sawtooth", filt: 2500, ft: "bandpass", q: 4, pan: o.pan, wet: 0.2 }); },
    node: (o = {}) => tone({ f: o.f || N.A5, d: 0.08, g: 0.05, type: "sine", pan: o.pan, wet: 0.2 }),
    build: (o = {}) => { noise({ f: 600, f2: 6000, d: 0.5, a: 0.3, g: 0.04, q: 2, pan: o.pan, wet: 0.25 }); tone({ f: o.f || N.D5, d: 0.25, t: 0.35, g: 0.06, type: "triangle", pan: o.pan, wet: 0.3 }); tone({ f: (o.f || N.D5) * 1.5, d: 0.25, t: 0.42, g: 0.04, type: "sine", pan: o.pan, wet: 0.3 }); },
    click: (o = {}) => { noise({ f: 3500, d: 0.03, g: 0.12, q: 3, pan: o.pan, a: 0.001 }); tone({ f: 180, f2: 90, d: 0.07, g: 0.12, pan: o.pan }); },
    tap: () => { noise({ f: 2800, d: 0.025, g: 0.045, q: 4, a: 0.001 }); tone({ f: 600, d: 0.04, g: 0.03, type: "sine" }); },
    upload: (o = {}) => [N.D5, N["F#5"], N.A5, N.D6].forEach((f, i) => tone({ f, d: 0.16, t: i * 0.07, g: 0.06, type: "triangle", pan: o.pan, wet: 0.3 })),
    play: (o = {}) => { tone({ f: N.A4, d: 0.12, g: 0.08, type: "triangle", pan: o.pan }); tone({ f: N.D5, d: 0.2, t: 0.08, g: 0.08, type: "triangle", pan: o.pan, wet: 0.3 }); },
    sparkle: (o = {}) => { const f = SCALE[(o.i || 0) % SCALE.length] * 2; tone({ f, d: 0.35, g: 0.035, type: "sine", pan: o.pan, wet: 0.6 }); tone({ f: f * 1.5, d: 0.25, t: 0.04, g: 0.02, type: "sine", pan: o.pan, wet: 0.6 }); },
    title: () => {
      tone({ f: N.D2, d: 1.8, a: 0.01, g: 0.28, type: "sine" });
      tone({ f: 90, f2: 40, d: 0.5, glide: 0.4, g: 0.3, type: "sine" });
      chord([N.D4, N.A4, N["F#5"], N.A5, N.E6], { d: 2.4, a: 0.01, g: 0.045, type: "triangle", wet: 0.7, strum: 0.025 });
      noise({ f: 6000, d: 0.5, g: 0.05, ft: "highpass", wet: 0.5 });
    },
    step: (o = {}) => tone({ f: [N.D5, N["F#5"], N.A5, N.D6][o.i || 0], d: 0.4, g: 0.07, type: "triangle", wet: 0.5 }),
    scramble: () => tone({ f: 1800 + Math.random() * 1800, d: 0.02, g: 0.02, type: "square", filt: 4000, a: 0.001 }),
    ready: () => { tone({ f: N.A5, d: 1.2, g: 0.07, type: "sine", wet: 0.6 }); tone({ f: N.D6, d: 1.4, t: 0.09, g: 0.06, type: "sine", wet: 0.6 }); tone({ f: N.A6, d: 0.9, t: 0.18, g: 0.025, type: "sine", wet: 0.7 }); },
    whoosh: () => { noise({ f: 300, f2: 6000, d: 0.8, a: 0.55, g: 0.12, q: 0.8, wet: 0.4 }); tone({ f: 110, f2: 440, d: 0.8, a: 0.5, g: 0.05, type: "sawtooth", filt: 800, filt2: 4000 }); },
    iris: () => { noise({ f: 5000, f2: 250, d: 0.9, a: 0.1, g: 0.08, q: 0.8, wet: 0.4 }); chord([N.D4, N.A4, N.D5], { d: 1.4, t: 0.5, a: 0.05, g: 0.05, type: "sine", wet: 0.6 }); },

    // entrada
    select: () => { tone({ f: N["F#5"], d: 0.14, g: 0.08, type: "triangle", wet: 0.3 }); tone({ f: N.A5, d: 0.3, t: 0.08, g: 0.08, type: "triangle", wet: 0.4 }); },
    key: (o = {}) => { noise({ f: 4000, d: 0.02, g: 0.05, q: 5, a: 0.001 }); tone({ f: SCALE[o.i || 0], d: 0.09, g: 0.05, type: "sine", wet: 0.2 }); },
    error: () => { tone({ f: 180, d: 0.13, g: 0.12, type: "square", filt: 900 }); tone({ f: 150, d: 0.2, t: 0.15, g: 0.12, type: "square", filt: 800 }); },
    success: () => [N.D5, N["F#5"], N.A5, N.D6, N["F#6"]].forEach((f, i) => tone({ f, d: 0.5, t: i * 0.06, g: 0.06, type: "triangle", wet: 0.5 })),
    view: () => { noise({ f: 800, f2: 3000, d: 0.4, a: 0.2, g: 0.05, wet: 0.3 }); tone({ f: N.A4, d: 0.5, t: 0.1, g: 0.05, wet: 0.5 }); },
    enter: () => { chord([N.D4, N["F#4"], N.A4, N.D5], { d: 1.4, a: 0.02, g: 0.045, type: "triangle", wet: 0.6, strum: 0.04 }); tone({ f: N.D2, d: 1, g: 0.18 }); },

    // workspace
    scan: (o = {}) => { noise({ f: 500, f2: 7000, d: 0.9, a: 0.7, g: 0.035, q: 3, pan: o.pan, wet: 0.2 }); tone({ f: SCALE[(o.i || 0) % 5], d: 0.3, t: 0.85, g: 0.05, type: "triangle", pan: o.pan, wet: 0.4 }); },
    hover: (o = {}) => tone({ f: 1400, d: 0.035, g: 0.02, type: "sine", pan: o.pan }),
    pill: () => tone({ f: 300, f2: 620, d: 0.3, glide: 0.12, g: 0.08, type: "sine", vib: 18, vibDepth: 30, wet: 0.2 }),
    open: () => { noise({ f: 400, f2: 4000, d: 0.45, a: 0.25, g: 0.06, wet: 0.3 }); tone({ f: N.D5, d: 0.4, t: 0.2, g: 0.05, type: "triangle", wet: 0.4 }); },
    close: () => { noise({ f: 3500, f2: 400, d: 0.35, a: 0.05, g: 0.05, wet: 0.2 }); tone({ f: N.A4, f2: N.D4, d: 0.3, g: 0.04, type: "sine" }); },
    sheet: () => { noise({ f: 300, f2: 2500, d: 0.4, a: 0.25, g: 0.05, wet: 0.2 }); tone({ f: N["F#5"], d: 0.3, t: 0.2, g: 0.04, type: "sine", wet: 0.4 }); },
    warn: () => tone({ f: N.E5, d: 0.2, g: 0.07, type: "square", filt: 1600 }),
    delete: () => { [N.A5, N["F#5"], N.D5, N.A4].forEach((f, i) => tone({ f, d: 0.2, t: i * 0.06, g: 0.05, type: "triangle", wet: 0.3 })); noise({ f: 2000, f2: 200, d: 0.4, g: 0.05 }); },
    ding: () => { tone({ f: N.D6, d: 0.5, g: 0.04, type: "sine", wet: 0.5 }); tone({ f: N.A6, d: 0.4, t: 0.05, g: 0.02, type: "sine", wet: 0.5 }); },
    count: (o = {}) => tone({ f: SCALE[Math.min(8, o.i || 0)], d: 0.06, g: 0.04, type: "triangle" }),

    // jogo (8-bit)
    shoot: () => tone({ f: 1400, f2: 220, d: 0.14, g: 0.06, type: "square", a: 0.001 }),
    march: (o = {}) => tone({ f: [98, 87.31, 77.78, 73.42][(o.i || 0) % 4], d: 0.09, g: 0.16, type: "square", filt: 600, a: 0.002 }),
    boom: () => noise({ f: 900, f2: 120, d: 0.3, g: 0.2, q: 0.8, a: 0.001 }),
    ufo: () => tone({ f: 600, d: 0.12, g: 0.04, type: "square", vib: 22, vibDepth: 160, filt: 2000 }),
    bonus: () => [N.A5, N.D6, N["F#6"], N.A6].forEach((f, i) => tone({ f, d: 0.1, t: i * 0.05, g: 0.05, type: "square", filt: 3000 })),
    die: () => { noise({ f: 2000, f2: 80, d: 1, g: 0.22, q: 0.6, ft: "lowpass", a: 0.002 }); tone({ f: 400, f2: 50, d: 0.9, g: 0.08, type: "square", filt: 900 }); },
    coin: () => { tone({ f: N.B5, d: 0.08, g: 0.07, type: "square", filt: 3500 }); tone({ f: N.E6, d: 0.35, t: 0.08, g: 0.07, type: "square", filt: 3500 }); },
    over: () => [N.D5, N.A4, N["F#4"], N.D4].forEach((f, i) => tone({ f, d: 0.3, t: i * 0.18, g: 0.07, type: "square", filt: 1800 })),
  };
  // intervalo mínimo entre repetições (ms), para não embolar
  const GAP = MOBILE
    ? { hover: 70, tick: 70, scramble: 110, tap: 60, key: 20, count: 70, march: 30, ufo: 130, zap: 60, node: 50, sparkle: 80 }
    : { hover: 70, tick: 25, scramble: 35, tap: 40, key: 20, count: 40, march: 30, ufo: 100, zap: 40, node: 30 };

  // ---------- zumbido do carregamento (segue o progresso) ----------
  let drone = null;
  const Drone = {
    start() {
      if (!ready() || drone) return;
      const t0 = ctx.currentTime;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.045, t0 + 0.8);
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 220;
      f.Q.value = 6;
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
      o1.type = o2.type = "sawtooth";
      o1.frequency.value = N.D2;
      o2.frequency.value = N.D2 * 1.505;
      o2.detune.value = 7;
      o1.connect(f); o2.connect(f);
      f.connect(g);
      route(g, { wet: 0.35 });
      o1.start(); o2.start();
      drone = { g, f, o1, o2 };
    },
    set(p) {
      if (!drone) return;
      // atualiza no máx. ~12x por segundo: menos eventos na linha de áudio
      const now = performance.now();
      if (now - (drone.at || 0) < 80) return;
      drone.at = now;
      const t = ctx.currentTime;
      drone.f.frequency.setTargetAtTime(220 + p * 2600, t, 0.08);
      drone.o1.frequency.setTargetAtTime(N.D2 * (1 + p * 0.5), t, 0.1);
      drone.o2.frequency.setTargetAtTime(N.D2 * 1.505 * (1 + p * 0.5), t, 0.1);
    },
    stop(fade = 0.6) {
      if (!drone) return;
      const { g, o1, o2 } = drone;
      const t = ctx.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(0.0001, t, fade / 4);
      o1.stop(t + fade + 0.1); o2.stop(t + fade + 0.1);
      drone = null;
    },
  };

  function play(name, opts) {
    if (!ready() || !S[name]) return;
    const now = performance.now();
    if (GAP[name] && now - (last[name] || 0) < GAP[name]) return;
    last[name] = now;
    try { S[name](opts); } catch { /* som nunca quebra a página */ }
  }
  // posição horizontal de um elemento na tela -> pan estéreo
  const panOf = (el) => {
    const r = el?.getBoundingClientRect?.();
    return r ? ((r.left + r.width / 2) / innerWidth) * 2 - 1 : 0;
  };

  // ---------- botão de som ----------
  const listeners = new Set();
  function setMuted(m) {
    muted = m;
    try { localStorage.setItem(KEY, m ? "off" : "on"); } catch { /* ok */ }
    if (master) master.gain.setTargetAtTime(m ? 0 : VOL, ctx.currentTime, 0.05);
    if (m) Drone.stop(0.2);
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

  window.SFX = { play, unlock, drone: Drone, panOf, bindToggle, get muted() { return muted; }, get voices() { return voices; } };
})();
