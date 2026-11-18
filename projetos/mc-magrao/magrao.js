"use strict";

// MC Magrão — player com troca de clima por faixa, cubo 3D que pulsa com o grave, abertura de rua e motion de rolagem.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const FAIXAS = window.MAGRAO_FAIXAS || [];
  const SFX = window.SFX || { play() {}, onUnlock() {}, bindToggle() {}, onMute() {}, panOf: () => 0, get ctx() { return null; }, get muted() { return false; }, setMuted() {} };
  const SD = root.classList.contains("sd");
  const DPR = Math.min(devicePixelRatio || 1, SD ? 1 : matchMedia("(pointer: coarse)").matches ? 1.5 : 2);
  const hasGsap = !!window.gsap;
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const ICON_PLAY = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';

  const toastEl = $("#toast");
  let toastT = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("on"), 2600);
  }

  // ================= PAPEL RASGADO =================
  // borda serrilhada própria para cada recorte (sempre a mesma por elemento)
  let sd0 = 7;
  const r0 = () => ((sd0 = (sd0 * 16807) % 2147483647) / 2147483647);
  function torn(amp) {
    const p = [];
    for (let x = 0; x <= 100; x += 4) p.push(`${x}% ${(r0() * amp).toFixed(2)}%`);
    for (let y = 0; y <= 100; y += 5) p.push(`${(100 - r0() * amp * 0.8).toFixed(2)}% ${y}%`);
    for (let x = 100; x >= 0; x -= 4) p.push(`${x}% ${(100 - r0() * amp).toFixed(2)}%`);
    for (let y = 100; y >= 0; y -= 5) p.push(`${(r0() * amp * 0.8).toFixed(2)}% ${y}%`);
    return `polygon(${p.join(",")})`;
  }
  $$("[data-torn]").forEach((el) => { el.style.clipPath = torn(el.classList.contains("paper") ? 9 : 2.6); });
  $$("[data-rip]").forEach((el) => {
    const p = ["0% 50%"];
    for (let x = 0; x <= 100; x += 2) p.push(`${x}% ${(20 + r0() * 30).toFixed(1)}%`);
    for (let x = 100; x >= 0; x -= 2.5) p.push(`${x}% ${(60 + r0() * 30).toFixed(1)}%`);
    el.style.clipPath = `polygon(${p.join(",")})`;
  });

  // ================= GALERIA (Instagram) =================
  const GAL = window.MAGRAO_GALERIA || [];
  if (GAL.length) {
    const gal = $("#gal");
    gal.innerHTML = GAL.map((g, i) => `<figure style="--r:${(i % 2 ? 1 : -1) * (1 + (i % 3))}deg" data-rise>${g.video
      ? `<video src="${g.video}" poster="${g.src}" muted loop playsinline preload="none"></video>`
      : `<img src="${g.src}" alt="${g.legenda || "MC Magrão"}" loading="lazy" />`}${g.legenda ? `<figcaption>${g.legenda}</figcaption>` : ""}</figure>`).join("");
    $("#galeria").hidden = false;
    const io = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause(); }));
    $$("video", gal).forEach((v) => io.observe(v));
    // foto em tela cheia: toca para abrir, toca de novo (ou Esc) para fechar
    const lb = document.createElement("div");
    lb.className = "lb";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-label", "Foto ampliada");
    lb.innerHTML = '<img alt="" /><p></p><button class="icon-btn lb-x" type="button" aria-label="Fechar">✕</button>';
    document.body.appendChild(lb);
    const lbImg = $("img", lb), lbCap = $("p", lb);
    const close = () => lb.classList.remove("on");
    $$("figure", gal).forEach((fig, i) => {
      if (GAL[i].video) return;
      fig.tabIndex = 0;
      fig.setAttribute("role", "button");
      const open = () => {
        SFX.play("tap");
        lbImg.src = GAL[i].src;
        lbImg.alt = GAL[i].legenda || "MC Magrão";
        lbCap.textContent = GAL[i].legenda || "";
        lb.classList.add("on");
      };
      fig.addEventListener("click", open);
      fig.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
    lb.addEventListener("click", close);
    addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }

  // ================= LISTAS (dock do hero + trilho) =================
  const dock = $("#dock-list");
  const rail = $("#rail");
  // modo de ouvir (veio do conceito v5): melhores trechos ou faixas inteiras; as salvas ficam no aparelho
  let mode = "clip";
  try { if (localStorage.getItem("mg-modo") === "full") mode = "full"; } catch { /* ok */ }
  const full = (f) => mode === "full" && !!f.inteira;
  const srcOf = (f) => (full(f) ? f.inteira : f.audio);
  const durOf = (f) => (full(f) ? f.durInteira : f.dur);
  const ondaOf = (f) => (full(f) ? f.ondaInteira : f.onda);
  const ofsOf = (f) => (full(f) ? f.ofs || 0 : 0);
  let salvas = [];
  try { salvas = JSON.parse(localStorage.getItem("mg-salvas") || "[]"); } catch { /* ok */ }
  const isSaved = (f) => salvas.includes(f.id);
  function paintCard(card, f) {
    const onda = ondaOf(f), bars = [];
    for (let k = 0; k < onda.length; k += 2) bars.push(`<i style="height:${Math.max(8, (onda[k] + (onda[k + 1] || 0)) / 2)}%"></i>`);
    $(".tr-wave", card).innerHTML = bars.join("");
    $(".tr-dur", card).textContent = fmt(durOf(f));
    card.classList.toggle("saved", isSaved(f));
  }
  FAIXAS.forEach((f, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<button class="dock-row" type="button" data-i="${i}" style="--row-c:${f.cor}">
        <img src="${f.capa}" alt="" width="48" height="48" />
        <span class="dr-t"><b>${f.titulo}</b><small>MC Magrão · ${f.tag}</small></span>
        <span class="dr-p">${ICON_PLAY}<span class="bars"><i></i><i></i><i></i></span></span>
      </button>`;
    if (dock) dock.appendChild(li);
    // discografia do hero: capa toca a faixa (o clique global em [data-i] cuida do play)
    const dg = document.createElement("button");
    dg.type = "button";
    dg.className = "dg-b";
    dg.dataset.i = i;
    dg.style.setProperty("--c", f.cor);
    dg.setAttribute("aria-label", `Tocar ${f.titulo}`);
    dg.innerHTML = `<img src="${f.capa}" alt="" width="96" height="96" loading="lazy" /><span class="dg-n">${String(i + 1).padStart(2, "0")}</span><span class="dg-eq" aria-hidden="true"><i></i><i></i><i></i></span>`;
    $("#dg").appendChild(dg);

    const card = document.createElement("button");
    card.type = "button";
    card.className = "track";
    card.dataset.i = i;
    card.setAttribute("role", "listitem");
    card.style.setProperty("--c", f.cor);
    card.innerHTML = `<div class="tr-cover"><img src="${f.capa}" alt="" loading="lazy" width="640" height="640" />
        <span class="tr-num">${String(i + 1).padStart(2, "0")}</span><span class="tr-tag">${f.tag}</span><span class="tr-heart" aria-hidden="true">♥</span>
        <span class="tr-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path class="i-play" d="M7 4v16l13-8z"/><path class="i-pause" d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg></span></div>
      <div class="tr-meta"><b>${f.titulo}</b><span class="tr-dur"></span></div>
      <p class="tr-quote">“${f.frase}”</p>
      <div class="tr-wave" aria-hidden="true"></div>`;
    paintCard(card, f);
    card.setAttribute("aria-label", `Tocar ${f.titulo}`);
    rail.appendChild(card);
  });

  // ================= PLAYER =================
  const audio = $("#audio");
  let cur = -1, analyser = null, freq = null, wired = false;
  const plTitle = $("#pl-title"), plCover = $("#pl-cover"), plTime = $("#pl-time");
  const wave = $("#pl-wave"), wc = $("#pl-canvas"), wx = wc.getContext("2d");
  let accent = getComputedStyle(root).getPropertyValue("--a").trim() || "#ff2a3d";

  function wire() {
    if (wired) return;
    const ctx = SFX.ctx;
    if (!ctx) return;
    try {
      const src = ctx.createMediaElementSource(audio);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.78;
      freq = new Uint8Array(analyser.frequencyBinCount);
      src.connect(analyser).connect(ctx.destination);
      wired = true;
    } catch { /* sem analisador: toca do mesmo jeito */ }
  }
  SFX.onMute((m) => { audio.muted = m; });
  audio.muted = SFX.muted;

  function setTrack(i, { play = false, fx = true } = {}) {
    i = (i + FAIXAS.length) % FAIXAS.length;
    const f = FAIXAS[i];
    const changed = i !== cur;
    cur = i;
    if (changed) {
      audio.src = srcOf(f);
      plTitle.textContent = f.titulo;
      plCover.src = f.capa;
      $("#hc-now").textContent = f.titulo;
      $("#arena-title").textContent = f.titulo;
      plTime.textContent = `0:00 / ${fmt(durOf(f))}`;
      lyrIdx = -2;
      paintSave();
      $$(".dock-row, .dg-b").forEach((b) => b.classList.toggle("on", +b.dataset.i === i));
      $$(".track").forEach((b) => { b.classList.toggle("on", +b.dataset.i === i); $$(".tr-wave i", b).forEach((x) => x.classList.remove("p")); });
      theme(f, fx);
    }
    if (play) start();
    drawWave();
  }
  function start() {
    SFX.unlock();
    wire();
    if (SFX.muted) SFX.setMuted(false);
    const p = audio.play();
    if (p && p.catch) p.catch(() => toast("Toque de novo para tocar."));
  }
  function toggle() {
    if (cur < 0) return setTrack(0, { play: true, fx: false });
    audio.paused ? start() : audio.pause();
  }
  // ---- trecho x faixa inteira ----
  const segBtns = $$(".seg button");
  function seekWhenReady(t) {
    if (audio.readyState >= 1) { try { audio.currentTime = t; } catch { /* ok */ } return; }
    audio.addEventListener("loadedmetadata", () => { try { audio.currentTime = t; } catch { /* ok */ } }, { once: true });
    audio.preload = "metadata";
    audio.load();
  }
  function plSub() {
    const f = FAIXAS[Math.max(0, cur)];
    $("#pl-sub").textContent = `MC Magrão · ${f && full(f) ? "faixa inteira" : "trecho"}`;
  }
  function paintMode() {
    root.classList.toggle("modo-full", mode === "full");
    segBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
  }
  function setMode(m) {
    if (m === mode) return;
    const f = FAIXAS[cur], was = !!f && !audio.paused;
    // continua do mesmo ponto da música: trecho → inteira soma o início do trecho
    let t = f ? (m === "full" ? audio.currentTime + (f.ofs || 0) : audio.currentTime - (f.ofs || 0)) : 0;
    mode = m;
    try { localStorage.setItem("mg-modo", m); } catch { /* ok */ }
    paintMode();
    $$(".track").forEach((c) => paintCard(c, FAIXAS[+c.dataset.i]));
    SFX.play("tap");
    toast(m === "full" ? "Faixas inteiras. Do começo ao fim." : "Melhores trechos. Só a parte forte.");
    if (!f) return plSub();
    if (t < 0 || t > durOf(f)) t = 0;
    audio.src = srcOf(f);
    seekWhenReady(t);
    plTime.textContent = `${fmt(t)} / ${fmt(durOf(f))}`;
    plSub();
    lyrIdx = -2;
    if (was) start();
    drawWave();
  }
  segBtns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  paintMode();

  // ---- salvas (coração do player) + filtro do trilho ----
  const saveBtn = $("#pl-save");
  let filtro = "all";
  function paintSave() {
    const f = FAIXAS[Math.max(0, cur)], on = !!f && isSaved(f);
    saveBtn.setAttribute("aria-pressed", String(on));
    saveBtn.setAttribute("aria-label", `${on ? "Tirar das salvas" : "Salvar"} ${f ? f.titulo : ""}`);
    $("#salvas-n").textContent = String(salvas.length).padStart(2, "0");
    plSub();
  }
  function applyFilter() {
    $$(".track").forEach((c) => { c.hidden = filtro === "saved" && !isSaved(FAIXAS[+c.dataset.i]); });
    $("#no-saved").hidden = !(filtro === "saved" && !salvas.length);
  }
  saveBtn.addEventListener("click", () => {
    const f = FAIXAS[Math.max(0, cur)];
    if (!f) return;
    salvas = isSaved(f) ? salvas.filter((x) => x !== f.id) : [...salvas, f.id];
    try { localStorage.setItem("mg-salvas", JSON.stringify(salvas)); } catch { /* ok */ }
    SFX.play(isSaved(f) ? "ding" : "tap");
    if (hasGsap) gsap.fromTo(saveBtn, { scale: 0.7 }, { scale: 1, duration: 0.6, ease: "elastic.out(1,.4)" });
    toast(isSaved(f) ? `${f.titulo} tá nas salvas.` : `${f.titulo} saiu das salvas.`);
    paintSave();
    $$(".track").forEach((c) => paintCard(c, FAIXAS[+c.dataset.i]));
    applyFilter();
  });
  $$(".lib-tabs button").forEach((b) => b.addEventListener("click", () => {
    filtro = b.dataset.filtro;
    $$(".lib-tabs button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    SFX.play("tap");
    applyFilter();
  }));
  paintSave();

  // refrão: toca o Pião direto no "elas quer entrar na Volvo"
  $("#refrao-play").addEventListener("click", () => {
    setTrack(0, { play: true });
    seekWhenReady(22.2 + ofsOf(FAIXAS[0]));
  });

  audio.addEventListener("play", () => root.classList.add("playing"));
  audio.addEventListener("pause", () => root.classList.remove("playing"));
  audio.addEventListener("ended", () => setTrack(cur + 1, { play: true }));
  audio.addEventListener("error", () => { if (audio.src) toast("Não deu para carregar o som. Confere a conexão."); });
  audio.addEventListener("timeupdate", () => {
    const f = FAIXAS[cur];
    if (!f) return;
    const d = audio.duration || durOf(f);
    plTime.textContent = `${fmt(audio.currentTime)} / ${fmt(d)}`;
    wave.setAttribute("aria-valuenow", String(Math.round((audio.currentTime / d) * 100)));
    const card = $(`.track[data-i="${cur}"]`);
    if (card) {
      const bars = $$(".tr-wave i", card);
      const n = Math.floor((audio.currentTime / d) * bars.length);
      bars.forEach((b, k) => b.classList.toggle("p", k < n));
    }
  });

  // ================= LETRA AO VIVO (faixa com "letra" em faixas.js) =================
  const lyricEl = $("#lyric");
  let lyrIdx = -2;
  function showLyric(txt, kind) {
    lyricEl.classList.toggle("hook", !!kind);
    lyricEl.innerHTML = txt.split(" ").map((w) => `<span class="wd">${w}</span>`).join(" ");
    if (hasGsap) gsap.fromTo($$(".wd", lyricEl), { yPercent: 80, opacity: 0, rotate: 5 }, { yPercent: 0, opacity: 1, rotate: 0, duration: 0.45, stagger: 0.05, ease: "back.out(2)" });
    if (kind === 2) FX.volvo(true);
  }
  audio.addEventListener("timeupdate", () => {
    const f = FAIXAS[cur];
    if (!f) return;
    if (!f.letra) {
      if (lyrIdx !== -1) { lyrIdx = -1; lyricEl.classList.remove("hook"); lyricEl.textContent = `“${f.frase}”`; }
      return;
    }
    // no modo faixa inteira a letra é só do trecho: fora dele mostra o nome
    const t = audio.currentTime - ofsOf(f);
    let k = -1;
    if (t >= 0 && t <= f.dur) for (let j = 0; j < f.letra.length; j++) if (t >= f.letra[j][0]) k = j;
    if (k !== lyrIdx) {
      lyrIdx = k;
      if (k >= 0) showLyric(f.letra[k][1], f.letra[k][2]);
      else { lyricEl.classList.remove("hook"); lyricEl.textContent = `♪ ${f.titulo}`; }
    }
  });

  function drawWave() {
    const r = wc.getBoundingClientRect();
    if (!r.width) return;
    const w = Math.round(r.width * DPR), h = Math.round(r.height * DPR);
    if (wc.width !== w || wc.height !== h) { wc.width = w; wc.height = h; }
    wx.clearRect(0, 0, w, h);
    const f = FAIXAS[Math.max(0, cur)];
    if (!f) return;
    const onda = ondaOf(f), n = onda.length, gap = 2 * DPR, bw = Math.max(1, (w - gap * (n - 1)) / n);
    const prog = audio.duration ? audio.currentTime / audio.duration : 0;
    let live = 0;
    if (analyser && !audio.paused) { analyser.getByteFrequencyData(freq); live = freq[3] / 255; }
    for (let k = 0; k < n; k++) {
      const played = k / n < prog;
      const bh = Math.max(2 * DPR, (onda[k] / 100) * h * (played && Math.abs(k / n - prog) < 0.05 ? 0.85 + live * 0.3 : 0.85));
      wx.fillStyle = played ? accent : "rgba(255,255,255,.22)";
      wx.fillRect(k * (bw + gap), (h - bh) / 2, bw, bh);
    }
  }
  function seek(e) {
    const r = wave.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    if (cur < 0) setTrack(0, { fx: false });
    const d = audio.duration || durOf(FAIXAS[cur]);
    try { audio.currentTime = p * d; } catch { /* metadata ainda não chegou */ }
    if (audio.paused) start();
  }
  wave.addEventListener("pointerdown", (e) => { wave.setPointerCapture(e.pointerId); seek(e); });
  wave.addEventListener("pointermove", (e) => { if (e.buttons) seek(e); });
  wave.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") audio.currentTime = Math.min((audio.duration || 30) - 0.1, audio.currentTime + 5);
    if (e.key === "ArrowLeft") audio.currentTime = Math.max(0, audio.currentTime - 5);
  });

  $("#pl-play").addEventListener("click", toggle);
  $("#big-play").addEventListener("click", toggle);
  $("#hero-play").addEventListener("click", () => { cur < 0 ? setTrack(0, { play: true, fx: false }) : start(); });
  $("#side-play").addEventListener("click", () => { SFX.play("tap"); toggle(); });
  $("#side-next").addEventListener("click", () => { SFX.play("tap"); setTrack(cur + 1, { play: true }); });
  $("#final-play").addEventListener("click", () => { cur === 0 ? (audio.currentTime = 0, start()) : setTrack(0, { play: true }); });
  $("#share").addEventListener("click", async () => {
    const data = { title: "MC Magrão · 011", text: "Escuta Pião de Volvo do MC Magrão", url: location.href.split("?")[0] };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(data.url); toast("Link copiado. Manda pros parça."); }
    } catch { /* cancelou */ }
  });
  $("#pl-prev").addEventListener("click", () => { SFX.play("tap"); setTrack(cur - 1, { play: true }); });
  $("#pl-next").addEventListener("click", () => { SFX.play("tap"); setTrack(cur + 1, { play: true }); });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-i]");
    if (!b) return;
    const i = +b.dataset.i;
    if (i === cur) toggle();
    else setTrack(i, { play: true });
  });
  SFX.bindToggle($("#snd"));

  // ================= TROCA DE CLIMA =================
  const wipeSvg = $("#wipe"), wipePath = $("#wipe-path");
  // faixa de pincel com bordas irregulares
  (() => {
    let d = "M30 -5 ";
    for (let y = -5; y <= 105; y += 5) d += `L${30 + Math.random() * 6} ${y} `;
    for (let y = 105; y >= -5; y -= 5) d += `L${66 + Math.random() * 6} ${y} `;
    wipePath.setAttribute("d", d + "Z");
  })();
  function theme(f, fx) {
    const apply = () => {
      if (window.Favela) window.Favela.set(f.cena ?? FAIXAS.indexOf(f));
      if (hasGsap) gsap.to(root, { "--a": f.cor, "--a2": f.cor2, duration: 0.7, ease: "power2.out", onUpdate: () => { accent = getComputedStyle(root).getPropertyValue("--a").trim(); } });
      else { root.style.setProperty("--a", f.cor); root.style.setProperty("--a2", f.cor2); }
      accent = f.cor;
      const mt = document.querySelector('meta[name="theme-color"]');
      if (mt) mt.content = "#0a0a0c";
    };
    if (!fx || !hasGsap) return apply();
    SFX.play("swap");
    wipePath.style.fill = f.cor;
    gsap.timeline()
      .set(wipeSvg, { xPercent: -110, skewX: -12, opacity: 1 })
      .to(wipeSvg, { xPercent: 0, duration: 0.28, ease: "power3.in" })
      .add(apply)
      .to(wipeSvg, { xPercent: 115, duration: 0.42, ease: "power3.out" })
      .set(wipeSvg, { opacity: 0 });
    gsap.fromTo("#stg-cut", { scale: 1.06, y: 10 }, { scale: 1, y: 0, duration: 0.9, ease: "elastic.out(1,.5)" });
  }

  // ================= CUBO + VISUALIZADOR =================
  const arena = $("#arena"), cube = $("#cube"), core = $(".core"), viz = $("#viz"), vx = viz.getContext("2d");
  const floorRing = $(".floor i");
  let rx = -14, ry = 30, vy = 22, vxr = 0, drag = null, inView = false, bass = 0, raf = 0, lastT = 0;
  arena.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    drag = { x: e.clientX, y: e.clientY, t: performance.now() };
    arena.setPointerCapture(e.pointerId);
    SFX.play("tick");
  });
  arena.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const dt = Math.max(16, performance.now() - drag.t);
    ry += dx * 0.45; rx = Math.max(-60, Math.min(40, rx - dy * 0.3));
    vy = (dx * 0.45) / dt * 1000; vxr = 0;
    drag = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (Math.abs(dx) > 6) SFX.play("tick");
  });
  const endDrag = () => { drag = null; };
  arena.addEventListener("pointerup", endDrag);
  arena.addEventListener("pointercancel", endDrag);

  function sizeViz() {
    const r = arena.getBoundingClientRect();
    viz.width = Math.round(r.width * DPR); viz.height = Math.round(r.height * DPR);
  }
  addEventListener("resize", () => { sizeViz(); drawWave(); });
  sizeViz();

  // barras de áudio no rodapé (como na referência)
  window.MG = { bass: 0 };
  const foot = $("#eq-foot"), fx2 = foot.getContext("2d");
  let footIn = false;
  new IntersectionObserver(([e]) => {
    footIn = e.isIntersecting;
    if (footIn) { const r = foot.getBoundingClientRect(); foot.width = Math.round(r.width * DPR); foot.height = Math.round(r.height * DPR); }
  }).observe(foot);
  const NB = SD ? 40 : 72, fl = new Float32Array(NB);
  function drawFoot(t, playing) {
    const w = foot.width, h = foot.height, bw = w / NB;
    fx2.clearRect(0, 0, w, h);
    fx2.fillStyle = accent;
    for (let k = 0; k < NB; k++) {
      const m = Math.abs(k - NB / 2) / (NB / 2);
      const bin = Math.floor(2 + m * 70);
      const target = playing ? freq[bin] / 255 : 0.08 + 0.06 * Math.sin(t / 500 + k * 0.7);
      fl[k] += (target - fl[k]) * 0.3;
      const bh = Math.max(2, fl[k] * h);
      fx2.globalAlpha = 0.35 + fl[k] * 0.65;
      fx2.fillRect(k * bw + bw * 0.2, h - bh, bw * 0.6, bh);
    }
    fx2.globalAlpha = 1;
  }

  const N = SD ? 48 : 84;
  const levels = new Float32Array(N);
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - (lastT || t)) / 1000);
    lastT = t;
    const playing = !audio.paused && analyser;
    if (playing) analyser.getByteFrequencyData(freq);
    // grave = média das primeiras faixas
    let b = 0;
    if (playing) { for (let k = 1; k < 6; k++) b += freq[k]; b = b / (5 * 255); }
    bass += ((playing ? Math.pow(b, 2.2) : 0) - bass) * 0.35;
    window.MG.bass = bass;
    if (heroVis) stg.style.scale = String(1 + bass * 0.035);
    if (footIn) drawFoot(t, playing);

    if (inView) {
      // inércia: volta devagar para o giro automático
      if (!drag) { vy += ((playing ? 34 : 18) - vy) * Math.min(1, dt * 1.6); ry += vy * dt; rx += (-14 - rx) * Math.min(1, dt * 0.8); }
      const s = 1 + bass * 0.16;
      cube.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) scale3d(${s},${s},${s})`;
      core.style.transform = `rotateY(${-ry}deg) rotateX(${-rx}deg)`;
      floorRing.style.transform = `scale(${1 + bass * 0.25})`;
      floorRing.style.opacity = String(0.55 + bass * 0.45);

      // visualizador radial
      const w = viz.width, h = viz.height, cx = w / 2, cy = h * 0.42, R = Math.min(w, h) * 0.3;
      vx.clearRect(0, 0, w, h);
      vx.lineCap = "round";
      vx.strokeStyle = accent;
      vx.shadowColor = accent;
      vx.shadowBlur = SD ? 0 : 14 * DPR;
      vx.lineWidth = Math.max(2, 3.2 * DPR);
      for (let k = 0; k < N; k++) {
        const bin = Math.floor(2 + (k % (N / 2)) * ((freq ? freq.length * 0.55 : 60) / (N / 2)));
        const target = playing ? freq[bin] / 255 : 0.12 + 0.08 * Math.sin(t / 600 + k * 0.5);
        levels[k] += (target - levels[k]) * 0.3;
        const a = (k / N) * Math.PI * 2 + t / 9000;
        const r1 = R, r2 = R + 8 * DPR + levels[k] * R * 0.75;
        vx.globalAlpha = 0.35 + levels[k] * 0.65;
        vx.beginPath();
        vx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        vx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        vx.stroke();
      }
      vx.globalAlpha = 1;
    }
    if (!audio.paused) drawWave();
  }
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { rootMargin: "100px" }).observe(arena);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) { lastT = 0; raf = requestAnimationFrame(frame); }
  });
  raf = requestAnimationFrame(frame);

  // ================= PALCO DO HERO: fumaça e o letreiro do refrão =================
  const stg = $("#stg"), cut = $("#stg-cut"), over = $(".stg-over"), fxc = $("#stg-fx"), fctx = fxc.getContext("2d");
  const hook = $("#stg-hook");
  let heroVis = true;
  new IntersectionObserver(([e]) => { heroVis = e.isIntersecting; if (!heroVis) stg.style.scale = "1"; }).observe($("#stage"));
  // fumaça: um sprite desenhado uma vez, carimbado com transparência
  const puff = document.createElement("canvas");
  puff.width = puff.height = 64;
  (() => { const p = puff.getContext("2d"), g = p.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(235,235,240,.9)"); g.addColorStop(.5, "rgba(220,220,228,.35)"); g.addColorStop(1, "rgba(220,220,228,0)"); p.fillStyle = g; p.fillRect(0, 0, 64, 64); })();
  const puffs = [];
  let fxRaf = 0, fxLast = 0;
  function sizeFx() { const r = over.getBoundingClientRect(); fxc.width = Math.round(r.width * DPR); fxc.height = Math.round(r.height * DPR); }
  sizeFx();
  addEventListener("resize", sizeFx);
  // x, y em pixels do palco (CSS)
  function smoke(x, y, n, spread = 1, up = 1) {
    for (let i = 0; i < n && puffs.length < (SD ? 40 : 90); i++) {
      puffs.push({ x: x * DPR, y: y * DPR, vx: (Math.random() - 0.5) * 160 * spread * DPR, vy: (-30 - Math.random() * 70) * up * DPR, r: (12 + Math.random() * 16) * DPR, life: 0, max: 1 + Math.random() * 1.1 });
    }
    if (!fxRaf) { fxLast = 0; fxRaf = requestAnimationFrame(fxLoop); }
  }
  function fxLoop(t) {
    const dt = Math.min(0.05, (t - (fxLast || t)) / 1000);
    fxLast = t;
    fctx.clearRect(0, 0, fxc.width, fxc.height);
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.life += dt;
      if (p.life > p.max) { puffs.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.r += 34 * DPR * dt;
      fctx.globalAlpha = (1 - p.life / p.max) * 0.6;
      fctx.drawImage(puff, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    fctx.globalAlpha = 1;
    fxRaf = puffs.length ? requestAnimationFrame(fxLoop) : 0;
  }
  const ov = () => over.getBoundingClientRect();
  let busy = {};
  const FX = {
    // "elas quer entrar na Volvooo": letreiro cromado bate no palco
    volvo(fromLyric) {
      if (busy.volvo || !hasGsap) return;
      busy.volvo = true;
      hook.innerHTML = "Elas quer entrar <em>na Volvooo</em>";
      const r = ov();
      gsap.timeline({ onComplete: () => { busy.volvo = false; } })
        .fromTo(hook, { opacity: 0, scale: 2.4, rotate: -8 }, { opacity: 1, scale: 1, rotate: -4, duration: 0.35, ease: "back.out(2.2)" })
        .call(() => { SFX.play("stamp"); smoke(r.width * 0.2, r.height * 0.85, 8, 1.4, 0.4); smoke(r.width * 0.8, r.height * 0.85, 8, 1.4, 0.4); })
        .fromTo(".bento", { x: 0 }, { keyframes: { x: [-8, 7, -5, 3, 0] }, duration: 0.35, ease: "none" }, "<")
        .to(hook, { opacity: 0, y: -20, duration: 0.5, ease: "power2.in" }, "+=2.4")
        .set(hook, { y: 0 });
    },
  };

  // ================= NAV EM PÍLULA (morph) =================
  const pills = $(".pills"), ind = $(".pill-ind");
  const links = $$(".pills a");
  function moveInd(a, instant) {
    if (!a || !pills.offsetParent) return;
    links.forEach((l) => l.classList.toggle("on", l === a));
    const x = a.offsetLeft, w = a.offsetWidth;
    if (!hasGsap || instant) { ind.style.left = x + "px"; ind.style.width = w + "px"; return; }
    const cx = parseFloat(ind.style.left) || 0, cw = parseFloat(ind.style.width) || w;
    const l = Math.min(x, cx), r = Math.max(x + w, cx + cw);
    gsap.timeline({ overwrite: true })
      .to(ind, { left: l, width: r - l, scaleY: 0.86, duration: 0.18, ease: "power2.in" })
      .to(ind, { left: x, width: w, scaleY: 1, duration: 0.6, ease: "elastic.out(1,.6)" });
  }
  links.forEach((a) => a.addEventListener("click", () => { SFX.play("tap", { pan: SFX.panOf(a) }); moveInd(a); }));

  // ================= ABERTURA =================
  const intro = $("#intro");
  const introOn = root.classList.contains("intro-on");
  let introDone = !introOn;
  function endIntro() {
    if (introDone) return;
    introDone = true;
    clearTimeout(window.__mgFailsafe);
    try { sessionStorage.setItem("mg-intro", "1"); } catch { /* ok */ }
    scrollTo(0, 0);
    root.classList.remove("intro-on");
    heroIn();
  }
  SFX.onUnlock(() => {
    const hint = $("#intro-hint");
    if (hint) hint.style.display = "none";
    // tocou durante a abertura: já começa o som
    if (!introDone && cur < 0) setTrack(0, { play: true, fx: false });
  });

  function tornPoly(top, bot) {
    // borda serrilhada de papel rasgado: topo em `top`%, base em `bot`%
    const pts = [];
    for (let x = 0; x <= 100; x += 5) pts.push(`${x}% ${top + (x % 10 ? 2.4 : -1.6) + Math.sin(x) * 1.2}%`);
    for (let x = 100; x >= 0; x -= 5) pts.push(`${x}% ${bot + (x % 10 ? -1.8 : 2) + Math.cos(x) * 1.2}%`);
    return `polygon(${pts.join(",")})`;
  }

  function runIntro() {
    $("#intro-skip").addEventListener("click", () => { SFX.play("tap"); tl && tl.progress(1); endIntro(); });
    if (!hasGsap) return endIntro();
    const name = $("#intro-name");
    const chars = name.textContent.split("").map((c) => `<span class="ch">${c}</span>`).join("");
    name.innerHTML = chars;
    const ch = $$(".ch", name);
    const tear = { top: 104, bot: 104 };
    const tearEl = $("#intro-tear");
    const eq = $$(".intro-eq i");
    var tl = gsap.timeline({ defaults: { ease: "power3.out" }, onComplete: endIntro });
    tl.call(() => SFX.play("spray"))
      .to(".intro-spray path", { strokeDashoffset: 0, duration: 0.75, ease: "power2.inOut" })
      .call(() => SFX.play("scribble"), null, 0.45)
      .to(".intro-crown path", { strokeDashoffset: 0, duration: 0.6, stagger: 0.12, ease: "power1.inOut" }, 0.45)
      .fromTo(".intro-mc", { opacity: 0, scale: 2.4 }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2)" }, 0.9)
      .call(() => SFX.play("stamp"), null, 0.95)
      .fromTo(ch, { opacity: 0, scale: 2.6, y: -40, rotate: () => gsap.utils.random(-14, 14) }, {
        opacity: 1, scale: 1, y: 0, rotate: () => gsap.utils.random(-4, 4), duration: 0.32, ease: "back.out(2.4)", stagger: { each: 0.09, onStart() { SFX.play("slam", { pan: SFX.panOf(this.targets()[0]) }); } },
      }, 1.2)
      .fromTo(".intro-center", { x: 0 }, { keyframes: { x: [-10, 9, -6, 4, 0] }, duration: 0.3, ease: "none" }, 1.85)
      .call(() => SFX.play("stamp"), null, 1.86)
      .to(".intro-011 path", { strokeDashoffset: 0, duration: 0.5, ease: "power1.inOut" }, 2.1)
      .call(() => SFX.play("scribble"), null, 2.1)
      .fromTo(".intro-011 span", { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(3)" }, 2.3)
      .to(eq, { height: () => gsap.utils.random(8, 40), duration: 0.16, repeat: 7, yoyo: true, repeatRefresh: true, stagger: 0.03, ease: "sine.inOut" }, 2.2)
      .set(eq, { height: 6 }, 3.7)
      .call(() => SFX.play("tear"), null, 3.7)
      .to(tear, { top: -8, duration: 0.42, ease: "power2.in", onUpdate: () => (tearEl.style.clipPath = tornPoly(tear.top, tear.bot)) }, 3.7)
      .set(intro, { background: "transparent" }, 4.12)
      .set([".intro-center", ".intro-spray", ".intro-grain", "#intro-hint"], { autoAlpha: 0 }, 4.12)
      .call(() => heroIn(true), null, 4.12)
      .to(tear, { bot: -8, duration: 0.55, ease: "power2.inOut", onUpdate: () => (tearEl.style.clipPath = tornPoly(tear.top, tear.bot)) }, 4.12)
      .call(endIntro, null, 4.7);
  }

  // ================= ENTRADA DO HERO + ROLAGEM =================
  let heroDone = false;
  function heroIn() {
    if (heroDone || !hasGsap) return;
    heroDone = true;
    const name = $("#ht-name");
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.fromTo(".bn-goo", { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 1 }, 0)
      .fromTo(".bn-tab", { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.1)
      .fromTo(".stg-011", { scale: 1.6, opacity: 0 }, { scale: 1, opacity: 0.55, duration: 1.1 }, 0.2)
      .fromTo("#stg-cut", { yPercent: 35, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.3, ease: "power4.out" }, 0.25)
      .fromTo(".stg-tag path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut", onStart: () => SFX.play("spray") }, 0.55)
      .fromTo(name, { clipPath: "inset(0 100% 0 0)", x: 40 }, { clipPath: "inset(0 0% 0 0)", x: 0, duration: 0.9, ease: "power3.out", clearProps: "clipPath" }, 0.35)
      .fromTo(".id-ava, .chrome small, .id-txt p", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.08 }, 0.4)
      .fromTo(".bx-rail a, .sd-btn", { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: "back.out(2.2)", stagger: 0.04 }, 0.6)
      .fromTo(".dg-lbl, .dg-b", { y: 16, opacity: 0, scale: 0.8 }, { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: "back.out(2)", stagger: 0.06 }, 0.75)
      .fromTo(".bx-now > *, .bx-who, .bx-pics > *", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.05 }, 0.8)
      .fromTo(".bn-slogan span", { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.08 }, 1)
      .fromTo(".player", { yPercent: 160 }, { yPercent: 0, duration: 1 }, 1);
    if (cur < 0) setTrack(0, { fx: false });
  }
  function scrollFx() {
    if (!hasGsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    const hasSplit = !!window.SplitText;
    if (hasSplit) gsap.registerPlugin(SplitText);
    $$("[data-lines]").forEach((el) => {
      if (!hasSplit) return;
      let done = false;
      SplitText.create(el, {
        type: "lines", mask: "lines", linesClass: "ln", autoSplit: true,
        onSplit(self) {
          if (done) return;
          return gsap.fromTo(self.lines, { yPercent: 115 }, { yPercent: 0, duration: 1, ease: "expo.out", stagger: 0.1, scrollTrigger: { trigger: el, start: "top 86%", once: true, onEnter: () => { done = true; SFX.play("whoosh"); } } });
        },
      });
    });
    $$("[data-rise]").forEach((el) => {
      if (el.closest(".hero")) return;
      gsap.fromTo(el, { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
    });
    gsap.fromTo(".track", { y: 60, opacity: 0, rotate: (i) => (i % 2 ? 3 : -3) }, { y: 0, opacity: 1, rotate: 0, duration: 1, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: "#rail", start: "top 88%", once: true } });
    // palavras que acendem
    const words = $("#words");
    if (words) {
      words.innerHTML = words.textContent.split(" ").map((w) => `<span class="w">${w}</span>`).join(" ");
      gsap.to($$(".w", words), { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: words, start: "top 80%", end: "bottom 45%", scrub: true } });
    }
    gsap.fromTo(".sticker-big", { rotate: -14, y: 60 }, { rotate: -4, y: 0, ease: "none", scrollTrigger: { trigger: ".sobre", start: "top bottom", end: "center center", scrub: true } });
    gsap.fromTo(".final-crown path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, ease: "power2.inOut", scrollTrigger: { trigger: ".final", start: "top 80%", once: true } });
    // refrão: linhas sobem com a rolagem e o "ooo" estica
    gsap.fromTo(".rf-line", { yPercent: 110, opacity: 0, skewY: 7 }, { yPercent: 0, opacity: 1, skewY: 0, stagger: 0.18, ease: "none", scrollTrigger: { trigger: "#refrao", start: "top 80%", end: "center 60%", scrub: true } });
    gsap.fromTo(".rf-ghost", { xPercent: 18 }, { xPercent: -18, ease: "none", scrollTrigger: { trigger: "#refrao", start: "top bottom", end: "bottom top", scrub: true } });
    gsap.fromTo(".rf-ooo", { letterSpacing: "-0.04em" }, { letterSpacing: "0.22em", ease: "none", scrollTrigger: { trigger: "#refrao", start: "center 75%", end: "bottom 45%", scrub: true } });
    // paralaxe: o recorte sobe um pouco mais rápido que os painéis (criada aqui, não no fim da abertura)
    gsap.to("#stg", { yPercent: -5, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".tape-track", { xPercent: -6, ease: "none", scrollTrigger: { trigger: ".tape", start: "top bottom", end: "bottom top", scrub: true } });
    gsap.fromTo(".scene", { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, ease: "expo.out", duration: 1.2, scrollTrigger: { trigger: "#arena", start: "top 80%", once: true, onEnter: () => SFX.play("stamp") } });
    // pílula acompanha a seção
    const map = { inicio: "#inicio", playlist: "#playlist", palco: "#palco", galeria: "#galeria", sobre: "#sobre" };
    Object.keys(map).forEach((id) => {
      const sec = id === "inicio" ? $(".hero") : $("#" + id);
      if (!sec) return;
      ScrollTrigger.create({ trigger: sec, start: "top 45%", end: "bottom 45%", onToggle: (s) => { if (s.isActive) moveInd(links.find((a) => a.getAttribute("href") === "#" + id)); } });
    });
  }

  // ================= INÍCIO =================
  const fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 1500))]);
  fontsReady.then(() => {
    moveInd(links[0], true);
    scrollFx();
    if (introOn) runIntro();
    else heroIn();
    setTrack(0, { fx: false });
    drawWave();
  });
})();
