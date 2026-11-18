"use strict";

// Monte o seu Brasa.
// Os ingredientes giram num anel 3D (arrasta com o dedo, tem inércia e encaixa); ao tocar, o ingrediente voa até o pão,
// a tampa levanta, a camada cai com squash e cada tipo tem seu som (chiado na carne, crocante na cebola, molho...).
// A comanda reconhece qual burger do cardápio foi montado e mostra o preço oficial. Nada de preço inventado:
// ingrediente fora da receita vira "ajuste combinado no pedido".
(() => {
  const B = window.BRASA;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const sfx = (n, o) => window.SFX?.play(n, o);
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const SHOP = "https://shop.beetech.com.br/brasaandburguer";
  const MAX = 14;
  const PROT = ["angus", "frango", "pulled"];
  let gsap;

  const state = { pao: "brioche", layers: [], exact: null, price: 0, preset: 0 };
  let stage, stack, bunTop, bunBot, bitsBox, W = 250, k = 250 / 300, scaleNow = 1;

  // ---------- toast ----------
  let toastT;
  function toast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    clearTimeout(toastT);
    gsap.fromTo(t, { xPercent: -50, x: 0, y: 30 }, { y: 0, opacity: 1, duration: 0.5, ease: "back.out(1.8)", overwrite: true });
    toastT = setTimeout(() => gsap.to(t, { opacity: 0, y: 20, duration: 0.35, ease: "power2.in" }), 2600);
  }

  // ---------- geometria da pilha ----------
  const layerBottom = (i) => {
    let b = B.BOT_STEP * k;
    for (let j = 0; j < i; j++) b += B.ING[state.layers[j].id].step * k;
    return b;
  };
  const topBottom = () => layerBottom(state.layers.length) - 4 * k;
  function targetScale() {
    const total = topBottom() + B.TOP_V * k;
    const avail = stage.clientHeight - 58 - 64; // tábua embaixo, escolha do pão em cima
    return Math.min(1, avail / total);
  }
  function fit(instant) {
    scaleNow = targetScale();
    if (instant) gsap.set(stack, { scale: scaleNow });
    else gsap.to(stack, { scale: scaleNow, duration: 0.6, ease: "power3.out", overwrite: "auto" });
  }
  // retângulo na tela onde a camada i vai ficar (calculado, não medido: a escala pode estar animando)
  function slotRect(i, id) {
    const sr = stage.getBoundingClientRect();
    const cx = sr.left + sr.width / 2, by = sr.bottom - 58;
    const s = scaleNow;
    const h = (id ? B.ING[id].V : B.TOP_V) * k * s;
    const bottom = i == null ? topBottom() : layerBottom(i);
    return { left: cx - (W * s) / 2, top: by - bottom * s - h, width: W * s, height: h, cx, cy: by - bottom * s - h / 2 };
  }
  function sizeStack() {
    W = Math.round(Math.min(260, stage.clientWidth * 0.74));
    k = W / 300;
    stack.style.width = W + "px";
    stack.style.marginLeft = -W / 2 + "px";
    bunBot.style.bottom = "0px";
    state.layers.forEach((l, i) => (l.el.style.bottom = layerBottom(i) + "px"));
    bunTop.style.bottom = topBottom() + "px";
    fit(true);
  }

  function makeLayer(html, cls = "") {
    const el = document.createElement("div");
    el.className = "layer " + cls;
    el.innerHTML = html;
    return el;
  }

  // ---------- partículas e fumaça (pool: nada de criar nós a cada toque) ----------
  let pool = [], smokes = [], pi = 0, si = 0;
  function bits(g, x, y, n = 12) {
    const meat = g.som === "meat";
    for (let i = 0; i < n; i++) {
      const p = pool[pi++ % pool.length];
      const a = (-160 + Math.random() * 140) * (Math.PI / 180);
      const d = (meat ? 50 : 30) + Math.random() * (meat ? 70 : 40);
      const sz = meat ? 0.5 + Math.random() * 0.6 : 0.7 + Math.random() * 0.9;
      gsap.killTweensOf(p);
      gsap.fromTo(p, { x, y, scale: sz, opacity: 1, background: g.bits[i % g.bits.length], boxShadow: meat ? "0 0 8px " + g.bits[0] : "none" },
        { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * (meat ? 1.4 : 0.8), duration: 0.6 + Math.random() * 0.4, ease: "power2.out",
          onComplete: () => gsap.to(p, { opacity: 0, y: "+=" + (meat ? -10 : 14), duration: 0.3 }) });
    }
  }
  function smoke(x, y) {
    for (let i = 0; i < 3; i++) {
      const s = smokes[si++ % smokes.length];
      gsap.killTweensOf(s);
      gsap.fromTo(s, { x: x + (i - 1) * 40 + Math.random() * 16, y, scale: 0.8, opacity: 0.55 },
        { y: y - 90 - Math.random() * 40, x: "+=" + (Math.random() * 30 - 15), scale: 2.6, opacity: 0, duration: 1.4 + i * 0.2, delay: i * 0.12, ease: "power1.out" });
    }
  }

  // ---------- tampa: levanta e volta ----------
  // mantém a posição visual ao trocar o "bottom" (o y compensa) e anima a partir daí
  function moveTop(newBottom) {
    gsap.killTweensOf(bunTop);
    const curB = parseFloat(bunTop.style.bottom) || 0;
    const curY = gsap.getProperty(bunTop, "y") || 0;
    const visual = curB - curY;
    bunTop.style.bottom = newBottom + "px";
    gsap.set(bunTop, { y: newBottom - visual });
  }
  function liftTop() {
    moveTop(topBottom());
    gsap.to(bunTop, { y: -64, rotation: -3, duration: 0.32, ease: "power2.out" });
  }
  function dropTop(delay = 0) {
    gsap.to(bunTop, { y: 0, rotation: 0, duration: 0.24, delay, ease: "power2.in", onComplete: () => {
      sfx("bun", { pan: 0 });
      gsap.fromTo(bunTop, { scaleY: 0.86, scaleX: 1.05 }, { scaleY: 1, scaleX: 1, duration: 0.7, ease: "elastic.out(1, .45)" });
    } });
  }

  // ---------- adicionar camada ----------
  function add(id, opts = {}) {
    if (state.layers.length >= MAX) {
      sfx("error");
      gsap.fromTo(stage, { x: -8 }, { x: 0, duration: 0.5, ease: "elastic.out(1, .3)" });
      toast("Calma, parrilleiro! Até " + MAX + " camadas.");
      return false;
    }
    const g = B.ING[id];
    const i = state.layers.length;
    const el = makeLayer(B.layerSVG(id));
    el.style.bottom = layerBottom(i) + "px";
    el.style.zIndex = 10 + i;
    el.style.visibility = "hidden";
    stack.insertBefore(el, bunTop);
    state.layers.push({ id, el });
    fit();
    const tgt = slotRect(i, id);
    liftTop();
    hideHint();

    // voo: sai do card do anel (ou cai do alto) e pousa no lugar exato
    const fly = document.createElement("div");
    fly.className = "fly";
    fly.innerHTML = B.layerSVG(id);
    Object.assign(fly.style, { left: tgt.left + "px", top: tgt.top + "px", width: tgt.width + "px" });
    document.body.appendChild(fly);
    let src;
    if (opts.from) {
      const r = opts.from.getBoundingClientRect();
      src = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
    } else src = { x: tgt.cx, y: tgt.cy - 220, w: tgt.width * 0.9 };
    const pan = window.SFX?.panOf(stage) ?? 0;
    sfx("fly", { pan });
    const tl = gsap.timeline({ onComplete: () => impact(id, el, fly, tgt) });
    gsap.set(fly, { x: src.x - tgt.cx, y: src.y - tgt.cy, scale: src.w / tgt.width, rotation: opts.from ? -10 : 0, opacity: opts.from ? 1 : 0, transformOrigin: "50% 50%" });
    if (opts.from) {
      tl.to(fly, { x: 0, y: -84 * scaleNow - 26, scale: 1.06, rotation: 6, duration: 0.42, ease: "power3.out" })
        .to(fly, { y: 0, scale: 1, rotation: 0, duration: 0.22, ease: "power2.in" });
    } else {
      tl.to(fly, { y: -70, opacity: 1, scale: 1, duration: 0.22, ease: "power2.out" })
        .to(fly, { y: 0, rotation: 0, duration: 0.2, ease: "power2.in" });
    }
    return true;
  }
  function impact(id, el, fly, tgt) {
    const g = B.ING[id];
    fly.remove();
    el.style.visibility = "visible";
    gsap.fromTo(el, { scaleY: 0.7, scaleX: 1.08 }, { scaleY: 1, scaleX: 1, duration: 0.8, ease: "elastic.out(1, .42)" });
    // quem está embaixo sente o peso
    const below = [bunBot, ...state.layers.map((l) => l.el).filter((x) => x !== el)];
    gsap.fromTo(below, { scaleY: 0.95 }, { scaleY: 1, duration: 0.55, ease: "elastic.out(1, .5)", overwrite: "auto" });
    const pan = window.SFX?.panOf(stage) ?? 0;
    const w = { meat: 0.85, crunch: 0.5, cheese: 0.3, sauce: 0.15, leaf: 0.2, soft: 0.3 }[g.som] ?? 0.4;
    if (g.som !== "sauce") sfx("drop", { w, pan });
    if (g.som === "meat") sfx("sizzle", { pan });
    else sfx(g.som, { pan });
    const sr = stage.getBoundingClientRect();
    const x = tgt.cx - sr.left, y = tgt.top - sr.top + 6;
    bits(g, x, y, g.som === "meat" ? 14 : 10);
    if (g.som === "meat") smoke(x, y);
    dropTop(0.06);
    refresh();
  }

  // ---------- tirar camada ----------
  function remove(index) {
    const L = state.layers[index];
    if (!L) return;
    state.layers.splice(index, 1);
    const dir = index % 2 ? 1 : -1;
    sfx("remove", { pan: dir * 0.5 });
    gsap.to(L.el, { x: dir * 240, y: -150, rotation: dir * 38, opacity: 0, duration: 0.5, ease: "power2.in", onComplete: () => L.el.remove() });
    relayout(index);
    refresh();
  }
  function relayout(from = 0) {
    state.layers.forEach((l, i) => {
      l.el.style.zIndex = 10 + i;
      if (i >= from) gsap.to(l.el, { bottom: layerBottom(i), duration: 0.5, delay: (i - from) * 0.03, ease: "back.out(1.5)" });
    });
    gsap.killTweensOf(bunTop);
    gsap.to(bunTop, { bottom: topBottom(), y: 0, rotation: 0, duration: 0.55, ease: "back.out(1.5)" });
    fit();
  }
  function clear(quiet) {
    const ls = state.layers.splice(0);
    if (!quiet && ls.length) sfx("whoosh");
    ls.reverse().forEach((l, j) => {
      const dir = j % 2 ? 1 : -1;
      gsap.killTweensOf(l.el);
      if (quiet) return l.el.remove();
      gsap.to(l.el, { x: dir * (200 + Math.random() * 60), y: -120 - Math.random() * 80, rotation: dir * (25 + Math.random() * 30), opacity: 0, duration: 0.45, delay: j * 0.035, ease: "power2.in", onComplete: () => l.el.remove() });
    });
    gsap.killTweensOf(bunTop);
    if (quiet) { bunTop.style.bottom = topBottom() + "px"; gsap.set(bunTop, { y: 0, rotation: 0 }); }
    else gsap.to(bunTop, { bottom: topBottom(), y: 0, rotation: 0, duration: 0.6, delay: 0.15, ease: "bounce.out", onComplete: () => sfx("bun") });
    fit(quiet);
    refresh();
  }

  // ---------- pão ----------
  function setPao(pao, instant) {
    if (pao === state.pao && !instant) return;
    state.pao = pao;
    $$("#paes button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pao === pao)));
    morphPill($(`#paes [data-pao="${pao}"]`), instant);
    const swap = () => { bunTop.innerHTML = B.bunTopSVG(pao); bunBot.innerHTML = B.bunBottomSVG(pao); };
    if (instant) return swap();
    sfx("pill");
    gsap.timeline()
      .to([bunTop, bunBot], { scaleY: 0.08, scaleX: 1.06, duration: 0.16, ease: "power2.in" })
      .add(swap)
      .to([bunTop, bunBot], { scaleY: 1, scaleX: 1, duration: 0.7, ease: "elastic.out(1, .45)" })
      .add(() => sfx("bun"), 0.18);
    refresh();
  }
  function morphPill(btn, instant) {
    const p = btn.parentElement.querySelector(".chip-pill");
    const x = btn.offsetLeft - 4, w = btn.offsetWidth;
    if (instant || p._w == null) { gsap.set(p, { x, width: w }); p._x = x; p._w = w; return; }
    const minX = Math.min(p._x, x), maxR = Math.max(p._x + p._w, x + w);
    gsap.timeline().to(p, { x: minX, width: maxR - minX, scaleY: 0.86, duration: 0.18, ease: "power2.in" })
      .to(p, { x, width: w, scaleY: 1, duration: 0.6, ease: "elastic.out(1, .6)" });
    p._x = x; p._w = w;
  }

  // ---------- comanda: qual burger do cardápio é esse? ----------
  function rank(ids) {
    const set = new Set(ids);
    return B.BURGERS.filter((b) => !b.variante).map((b) => {
      const r = new Set(b.camadas);
      const inter = [...r].filter((x) => set.has(x)).length;
      const union = new Set([...r, ...set]).size;
      return { b, score: inter / union, missing: [...r].filter((x) => !set.has(x)), extra: [...set].filter((x) => !r.has(x)) };
    }).sort((a, c) => c.score - a.score || a.missing.length - c.missing.length || a.b.preco - c.b.preco);
  }
  const names = (arr) => arr.map((id) => B.ING[id].curto.toLowerCase()).join(", ");
  let best = null;
  function refresh() {
    const ids = state.layers.map((l) => l.id);
    $("#cmd-n").textContent = ids.length === 1 ? "1 camada" : ids.length + " camadas";
    // contador nos cards do anel
    const count = {};
    ids.forEach((id) => (count[id] = (count[id] || 0) + 1));
    cards.forEach((c) => {
      const n = count[c.dataset.id] || 0;
      c.classList.toggle("has", n > 0);
      c.querySelector(".rc-count").textContent = n;
    });
    // chips da montagem (de cima para baixo, como se lê um burger)
    $("#cmd-mine").innerHTML = ids.map((id, i) => ({ id, i })).reverse().map(({ id, i }) =>
      `<button class="mine-chip" type="button" data-i="${i}" aria-label="Tirar ${B.ING[id].curto}">${B.ING[id].curto}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>`).join("");

    const label = $("#cmd-label"), name = $("#cmd-name"), diff = $("#cmd-diff"), priceP = $("#cmd-price"), order = $("#btn-order");
    const wasExact = state.exact;
    if (!ids.length) {
      label.textContent = "Comece pela carne.";
      name.textContent = "Toque no Angus 180 g";
      priceP.hidden = true;
      diff.innerHTML = "";
      order.textContent = "Pedir no cardápio online";
      state.exact = null; best = null;
      stamp(false);
      return;
    }
    const top = rank(ids)[0];
    best = top;
    const exact = !top.missing.length && !top.extra.length;
    const near = !exact && top.score >= 0.5;
    const dup = Object.entries(count).filter(([id, n]) => n > 1 && id !== "bacon").map(([id]) => id);
    let txt = "";
    if (exact) {
      label.textContent = "Você montou o";
      name.textContent = top.b.nome;
      setPrice(top.b.preco, state.pao === top.b.pao ? "preço do cardápio" : `no cardápio vem no pão ${B.PAES[top.b.pao].curto.toLowerCase()}`);
      if (top.b.id === "brasa-burguer") txt = "Também sai como <b>Brasa Metadinha</b> (R$ 37,50): partido ao meio e grelhado de novo, de ladinho.";
      order.textContent = "Pedir o " + top.b.nome;
    } else if (near) {
      label.textContent = "Parece o";
      name.textContent = top.b.nome;
      setPrice(top.b.preco, "preço do cardápio");
      if (top.missing.length) txt += `Falta: <b>${names(top.missing)}</b>. `;
      if (top.extra.length) txt += `A mais: <b>${names(top.extra)}</b>. `;
      txt += "Ajustes você combina no pedido.";
      order.textContent = "Pedir o " + top.b.nome;
    } else {
      label.textContent = "Montagem livre";
      name.textContent = "Do seu jeito";
      priceP.hidden = true;
      txt = `O mais perto no cardápio é o <b>${top.b.nome}</b> (${brl(top.b.preco)}). Pede ele e ajusta na observação.`;
      order.textContent = "Pedir no cardápio online";
    }
    if (!ids.some((id) => PROT.includes(id))) txt += (txt ? " " : "") + "Ainda sem carne: o Angus 180 g é a alma da casa.";
    if (dup.length) txt += ` Camada dupla de <b>${names(dup)}</b>: combine no pedido.`;
    diff.innerHTML = txt.trim();
    state.exact = exact ? top.b.id : null;
    if (exact && wasExact !== state.exact) stamp(true);
    else if (!exact) stamp(false);
    gsap.fromTo(name, { opacity: 0.2, y: 8 }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out", overwrite: true });
  }
  function setPrice(v, note) {
    const p = $("#cmd-price"), out = $("#cmd-price-v");
    p.hidden = false;
    $("#cmd-price-note").textContent = note;
    if (state.price === v) return;
    const o = { v: state.price || v * 0.6 };
    state.price = v;
    let lastI = 0;
    gsap.to(o, { v, duration: 0.6, ease: "power2.out", onUpdate: () => {
      out.textContent = brl(Math.round(o.v * 2) / 2);
      const i = Math.floor(o.v);
      if (i !== lastI) { lastI = i; sfx("count", { i: i % 8 }); }
    }, onComplete: () => (out.textContent = brl(v)) });
  }
  function stamp(on) {
    const s = $("#cmd-stamp");
    if (!on) { gsap.to(s, { opacity: 0, scale: 0.6, duration: 0.25, overwrite: true }); return; }
    gsap.fromTo(s, { scale: 2.4, opacity: 0, rotation: -24 }, { scale: 1, opacity: 0.95, rotation: -12, duration: 0.5, delay: 0.25, ease: "back.out(2.2)", overwrite: true,
      onStart: () => sfx("stamp") });
    setTimeout(() => sfx("bell"), 520);
    const c = $("#comanda");
    gsap.fromTo(c, { boxShadow: "0 0 0 0 rgba(250,124,11,0)" }, { boxShadow: "0 0 0 2px rgba(250,124,11,.9), 0 20px 60px rgba(250,124,11,.35)", duration: 0.35, delay: 0.25, yoyo: true, repeat: 1, clearProps: "boxShadow" });
  }

  // ---------- anel 3D ----------
  let ring, ringStage, cards = [], N = 0, STEP = 0, R = 260, frontIdx = -1, touched = false, idle = null;
  const rot = { v: 0 };
  function buildRing() {
    ring = $("#ring");
    ringStage = $("#ring-stage");
    N = B.ORDEM.length;
    STEP = 360 / N;
    ring.innerHTML = B.ORDEM.map((id, i) => `<button class="rc" type="button" tabindex="-1" role="option" data-i="${i}" data-id="${id}" aria-label="${B.ING[id].nome}">
        <span class="rc-art">${B.cardSVG(id)}</span><span class="rc-name">${B.ING[id].curto}</span><span class="rc-count">0</span></button>`).join("");
    cards = $$(".rc", ring);
    R = Math.round(48 / Math.tan(Math.PI / N) + 14);
    cards.forEach((c, i) => (c.style.transform = `rotateY(${i * STEP}deg) translateZ(${R}px)`));
    render();
  }
  function render() {
    ring.style.transform = `translateZ(${-R}px) rotateX(-10deg) rotateY(${rot.v}deg)`;
    for (let i = 0; i < N; i++) {
      const a = ((((i * STEP + rot.v) % 360) + 540) % 360) - 180;
      const f = (Math.cos((a * Math.PI) / 180) + 1) / 2;
      const c = cards[i];
      c.style.opacity = (0.08 + 0.92 * Math.pow(f, 2.2)).toFixed(3);
      c.style.pointerEvents = f > 0.8 ? "auto" : "none";
    }
    const idx = (((Math.round(-rot.v / STEP)) % N) + N) % N;
    if (idx !== frontIdx) {
      cards[frontIdx]?.classList.remove("front");
      cards[idx].classList.add("front");
      frontIdx = idx;
      $("#ring-name").textContent = B.ING[B.ORDEM[idx]].curto;
      if (touched) sfx("tick", { pan: 0 });
    }
  }
  function rotateTo(i, dur = 0.5) {
    let t = -i * STEP;
    t += Math.round((rot.v - t) / 360) * 360;
    gsap.killTweensOf(rot);
    return gsap.to(rot, { v: t, duration: dur, ease: "power3.inOut", onUpdate: render });
  }
  function snapTo(target) {
    gsap.killTweensOf(rot);
    gsap.to(rot, { v: Math.round(target / STEP) * STEP, duration: 0.9, ease: "power3.out", onUpdate: render });
  }
  function stopIdle() { if (idle) { idle.kill(); idle = null; } }
  function startIdle() {
    if (touched || idle) return;
    idle = gsap.to(rot, { v: "-=360", duration: 48, ease: "none", repeat: -1, onUpdate: render });
  }
  function interact() {
    if (!touched) { touched = true; stopIdle(); }
    state.preset++; // cancela uma montagem automática em andamento
    markPreset(null);
  }
  function addFront(from = true) {
    const c = cards[frontIdx];
    const art = c.querySelector(".rc-art");
    sfx("pick", { pan: 0 });
    // o pulso vai na arte: o transform do card é o lugar dele no anel (rotateY + translateZ)
    gsap.fromTo(art, { scale: 0.82 }, { scale: 1, duration: 0.55, ease: "elastic.out(1, .4)" });
    return add(B.ORDEM[frontIdx], { from: from ? art : null });
  }
  function pickCard(i) {
    if (i === frontIdx) return addFront();
    rotateTo(i, 0.4).then(() => addFront());
  }
  function bindRing() {
    let drag = null;
    ringStage.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, r: rot.v, lx: e.clientX, lt: performance.now(), vx: 0, moved: false, card: e.target.closest(".rc") };
    });
    window.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
          drag.moved = true;
          interact();
          gsap.killTweensOf(rot);
          drag.r = rot.v;
          drag.x = e.clientX;
          ringStage.classList.add("drag");
          try { ringStage.setPointerCapture(e.pointerId); } catch { /* ok */ }
        } else if (Math.abs(dy) > 12) { drag = null; return; }
        return;
      }
      rot.v = drag.r + (e.clientX - drag.x) * 0.34;
      const now = performance.now();
      const dt = now - drag.lt;
      if (dt > 0) { drag.vx = drag.vx * 0.5 + ((e.clientX - drag.lx) / dt) * 0.5; drag.lx = e.clientX; drag.lt = now; }
      render();
    }, { passive: true });
    const up = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      ringStage.classList.remove("drag");
      if (!d.moved) {
        if (d.card && e.type === "pointerup") { interact(); pickCard(+d.card.dataset.i); }
        return;
      }
      // inércia: a velocidade do dedo empurra o anel, depois ele encaixa num ingrediente
      snapTo(rot.v + d.vx * 0.34 * 240);
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    const step = (dir) => { interact(); rotateTo(frontIdx + dir, 0.45); };
    $("#ring-prev").addEventListener("click", () => step(-1));
    $("#ring-next").addEventListener("click", () => step(1));
    ringStage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); interact(); addFront(); }
    });
    $("#btn-add").addEventListener("click", () => { interact(); addFront(); });
    // gira sozinho só quando está na tela e ninguém mexeu ainda
    new IntersectionObserver(([en]) => { if (en.isIntersecting) startIdle(); else stopIdle(); }).observe(ringStage);
  }

  // ---------- cardápio que se monta sozinho ----------
  function markPreset(id) { $$(".preset").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === id))); }
  function preset(id) {
    const b = B.BURGERS.find((x) => x.id === id);
    if (!b) return;
    touched = true;
    stopIdle();
    const token = ++state.preset;
    markPreset(id);
    if (state.layers.length) clear(false);
    if (b.pao !== state.pao) setPao(b.pao);
    let j = 0;
    const next = () => {
      if (token !== state.preset || j >= b.camadas.length) return;
      const ingId = b.camadas[j++];
      const i = B.ORDEM.indexOf(ingId);
      rotateTo(i, 0.26).then(() => {
        if (token !== state.preset) return;
        addFront(true);
        gsap.delayedCall(0.3, next);
      });
    };
    gsap.delayedCall(state.layers.length ? 0.55 : 0.2, next);
  }

  // ---------- pedido ----------
  function orderText() {
    const ids = state.layers.map((l) => l.id);
    let t = `Oi, Brasa! Montei na página: ${B.PAES[state.pao].nome}`;
    if (ids.length) t += " + " + ids.map((id) => B.ING[id].nome.toLowerCase()).join(" + ");
    t += ".";
    if (best) {
      const exact = !best.missing.length && !best.extra.length;
      if (exact) t += ` É o ${best.b.nome} (${brl(best.b.preco)}).`;
      else if (best.score >= 0.5) {
        t += ` Base: ${best.b.nome} (${brl(best.b.preco)}).`;
        if (best.missing.length) t += ` Sem ${names(best.missing)}.`;
        if (best.extra.length) t += ` Com ${names(best.extra)}.`;
      }
    }
    return t;
  }

  // ---------- início ----------
  function init(g) {
    gsap = g;
    stage = $("#stage");
    stack = $("#stack");
    bitsBox = $("#bits");
    pool = Array.from({ length: 24 }, () => bitsBox.appendChild(document.createElement("i")));
    smokes = Array.from({ length: 6 }, () => bitsBox.appendChild(document.createElement("b")));
    bunBot = makeLayer(B.bunBottomSVG(state.pao), "bun-bot");
    bunTop = makeLayer(B.bunTopSVG(state.pao), "bun-top");
    stack.append(bunBot, bunTop);
    sizeStack();
    buildRing();
    bindRing();
    morphPill($('#paes [aria-pressed="true"]'), true);

    $("#paes").addEventListener("click", (e) => {
      const b = e.target.closest("[data-pao]");
      if (b) { interact(); setPao(b.dataset.pao); }
    });
    $("#cmd-mine").addEventListener("click", (e) => {
      const c = e.target.closest(".mine-chip");
      if (c) { interact(); remove(+c.dataset.i); }
    });
    $("#btn-undo").addEventListener("click", () => {
      interact();
      if (state.layers.length) remove(state.layers.length - 1);
      else sfx("error");
    });
    $("#btn-clear").addEventListener("click", () => { interact(); clear(false); });
    $("#btn-copy").addEventListener("click", () => {
      const t = orderText();
      (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => {
        sfx("ding");
        toast("Pedido copiado. Cola na observação do pedido.");
      }).catch(() => toast(t));
    });
    $("#btn-order").addEventListener("click", () => {
      sfx("sizzle");
      const sr = stage.getBoundingClientRect();
      bits({ bits: ["#ff7a1a", "#ffb21a", "#ffd23f"], som: "meat" }, sr.width / 2, sr.height - 120, 16);
    });
    $("#btn-order").href = SHOP;

    // atalhos do cardápio
    $("#presets").innerHTML = B.BURGERS.filter((b) => !b.variante).map((b) =>
      `<button class="preset" type="button" data-id="${b.id}" aria-pressed="false">${B.burgerSVG(b.pao, b.camadas)}<span>${b.nome.replace("Brasa ", "")}</span></button>`).join("");
    $("#presets").addEventListener("click", (e) => {
      const b = e.target.closest(".preset");
      if (b) preset(b.dataset.id);
    });

    let rw = innerWidth;
    addEventListener("resize", () => {
      if (Math.abs(innerWidth - rw) < 2) return;
      rw = innerWidth;
      sizeStack();
    });
    refresh();
  }
  // entrada da seção: o pão cai na tábua e os cards entram no anel
  function enter() {
    gsap.fromTo(bunBot, { y: -260, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: "power2.in", onComplete: () => {
      sfx("bun");
      gsap.fromTo(bunBot, { scaleY: 0.8, scaleX: 1.06 }, { scaleY: 1, scaleX: 1, duration: 0.7, ease: "elastic.out(1, .45)" });
    } });
    gsap.fromTo(bunTop, { y: -320, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: 0.25, ease: "power2.in", onComplete: () => {
      sfx("bun");
      gsap.fromTo(bunTop, { scaleY: 0.82, scaleX: 1.06 }, { scaleY: 1, scaleX: 1, duration: 0.8, ease: "elastic.out(1, .45)" });
    } });
    gsap.fromTo(cards.map((c) => c.firstElementChild), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, stagger: 0.04, delay: 0.4, ease: "back.out(2.2)" });
  }
  let hintGone = false;
  function hideHint() {
    if (hintGone) return;
    hintGone = true;
    gsap.to("#stage-hint", { opacity: 0, y: -8, duration: 0.4 });
  }

  window.Montador = { init, enter, preset, add, toast, morphPill, state };
})();
