// Guna · página viva: abertura, hero com o burger DESMONTADO (fotos reais em camadas) e nome gigante,
// montador fotográfico camada a camada com preço oficial, AR que funciona em qualquer aparelho, história e unidades.
// Regra da casa: preço só o publicado pela loja. Adicional sem preço publicado vira "combinar no pedido".
import { ING, PAES, ordem, somDe } from "./ing.js";
import { PhotoStack, preload, fotoSrc } from "./foto.js";
import { AR } from "./ar.js";

const M = window.GUNA_MENU;
const gsap = window.gsap, ST = window.ScrollTrigger;
if (gsap && ST) gsap.registerPlugin(ST);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const brlCurto = (v) => "R$ " + (Number.isInteger(v) ? v : v.toFixed(2).replace(".", ","));
const sfx = (n, o) => window.SFX?.play(n, o);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const norm = (s) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calmo = new URLSearchParams(location.search).get("calmo") === "1";
if (calmo) document.documentElement.classList.add("calmo");
const goto = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

// ---------------------------------------------------------------- unidades e canais (Linktree @gunamade + cardápios oficiais)
const UNITS = {
  gar: { id: "gar", nome: "Garopaba", sub: "Centro", end: "Rua Rio Grande do Sul, 161 · Centro · Garopaba/SC", horas: "Todos os dias · 11h30 às 23h", wa: "5548996560756", menu: "gar",
    canais: [{ n: "Anota AI", d: "Cardápio online da loja (entrega e retirada)", url: "https://pedido.anota.ai/loja/guna-hamburgueria", ic: "🛵" }] },
  flp: { id: "flp", nome: "Campeche", sub: "Florianópolis", end: "Av. Campeche, 1512, sala 07 · Campeche · Florianópolis/SC", horas: "Seg a dom · 12h às 22h45", wa: "5548991007136", menu: "flp",
    nota: "Entrega em Campeche, Novo Campeche, Rio Tavares, Canto da Lagoa, Porto da Lagoa e Morro das Pedras. Pedido mínimo R$ 30.",
    canais: [{ n: "Goomer", d: "Cardápio online da loja Floripa", url: "https://www.goomer.app/guna-hamburgueria-floripa/menu", ic: "🛵" }] },
  srf: { id: "srf", nome: "Surfland", sub: "Campo Duna · Garopaba", end: "Surfland Brasil · Campo Duna · Garopaba/SC", horas: "Confira no iFood", wa: "5548991255950", menu: "gar",
    nota: "Cardápio de referência: Garopaba. Itens e preços finais da Surfland no iFood.",
    canais: [{ n: "iFood", d: "Pedidos da Surfland pelo iFood", url: "https://www.ifood.com.br/delivery/garopaba-sc/guna-hamburgueria-surfland-campo-duna/958d3357-1f7a-449e-a36d-54f6131632ba", ic: "🛵" }] },
};
const state = { unit: localStorage.getItem("guna-unit") || "gar", cat: null, q: "", bag: JSON.parse(localStorage.getItem("guna-bag") || "[]") };
if (!UNITS[state.unit]) state.unit = "gar";
const U = () => UNITS[state.unit];
const menu = () => M.items.filter((i) => i.u === U().menu);
const burgers = () => menu().filter((i) => i.L && i.kind === "burger");
const byId = (id) => M.items.find((i) => i.id === id);

// ---------------------------------------------------------------- adicionais: nome da loja → camada
const OPT2ING = [[/extra\s*burg/i, "carne"], [/burguer de carne/i, "carne"], [/sem lactose/i, "sem_lactose"], [/cheddar/i, "cheddar"], [/mussarela|mozarela/i, "mussarela"], [/brie/i, "brie"], [/gorgonzola/i, "gorgonzola"], [/bacon/i, "bacon"], [/abacate/i, "abacate"], [/abacaxi/i, "abacaxi"], [/ovo/i, "ovo"], [/geleia/i, "geleia"], [/shi+ta?ke|cogumelo/i, "shitake"], [/salsa/i, "salsa"], [/lentilha/i, "lentilha"], [/gr[aã]o/i, "grao"], [/frango/i, "frango"], [/p[aã]o integral/i, "pao_int"], [/tapioca/i, "tapioca"]];
const optIng = (name) => OPT2ING.find(([re]) => re.test(name))?.[1];
function priced(item) {
  const out = {}; const others = [];
  for (const g of item.opts || []) {
    if (g.max <= 1 && g.min === 1) continue;
    for (const o of g.o) { const id = optIng(o.n); if (id) { if (!(id in out) || o.p < out[id].p) out[id] = { p: o.p, n: o.n, g: g.g, max: g.max }; } else others.push({ ...o, g: g.g, max: g.max }); }
  }
  return { byIng: out, others };
}
const cheeseGroup = (item) => (item.opts || []).find((g) => /queijo/i.test(g.g) && g.min === 1);
const CHEESE_ID = { cheddar: "cheddar", mussarela: "mussarela", brie: "brie", gorgonzola: "gorgonzola", "sem lactose": "sem_lactose" };
const cheeseIdOf = (name) => CHEESE_ID[norm(name).trim()] || (/lactose/i.test(name) ? "sem_lactose" : null);
const recipeOf = (b, ch) => b.L.filter((id) => !PAES[id]).map((id) => (id === "QUEIJO" ? ch || (cheeseGroup(b) ? cheeseIdOf(cheeseGroup(b).o[0].n) || "cheddar" : "cheddar") : id));
const paoOf = (b) => b.L.find((id) => PAES[id]) || "pao";
const fotosDe = (pao, ids) => [pao === "tapioca" ? "tapioca" : pao + "_top", pao === "tapioca" ? "tapioca" : pao + "_bot", ...ids];

// ================================================================ ABERTURA (4 s, 1x por sessão, pular, à prova de falha)
function intro() {
  const el = $("#intro");
  if (!document.documentElement.classList.contains("intro-on") || !el) return Promise.resolve();
  sessionStorage.setItem("guna-intro", "1");
  return new Promise(async (done) => {
    let ended = false;
    const end = () => { if (ended) return; ended = true; el.remove(); document.documentElement.classList.replace("intro-on", "intro-off"); done(); };
    const fail = setTimeout(end, 8000);
    $("#inSkip").addEventListener("click", () => { tl?.progress(1); end(); });
    let tl;
    if (!gsap || calmo) { setTimeout(end, 600); return; }
    const ozzy = burgers().find((b) => /ozzy/i.test(b.n)) || burgers()[0];
    const ids = recipeOf(ozzy), pao = paoOf(ozzy);
    await Promise.race([preload(fotosDe(pao, ids)), new Promise((r) => setTimeout(r, 1800))]);
    const cm = Math.min(innerWidth * 0.58, 380) / 11.5;
    const st = new PhotoStack($("#inStack"), pao, ids, { cmPx: cm, gap: 1.1, explode: 0.55 });
    const layers = $$(".ps-l", $("#inStack"));
    gsap.set(layers, { opacity: 0 });
    tl = gsap.timeline({ onComplete: () => { clearTimeout(fail); end(); } });
    tl.to(".in-rays", { opacity: 1, scale: 1, duration: 1.1, ease: "expo.out" }, 0)
      .to(".in-rays", { rotate: 40, duration: 4.4, ease: "none" }, 0)
      .to(".in-sol", { opacity: 1, scale: 1.25, duration: 0.55, ease: "back.out(2.2)" }, 0.05)
      .to(".in-sol", { y: -innerHeight * 0.3, scale: 0.55, duration: 0.7, ease: "expo.inOut" }, 0.65);
    // camadas caem uma a uma, de baixo pra cima, e assentam
    layers.forEach((l, i) => {
      const t = 0.7 + i * 0.1;
      tl.fromTo(l, { opacity: 0, y: -innerHeight * 0.55, rotate: (i % 2 ? 1 : -1) * 14 }, { opacity: 1, y: 0, rotate: 0, duration: 0.42, ease: "power3.in" }, t)
        .fromTo(l, { scaleY: 0.8, scaleX: 1.08 }, { scaleY: 1, scaleX: 1, duration: 0.5, ease: "elastic.out(1,.45)", transformOrigin: "50% 100%" }, t + 0.42);
    });
    const tJunta = 0.7 + layers.length * 0.1 + 0.45;
    tl.add(() => { st.explode(0, 0.45); sfx("carne"); }, tJunta)
      .to(".in-stack", { y: -innerHeight * 0.04, scale: 1.06, duration: 0.6, ease: "expo.out" }, tJunta)
      .to(".in-word", { opacity: 1, y: 0, duration: 0.6, ease: "expo.out", startAt: { y: 30 } }, tJunta + 0.15)
      .fromTo(".in-word img", { scale: 0, rotate: -30 }, { scale: 1, rotate: 0, duration: 0.6, ease: "back.out(2.4)" }, tJunta + 0.15)
      .to(".in-wave", { yPercent: -100, duration: 0.85, ease: "expo.inOut" }, tJunta + 1.0)
      .to(el, { opacity: 0, duration: 0.35 }, tJunta + 1.65);
  });
}

