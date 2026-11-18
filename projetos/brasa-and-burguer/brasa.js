"use strict";

// Brasa and Burguer: a brasa acende, o logo se monta (anel, espátulas, chamas, o burger camada por camada, BRASA batendo)
// e a abertura "queima" de baixo para cima revelando a página. Fotos montam com contorno de fogo + scan.
// Brasas em canvas (pool fixo, pausa fora da tela). Sons em sfx-brasa.js; o montador em montador.js.
(() => {
  const root = document.documentElement;
  const B = window.BRASA;
  document.body.insertAdjacentHTML("afterbegin", B.DEFS);
  const gsap = window.gsap;
  clearTimeout(window.__brasaFailsafe);
  const intro = document.getElementById("intro");
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const SHOP = "https://shop.beetech.com.br/brasaandburguer";
  const IG = "https://www.instagram.com/brasaandburguer/";
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  if (!gsap) {
    root.classList.add("static");
    root.classList.remove("intro-on");
    intro?.remove();
    return;
  }
  gsap.registerPlugin(window.ScrollTrigger, window.SplitText);
  const sfx = (n, o) => window.SFX?.play(n, o);
  const pan = (el) => window.SFX?.panOf(el) ?? 0;
  const MOB = matchMedia("(pointer: coarse)").matches || !!window.LCQ?.sd;

  // ---------- brasas (canvas) ----------
  function Embers(canvas, o = {}) {
    const ctx = canvas.getContext("2d");
    const n = Math.round((o.n || 40) * (MOB ? 0.6 : 1));
    const ps = [];
    let w = 0, h = 0, raf = 0, last = 0, on = false;
    function size() {
      const dpr = window.LCQ?.sd ? 0.75 : Math.min(MOB ? 1.5 : 2, devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.max(1, w * dpr); canvas.height = Math.max(1, h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function spawn(p, anywhere) {
      p.x = Math.random() * w;
      p.y = anywhere ? Math.random() * h : h + 8;
      p.r = 0.6 + Math.random() * 1.7;
      p.vy = -(16 + Math.random() * 46) * (o.speed || 1);
      p.vx = (Math.random() - 0.5) * 10;
      p.life = 0; p.max = 2.4 + Math.random() * 3.2;
      p.g = 120 + Math.random() * 110 | 0;
      p.ph = Math.random() * 6.28;
    }
    for (let i = 0; i < n; i++) { const p = {}; ps.push(p); }
    function frame(t) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
      last = t;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (const p of ps) {
        p.life += dt;
        p.x += (p.vx + Math.sin(t / 500 + p.ph) * 12) * dt;
        p.y += p.vy * dt;
        const k = 1 - p.life / p.max;
        if (k <= 0 || p.y < -10) { spawn(p, false); continue; }
        const a = Math.min(1, k * 1.4) * (o.alpha || 0.9) * Math.min(1, p.life * 3);
        ctx.fillStyle = `rgba(255,${p.g},40,${(a * 0.16).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.4, 0, 6.283); ctx.fill();
        ctx.fillStyle = `rgba(255,${Math.min(255, p.g + 60)},${p.g > 180 ? 120 : 60},${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
    }
    const api = {
      start() { if (on) return; on = true; size(); if (!ps[0].max) ps.forEach((p) => spawn(p, true)); last = 0; raf = requestAnimationFrame(frame); },
      stop() { on = false; cancelAnimationFrame(raf); },
      // solta faíscas de um ponto (pra cima, abrindo)
      burst(x, y, m = 16, power = 1) {
        for (let i = 0; i < m; i++) {
          const p = ps[(Math.random() * ps.length) | 0];
          p.x = x + (Math.random() - 0.5) * 30; p.y = y;
          p.vx = (Math.random() - 0.5) * 160 * power; p.vy = -(60 + Math.random() * 160) * power;
          p.life = 0; p.max = 0.8 + Math.random() * 1.2; p.r = 0.8 + Math.random() * 1.6;
        }
      },
      size,
    };
    if (o.auto !== false) {
      new IntersectionObserver(([e]) => (e.isIntersecting ? api.start() : api.stop()), { rootMargin: "60px" }).observe(canvas);
      document.addEventListener("visibilitychange", () => (document.hidden ? api.stop() : null));
    }
    addEventListener("resize", () => on && size());
    return api;
  }

  // ---------- montar fotos (contorno de fogo + scan) ----------
  function sizeOutline(svg) {
    const host = svg.parentElement;
    const rect = svg.querySelector("rect");
    const r = parseFloat(getComputedStyle(host).borderRadius) || 20;
    rect.setAttribute("x", ".7"); rect.setAttribute("y", ".7");
    rect.setAttribute("width", Math.max(0, host.offsetWidth - 1.4));
    rect.setAttribute("height", Math.max(0, host.offsetHeight - 1.4));
    rect.setAttribute("rx", r);
  }
  const ro = new ResizeObserver((es) => es.forEach((e) => e.target.querySelectorAll(":scope > .b-outline").forEach(sizeOutline)));
  const watch = (host) => { host.querySelectorAll(":scope > .b-outline").forEach(sizeOutline); ro.observe(host); };
  function build(el, delay = 0) {
    if (el._built) return;
    el._built = true;
    const rect = $(".b-outline rect", el);
    const img = $(".ph img, .ph video", el);
    const scan = $(".scan", el);
    const tl = gsap.timeline({ delay });
    if (rect) tl.to(rect, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, 0);
    if (img && scan) {
      tl.add(() => sfx("sizzle", { pan: pan(el), d: 0.7 }), 0.25)
        .set(scan, { opacity: 1, top: "0%" }, 0.3)
        .to(scan, { top: "100%", duration: 0.9, ease: "power2.inOut" }, 0.3)
        .fromTo(img, { clipPath: "inset(0 0 100% 0)", scale: 1.08 }, { clipPath: "inset(0 0 0% 0)", duration: 0.9, ease: "power2.inOut" }, 0.3)
        .to(img, { scale: 1, duration: 1.4, ease: "power3.out" }, 0.6)
        .to(scan, { opacity: 0, duration: 0.25 }, 1.15);
    }
    if (rect) tl.to(rect, { opacity: 0.35, duration: 0.8 }, 1.4);
    return tl;
  }
  const buildIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    buildIO.unobserve(e.target);
    build(e.target, (e.target._i || 0) * 0.12);
  }), { rootMargin: "0px 0px -10% 0px" });

  // ---------- aberto agora? (horário de Brasília) ----------
  function status() {
    const DIAS = [3, 4, 5, 6, 0]; // qua a dom
    const NOMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
    let wd, h;
    try {
      const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
      wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
      h = +p.hour;
    } catch { return; }
    const live = $("#status-sticker .live"), txt = $("#status-txt");
    if (DIAS.includes(wd) && h >= 19 && h < 23) { txt.textContent = "Aberto agora · até 23h"; return; }
    live.classList.add("closed");
    if (DIAS.includes(wd) && h < 19) { txt.textContent = "Abre hoje às 19h"; return; }
    for (let i = 1; i <= 7; i++) {
      const d = (wd + i) % 7;
      if (DIAS.includes(d)) { txt.textContent = (i === 1 ? "Abre amanhã" : "Abre " + NOMES[d]) + " às 19h"; return; }
    }
  }

  // ---------- cardápio ----------
  function renderMenu() {
    const rail = $("#menu-rail");
    rail.innerHTML = B.BURGERS.map((b, i) => `<article class="mcard" style="--i:${i}">
      <div class="ph">${b.foto ? `<img src="img/${b.foto}.webp" alt="${b.nome}, foto da casa" width="720" height="960" loading="lazy" decoding="async"/><span class="tag-foto">Foto da casa</span>` : B.burgerSVG(b.pao, b.camadas)}</div>
      <div class="mcard-info">
        <h3>${b.nome}</h3>
        <span class="price">${brl(b.preco)}</span>
        <p>${b.desc}</p>
        <div class="mcard-cta">
          <button class="btn btn-ghost" type="button" data-montar="${b.variante || b.id}">Montar</button>
          <a class="btn btn-fire" href="${SHOP}" target="_blank" rel="noopener">Pedir</a>
        </div>
      </div>
    </article>`).join("");
    rail.addEventListener("click", (e) => {
      const m = e.target.closest("[data-montar]");
      if (!m) return;
      sfx("pick");
      $("#monte").scrollIntoView({ behavior: "smooth", block: "start" });
      gsap.delayedCall(0.8, () => window.Montador.preset(m.dataset.montar));
    });
    const chips = $("#menu-chips"), list = $("#menu-list"), hint = $("#rail-hint");
    chips.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || b.getAttribute("aria-pressed") === "true") return;
      $$("button", chips).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      window.Montador.morphPill(b);
      sfx("pill");
      const cat = b.dataset.cat;
      if (cat === "burgers") {
        list.hidden = true; rail.hidden = false; hint.hidden = false;
        gsap.fromTo($$(".mcard", rail), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.06, ease: "back.out(1.5)", clearProps: "transform,opacity" });
      } else {
        const g = B.OUTROS.find((x) => x.cat === cat);
        list.innerHTML = g.itens.map((it) => `<div class="mrow"><div><b>${it.nome}${it.mais18 ? '<span class="m18">+18</span>' : ""}</b>${it.det ? `<span>${it.det}</span>` : ""}</div><span class="price">${brl(it.preco)}</span></div>`).join("");
        rail.hidden = true; hint.hidden = true; list.hidden = false;
        gsap.fromTo($$(".mrow", list), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.045, ease: "power3.out", clearProps: "transform,opacity" });
      }
      ScrollTrigger.refresh();
    });
  }

  // ---------- vitrine ----------
  const WORKS = [
    { img: "hero", cap: "Pra comemorar 1 ano de Brasinha: o Brasa Pulled Pork Burguer.", url: IG + "reel/C9ctBqBpjCq/", f: "burgers", reel: true },
    { img: "grelha", cap: "Hambúrguer de verdade, feito na brasa de verdade.", url: IG + "reel/DWZRnYbkR9I/", f: "parrilla", reel: true },
    { img: "onion", cap: "Venha comer o melhor hambúrguer da cidade no balcão mais charmoso.", url: IG + "reel/C9XnpqTJZk5/", f: "burgers", reel: true },
    { img: "balcao", cap: "Sempre que pensar em reclamar de um hambúrguer, lembre que nosso parrilleiro faz com muito carinho.", url: IG + "reel/DWCWzklkdht/", f: "casa", reel: true },
    { img: "corte", cap: "Sem frescura e sem fru-fru, mas forjado no fogo.", url: IG + "reel/DWZRnYbkR9I/", f: "burgers", reel: true },
    { img: "dono-crianca", cap: "Esse é o dono da empresa e o que erra o ponto do seu hambúrguer.", url: IG + "p/DeZ4QPMGeVI/", f: "casa" },
    { img: "fogo", cap: "O fogo da parrilla aceso, de quarta a domingo.", url: IG + "reel/DWZRnYbkR9I/", f: "parrilla", reel: true },
    { img: "pulled-pork", cap: "Pulled pork defumado em lenha frutífera e desfiado.", url: IG + "reel/C9ctBqBpjCq/", f: "burgers", reel: true },
    { img: "fachada", cap: "O Brasa nasceu em Morato e vai crescer em Morato.", url: IG + "reel/DVo2GAZEd5k/", f: "casa", reel: true },
    { img: "onion-montagem", cap: "Anéis de cebola, bacon e tomate tostado: a montagem do Brasa Onion.", url: IG + "reel/C9XnpqTJZk5/", f: "burgers", reel: true },
    { img: "brasa-viva", cap: "Brasa viva na parrilla.", url: IG + "reel/DWZRnYbkR9I/", f: "parrilla", reel: true },
    { img: "tabua", cap: "Direto da parrilla pra tábua.", url: IG + "reel/DWZRnYbkR9I/", f: "burgers", reel: true },
  ];
  const playIcon = '<span class="play" aria-hidden="true"><svg viewBox="0 0 12 14"><path d="M0 0l12 7-12 7z"/></svg></span>';
  function renderWorks() {
    const grid = $("#grid");
    grid.innerHTML = WORKS.map((w, i) => `<button class="tile build${i % 3 === 0 ? " tall" : ""}" type="button" data-i="${i}" data-f="${w.f}" aria-label="${w.cap.replace(/"/g, "&quot;")}">
        <svg class="b-outline" aria-hidden="true"><rect pathLength="1"/></svg>
        <span class="ph"><img src="img/${w.img}.webp" alt="" loading="lazy" decoding="async"/><span class="scan"></span></span>
        ${w.reel ? playIcon : ""}<span class="tile-cap">${w.cap}</span>
      </button>`).join("");
    const chips = $("#chips");
    chips.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || b.getAttribute("aria-pressed") === "true") return;
      $$("button", chips).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      window.Montador.morphPill(b);
      sfx("pill");
      const f = b.dataset.f;
      const tiles = $$(".tile", grid);
      const show = tiles.filter((t) => f === "all" || t.dataset.f === f);
      gsap.to(tiles.filter((t) => !show.includes(t) && !t.hidden), { opacity: 0, scale: 0.9, duration: 0.22, ease: "power2.in", onComplete() { this.targets().forEach((t) => (t.hidden = true)); } });
      gsap.delayedCall(0.24, () => {
        show.forEach((t) => { t.hidden = false; if (!t._built) build(t); });
        gsap.fromTo(show, { opacity: 0, scale: 0.92, y: 14 }, { opacity: 1, scale: 1, y: 0, duration: 0.55, stagger: 0.05, ease: "back.out(1.6)", clearProps: "transform" });
        ScrollTrigger.refresh();
      });
    });
    const lb = $("#lightbox");
    grid.addEventListener("click", (e) => {
      const t = e.target.closest(".tile");
      if (!t) return;
      const w = WORKS[+t.dataset.i];
      $("#lb-img").src = `img/${w.img}.webp`;
      $("#lb-img").alt = w.cap;
      $("#lb-cap").textContent = w.cap;
      const link = $("#lb-link");
      link.href = w.url;
      link.textContent = w.reel ? "Ver vídeo no Instagram" : "Ver no Instagram";
      lb.showModal();
      sfx("open");
      gsap.fromTo(lb, { y: 30, opacity: 0, scale: 0.95 }, { y: 0, opacity: 1, scale: 1, duration: 0.6, ease: "expo.out" });
      gsap.fromTo("#lb-img", { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.7, ease: "power2.inOut" });
    });
    lb.addEventListener("click", (e) => { if (e.target === lb || e.target.closest("[data-close]")) lb.close(); });
    lb.addEventListener("close", () => sfx("close"));
  }

  // ---------- revelação da página ----------
  let heroEmbers, finalEmbers;
  function revealPage() {
    window.Montador.init(gsap);
    renderMenu();
    renderWorks();
    status();
    $$(".build").forEach(watch);
    $$(".tile").forEach((t, i) => (t._i = i % 2));
    morph($('#chips [aria-pressed="true"]'));
    morph($('#menu-chips [aria-pressed="true"]'));
    heroEmbers = Embers($("#hero-embers"), { n: 34, alpha: 0.75 });
    finalEmbers = Embers($("#final-embers"), { n: 40, alpha: 0.85, speed: 1.2 });

    gsap.from(".top", { y: -40, opacity: 0, duration: 0.9, ease: "expo.out" });
    gsap.from(".brand img", { scale: 0, rotate: -120, duration: 1, ease: "back.out(2)", delay: 0.2 });
    // autoSplit: se a fonte chegar depois (4G lento), o texto é dividido de novo sem repetir a animação que já rodou
    $$("[data-lines]").forEach((h) => {
      SplitText.create(h, { type: "lines", mask: "lines", linesClass: "ln", autoSplit: true, onSplit: (self) => {
        if (h._done) return;
        return gsap.from(self.lines, { yPercent: 115, rotate: 2, duration: 1.15, stagger: 0.1, ease: "expo.out", onComplete: () => (h._done = true), scrollTrigger: { trigger: h, start: "top 90%", once: true } });
      } });
    });
    $$("[data-rise]").forEach((el) => {
      gsap.from(el, { y: 20, opacity: 0, filter: "blur(8px)", duration: 0.9, ease: "power3.out", delay: el.closest(".hero") ? 0.3 : 0, scrollTrigger: { trigger: el, start: "top 92%", once: true } });
    });
    // parrilla: as palavras acendem com o scroll
    const pq = $(".parr-quote");
    SplitText.create(pq, { type: "words", wordsClass: "w", autoSplit: true, onSplit: (self) =>
      gsap.fromTo(self.words, { opacity: 0.12 }, { opacity: 1, stagger: 0.08, ease: "none", scrollTrigger: { trigger: pq, start: "top 82%", end: "bottom 45%", scrub: 0.6 } }) });
    const cq = $(".cria-quote");
    const cw = new SplitText(cq, { type: "words", wordsClass: "w" }).words;
    gsap.from(cw, { opacity: 0, y: 12, filter: "blur(6px)", duration: 0.6, stagger: 0.035, ease: "power2.out", scrollTrigger: { trigger: cq, start: "top 85%", once: true } });

    const hero = $("#hero-photo");
    build(hero, 0.25);
    gsap.from(".sticker:not(.st-video)", { scale: 0, rotate: -20, duration: 0.8, stagger: 0.15, delay: 1.4, ease: "back.out(2.6)", onStart: () => sfx("pick", { pan: 0.5 }) });
    gsap.from(".hero-photo figcaption", { y: 20, opacity: 0, duration: 0.7, delay: 1.2, ease: "power3.out" });
    $$(".build").filter((b) => b !== hero && b.id !== "comanda").forEach((b) => buildIO.observe(b));
    // comanda se desenha quando o montador entra
    ScrollTrigger.create({ trigger: "#monte", start: "top 70%", once: true, onEnter: () => { window.Montador.enter(); build($("#comanda")); } });
    gsap.from(".pillars li", { y: 24, opacity: 0, stagger: 0.1, duration: 0.7, ease: "power3.out", scrollTrigger: { trigger: ".pillars", start: "top 88%", once: true } });
    gsap.from("#polaroid", { y: 60, rotate: 12, opacity: 0, duration: 1.1, ease: "back.out(1.6)", scrollTrigger: { trigger: "#polaroid", start: "top 90%", once: true }, onStart: () => sfx("pick") });
    gsap.from(".final-logo", { scale: 0.3, opacity: 0, rotate: -40, duration: 1.2, ease: "elastic.out(1, .55)", scrollTrigger: { trigger: ".final", start: "top 80%", once: true }, onStart: () => sfx("ignite") });
    gsap.from(".mcard", { y: 30, opacity: 0, duration: 0.6, stagger: 0.07, ease: "back.out(1.4)", clearProps: "transform,opacity", scrollTrigger: { trigger: "#menu-rail", start: "top 88%", once: true } });

    // vídeo só roda quando aparece
    const v = $("#parr-video");
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
    }, { threshold: 0.25 }).observe(v);

    document.fonts?.ready.then(() => ScrollTrigger.refresh());
  }
  function morph(btn) { window.Montador.morphPill(btn, true); }

  // ---------- toques gerais ----------
  window.addEventListener("pointerdown", (e) => {
    if (root.classList.contains("intro-on")) return;
    if (e.target.closest("a, button") && !e.target.closest("#ring-stage, .preset, .chips, .tile, [data-sound-toggle], #btn-add, .mine-chip, [data-montar]")) sfx("tap");
  }, { passive: true });
  $$("[data-sound-toggle]").forEach((b) => window.SFX?.bindToggle(b));
  $$("[data-pedir]").forEach((a) => a.addEventListener("click", () => {
    sfx("sizzle", { d: 0.8 });
    const r = a.getBoundingClientRect();
    if (a.closest(".final")) finalEmbers?.burst(r.left + r.width / 2 - $(".final").getBoundingClientRect().left, r.top - $(".final").getBoundingClientRect().top, 18);
  }));
  const copyBtn = $("#copy-addr");
  copyBtn.addEventListener("click", () => {
    navigator.clipboard?.writeText("Rua Reinaldo Porchat, 448 - Jardim Professor Francisco Morato, Francisco Morato - SP").then(() => {
      sfx("ding");
      copyBtn.textContent = "Endereço copiado";
      setTimeout(() => (copyBtn.textContent = "Copiar endereço"), 1800);
    }).catch(() => {});
  });

  // ---------- abertura ----------
  function runIntro() {
    if (!root.classList.contains("intro-on") || !intro) { intro?.remove(); return revealPage(); }
    const vec = $("#logo-vec");
    const emb = Embers($("#intro-embers"), { n: 60, alpha: 0.95, auto: false });
    emb.start();
    const letters = $$(".lv-word text", vec);
    const tagLines = new SplitText("#intro-tag", { type: "lines", mask: "lines", linesClass: "ln" }).lines;
    // estado inicial das peças do logo (transform em SVG fica com o GSAP)
    gsap.set(".lv-flame", { scaleY: 0, svgOrigin: "200 214" });
    gsap.set(".lv-spat-l", { rotation: -80, svgOrigin: "112 330" });
    gsap.set(".lv-spat-r", { rotation: 80, svgOrigin: "288 330" });
    gsap.set(letters, { opacity: 0, scale: 2.6, transformOrigin: "50% 60%" });
    gsap.set(vec, { opacity: 1 });

    // "toque para ouvir": o primeiro toque libera o áudio e a brasa começa a estalar
    let crackleLoop = null;
    const startSound = () => {
      if (crackleLoop || !root.classList.contains("intro-on")) return;
      $("#intro-hint").classList.add("on");
      crackleLoop = setInterval(() => sfx("crackle", { n: 8, d: 0.9 }), 900);
      sfx("crackle");
    };
    window.SFX?.onUnlock(startSound);

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearInterval(crackleLoop);
      emb.stop();
      gsap.killTweensOf(".lv-flame");
      root.classList.remove("intro-on");
      intro.remove();
      try { sessionStorage.setItem("brasa-intro", "1"); } catch { /* sem storage */ }
      revealPage();
    };
    const band = $("#burn-band");
    const segs = 20;
    const jag = Array.from({ length: segs + 1 }, () => Math.random());
    const burn = { p: 0 };
    const tl = gsap.timeline({ defaults: { ease: "power3.out" }, onComplete: finish });
    tl.to(".intro-glow", { opacity: 1, duration: 1.4, ease: "power2.out" }, 0)
      .to(".intro-grill path", { strokeDashoffset: 0, duration: 1, stagger: 0.08, ease: "power2.inOut" }, 0)
      .call(() => sfx("ignite"), null, 0.12)
      .to(".lv-ring", { strokeDashoffset: 0, duration: 1, ease: "power2.inOut" }, 0.12)
      .to(".lv-disc", { opacity: 1, duration: 0.6 }, 0.45)
      .to(".lv-spat-l", { rotation: 0, opacity: 1, duration: 0.7, ease: "back.out(2.2)" }, 0.55)
      .to(".lv-spat-r", { rotation: 0, opacity: 1, duration: 0.7, ease: "back.out(2.2)" }, 0.62)
      .call(() => sfx("clink"), null, 0.78)
      .call(() => sfx("clink", { k: 1.12 }), null, 0.86)
      .to(".lv-flame", { scaleY: 1, duration: 0.9, ease: "elastic.out(1, .5)", onStart: () => { sfx("crackle", { n: 18 }); emb.burst(innerWidth / 2, innerHeight * 0.42, 24, 1); } }, 0.85)
      // o burger do logo se monta camada por camada (prévia do montador)
      .fromTo(".lv-b4", { opacity: 0, y: -50 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.in", onComplete: () => sfx("drop", { w: 0.3 }) }, 1.15)
      .fromTo(".lv-b3", { opacity: 0, y: -60 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.in", onComplete: () => sfx("drop", { w: 0.8 }) }, 1.3)
      .to(".lv-b2", { strokeDashoffset: 0, duration: 0.3, ease: "power2.inOut" }, 1.5)
      .fromTo(".lv-b1", { opacity: 0, y: -70 }, { opacity: 1, y: 0, duration: 0.32, ease: "power2.in", onComplete: () => sfx("bun") }, 1.6)
      .fromTo(".lv-burger", { scaleY: 1 }, { scaleY: 0.9, duration: 0.08, yoyo: true, repeat: 1, svgOrigin: "200 284", ease: "power1.inOut" }, 1.92)
      .to(letters, { opacity: 1, scale: 1, duration: 0.5, stagger: 0.07, ease: "expo.out" }, 1.95)
      .call(() => sfx("slam"), null, 2.0)
      .to(".lv-script-rect", { attr: { width: 120 }, duration: 0.6, ease: "power2.inOut" }, 2.35)
      // o desenho vira o logo oficial
      .to(".logo-real", { opacity: 1, duration: 0.5, ease: "power2.out" }, 2.85)
      .fromTo(".intro-logo", { scale: 1 }, { scale: 1.04, duration: 0.25, yoyo: true, repeat: 1, ease: "power2.out" }, 2.85)
      .to(vec, { opacity: 0, duration: 0.5 }, 2.95)
      .fromTo(tagLines, { yPercent: 110 }, { yPercent: 0, duration: 0.8, stagger: 0.08, ease: "expo.out" }, 2.95)
      .set("#intro-tag", { opacity: 1 }, 2.95)
      // saída: a abertura queima de baixo pra cima
      .call(() => { sfx("burn"); gsap.set(band, { opacity: 1 }); }, null, 3.85)
      .to(burn, { p: 1, duration: 1.15, ease: "power2.in", onUpdate: () => {
        const e = (1 - burn.p) * 112 - 6;
        const pts = ["0% 0%", "100% 0%"];
        for (let i = segs; i >= 0; i--) {
          const y = e + (jag[i] - 0.5) * 7 + Math.sin(i * 1.3 + burn.p * 14) * 1.6;
          pts.push(`${((i / segs) * 100).toFixed(1)}% ${y.toFixed(2)}%`);
        }
        intro.style.clipPath = `polygon(${pts.join(",")})`;
        band.style.top = e + "%";
        if (Math.random() < 0.5) emb.burst(Math.random() * innerWidth, (e / 100) * innerHeight, 3, 0.7);
      } }, 3.85);
    // chama tremendo enquanto a abertura dura
    gsap.to(".lv-flame", { scaleY: () => 0.93 + Math.random() * 0.12, skewX: () => Math.random() * 4 - 2, duration: 0.11, repeat: -1, repeatRefresh: true, ease: "sine.inOut", svgOrigin: "200 214", delay: 1.8 });
    $("#intro-skip").addEventListener("click", () => tl.progress(1));
  }

  // espera as fontes para quebrar textos no lugar certo, mas no máximo 1,5 s (4G lento não pode travar a página)
  Promise.race([document.fonts?.ready || Promise.resolve(), new Promise((r) => setTimeout(r, 1500))]).then(runIntro);
})();
