"use strict";

// MEG Beauty: a marca se desenha (monograma dourado), o gloss "passa" revelando a página,
// e cada foto se monta na hora (contorno dourado + scan rosa). Sons sutis via ../../sfx.js.
(() => {
  const root = document.documentElement;
  const gsap = window.gsap;
  clearTimeout(window.__megFailsafe);
  const intro = document.getElementById("intro");
  if (!gsap) {
    root.classList.add("static");
    root.classList.remove("intro-on");
    intro?.remove();
    return;
  }
  gsap.registerPlugin(window.ScrollTrigger, window.SplitText);
  const sfx = (n, o) => window.SFX?.play(n, o);
  const pan = (el) => window.SFX?.panOf(el) ?? 0;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ---------- utilidades ----------
  // contorno SVG do tamanho exato do bloco (para "desenhar" a borda)
  function sizeOutline(svg) {
    const host = svg.parentElement;
    const rect = svg.querySelector("rect");
    const r = parseFloat(getComputedStyle(host).borderRadius) || 20;
    rect.setAttribute("x", ".6"); rect.setAttribute("y", ".6");
    rect.setAttribute("width", Math.max(0, host.offsetWidth - 1.2));
    rect.setAttribute("height", Math.max(0, host.offsetHeight - 1.2));
    rect.setAttribute("rx", r);
  }
  const ro = new ResizeObserver((es) => es.forEach((e) => e.target.querySelectorAll(":scope > .b-outline").forEach(sizeOutline)));
  const watch = (host) => { host.querySelectorAll(":scope > .b-outline").forEach(sizeOutline); ro.observe(host); };

  // <use> não deixa animar o traço: copia o desenho do símbolo para dentro do svg
  function inlineSymbol(svg, id) {
    const sym = document.getElementById(id);
    svg.innerHTML = sym.innerHTML;
    svg.querySelectorAll("path").forEach((p) => p.setAttribute("pathLength", "1"));
  }

  // monta uma foto: contorno dourado, scan rosa de cima para baixo, imagem revelada
  function build(el, delay = 0) {
    if (el._built) return;
    el._built = true;
    const rect = $(".b-outline rect", el);
    const img = $(".ph img", el);
    const scan = $(".scan", el);
    const tl = gsap.timeline({ delay });
    if (rect) tl.to(rect, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, 0);
    if (img && scan) {
      tl.add(() => sfx("scan", { pan: pan(el), i: 2 }), 0.25)
        .set(scan, { opacity: 1, top: "0%" }, 0.3)
        .to(scan, { top: "100%", duration: 0.9, ease: "power2.inOut" }, 0.3)
        .fromTo(img, { clipPath: "inset(0 0 100% 0)", scale: 1.08 }, { clipPath: "inset(0 0 0% 0)", duration: 0.9, ease: "power2.inOut" }, 0.3)
        .to(img, { scale: 1, duration: 1.4, ease: "power3.out" }, 0.6)
        .to(scan, { opacity: 0, duration: 0.25 }, 1.15);
    }
    if (rect) tl.to(rect, { stroke: "rgba(255,255,255,.12)", duration: 0.8 }, 1.4);
    return tl;
  }

  // ---------- produtos: filtro, ordem por preço e carrinho -> WhatsApp ----------
  const WA = "5511979913088";
  const wa = (msg) => `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const IGP = "https://www.instagram.com/megbeauty.oficial/";
  // preço só quando publicado pela loja; sem preço = "Preço no WhatsApp"
  const PRODUCTS = [
    { id: "dior", cat: "labios", tag: "Efeito Dior", name: "Gloss rosado", desc: "Brilho rosado e delicado, inspirado no luxo da Dior.", price: null, img: "dior", alt: "Gloss rosado Hello Mini sendo aplicado nos lábios", link: IGP + "reel/Dera-hygJb-/", linkTxt: "Ver vídeo" },
    { id: "rhode", cat: "labios", tag: "Efeito Rhode", name: "Dupe Rhode", desc: "Brilho espelhado, cor marcante e acabamento irresistível.", price: 17, img: "rhode", alt: "Lip tint vermelho no espelho, dupe do efeito Rhode", link: IGP + "reel/Derb1RgAd57/", linkTxt: "Ver vídeo" },
    { id: "kiko", cat: "labios", tag: "Inspirado na KIKO", name: "Gloss espelhado", desc: "Efeito lábios de luxo sem gastar muito.", price: null, img: "kiko", alt: "Gloss Sarah's Beauty próximo aos lábios", link: IGP + "reel/DerfHz6gxE6/", linkTxt: "Ver vídeo" },
    { id: "febella", cat: "labios", tag: "Febella", name: "Gel 3D Lip Glow", desc: "Brilho que chama atenção. O toque final que faz toda a diferença.", price: null, img: "febella", alt: "Febella Gel 3D Lip Glow aplicado em frente ao espelho", link: IGP + "p/Dej39MiCFsQ/", linkTxt: "Ver post" },
    { id: "esponja", cat: "acessorios", tag: "Miss Frandy", name: "Esponja de maquiagem", desc: "Ponta chanfrada para alcançar cada detalhe com praticidade.", price: null, img: "esponja", alt: "Esponja de maquiagem Miss Frandy cor vinho", link: IGP + "reel/DerhuSgh-mX/", linkTxt: "Ver vídeo" },
  ];
  const cartIcon = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 4h2.2l2.1 10.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L21 8H6.1"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg>';
  const rail = $("#rail");
  let prodCat = "all", prodSort = "destaque";
  function prodHTML(p) {
    const priceTxt = p.price != null ? brl(p.price) : null;
    const msg = `Oi, MEG Beauty! 🛍️ Vi na página e quero: ${p.name}${priceTxt ? ` (${priceTxt})` : ""}. Ainda tem?`;
    return `<article class="prod build" id="p-${p.id}">
      <svg class="b-outline" aria-hidden="true"><rect pathLength="1"/></svg>
      <div class="ph"><img src="img/${p.img}.webp" alt="${p.alt}" width="360" height="640" loading="lazy" decoding="async"/><span class="scan"></span></div>
      <div class="prod-info">
        <span class="tag">${p.tag}</span>
        <h3>${p.name}</h3>
        ${priceTxt ? `<p class="price-line"><span class="price">${priceTxt}</span></p>` : `<p class="price-line"><span class="price-ask">Preço no WhatsApp</span></p>`}
        <p>${p.desc}</p>
        <a class="link-ig" href="${p.link}" target="_blank" rel="noopener">${p.linkTxt} no Instagram</a>
        <a class="cart" href="${wa(msg)}" target="_blank" rel="noopener" data-cart="${p.id}">${cartIcon}<span>Quero este</span></a>
      </div>
    </article>`;
  }
  function sortedProducts() {
    const list = PRODUCTS.filter((p) => prodCat === "all" || p.cat === prodCat);
    if (prodSort === "destaque") return list;
    const dir = prodSort === "menor" ? 1 : -1;
    // com preço primeiro (na ordem pedida), sem preço no fim
    return [...list].sort((a, b) => (a.price == null) - (b.price == null) || ((a.price ?? 0) - (b.price ?? 0)) * dir);
  }
  function renderProducts(animate) {
    const go = () => {
      rail.innerHTML = sortedProducts().map(prodHTML).join("");
      rail.scrollTo({ left: 0 });
      $$(".prod", rail).forEach((c, i) => {
        watch(c);
        c._i = i;
        if (animate) build(c, i * 0.08);
        else buildIO.observe(c);
      });
      if (animate) gsap.fromTo($$(".prod", rail), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.07, ease: "back.out(1.5)" });
    };
    if (!animate || !rail.children.length) return go();
    gsap.to($$(".prod", rail), { opacity: 0, y: 12, duration: 0.2, stagger: 0.03, ease: "power2.in", onComplete: go });
  }
  rail.addEventListener("click", (e) => {
    const c = e.target.closest("[data-cart]");
    if (!c) return;
    sfx("success");
    const r = c.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 8);
    gsap.fromTo(c, { scale: 0.92 }, { scale: 1, duration: 0.6, ease: "elastic.out(1, .4)" });
  });
  const buildIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    buildIO.unobserve(e.target);
    build(e.target, (e.target._i || 0) * 0.12);
  }), { rootMargin: "0px 0px -10% 0px" });

  // ---------- vitrine ----------
  const IG = "https://www.instagram.com/megbeauty.oficial/";
  const WORKS = [
    { img: "mimo", cap: "Amiga, às vezes não é gasto… é um mimo que você merece!", url: IG + "p/DezT63VgEKW/", f: "campanha" },
    { img: "gloss", cap: "O nosso gloss queridinho.", url: IG + "reel/Dex6vNEAzY_/", f: "labios", reel: true },
    { img: "vitrine", cap: "Vem conhecer a MEG.", url: IG + "reel/Dex6iiaAD2y/", f: "loja", reel: true },
    { img: "manifesto", cap: "Ter outras prioridades financeiras não anula o seu direito de se cuidar.", url: IG + "p/Db8YOqHFfiQ/", f: "campanha" },
    { img: "loja", cap: "Ninguém te falou, mas eu te falo: você precisa de um gloss novo!", url: IG + "p/DezTDFXFer8/", f: "loja" },
    { img: "dior", cap: "O brilho rosado e delicado inspirado no luxo da Dior.", url: IG + "reel/Dera-hygJb-/", f: "labios", reel: true },
    { img: "autocuidado", cap: "O autocuidado não é um excesso. É uma forma de voltar para si mesma.", url: IG + "p/DZs1Mm2ADDa/", f: "campanha" },
    { img: "rhode", cap: "O efeito Rhode que você ama, por apenas R$ 17,00.", url: IG + "reel/Derb1RgAd57/", f: "labios", reel: true },
    { img: "monograma", cap: "Eu passei anos tentando viver sonhos que não eram meus. A MEG Beauty nasceu quando eu decidi criar o meu.", url: IG + "reel/DZ8VL3zAcC-/", f: "campanha", reel: true },
    { img: "febella", cap: "Lábios com efeito glow? Temos! Febella Gel 3D Lip Glow.", url: IG + "p/Dej39MiCFsQ/", f: "labios" },
    { img: "kiko", cap: "Efeito lábios de luxo sem gastar muito!", url: IG + "reel/DerfHz6gxE6/", f: "labios", reel: true },
  ];
  const grid = $("#grid");
  const playIcon = '<span class="play" aria-hidden="true"><svg viewBox="0 0 12 14"><path d="M0 0l12 7-12 7z"/></svg></span>';
  grid.innerHTML = WORKS.map((w, i) => `<button class="tile build${w.reel ? " tall" : ""}" type="button" data-i="${i}" data-f="${w.f}" aria-label="${w.cap.replace(/"/g, "&quot;")}">
      <svg class="b-outline" aria-hidden="true"><rect pathLength="1"/></svg>
      <span class="ph"><img src="img/${w.img}.webp" alt="" loading="lazy" decoding="async"/><span class="scan"></span></span>
      ${w.reel ? playIcon : ""}<span class="tile-cap">${w.cap}</span>
    </button>`).join("");

  // filtros com pílula que estica e volta (shape morph)
  const chips = $("#chips");
  function morphPill(btn, instant, p = btn.parentElement.querySelector(".chip-pill")) {
    const x = btn.offsetLeft - 4, w = btn.offsetWidth;
    if (instant || p._w == null) { gsap.set(p, { x, width: w }); p._x = x; p._w = w; return; }
    const minX = Math.min(p._x, x), maxR = Math.max(p._x + p._w, x + w);
    sfx("pill");
    gsap.timeline().to(p, { x: minX, width: maxR - minX, scaleY: 0.86, duration: 0.18, ease: "power2.in" })
      .to(p, { x, width: w, scaleY: 1, duration: 0.6, ease: "elastic.out(1, .6)" });
    p._x = x; p._w = w;
  }
  const prodChips = $("#prod-chips");
  function setProdCat(btn) {
    $$("button", prodChips).forEach((x) => x.setAttribute("aria-pressed", String(x === btn)));
    morphPill(btn);
    prodCat = btn.dataset.cat;
  }
  prodChips.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.getAttribute("aria-pressed") === "true") return;
    setProdCat(b);
    renderProducts(true);
  });
  $("#prod-sort").addEventListener("change", (e) => {
    prodSort = e.target.value;
    sfx("pill");
    renderProducts(true);
  });
  chips.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.getAttribute("aria-pressed") === "true") return;
    $$("button", chips).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    morphPill(b);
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

  // lightbox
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

  // ---------- "Qual é o seu brilho?" ----------
  $(".quiz-opts").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick]");
    if (!b) return;
    $$(".quiz-opts button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    sfx("select");
    // se o filtro esconde o produto escolhido, volta para "Todos"
    if (!$("#p-" + b.dataset.pick)) { setProdCat($('#prod-chips [data-cat="all"]')); renderProducts(false); }
    const card = $("#p-" + b.dataset.pick);
    $$(".prod.match").forEach((c) => c.classList.remove("match"));
    rail.scrollTo({ left: card.offsetLeft - (rail.clientWidth - card.offsetWidth) / 2, behavior: "smooth" });
    setTimeout(() => {
      card.classList.add("match");
      const r = card.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height * 0.35, 10);
      sfx("sparkle", { i: 4, pan: pan(card) });
    }, 450);
  });

  // ---------- brilho que segue o toque ----------
  const sparkBox = $("#sparkles");
  const pool = Array.from({ length: 16 }, () => sparkBox.appendChild(document.createElement("i")));
  let pi = 0;
  function spark(x, y, spread = 0, big = 1) {
    const s = pool[pi++ % pool.length];
    const ang = Math.random() * Math.PI * 2;
    const d = spread * (0.5 + Math.random() * 0.5);
    gsap.killTweensOf(s);
    gsap.fromTo(s, { left: x, top: y, x: 0, y: 0, scale: 0, rotate: 0, opacity: 1, background: Math.random() < 0.5 ? "#f4c25b" : "#ff7ab0" },
      { x: Math.cos(ang) * d, y: Math.sin(ang) * d - 18, scale: (0.6 + Math.random() * 0.8) * big, rotate: 90, duration: 0.7, ease: "power2.out", onComplete: () => gsap.to(s, { opacity: 0, scale: 0, duration: 0.3 }) });
  }
  function burst(x, y, n) { for (let i = 0; i < n; i++) spark(x, y, 60, 1.2); }
  let lastMove = 0;
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || root.classList.contains("intro-on")) return;
    const now = performance.now();
    if (now - lastMove < 55) return;
    lastMove = now;
    spark(e.clientX, e.clientY, 10, 0.7);
  }, { passive: true });
  window.addEventListener("pointerdown", (e) => {
    if (root.classList.contains("intro-on")) return;
    for (let i = 0; i < 4; i++) spark(e.clientX, e.clientY, 26, 0.9);
    if (e.target.closest("a, button") && !e.target.closest(".quiz-opts, #chips, .tile, [data-sound-toggle]")) sfx("tap");
  }, { passive: true });

  $$("[data-sound-toggle]").forEach((b) => window.SFX?.bindToggle(b));

  // botões gerais de WhatsApp já abrem com uma mensagem pronta
  $$("[data-wa]").forEach((a) => (a.href = wa("Oi, MEG Beauty! 💖 Vim pela página e quero saber mais.")));

  // copiar endereço
  const copyBtn = $("#copy-addr");
  copyBtn.addEventListener("click", () => {
    navigator.clipboard?.writeText("Rua das Magnólias, 393 - Francisco Morato - SP").then(() => {
      sfx("ding");
      copyBtn.textContent = "Endereço copiado";
      setTimeout(() => (copyBtn.textContent = "Copiar endereço"), 1800);
    }).catch(() => {});
  });

  // ---------- revelação da página ----------
  function revealPage() {
    renderProducts(false);
    $$(".build").forEach(watch);
    $$(".tile").forEach((t, i) => (t._i = i % 2));
    $$(".prod").forEach((t, i) => (t._i = i));

    gsap.from(".top", { y: -40, opacity: 0, duration: 0.9, ease: "expo.out" });
    gsap.from(".brand-mono", { scale: 0, rotate: -30, duration: 1, ease: "back.out(2.4)", delay: 0.2 });

    $$("[data-lines]").forEach((h) => {
      const lines = new SplitText(h, { type: "lines", mask: "lines" }).lines;
      gsap.from(lines, { yPercent: 115, rotate: 2, duration: 1.15, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 90%", once: true } });
    });
    $$("[data-rise]").forEach((el) => {
      gsap.from(el, { y: 20, opacity: 0, filter: "blur(8px)", duration: 0.9, ease: "power3.out", delay: el.closest(".hero") ? 0.3 : 0, scrollTrigger: { trigger: el, start: "top 92%", once: true } });
    });
    // missão: as palavras acendem conforme o scroll
    const mq = $(".mission-quote");
    const mw = new SplitText(mq, { type: "words", wordsClass: "w" }).words;
    gsap.fromTo(mw, { opacity: 0.14 }, { opacity: 1, stagger: 0.08, ease: "none", scrollTrigger: { trigger: mq, start: "top 82%", end: "bottom 45%", scrub: 0.6 } });
    // frase da fundadora: palavra por palavra
    const fq = $(".founder-quote");
    const fw = new SplitText(fq, { type: "words", wordsClass: "w" }).words;
    gsap.from(fw, { opacity: 0, y: 12, filter: "blur(6px)", duration: 0.6, stagger: 0.035, ease: "power2.out", scrollTrigger: { trigger: fq, start: "top 85%", once: true } });

    // hero monta na hora; o resto quando entra na tela
    const hero = $("#hero-photo");
    build(hero, 0.25);
    gsap.from(".sticker", { scale: 0, rotate: -20, duration: 0.8, stagger: 0.15, delay: 1.5, ease: "back.out(2.6)", onStart: () => sfx("pop", { pan: 0.5, f: 620 }) });
    gsap.from(".hero-photo figcaption", { y: 20, opacity: 0, duration: 0.7, delay: 1.3, ease: "power3.out" });
    $$(".build").filter((b) => b !== hero).forEach((b) => buildIO.observe(b));
    gsap.from(".pillars li", { y: 24, opacity: 0, stagger: 0.1, duration: 0.7, ease: "power3.out", scrollTrigger: { trigger: ".pillars", start: "top 88%", once: true } });
    gsap.from(".final-mono", { scale: 0.4, opacity: 0, rotate: -12, duration: 1.1, ease: "elastic.out(1, .55)", scrollTrigger: { trigger: ".final", start: "top 80%", once: true } });
    gsap.fromTo(".quiz-opts button", { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, stagger: 0.08, duration: 0.6, ease: "back.out(2.4)", clearProps: "transform,opacity", scrollTrigger: { trigger: ".quiz", start: "top 88%", once: true } });
    morphPill($('#chips [aria-pressed="true"]'), true);
    morphPill($('#prod-chips [aria-pressed="true"]'), true);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
  }

  // ---------- abertura ----------
  function runIntro() {
    if (!root.classList.contains("intro-on") || !intro) { intro?.remove(); return revealPage(); }
    const mono = $(".intro-mono", intro);
    const lotus = $(".intro-lotus", intro);
    inlineSymbol(mono, "mono");
    inlineSymbol(lotus, "lotus");
    const frameRect = $("#frame rect");
    const fr = $("#frame");
    frameRect.setAttribute("width", fr.clientWidth); frameRect.setAttribute("height", fr.clientHeight); frameRect.setAttribute("rx", 18);
    const brandChars = new SplitText("#intro-brand", { type: "chars", charsClass: "ch" }).chars;
    const parts = $$(".mp, .mstar", mono);
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      root.classList.remove("intro-on");
      intro.remove();
      try { sessionStorage.setItem("meg-intro", "1"); } catch { /* sem storage */ }
      revealPage();
    };
    const band = $("#gloss-band");
    const wipe = { p: 0 };
    const tl = gsap.timeline({ defaults: { ease: "power3.out" }, onComplete: finish });
    tl.to(".intro-glow", { opacity: 1, duration: 1.6, ease: "power2.out" }, 0)
      .to(frameRect, { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut" }, 0)
      .to(".fstar", { scale: 1, rotate: 180, duration: 0.7, stagger: 0.08, ease: "back.out(3)" }, 0.9)
      .to(parts, { strokeDashoffset: 0, duration: 1.1, stagger: 0.07, ease: "power2.inOut" }, 0.2)
      .to($(".mline", mono), { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut" }, 0.6)
      .to(parts, { fillOpacity: 1, duration: 0.6, stagger: 0.03 }, 1.35)
      .to(parts, { strokeOpacity: 0, duration: 0.5 }, 1.8)
      .fromTo(mono, { scale: 0.92 }, { scale: 1, duration: 1.2, ease: "elastic.out(1, .5)" }, 1.35)
      .fromTo(brandChars, { opacity: 0, y: 14, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.6, stagger: 0.05 }, 1.6)
      .to($$("path", lotus), { strokeDashoffset: 0, duration: 0.9, stagger: 0.06, ease: "power2.inOut" }, 2.0)
      .fromTo("#intro-tag", { opacity: 0, y: 16, filter: "blur(10px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.9 }, 2.4)
      // saída: o gloss passa e leva a abertura junto
      .to(wipe, { p: 1, duration: 1.1, ease: "power2.inOut", onUpdate: () => {
        const w = innerWidth;
        intro.style.clipPath = `inset(0 0 0 ${wipe.p * 100}%)`;
        gsap.set(band, { x: wipe.p * w - band.offsetWidth * 0.5, skewX: -14 });
      } }, 3.6);
    $("#intro-skip").addEventListener("click", () => { tl.progress(1); });
  }

  // espera as fontes para quebrar textos no lugar certo
  (document.fonts?.ready || Promise.resolve()).then(runIntro);
})();