// ================================================================ HERO: burger desmontado + nome gigante + linhas de chamada
const Hero = (() => {
  let list = [], idx = 0, st, eNow = 1, busy = false, autoT, seen = false;
  const host = $("#hStack");
  const E_MAX = 1;
  const pick = () => {
    const pref = ["ozzy", "melt", "sweet bacon", "classic duplo", "kauai", "picanha", "fire", "soul", "zicatela", "cogu", "makasih"];
    const bs = burgers().filter((b) => !/kids/i.test(b.n));
    const ord = pref.map((p) => bs.find((b) => norm(b.n) === p)).filter(Boolean);
    return [...ord, ...bs.filter((b) => !ord.includes(b))].slice(0, 9);
  };
  function fit() {
    if (!st) return;
    const W = host.clientWidth, H = host.clientHeight;
    let cm = Math.min(W * (W < 600 ? 0.6 : 0.4), 470) / 11.5;
    st.opt.cmPx = cm; st.e = E_MAX; const h = st.height(); if (h > H) cm *= H / h;
    st.opt.cmPx = cm; st.explode(eNow); labels();
  }
  function labels() {
    const a = st.anchors(), W = host.clientWidth, H = host.clientHeight, cx = W / 2;
    const half = Math.max(...a.map((x) => x.w / 2));
    const op = clamp((eNow - 0.35) * 2.2, 0, 1);
    let svg = "", html = "", n = 0;
    a.forEach((x, i) => {
      if (i === 0) return; // pão de baixo: o de cima já leva o nome do pão
      const side = n++ % 2 ? -1 : 1, y = H - x.y;
      const ex = cx + side * x.w * 0.42, lx = cx + side * (half + 12);
      svg += `<path d="M${ex} ${y} L${lx} ${y}"/><circle cx="${ex}" cy="${y}" r="2.6"/>`;
      const nm = ING[x.id]?.n || "";
      html += side > 0 ? `<span class="h-lab r" style="left:${lx + 6}px;top:${y}px">${esc(nm)}</span>` : `<span class="h-lab l" style="right:${W - lx + 6}px;top:${y}px">${esc(nm)}</span>`;
    });
    $("#hLines").innerHTML = svg; $("#hLabels").innerHTML = html;
    $("#hLines").style.opacity = $("#hLabels").style.opacity = op;
  }
  function text(b, dir = 1) {
    const g = $("#hGiant"), nome = b.n.toUpperCase();
    const set = () => { g.textContent = nome; g.classList.toggle("long", nome.length > 6); };
    $("#hPrice").textContent = brlCurto(b.p);
    $("#hKicker").textContent = `${b.cat} · ${U().nome}`;
   $("#hDots").innerHTML = list.map((_, i) => `<i class="${i === idx ? "on" : ""}"></i>`).join("");
    if (!gsap) return set();
    gsap.timeline().to(g, { x: -dir * 60, opacity: 0, duration: 0.22, ease: "power2.in" }).add(set)
      .fromTo(g, { x: dir * 70, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "expo.out" });
    gsap.fromTo("#hSticker", { scale: 0, rotate: -40 }, { scale: 1, rotate: 12, duration: 0.6, ease: "back.out(2.6)", delay: 0.25 });
  }
  async function show(i, dir = 1) {
    if (busy) return; busy = true;
    idx = (i + list.length) % list.length;
    const b = list[idx], ids = recipeOf(b), pao = paoOf(b);
    await preload(fotosDe(pao, ids));
    text(b, dir);
    if (!st) { st = new PhotoStack(host, pao, ids, { gap: 1.25, explode: eNow }); fit(); if (gsap) st.dropIn(0.06); busy = false; return; }
    const out = st.flyOut(dir);
    const go = () => { st.setAll(ids, pao); gsap?.set(st.wrap.children, { x: 0, rotate: 0, opacity: 1 }); fit(); const d = st.dropIn(0.05); setTimeout(() => (busy = false), (d || 0.4) * 600); setTimeout(labels, 50); };
    out ? out.then(go) : go();
  }
  function next(d) { sfx("whoosh", { vol: 0.5 }); show(idx + d, d); auto(); }
  function auto() { clearTimeout(autoT); autoT = setTimeout(() => { if (scrollY < innerHeight * 0.4 && !document.hidden) show(idx + 1, 1); auto(); }, 6500); }
  function scrub(p) {
    // rolar junta o burger (explodido → montado) e o nome gigante sobe/encolhe
    eNow = E_MAX * (1 - clamp(p * 1.25, 0, 1));
    if (st) { st.explode(eNow); labels(); }
    if (gsap) gsap.set("#hGiant", { y: -p * 60, scale: 1 - p * 0.12, transformOrigin: "50% 50%" });
  }
  async function init() {
    list = pick(); if (!list.length) return;
    await show(0);
    $("#hPrev").addEventListener("click", () => next(-1));
    $("#hNext").addEventListener("click", () => next(1));
    // arrastar de lado troca o burger
    let x0 = null; const zone = $(".hero-sticky");
    zone.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
    zone.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) next(dx < 0 ? 1 : -1); x0 = null; });
    $("#hMontar").addEventListener("click", () => { Montador.preset(list[idx].id); goto("monte"); });
    $("#hAR").addEventListener("click", () => ARSec.quick(list[idx].id));
    if (gsap && ST) ST.create({ trigger: "#hero", start: "top top", end: "bottom bottom", scrub: 0.4, onUpdate: (s) => scrub(s.progress) });
    if (gsap && !calmo) gsap.to(host, { y: -10, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
    addEventListener("resize", () => fit());
    auto();
  }
  return { init, reset: () => { list = pick(); idx = 0; busy = false; show(0); }, get current() { return list[idx]; } };
})();

