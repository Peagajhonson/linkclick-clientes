"use strict";

// Favela desenhada em código (sem foto de terceiros): morro de casas empilhadas, caixas d'água, fiação, janelas acesas,
// fumaça e faíscas. Um cenário por faixa, como as 4 telas do conceito: noite vermelha, noite azul com alambrado,
// pôr do sol laranja e P&B. As camadas são pré-desenhadas (uma vez por cenário) e só a paralaxe/fumaça anima.
(() => {
  const cv = document.getElementById("favela");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const SD = document.documentElement.classList.contains("sd");
  const MOBILE = matchMedia("(pointer: coarse)").matches;
  const DPR = Math.min(devicePixelRatio || 1, SD ? 1 : MOBILE ? 1.25 : 1.5);

  const CENAS = [
    { // vermelho: noite, fumaça
      sky: ["#140306", "#5e0d18", "#1a0508"], glow: "#ff2a3d", win: ["#ff5a4a", "#ffb36b", "#ff2a3d"], house: [74, 22, 30], lit: 0.16, smoke: "rgba(255,90,90,.06)", sun: null, fence: false,
    },
    { // roxo/azul: noite com lua e alambrado
      sky: ["#05071e", "#2a1a6a", "#0d0a1e"], glow: "#8a5bff", win: ["#ffcf7a", "#b66bff", "#7ab8ff"], house: [34, 32, 78], lit: 0.12, smoke: "rgba(150,120,255,.05)", sun: { x: 0.14, y: 0.3, r: 0.03, c: "#e8e4ff", halo: "rgba(160,140,255,.25)" }, fence: true,
    },
    { // laranja: pôr do sol
      sky: ["#2b0c03", "#c4410f", "#ffb347"], glow: "#ff8a1f", win: ["#ffd166", "#ff8a1f"], house: [58, 22, 12], lit: 0.06, smoke: "rgba(255,170,90,.07)", sun: { x: 0.62, y: 0.6, r: 0.07, c: "#fff1c4", halo: "rgba(255,170,80,.45)" }, fence: false, warm: true,
    },
    { // P&B
      sky: ["#060606", "#3a3a40", "#101012"], glow: "#ffffff", win: ["#f2f2f2", "#bdbdbd"], house: [56, 56, 60], lit: 0.1, smoke: "rgba(255,255,255,.05)", sun: null, fence: false, mono: true,
    },
  ];

  // gerador previsível (mesmo morro sempre)
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  let W = 0, H = 0, layers = [], cena = 0, prev = null, fade = 1, raf = 0, visible = true;
  let scrollY = 0, px = 0, tx = 0;
  const smoke = [], sparks = [];

  function rgb(a, k) { return `rgb(${Math.round(a[0] * k)},${Math.round(a[1] * k)},${Math.round(a[2] * k)})`; }

  function layer(c, depth) {
    // depth 0 = longe, 2 = perto
    const o = document.createElement("canvas");
    const ow = Math.round(W * 1.12), oh = H;
    o.width = ow; o.height = oh;
    const g = o.getContext("2d");
    seed = 11 + depth * 97;
    const base = [0.52, 0.66, 0.82][depth] * oh; // altura da encosta
    const hill = (x) => base - Math.sin((x / ow) * Math.PI * (1.2 + depth * 0.3) + depth) * oh * (0.14 - depth * 0.03) - (x / ow) * oh * 0.05 * (depth - 1);
    const shade = [0.5, 0.72, 0.95][depth];
    const scale = [0.55, 0.8, 1.15][depth] * Math.max(0.8, Math.min(1.4, ow / 1200));
    // casas em fileiras que sobem o morro
    for (let row = 0; row < 7; row++) {
      let x = -20;
      while (x < ow + 20) {
        const w = (26 + rnd() * 46) * scale;
        const h = (22 + rnd() * 40) * scale;
        const y = hill(x + w / 2) + row * 30 * scale - h + rnd() * 8;
        const k = shade * (0.75 + rnd() * 0.5) * (1 - row * 0.04);
        g.fillStyle = rgb(c.house, k * (c.warm ? 1.4 : 1));
        g.fillRect(x, y, w, oh - y);
        // reboco/tijolo: faixa mais clara no topo
        g.fillStyle = `rgba(255,255,255,${0.035 * shade})`;
        g.fillRect(x, y, w, 2 * scale);
        // janelas
        const cols = Math.max(1, Math.floor(w / (12 * scale)));
        for (let i = 0; i < cols; i++) {
          if (rnd() < 0.55) continue;
          const wx = x + 4 * scale + i * (w - 8 * scale) / cols;
          const wy = y + 6 * scale + rnd() * (h * 0.4);
          const ww = 5 * scale, wh = 6 * scale;
          if (rnd() < c.lit * (depth + 1)) {
            g.fillStyle = c.win[Math.floor(rnd() * c.win.length)];
            g.shadowColor = g.fillStyle; g.shadowBlur = SD ? 0 : 8 * scale;
          } else { g.fillStyle = "rgba(0,0,0,.55)"; g.shadowBlur = 0; }
          g.fillRect(wx, wy, ww, wh);
          g.shadowBlur = 0;
        }
        // caixa d'água e antena
        if (rnd() < 0.3) { g.fillStyle = c.mono ? "#3a3a3e" : rgb([30, 60, 110], shade * 0.7); g.fillRect(x + w * 0.2, y - 9 * scale, 12 * scale, 9 * scale); }
        if (rnd() < 0.15) { g.strokeStyle = "rgba(0,0,0,.6)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x + w * 0.7, y); g.lineTo(x + w * 0.7, y - 18 * scale); g.lineTo(x + w * 0.6, y - 14 * scale); g.stroke(); }
        x += w - 2 + rnd() * 4;
      }
    }
    // fiação no plano da frente
    if (depth === 2) {
      g.strokeStyle = "rgba(0,0,0,.75)";
      g.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) {
        const y0 = oh * (0.42 + rnd() * 0.2), y1 = oh * (0.4 + rnd() * 0.22);
        g.beginPath(); g.moveTo(-10, y0); g.quadraticCurveTo(ow / 2, Math.max(y0, y1) + 40 + rnd() * 60, ow + 10, y1); g.stroke();
      }
      // poste
      g.fillStyle = "rgba(0,0,0,.85)";
      g.fillRect(ow * 0.18, oh * 0.36, 5, oh);
      g.fillRect(ow * 0.18 - 16, oh * 0.38, 37, 4);
    }
    return o;
  }

  function sky(c) {
    const o = document.createElement("canvas");
    o.width = W; o.height = H;
    const g = o.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, c.sky[0]); gr.addColorStop(0.55, c.sky[1]); gr.addColorStop(1, c.sky[2]);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (c.sun) {
      const sx = c.sun.x * W, sy = c.sun.y * H, r = c.sun.r * Math.max(W, H);
      const halo = g.createRadialGradient(sx, sy, r * 0.5, sx, sy, r * 6);
      halo.addColorStop(0, c.sun.halo); halo.addColorStop(1, "transparent");
      g.fillStyle = halo; g.fillRect(0, 0, W, H);
      g.fillStyle = c.sun.c; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill();
    }
    // brilho da cidade atrás do morro
    const gl = g.createRadialGradient(W * 0.5, H * 0.62, 0, W * 0.5, H * 0.62, W * 0.7);
    gl.addColorStop(0, c.glow + "44"); gl.addColorStop(1, "transparent");
    g.fillStyle = gl; g.fillRect(0, 0, W, H);
    // estrelas nas noites
    if (!c.warm) { g.fillStyle = "rgba(255,255,255,.5)"; seed = 5; for (let i = 0; i < 70; i++) g.fillRect(rnd() * W, rnd() * H * 0.45, 1.2, 1.2); }
    return o;
  }

  function fence() {
    const o = document.createElement("canvas");
    o.width = W; o.height = H;
    const g = o.getContext("2d");
    g.strokeStyle = "rgba(170,180,255,.18)";
    g.lineWidth = 1.2 * DPR;
    const s = 26 * DPR;
    for (let x = -H; x < W + H; x += s) {
      g.beginPath(); g.moveTo(x, H * 0.55); g.lineTo(x + H * 0.45, H); g.stroke();
      g.beginPath(); g.moveTo(x, H); g.lineTo(x + H * 0.45, H * 0.55); g.stroke();
    }
    g.fillStyle = "rgba(120,130,200,.35)";
    g.fillRect(0, H * 0.55, W, 3 * DPR);
    return o;
  }

  function build(i) {
    const c = CENAS[i];
    return { c, sky: sky(c), layers: [layer(c, 0), layer(c, 1), layer(c, 2)], fence: c.fence ? fence() : null };
  }

  function size() {
    const w = Math.round(innerWidth * DPR), h = Math.round(innerHeight * DPR);
    if (w === W && Math.abs(h - H) < 120 * DPR && layers.length) return; // barra do celular aparecendo não refaz
    W = w; H = h; cv.width = W; cv.height = H;
    layers = [build(cena)];
    prev = null;
  }

  function draw(set, alpha, t) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(set.sky, 0, 0);
    const sp = scrollY * DPR;
    set.layers.forEach((L, d) => {
      const par = [0.04, 0.1, 0.2][d];
      const ox = -W * 0.06 + tx * W * 0.012 * (d + 1);
      ctx.drawImage(L, ox, -sp * par + (d === 2 ? H * 0.02 : 0));
    });
    if (set.fence) ctx.drawImage(set.fence, 0, -sp * 0.28);
    ctx.globalAlpha = 1;
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (!visible) return;
    tx += (px - tx) * 0.05;
    ctx.clearRect(0, 0, W, H);
    const cur = layers[0];
    if (prev && fade < 1) { draw(prev, 1, t); fade = Math.min(1, fade + 0.03); draw(cur, fade, t); if (fade >= 1) prev = null; }
    else draw(cur, 1, t);
    // fumaça
    ctx.globalCompositeOperation = "lighter";
    smoke.forEach((s) => {
      s.x += s.vx; s.y += s.vy; s.a += 0.002;
      if (s.y < -s.r || s.a > 1) { s.x = Math.random() * W; s.y = H * (0.5 + Math.random() * 0.4); s.a = 0; }
      const op = Math.sin(s.a * Math.PI);
      const gr = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      gr.addColorStop(0, cur.c.smoke.replace(/[\d.]+\)$/, (m) => (parseFloat(m) * op * 1.6).toFixed(3) + ")"));
      gr.addColorStop(1, "transparent");
      ctx.fillStyle = gr; ctx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    });
    // faíscas (pulsam com o grave se o player expôs o nível)
    const bass = window.MG ? window.MG.bass : 0;
    ctx.fillStyle = cur.c.glow;
    sparks.forEach((p) => {
      p.y -= p.v * (1 + bass * 3); p.x += Math.sin((t + p.o) / 700) * 0.3;
      if (p.y < 0) { p.y = H; p.x = Math.random() * W; }
      ctx.globalAlpha = 0.25 + bass * 0.6;
      ctx.fillRect(p.x, p.y, p.s, p.s);
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function init() {
    size();
    const nS = SD ? 4 : MOBILE ? 6 : 10;
    for (let i = 0; i < nS; i++) smoke.push({ x: Math.random() * W, y: H * (0.4 + Math.random() * 0.6), r: (140 + Math.random() * 220) * DPR, vx: (Math.random() - 0.5) * 0.25, vy: -0.25 - Math.random() * 0.3, a: Math.random() });
    const nP = SD ? 12 : MOBILE ? 22 : 40;
    for (let i = 0; i < nP; i++) sparks.push({ x: Math.random() * W, y: Math.random() * H, v: (0.2 + Math.random() * 0.6) * DPR, s: (1 + Math.random() * 1.8) * DPR, o: Math.random() * 5000 });
    raf = requestAnimationFrame(frame);
  }

  addEventListener("scroll", () => { scrollY = window.scrollY; }, { passive: true });
  addEventListener("resize", () => size());
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") px = e.clientX / innerWidth - 0.5; }, { passive: true });
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; });

  window.Favela = {
    set(i) {
      i = ((i % CENAS.length) + CENAS.length) % CENAS.length;
      if (i === cena) return;
      cena = i;
      prev = layers[0];
      layers = [build(i)];
      fade = 0;
    },
  };
  init();
})();