// ================================================================ CARDÁPIO
function renderUnit() {
  $("#unitName").textContent = U().nome;
  state.cat = null; renderCats(); renderList(); renderUnits();
}
// categorias: as de burger primeiro (é o que a pessoa veio ver), combos e kids por último
const catsOrd = (its) => { const cs = [...new Set(its.map((i) => i.cat))], peso = (c) => (its.some((i) => i.cat === c && i.kind === "burger") ? 0 : /combo|kids/i.test(c) ? 2 : 1); return cs.sort((x, y) => peso(x) - peso(y)); };
function renderCats() {
  const cats = catsOrd(menu());
  if (!cats.includes(state.cat)) state.cat = cats[0];
  $("#cats").innerHTML = cats.map((c) => `<button class="chip" aria-pressed="${state.cat === c}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
}
function card(i) {
  const tags = [i.veg && `<span class="tag veg">${i.veg}</span>`, i.out && `<span class="tag out">esgotado</span>`].filter(Boolean).join("");
  return `<article class="item${i.out ? " is-out" : ""}" data-id="${i.id}">
    <button class="item-hit" data-open="${i.id}" aria-label="Ver ${esc(i.n)}"></button>
    ${i.img ? `<img class="item-img" src="${i.img}" alt="" loading="lazy" decoding="async" width="104" height="104">` : `<div class="item-img ph"><img src="img/sol.webp" alt=""></div>`}
    <div class="item-body"><h3>${esc(i.n)}</h3>${i.d ? `<p>${esc(i.d)}</p>` : ""}<div class="tags">${tags}</div>
      <div class="item-foot"><strong>${brl(i.p)}</strong>
        <span class="item-acts"><button class="mini add" data-open="${i.id}" ${i.out ? "disabled" : ""} aria-label="Adicionar ${esc(i.n)}">+</button></span></div></div></article>`;
}
function renderList() {
  const q = norm(state.q.trim());
  const its = menu().filter((i) => (q || i.cat === state.cat) && (!q || norm(i.n + " " + i.d + " " + i.cat + " " + (i.veg || "")).includes(q)));
  const groups = {}; its.forEach((i) => (groups[i.cat] = groups[i.cat] || []).push(i));
  $("#list").innerHTML = Object.entries(groups).map(([c, l]) => `<section class="cat-block">${q ? `<h2>${esc(c)}</h2>` : ""}${l.map(card).join("")}</section>`).join("") || `<p class="vazio">Nada com “${esc(state.q)}”. Tenta “bacon”, “vegano” ou “burrito”.</p>`;
}
function renderUnits() {
  $("#uCards").innerHTML = Object.values(UNITS).map((u) => `<article class="u-card rv in${u.id === state.unit ? " on" : ""}"><h3>${esc(u.nome)}</h3><p class="sub">${esc(u.sub)}</p><p>${esc(u.end)}</p><p>${esc(u.horas)}</p>
    <div class="acts"><button class="btn primary" data-unit="${u.id}" data-pedir>Pedir aqui</button><a class="btn ghost" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Guna Hamburgueria " + u.end)}" target="_blank" rel="noopener">Como chegar</a></div></article>`).join("");
}

// ---------------------------------------------------------------- folha do produto (opções reais da loja)
function openSheet(id) {
  const it = byId(id); if (!it) return;
  const groups = (it.opts || []).map((g, gi) => {
    const radio = g.max === 1 && g.min === 1;
    return `<fieldset class="og" data-g="${gi}" data-min="${g.min}" data-max="${g.max}"><legend>${esc(g.g)} <small>${radio ? "escolha 1" : g.min ? `mín. ${g.min}` : `até ${g.max}`}</small></legend>
      ${g.o.map((o, oi) => `<label class="opt"><input type="${radio ? "radio" : "checkbox"}" name="g${gi}" value="${oi}" ${radio && oi === 0 ? "checked" : ""}><span>${esc(o.n)}</span><b>${o.p ? "+ " + brl(o.p) : radio ? "" : "grátis"}</b></label>`).join("")}</fieldset>`;
  }).join("");
  $("#sheetBody").innerHTML = `
    ${it.img ? `<img class="sh-img" src="${it.img}" alt="${esc(it.n)}">` : ""}
    <div class="sh-pad"><h2>${esc(it.n)}</h2>${it.d ? `<p class="sh-d">${esc(it.d)}</p>` : ""}${it.note ? `<p class="sh-note">${esc(it.note)}</p>` : ""}
      <div class="sh-acts">${it.kind !== "doacao" ? `<button class="btn ghost" data-ar="${it.id}">Ver na mesa (AR)</button>` : ""}${it.L && it.kind === "burger" ? `<button class="btn ghost" data-montar="${it.id}">Personalizar camada por camada</button>` : ""}</div>
      <form id="shForm">${groups}<label class="obs">Observação<textarea name="obs" rows="2" maxlength="140" placeholder="Ex.: ponto da carne, sem gelo…"></textarea></label></form>
    </div>
    <div class="sh-bar"><div class="qty"><button type="button" data-q="-1" aria-label="Menos">−</button><output id="shQ">1</output><button type="button" data-q="1" aria-label="Mais">+</button></div>
      <button class="btn primary" id="shAdd" ${it.out ? "disabled" : ""}>${it.out ? "Esgotado" : "Adicionar"} <span id="shTot"></span></button></div>`;
  const f = $("#shForm"); let q = 1;
  const calc = () => {
    let extra = 0, ok = true; const ch = [];
    $$("fieldset.og", f).forEach((fs) => {
      const g = it.opts[fs.dataset.g], picked = $$("input:checked", fs).map((x) => g.o[x.value]);
      if (picked.length > g.max || picked.length < g.min) ok = false;
      $$("input[type=checkbox]", fs).forEach((x) => (x.disabled = !x.checked && picked.length >= g.max));
      picked.forEach((o) => { extra += o.p; ch.push({ g: g.g, n: o.n, p: o.p }); });
    });
    const tot = (it.p + extra) * q; $("#shTot").textContent = brl(tot); $("#shAdd").disabled = it.out || !ok;
    return { ch, tot, unit: it.p + extra };
  };
  f.addEventListener("change", () => { sfx("tap"); calc(); });
  $$("[data-q]", $("#sheetBody")).forEach((b) => b.addEventListener("click", () => { q = clamp(q + +b.dataset.q, 1, 20); $("#shQ").textContent = q; calc(); }));
  $("#shAdd").addEventListener("click", () => { const r = calc(); addBag({ id: it.id, n: it.n, q, unit: r.unit, ch: r.ch, obs: f.obs.value.trim() }); closeSheets(); });
  calc(); openS("#sheet");
}
function openS(sel) { $$(".sheet.on").forEach((s) => s !== $(sel) && s.classList.remove("on")); $(sel).classList.add("on"); document.body.classList.add("sheet-open"); $(sel).querySelector(".sheet-panel").scrollTop = 0; }
function closeSheets() { $$(".sheet").forEach((s) => s.classList.remove("on")); document.body.classList.remove("sheet-open"); }

// ---------------------------------------------------------------- sacola + canais
function saveBag() { localStorage.setItem("guna-bag", JSON.stringify(state.bag)); const n = state.bag.reduce((a, b) => a + b.q, 0); $("#bagCount").textContent = n; $("#tabBagN").textContent = n || ""; $("#bagBtn").classList.toggle("has", n > 0); }
function addBag(line) { state.bag.push({ ...line, unitId: state.unit, k: Date.now() + Math.random() }); saveBag(); sfx("sacola"); toast(`${line.q}× ${line.n} na sacola`); bump($("#bagBtn")); }
function bump(el) { el?.animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 420, easing: "cubic-bezier(.3,1.6,.5,1)" }); }
function lineText(l) {
  const parts = [`${l.q}× ${l.n} — ${brl(l.unit * l.q)}`];
  for (const c of l.ch || []) parts.push(`   • ${c.g ? c.g.replace(/:$/, "") + ": " : ""}${c.n}${c.p ? " (+" + brl(c.p) + ")" : ""}`);
  if (l.sem?.length) parts.push(`   • sem: ${l.sem.join(", ")}`);
  if (l.comb?.length) parts.push(`   • combinar com a loja: ${l.comb.join(", ")}`);
  if (l.obs) parts.push(`   • obs.: ${l.obs}`);
  return parts.join("\n");
}
function orderText() {
  const tot = state.bag.reduce((a, l) => a + l.unit * l.q, 0);
  const comb = state.bag.some((l) => l.comb?.length);
  return `Olá, Guna ${U().nome}! 🍔 Quero pedir:\n\n${state.bag.map(lineText).join("\n\n")}\n\nTotal dos itens: ${brl(tot)}${comb ? "\n(itens “combinar” não têm preço publicado: me confirma o valor?)" : ""}\n\nNome:\nEntrega ou retirada:\nEndereço:\nPagamento:\n\nMontei no cardápio interativo: ${location.origin + location.pathname}`;
}
function renderBag() {
  const u = U(), tot = state.bag.reduce((a, l) => a + l.unit * l.q, 0);
  const other = state.bag.filter((l) => l.unitId !== state.unit).length;
  $("#bagBody").innerHTML = state.bag.length ? `
    <h2>Sua sacola</h2>
    ${other ? `<p class="sh-note">Tem item escolhido em outra unidade. O pedido vai para <b>${esc(u.nome)}</b>.</p>` : ""}
    <ul class="bag">${state.bag.map((l, i) => `<li><div><b>${l.q}× ${esc(l.n)}</b><small>${esc([...(l.ch || []).map((c) => c.n + (c.p ? " +" + brl(c.p) : "")), ...(l.sem || []).map((s) => "sem " + s), ...(l.comb || []).map((s) => s + " (combinar)")].join(" · "))}</small></div><strong>${brl(l.unit * l.q)}</strong><button class="x" data-rm="${i}" aria-label="Tirar ${esc(l.n)}">×</button></li>`).join("")}</ul>
    <div class="bag-tot"><span>Total dos itens</span><strong>${brl(tot)}</strong></div>
    <p class="fine">Taxa de entrega e pagamento são confirmados no canal escolhido.</p>
    <h3>Pedir na unidade</h3>
    <div class="units-mini">${Object.values(UNITS).map((x) => `<button class="chip" aria-pressed="${x.id === state.unit}" data-unit="${x.id}">${esc(x.nome)}</button>`).join("")}</div>
    <h3>Como você quer pedir?</h3>
    <div class="canais">
      <button class="canal wa" data-canal="wa"><span class="ic">💬</span><span><b>WhatsApp ${esc(u.nome)}</b><small>Mensagem pronta com cada camada do seu pedido</small></span></button>
      ${u.canais.map((c, i) => `<button class="canal" data-canal="${i}"><span class="ic">${c.ic}</span><span><b>${esc(c.n)}</b><small>${esc(c.d)} · copiamos o pedido pra você colar</small></span></button>`).join("")}
    </div>
    <button class="btn ghost wide" id="copyOrder">Copiar pedido</button>` : `<div class="bag-vazia"><img src="img/sol.webp" alt="" width="120"><h2>Sacola vazia</h2><p>Escolhe um lanche ou monta o teu, camada por camada.</p><button class="btn primary" data-goto="monte">Montar o meu</button></div>`;
}
async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch { const ta = document.createElement("textarea"); ta.value = t; document.body.append(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok; } }
let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2800); }

// ================================================================ MONTADOR FOTOGRÁFICO
const GROUPS = [
  { k: "prot", n: "Proteínas", ids: ["carne", "carne_jr", "picanha", "smash", "frango", "grao", "lentilha"] },
  { k: "queijo", n: "Queijos", ids: ["cheddar", "mussarela", "brie", "gorgonzola", "sem_lactose"] },
  { k: "plus", n: "Turbinar", ids: ["bacon", "abacate", "abacaxi", "shitake", "cebola_chap", "farofa"] },
  { k: "verde", n: "Verdes", ids: ["alface", "rucula", "tomate", "cebola_roxa", "picles_cebola", "picles", "broto"] },
  { k: "molho", n: "Molhos", ids: ["aioli", "ketchup", "geleia", "salsa", "maio_vegana", "maio_bacon", "pesto", "chimi", "siracha", "bbq", "geleia_tom"] },
];
const Montador = (() => {
  let stack, base, cheese = "cheddar", pao = "pao", group = "prot", ready = false, open = false;
  const host = $("#mStack");
  function available() {
    const s = new Set();
    for (const b of burgers()) { b.L.forEach((id) => s.add(id === "QUEIJO" ? "cheddar" : id)); Object.keys(priced(b).byIng).forEach((id) => s.add(id)); const cg = cheeseGroup(b); cg?.o.forEach((o) => { const c = cheeseIdOf(o.n); c && s.add(c); }); }
    return s;
  }
  const recipe = (b, ch = cheese) => recipeOf(b, ch);
  function fit(dur) {
    if (!stack) return;
    const W = host.clientWidth, H = host.clientHeight;
    let cm = Math.min(W * 0.62, 380) / 11.5;
    stack.opt.cmPx = cm; const e = stack.e; const h = stack.height(); if (h > H) cm *= H / h;
    stack.opt.cmPx = cm; stack.explode(e, typeof dur === "number" ? dur : 0);
  }
  async function init() {
    if (ready) return; ready = true;
    const b = burgers().find((x) => /ozzy/i.test(x.n)) || burgers()[0];
    await setBase(b, false);
    renderGroups(); renderIngs();
    addEventListener("resize", fit);
  }
  async function setBase(b, anim = true) {
    base = b; pao = paoOf(b);
    const cg = cheeseGroup(b); cheese = cg ? cheeseIdOf(cg.o[0].n) || "cheddar" : "cheddar";
    const list = recipe(b);
    await preload(fotosDe(pao, list));
    if (!stack) stack = new PhotoStack(host, pao, list, { gap: 0.9, explode: open ? 1 : 0, onLand });
    else stack.setAll(list, pao);
    fit();
    if (anim) { stack.dropIn(0.05); sfx("whoosh"); }
    renderBases(); renderComanda();
  }
  function onLand(id) { sfx(somDe(id)); burst(ING[id]?.kind || "folha"); fit(); }
  function burst(k) {
    if (calmo) return;
    const hostB = $("#mBits"); const cores = { carne: ["#ff7a1a", "#ffd23f", "#ff3d1a"], crocante: ["#e8a640", "#c8762a"], molho: ["#f3e3a0", "#fff"], queijo: ["#f59a10", "#ffd84a"], folha: ["#7cc63e", "#b8e86a"] }[k] || ["#FCD90C"];
    for (let i = 0; i < 12; i++) { const p = document.createElement("i"); p.style.background = cores[i % cores.length]; hostB.append(p); const a = Math.PI + Math.random() * Math.PI, d = 40 + Math.random() * 70; p.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d * 0.8}px) scale(.3)`, opacity: 0 }], { duration: 650 + Math.random() * 300, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = () => p.remove(); }
  }
  function renderBases() {
    $("#bases").innerHTML = burgers().map((b) => `<button class="base${b === base ? " on" : ""}" data-base="${b.id}" ${b.out ? "disabled" : ""}>${b.img ? `<img src="${b.img}" alt="" loading="lazy">` : ""}<b>${esc(b.n)}</b><small>${brl(b.p)}</small></button>`).join("");
    const on = $(".base.on", $("#bases")); if (on) { const r = $("#bases"); r.scrollTo({ left: on.offsetLeft - r.clientWidth / 2 + on.clientWidth / 2, behavior: "smooth" }); }
    const pr = priced(base), cg = cheeseGroup(base);
    const paes = [{ id: paoOf(base), n: PAES[paoOf(base)].n, p: 0 }, ...["pao_int", "tapioca"].filter((id) => pr.byIng[id] && id !== paoOf(base)).map((id) => ({ id, n: PAES[id].n, p: pr.byIng[id].p }))];
    $("#paoPick").innerHTML = paes.map((x) => `<button class="pill" aria-pressed="${x.id === pao}" data-pao="${x.id}">${esc(x.n)}${x.p ? ` <small>+${brl(x.p)}</small>` : ""}</button>`).join("");
    $("#queijoPick").innerHTML = cg ? cg.o.map((o) => { const id = cheeseIdOf(o.n); return id ? `<button class="pill" aria-pressed="${id === cheese}" data-cheese="${id}">${esc(o.n)}</button>` : `<button class="pill" aria-pressed="${cheese === "none"}" data-cheese="none">${esc(o.n.trim())}</button>`; }).join("") : "";
  }
  function renderGroups() { $("#ringTabs").innerHTML = GROUPS.map((g) => `<button class="chip" role="tab" aria-pressed="${g.k === group}" data-group="${g.k}">${g.n}</button>`).join(""); }
  function priceTag(id) {
    const pr = priced(base).byIng[id];
    if (pr) return { t: "+" + brl(pr.p), cls: "pago" };
    if (recipe(base).includes(id)) return { t: "na receita", cls: "receita" };
    return { t: "combinar", cls: "comb" };
  }
  function renderIngs() {
    const av = available(), ids = GROUPS.find((g) => g.k === group).ids.filter((id) => av.has(id));
    $("#ings").innerHTML = ids.map((id) => { const tg = priceTag(id); return `<button class="ing" data-ing="${id}" aria-label="Adicionar ${esc(ING[id].n)} (${tg.t})"><span class="art"><img src="${fotoSrc(id)}" alt="" loading="lazy" decoding="async"></span><b>${esc(ING[id].n)}</b><small class="${tg.cls}">${tg.t}</small></button>`; }).join("");
    if (gsap && !calmo) gsap.from("#ings .ing", { y: 20, opacity: 0, duration: 0.4, stagger: 0.03, ease: "expo.out" });
  }
  // ---------- adicionar / tirar
  function counts(list) { const m = {}; list.forEach((x) => (m[x] = (m[x] || 0) + 1)); return m; }
  function diff() {
    const cur = counts(stack.ids()), rec = counts(recipe(base));
    const add = [], rem = [];
    for (const k in cur) for (let i = 0; i < cur[k] - (rec[k] || 0); i++) add.push(k);
    for (const k in rec) for (let i = 0; i < rec[k] - (cur[k] || 0); i++) rem.push(k);
    return { add, rem };
  }
  function calc() {
    const pr = priced(base), { add, rem } = diff();
    let total = base.p; const pagos = [], comb = []; let nPagos = 0;
    for (const id of add) { const p = pr.byIng[id]; if (p) { total += p.p; pagos.push({ id, n: p.n.trim(), p: p.p }); nPagos++; } else comb.push(id); }
    if (pao !== paoOf(base) && pr.byIng[pao]) { total += pr.byIng[pao].p; pagos.push({ id: pao, n: pr.byIng[pao].n.trim(), p: pr.byIng[pao].p }); nPagos++; }
    return { total, pagos, comb, rem, nPagos, max: Math.max(...Object.values(pr.byIng).map((x) => x.max), 0) };
  }
  async function add(id, fromEl) {
    const c = calc(), pr = priced(base).byIng[id];
    if (pr && c.nPagos >= (c.max || 6)) { toast(`A loja aceita até ${c.max || 6} adicionais por lanche.`); return; }
    if (stack.ids().length >= 14) { toast("Pilha no limite. Bora comer isso aí 😅"); return; }
    await preload([id]);
    if (fromEl) fly(fromEl);
    sfx("whoosh", { vol: 0.5 });
    setTimeout(() => { stack.insert(id, ordem); fit(); renderComanda(); }, fromEl ? 280 : 0);
  }
  function removeAt(id) { if (stack.removeId(id)) { sfx("tap"); setTimeout(fit, 420); renderComanda(); } }
  function fly(el) {
    const img = el.querySelector("img"); if (!img || calmo) return;
    const a = img.getBoundingClientRect(), s = host.getBoundingClientRect();
    const c = img.cloneNode(); c.className = "flyer"; Object.assign(c.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px" }); document.body.append(c);
    const dx = s.left + s.width / 2 - a.left - a.width / 2, dy = s.top + s.height * 0.2 - a.top - a.height / 2;
    c.animate([{ transform: "translate(0,0) scale(1) rotate(0)" }, { transform: `translate(${dx * 0.5}px,${dy - 80}px) scale(1.3) rotate(-12deg)`, offset: 0.55 }, { transform: `translate(${dx}px,${dy}px) scale(1.6) rotate(6deg)`, opacity: 0 }], { duration: 320, easing: "cubic-bezier(.3,.6,.4,1)" }).onfinish = () => c.remove();
  }
  function match() {
    const cur = counts(stack.ids()); const key = (m) => Object.entries(m).sort().map((x) => x.join(":")).join("|");
    const ck = key(cur);
    return burgers().filter((b) => b !== base && !b.out).map((b) => {
      const cg = cheeseGroup(b), chs = cg ? cg.o.map((o) => cheeseIdOf(o.n)).filter(Boolean) : ["cheddar"];
      for (const ch of b.L.includes("QUEIJO") ? chs : [null]) { if (key(counts(recipe(b, ch || "cheddar"))) === ck && paoOf(b) === pao) return { b, ch }; }
      return null;
    }).filter(Boolean)[0];
  }
  function renderComanda() {
    const c = calc(), m = match();
    const pName = (id) => ING[id]?.n || id;
    const dica = m && m.b.p < c.total ? `<div class="dica"><b>Dica honesta:</b> isso que você montou é o <b>${esc(m.b.n)}</b>, que sai <b>${brl(c.total - m.b.p)}</b> mais barato. <button class="btn mini2" data-base="${m.b.id}" data-cheese2="${m.ch || ""}">Trocar para ${esc(m.b.n)}</button></div>` : "";
    const exact = !c.pagos.length && !c.comb.length && !c.rem.length;
    $("#comanda").innerHTML = `
      <div class="cmd-head"><span class="carimbo">${exact ? "Receita da casa" : "Do seu jeito"}</span><h3>${esc(base.n)}</h3><strong class="cmd-tot">${brl(c.total)}</strong></div>
      <ul class="cmd-l">
        <li><span>${esc(base.n)} (base)</span><b>${brl(base.p)}</b></li>
        ${c.pagos.map((x) => `<li class="add"><span>+ ${esc(x.n)}</span><b>${brl(x.p)}</b><button class="x" data-rmid="${x.id}" aria-label="Tirar ${esc(x.n)}">×</button></li>`).join("")}
        ${c.comb.map((id) => `<li class="comb"><span>+ ${esc(pName(id))} <em>combinar no pedido</em></span><b>—</b><button class="x" data-rmid="${id}" aria-label="Tirar ${esc(pName(id))}">×</button></li>`).join("")}
        ${c.rem.map((id) => `<li class="rem"><span>sem ${esc(pName(id))}</span><b>${brl(0)}</b><button class="x" data-back="${id}" aria-label="Voltar ${esc(pName(id))}">↺</button></li>`).join("")}
      </ul>
      ${dica}
      <p class="fine">Preços e adicionais oficiais da loja ${esc(U().nome)} (lidos em 14/11/2026). Tirar ingrediente não muda o preço. ${c.comb.length ? "Itens “combinar” não têm preço publicado: a loja confirma no pedido." : ""}</p>
      <div class="layers-now">${stack.ids().map((id) => `<button class="lchip" data-rmid="${id}" title="Tirar">${esc(pName(id))} ×</button>`).reverse().join("")}</div>
      <div class="cmd-acts"><button class="btn ghost" id="mAR">Ver na mesa (AR)</button><button class="btn primary" id="mAdd">Adicionar · ${brl(c.total)}</button></div>`;
    $("#mPrice").textContent = brl(c.total); bump($("#mPrice"));
  }
  function toBag() {
    const c = calc(), cg = cheeseGroup(base);
    const ch = []; if (cg && recipe(base).length) { const nm = cg.o.find((o) => cheeseIdOf(o.n) === cheese)?.n || "Sem queijo"; ch.push({ g: "Queijo", n: nm.trim(), p: 0 }); }
    c.pagos.forEach((x) => ch.push({ g: "Adicional", n: x.n, p: x.p }));
    addBag({ id: base.id, n: base.n + (c.pagos.length || c.comb.length || c.rem.length ? " (montado)" : ""), q: 1, unit: c.total, ch, sem: c.rem.map((id) => ING[id]?.n || id), comb: c.comb.map((id) => "+ " + (ING[id]?.n || id)) });
    sfx("sino");
  }
  document.addEventListener("click", async (e) => {
    const t = e.target.closest("button"); if (!t || !ready || !t.closest("#monte")) return;
    if (t.dataset.base) { const b = byId(t.dataset.base); await setBase(b); if (t.dataset.cheese2) { cheese = t.dataset.cheese2; stack.setAll(recipe(b), pao); fit(); renderBases(); renderComanda(); } renderIngs(); }
    else if (t.dataset.group) { group = t.dataset.group; renderGroups(); renderIngs(); sfx("tap"); }
    else if (t.dataset.ing) add(t.dataset.ing, t);
    else if (t.dataset.pao) { pao = t.dataset.pao; await preload(fotosDe(pao, [])); stack.setPao(pao); sfx("pao"); setTimeout(fit, 60); renderBases(); renderComanda(); }
    else if (t.dataset.cheese) {
      const old = cheese, nw = t.dataset.cheese; if (old === nw) return;
      const ids = stack.ids(), slots = recipe(base).filter((x) => x === old).length;
      let swapped = 0; const nextIds = ids.map((x) => (x === old && swapped < slots ? (swapped++, nw) : x)).filter((x) => x !== "none");
      cheese = nw; await preload(nextIds); stack.setAll(nextIds, pao); fit(); sfx("queijo"); renderBases(); renderComanda(); renderIngs();
    }
    else if (t.dataset.rmid) removeAt(t.dataset.rmid);
    else if (t.dataset.back) add(t.dataset.back);
    else if (t.id === "mAdd") toBag();
    else if (t.id === "mAR") ARSec.fromMontador(stack, base);
    else if (t.id === "mExplode") { open = !open; t.setAttribute("aria-pressed", open); t.textContent = open ? "Juntar" : "Abrir camadas"; stack.e = open ? 1 : 0; fit(0.6); sfx("whoosh", { vol: 0.4 }); }
  });
  return { init, reset: () => { if (ready) setBase(burgers().find((x) => /ozzy/i.test(x.n)) || burgers()[0], false).then(renderIngs); }, preset: async (id) => { await init(); const b = byId(id); if (b?.L) { await setBase(b); renderIngs(); } }, available, get stack() { return stack; }, get base() { return base; } };
})();

// ================================================================ AR GERAL
// Android → Scene Viewer (GLB pronto, até dentro do Instagram/WhatsApp) · iPhone → Quick Look (USDZ feito na hora)
// montar ao vivo → WebXR · sem AR → prévia com câmera · PC → QR para abrir no celular. Todo toque dá resposta na hora.
const ARSec = (() => {
  let E, Viewer, viewer, cur, obj, arCat = null, caps, idx, ready = false, loading = null, session, live = false, usdzURL = null, usdzKey = "", custom = null;
  const capsP = AR.caps().then((c) => (caps = c));
  const idxP = fetch("ar/index.json").then((r) => r.json()).then((j) => (idx = j)).catch(() => (idx = {}));
  const wait = (txt) => { $("#arWaitTxt").textContent = txt; $("#arWait").classList.add("on"); };
  const unwait = () => $("#arWait").classList.remove("on");
  async function load() {
    if (loading) return loading;
    loading = (async () => {
      [E, { Viewer }] = await Promise.all([import("./engine3d.js"), import("./viewer.js")]);
      viewer = new Viewer($("#aStage"), { auto: true });
      viewer.onTick((dt) => { let b = false; obj?.traverse((o) => { if (o.tick) b = o.tick(dt) || b; }); return b; });
      $("#arLoad").classList.add("off");
      ready = true;
      renderGrid();
      select(cur || menu().find((i) => /ozzy/i.test(i.n)) || menu()[0]);
    })();
    return loading;
  }
  async function capsText() {
    await capsP;
    const t = { scene: "Android: abre o AR do Google, travado em tamanho real. Funciona até dentro do Instagram.", ios: "iPhone: abre no AR da Apple, travado em tamanho real.", cam: "Prévia com a câmera do seu aparelho.", qr: "No computador? Aponte o celular pro QR e veja na sua mesa." }[caps.best];
    $("#arCaps").textContent = t; $("#arCaps").dataset.k = caps.best === "scene" ? "webxr" : caps.best;
    $("#arGoTxt").textContent = caps.best === "qr" ? "Ver na mesa pelo celular" : "Ver na minha mesa";
  }
  function renderGrid() {
    // uma categoria por vez: chips + uma fileira só (nada de cardápio inteiro empilhado)
    const its = menu().filter((i) => i.kind !== "doacao"), cats = catsOrd(its);
    if (!cats.includes(arCat)) arCat = cats[0];
    $("#arCats").innerHTML = cats.map((c) => `<button class="chip" aria-pressed="${c === arCat}" data-arcat="${esc(c)}">${esc(c)}</button>`).join("");
    $("#arGrid").innerHTML = its.filter((i) => i.cat === arCat).map((i) => `<button class="ar-pick${cur?.id === i.id ? " on" : ""}" data-pick="${i.id}">${i.img ? `<img src="${i.img}" alt="" loading="lazy">` : `<span class="ph"><img src="img/sol.webp" alt=""></span>`}<b>${esc(i.n)}</b></button>`).join("");
  }
  function info(it, md) {
    $("#arName").textContent = it.n; $("#arPrice").textContent = brl(it.p);
    if (md) $("#arSize").innerHTML = `≈ <b>${md.l}</b> × <b>${md.p}</b> cm · altura <b>${md.a}</b> cm`;
    $("#arLive").hidden = !(it.kind === "burger" && it.L);
    $$(".ar-pick").forEach((b) => b.classList.toggle("on", b.dataset.pick === it.id));
  }
  function select(it, external) {
    cur = it; live = false; custom = external ? custom : null;
    if (!ready) { info(it, idx?.[it.id]?.m); return; }
    obj = external || E.buildItem(it, {});
    viewer.show(obj); viewer.compare(viewer.mode);
    info(it, E.medidas(obj));
    prepare();
  }
  async function prepare() {
    await capsP; if (caps.best !== "ios" || !obj) return;
    const key = cur.id + (custom || ""); usdzKey = key; usdzURL = null;
    try { const u = await AR.prepareQuickLook(obj, key); if (usdzKey === key) usdzURL = u; } catch (e) { console.warn("usdz", e); }
  }
  // ajuda quando o app de AR não abre (navegador dentro de app, sem Google Play Services etc.)
  function noAppHelp() {
    const url = location.href.split("#")[0];
    $("#arSheetBody").innerHTML = `<h2>Não abriu?</h2><p class="sh-d">Alguns apps (Instagram, WhatsApp) bloqueiam o AR. Duas saídas:</p>
      <ol class="how"><li>Toque nos <b>⋮</b> ou <b>…</b> e escolha <b>Abrir no navegador</b> (Chrome ou Safari).</li><li>Ou veja agora a prévia com a câmera, aqui mesmo.</li></ol>
      <div class="sh-acts"><button class="btn primary big" id="arCamNow">Prévia com câmera</button><button class="btn ghost" id="arCopyLink">Copiar link da página</button></div>`;
    $("#arCopyLink").onclick = async () => { await copy(url); toast("Link copiado. Cola no Chrome/Safari."); };
    $("#arCamNow").onclick = () => { closeSheets(); camera(); };
    openS("#arSheet");
  }
  function watchLeave() {
    // se a página continuar visível 2,5 s depois de chamar o app de AR, ele não abriu: oferecemos saída
    let left = false; const on = () => { if (document.hidden) left = true; };
    document.addEventListener("visibilitychange", on);
    setTimeout(() => { document.removeEventListener("visibilitychange", on); unwait(); if (!left) noAppHelp(); }, 2500);
  }
  async function scene(id) {
    await idxP; const f = idx?.[id]?.f; const it = byId(id);
    if (!f) { unwait(); toast("Esse item ainda não tem 3D. Mostrando a prévia."); return camera(); }
    AR.sceneViewer(`ar/${f}.glb`, `${it.n} · Guna`);
    watchLeave();
  }
  async function qr(id) {
    const url = location.href.split("#")[0].split("?")[0] + `?ar=${encodeURIComponent(id)}#ar`;
    $("#arSheetBody").innerHTML = `<div class="qr-box"><h2>Aponte o celular</h2><div class="qr" id="qrBox"><span class="spin"></span></div><p class="sh-d">Abra a câmera do celular e aponte pro código. O <b>${esc(byId(id)?.n || "lanche")}</b> abre pronto pra aparecer na sua mesa, em tamanho real.</p></div>`;
    openS("#arSheet");
    try { $("#qrBox").innerHTML = await AR.qrSvg(url); } catch { $("#qrBox").textContent = url; }
  }
  // ---------- botão principal: SEMPRE responde na hora
  function start(liveMode) {
    const it = cur || byId(Hero.current?.id); if (!it) return;
    live = !!liveMode; sfx("tap");
    if (!caps) { wait("Checando o seu aparelho…"); capsP.then(() => { unwait(); start(liveMode); }); return; }
    if (live) {
      if (caps.webxr) return webxr();
      if (caps.best === "qr") return qr(it.id);
      return camera();
    }
    if (caps.best === "ios") {
      if (usdzURL) { AR.openQuickLook(usdzURL, it.n); return; }
      // ainda preparando: aviso visível e botão novo quando ficar pronto (o iPhone exige um toque "fresco")
      wait("Preparando o 3D em tamanho real…");
      (async () => { await load(); await prepare(); unwait(); if (usdzURL) { $("#arSheetBody").innerHTML = `<h2>Pronto!</h2><p class="sh-d">${esc(it.n)} em tamanho real.</p><div class="sh-acts"><button class="btn primary big" id="arQL">Abrir na minha mesa</button></div>`; $("#arQL").onclick = () => { closeSheets(); AR.openQuickLook(usdzURL, it.n); }; openS("#arSheet"); } else camera(); })();
      return;
    }
    if (caps.best === "scene") {
      if (custom && caps.webxr) return webxr();
      if (custom) toast("No app do Google vai a receita da casa. Pra ver o seu montado: “Montar ao vivo”.");
      wait("Abrindo o AR do Google…"); return scene(it.id);
    }
    if (caps.best === "cam") return camera();
    return qr(it.id);
  }
  async function webxr() {
    wait("Abrindo a câmera…");
    try {
      await load(); if (!obj) select(cur);
      const ov = $("#arOverlay"); $("#arChips").hidden = !live; if (live) renderChips(); $("#arOvName").textContent = cur.n;
      ov.classList.add("on", "xr"); status("Abrindo a câmera…");
      session = await AR.webxr(obj, { overlay: ov, onPlaced: () => { status(live ? "No lugar! Toque nos ingredientes e veja cair na mesa." : "No lugar e em tamanho real. Arraste para girar."); sfx("pao"); }, onEnd: endAR, status });
      unwait();
    } catch (e) { console.warn(e); unwait(); $("#arOverlay").classList.remove("on", "xr"); if (!live && caps.android) { wait("Abrindo o AR do Google…"); return scene(cur.id); } camera(); }
  }
  async function camera() {
    wait("Pedindo a câmera…");
    try {
      await load(); if (!obj) select(cur);
      const ov = $("#arOverlay"); ov.classList.add("on", "cam"); $("#arChips").hidden = !live; if (live) renderChips(); $("#arOvName").textContent = cur.n;
      status(live ? "Prévia: aponte para a mesa e toque nos ingredientes. Arraste para mover." : "Prévia: aponte para a mesa. Arraste para mover.");
      session = await AR.camera(obj, $("#arCam"), { spin: false });
      unwait();
    } catch (e) { unwait(); $("#arOverlay").classList.remove("on", "cam"); toast("Sem acesso à câmera. Veja aqui em 3D com a régua e a mão."); goto("ar"); }
  }
  function endAR() { const ov = $("#arOverlay"); ov.classList.remove("on", "xr", "cam"); session = null; if (obj && viewer) viewer.show(obj, { keepAngle: true }); prepare(); }
  function status(t) { $("#arStatus").textContent = t; }
  function renderChips() {
    const av = Montador.available(); const pr = priced(cur).byIng;
    const ids = GROUPS.flatMap((g) => g.ids).filter((id) => av.has(id));
    $("#arChips").innerHTML = ids.map((id) => `<button class="arc" data-arc="${id}">${esc(ING[id].n)}${pr[id] ? ` <small>+${brl(pr[id].p)}</small>` : ""}</button>`).join("");
    updLive();
  }
  function updLive() {
    const st = obj?.userData.stack; if (!st) return;
    const rec = recipeOf(cur);
    const c = {}; st.ids().forEach((x) => (c[x] = (c[x] || 0) + 1)); rec.forEach((x) => (c[x] = (c[x] || 0) - 1));
    let tot = cur.p; const pr = priced(cur).byIng; let comb = 0;
    for (const k in c) for (let i = 0; i < c[k]; i++) pr[k] ? (tot += pr[k].p) : comb++;
    $("#arOvPrice").textContent = brl(tot) + (comb ? " + combinar" : "");
  }
  async function fromMontador(stack, base) {
    goto("ar"); await load();
    const root = E.buildItem(base, {}), st = root.userData.stack;
    if (st) st.setAll(stack.ids(), stack.pao);
    custom = stack.ids().join() + stack.pao; select(base, root);
  }
  // do hero/cardápio: Android abre direto (só precisa do GLB); os outros descem pro palco 3D
  async function quick(id) {
    const it = byId(id); cur = it;
    await capsP;
    if (caps.best === "scene") { custom = null; wait("Abrindo o AR do Google…"); return scene(id); }
    goto("ar"); await load(); select(it);
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.pick) { load().then(() => select(byId(t.dataset.pick))); sfx("tap"); $("#arStageWrap").scrollIntoView({ behavior: "smooth", block: "center" }); }
    else if (t.dataset.arc) { const st = obj?.userData.stack; if (st) { st.insert(t.dataset.arc); updLive(); setTimeout(() => sfx(somDe(t.dataset.arc)), 480); } }
    else if (t.id === "arGo") start(false);
    else if (t.id === "arLive") start(true);
    else if (t.id === "arClose") { session?.end(); if (!caps?.webxr || $("#arOverlay").classList.contains("cam")) endAR(); }
    else if (t.id === "arUndo") { const st = obj?.userData.stack; const ids = st?.ids(); if (ids?.length) { st.removeId(ids[ids.length - 1]); updLive(); } }
    else if (t.dataset.arcat !== undefined) { arCat = t.dataset.arcat; renderGrid(); sfx("tap"); }
    else if (t.dataset.cmp && viewer) { const on = t.getAttribute("aria-pressed") !== "true"; $$("[data-cmp]").forEach((b) => b.setAttribute("aria-pressed", "false")); t.setAttribute("aria-pressed", on); viewer.compare(on ? t.dataset.cmp : null); }
  });
  // carrega o 3D quando o AR chega perto da tela
  new IntersectionObserver((en, io) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: "600px" }).observe($("#ar"));
  capsText();
  return { load, select: (id) => { const it = byId(id); cur = it; goto("ar"); load().then(() => select(it)); }, quick, fromMontador, start, reset: () => { if (ready) { renderGrid(); select(menu().find((i) => /ozzy/i.test(i.n)) || menu()[0]); } } };
})();

// ================================================================ MOTION da página (reveal, história, barra)
function motion() {
  const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { rootMargin: "0px 0px -12% 0px" });
  $$(".rv").forEach((el) => io.observe(el));
  // história: palavra por palavra acende com a rolagem
  const words = [];
  $$("#histTxt p").forEach((p) => {
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) { const frag = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach((w) => { if (!w.trim()) frag.append(w); else { const s = document.createElement("span"); s.className = "w"; s.textContent = w; frag.append(s); words.push(s); } }); n.replaceWith(frag); }
      else walk(n);
    });
    walk(p);
  });
  if (gsap && ST && !calmo) ST.create({ trigger: "#histTxt", start: "top 80%", end: "bottom 40%", scrub: true, onUpdate: (s) => { const n = Math.round(s.progress * words.length); words.forEach((w, i) => (w.style.opacity = i < n ? 1 : "")); } });
  else words.forEach((w) => (w.style.opacity = 1));
  // barra de baixo acende a seção onde a pessoa está
  const secs = ["hero", "monte", "ar", "cardapio"].map((id) => document.getElementById(id));
  const mark = () => { const y = innerHeight * 0.4; let on = "hero"; secs.forEach((s) => { if (s.getBoundingClientRect().top < y) on = s.id; }); if (document.getElementById("historia").getBoundingClientRect().top < y) on = ""; $$(".tabbar [data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === on)); };
  addEventListener("scroll", mark, { passive: true }); mark();
}

// ================================================================ eventos globais
document.addEventListener("click", async (e) => {
  const t = e.target.closest("button, a[data-nav]"); if (!t) return;
  if (t.dataset.nav) { sfx("tap"); }
  else if (t.dataset.goto) { closeSheets(); goto(t.dataset.goto); }
  else if (t.dataset.cat !== undefined && t.closest("#cats")) { state.cat = t.dataset.cat || null; renderCats(); renderList(); sfx("tap"); $("#list").scrollIntoView({ behavior: "smooth", block: "start" }); }
  else if (t.dataset.open) openSheet(t.dataset.open);
  else if (t.dataset.montar) { closeSheets(); goto("monte"); Montador.preset(t.dataset.montar); }
  else if (t.dataset.ar && !t.closest("#monte")) { closeSheets(); ARSec.quick(t.dataset.ar); }
  else if (t.id === "bagBtn" || t.dataset.bag !== undefined) { renderBag(); openS("#bag"); }
  else if (t.id === "unitBtn") { $("#unitBody").innerHTML = `<h2>Escolha a unidade</h2>${Object.values(UNITS).map((u) => `<button class="unit${u.id === state.unit ? " on" : ""}" data-unit="${u.id}"><b>${esc(u.nome)}</b><small>${esc(u.sub)} · ${esc(u.horas)}</small><em>${esc(u.end)}</em></button>`).join("")}<p class="fine">Cada unidade tem seu canal de pedido oficial. Os preços seguem o cardápio online de cada loja.</p>`; openS("#unitSheet"); }
  else if (t.dataset.unit) {
    const changed = state.unit !== t.dataset.unit;
    state.unit = t.dataset.unit; localStorage.setItem("guna-unit", state.unit);
    if (changed) { renderUnit(); Hero.reset(); Montador.reset(); ARSec.reset(); }
    if (t.dataset.pedir !== undefined || $("#bag").classList.contains("on")) { renderBag(); openS("#bag"); } else closeSheets();
    sfx("tap"); toast("Unidade: " + U().nome);
  }
  else if (t.dataset.rm !== undefined) { state.bag.splice(+t.dataset.rm, 1); saveBag(); renderBag(); }
  else if (t.dataset.canal) {
    const txt = orderText();
    if (t.dataset.canal === "wa") window.open(`https://wa.me/${U().wa}?text=${encodeURIComponent(txt)}`, "_blank", "noopener");
    else { const c = U().canais[+t.dataset.canal]; await copy(txt); toast("Pedido copiado! Cola na observação do " + c.n); setTimeout(() => window.open(c.url, "_blank", "noopener"), 500); }
    sfx("sino");
  }
  else if (t.id === "copyOrder") { await copy(orderText()); toast("Pedido copiado ✔"); }
  else if (t.classList.contains("sheet-close")) closeSheets();
  else if (t.id === "somBtn") { SFX.on = !SFX.on; t.setAttribute("aria-pressed", SFX.on); t.textContent = SFX.on ? "🔊" : "🔈"; }
});
$$(".sheet").forEach((s) => s.addEventListener("click", (e) => { if (e.target === s) closeSheets(); }));
addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheets(); if (e.key === "ArrowRight" && scrollY < innerHeight * 0.5) $("#hNext").click(); if (e.key === "ArrowLeft" && scrollY < innerHeight * 0.5) $("#hPrev").click(); });
$("#q").addEventListener("input", (e) => { state.q = e.target.value; renderList(); });

// ================================================================ início
renderUnit(); saveBag();
$("#somBtn").setAttribute("aria-pressed", SFX.on); $("#somBtn").textContent = SFX.on ? "🔊" : "🔈";
const introDone = intro();
Hero.init();
Montador.init();
motion();
// veio do QR do PC: já abre o item no AR (precisa de um toque para abrir a câmera)
const qAR = new URLSearchParams(location.search).get("ar");
if (qAR && byId(qAR)) introDone.then(() => { ARSec.select(qAR); setTimeout(() => { $("#arSheetBody").innerHTML = `<h2>${esc(byId(qAR).n)}</h2><p class="sh-d">Toque pra ver na sua mesa, em tamanho real.</p><div class="sh-acts"><button class="btn primary big" id="arQR">Ver na minha mesa</button></div>`; $("#arQR").onclick = () => { closeSheets(); ARSec.start(false); }; openS("#arSheet"); }, 900); });
window.GUNA = { Montador, ARSec, Hero, state, UNITS };
