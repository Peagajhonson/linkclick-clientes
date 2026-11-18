"use strict";
// Los' Alves · página conceito Link Click (PH & Cri.Criador)
// Fontes: Instagram @barbearialosalves e @guilhermelosalves, página Frizzar (horários, planos, nota, avaliações, WhatsApp).
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const WA = "5531990650717";
  const FRIZZAR = "https://www.app.frizzar.com.br/p/losalves";
  const sfx = (n, o) => window.SFX?.play(n, o);
  const html = document.documentElement;

  // ---------- dados (todos de fonte; nada inventado) ----------
  // horários da Frizzar; almoço 12h–13h (campo almoco da Frizzar)
  const HOURS = [null, [9, 20], [9, 20], [9, 20], [9, 20], [8, 20], [8, 20]]; // dom..sáb
  const LUNCH = [12 * 60, 13 * 60];
  const DOW = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const DOW_S = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

  const ICON = {
    corte: '<svg viewBox="0 0 32 32"><g class="bl-a"><circle cx="8" cy="24" r="3.6"/><path d="M10.6 21.6L26 6"/></g><g class="bl-b"><circle cx="8" cy="8" r="3.6"/><path d="M10.6 10.4L26 26"/></g><circle cx="16" cy="16" r="1" fill="currentColor"/></svg>',
    barba: '<svg viewBox="0 0 32 32"><path class="draw" pathLength="1" d="M6 9c0 9 3 17 10 17s10-8 10-17M10 16c2 2 4 2.5 6 2.5s4-.5 6-2.5M12.5 21.5c1.2.8 2.3 1 3.5 1s2.3-.2 3.5-1"/></svg>',
    pezinho: '<svg viewBox="0 0 32 32"><g class="razor"><path d="M5 19l15-9 3 4-15 9z"/><path d="M20 10l6-3"/></g><path class="sweep" d="M4 27h24" stroke-dasharray="3 3"/></svg>',
    hidratacao: '<svg viewBox="0 0 32 32"><path class="drop" d="M16 4c4 6 7 9.5 7 13a7 7 0 0 1-14 0c0-3.5 3-7 7-13z"/><path class="ripple" d="M7 28c3-1.6 15-1.6 18 0" opacity=".6"/></svg>',
    desondulacao: '<svg viewBox="0 0 32 32"><path class="wave" d="M4 10 C8 6 12 14 16 10 S24 6 28 10"/><path class="wave w2" d="M4 16 C8 12 12 20 16 16 S24 12 28 16"/><path class="wave w3" d="M4 22 C8 18 12 26 16 22 S24 18 28 22"/></svg>',
    pele: '<svg viewBox="0 0 32 32"><path d="M16 5c6 0 9 5 9 10.5S21 27 16 27 7 21 7 15.5 10 5 16 5z"/><path class="sp s1" d="M23 4v4M21 6h4"/><path class="sp s2" d="M27 13v3M25.5 14.5h3"/><path class="sp s3" d="M5 21v3M3.5 22.5h3"/></svg>',
    mais: '<svg viewBox="0 0 32 32"><path class="pl" d="M16 7v18M7 16h18"/><circle cx="16" cy="16" r="13" opacity=".35"/></svg>',
    maquina: '<svg viewBox="0 0 32 32"><rect x="10" y="8" width="12" height="20" rx="4"/><path class="teeth" d="M10 8V5h12v3M13 5V3M16 5V3M19 5V3"/></svg>',
    sobrancelha: '<svg viewBox="0 0 32 32"><path class="draw" pathLength="1" d="M5 15c5-5 15-6 22-2"/><path d="M9 21c3 2 9 2 12 0"/></svg>',
    toalha: '<svg viewBox="0 0 32 32"><path d="M6 24h20M8 24c0-5 3.5-8 8-8s8 3 8 8"/><path class="steam" d="M12 12c-1-2 1-3 0-5M16 11c-1-2 1-3 0-5M20 12c-1-2 1-3 0-5"/></svg>',
    pigmento: '<svg viewBox="0 0 32 32"><path d="M10 26l12-12 3 3-12 12H10z"/><path d="M22 14l3-3a2 2 0 0 0-3-3l-3 3"/><circle class="dot" cx="8" cy="9" r="2" fill="currentColor"/></svg>',
    depil: '<svg viewBox="0 0 32 32"><path d="M16 5c-3 5-5 9-5 13a5 5 0 0 0 10 0c0-4-2-8-5-13z"/><path class="sp s1" d="M25 9v4M23 11h4"/></svg>',
  };
  const SVCS = [
    { id: "Corte", ico: "corte" }, { id: "Barba", ico: "barba" }, { id: "Pezinho", ico: "pezinho" }, { id: "Máquina geral", ico: "maquina" },
    { id: "Sobrancelha", ico: "sobrancelha" }, { id: "Barboterapia", ico: "toalha" }, { id: "Pigmentação", ico: "pigmento" }, { id: "Hidratação", ico: "hidratacao" },
    { id: "Desondulação", ico: "desondulacao" }, { id: "Limpeza de pele", ico: "pele" }, { id: "Depilação (nariz e orelha)", ico: "depil" },
  ];
  const RAIL = [
    { id: "Corte", ico: "corte", img: "sv-corte", t: "Precisão nos detalhes, excelência no resultado. O padrão Los’ Alves em cada corte." },
    { id: "Barba", ico: "barba", img: "sv-barba", t: "Desenhada, alinhada e no ponto. A barba em dia, do jeito que é a sua." },
    { id: "Pezinho", ico: "pezinho", img: "sv-pezinho", t: "Acabamento na navalha pra manter o corte com cara de novo." },
    { id: "Hidratação", ico: "hidratacao", img: "sv-hidratacao", t: "Cabelos mais nutridos, saudáveis e com aquele aspecto que faz toda diferença." },
    { id: "Desondulação", ico: "desondulacao", img: "sv-desondulacao", t: "Fios mais alinhados e disciplinados. Menos volume, mais controle." },
    { id: "Limpeza de pele", ico: "pele", img: null, t: "Remove impurezas, desobstrui os poros e controla a oleosidade." },
    { id: null, ico: "mais", img: null, t: "Máquina geral · Sobrancelha · Barboterapia · Pigmentação · Depilação (nariz e orelha)" },
  ];
  const PLANS = [
    { n: "Gold", p: "74,90", f: ["Corte ilimitado", "Pezinho ilimitado", "Desconto em serviços", "Segunda a sábado", "10% de desconto em produtos"] },
    { n: "Black", p: "84,90", best: true, f: ["Barba ilimitada", "Pezinho ilimitado", "Desconto em serviços", "Segunda a sábado", "10% de desconto em produtos"] },
    { n: "Premium", p: "134,90", f: ["Corte ilimitado", "Barba ilimitada", "Pezinho ilimitado", "Desconto em serviços", "Segunda a sábado", "10% de desconto em produtos"] },
    { n: "Platinum", p: "64,90", f: ["Corte ilimitado (equipe)", "Segunda a quarta", "50% de desconto no corte nos outros dias", "Desconto em serviços", "10% de desconto em produtos"] },
    { n: "Family", p: "244,90", sub: "pai e 2 filhos", f: ["Corte ilimitado", "Barba ilimitada", "Corte ilimitado (2 filhos)", "Desconto em serviços", "10% de desconto em produtos"] },
  ];
  const REVIEWS = [
    ["O melhor de Sarzedo", "Bruno C."], ["Local muito top", "Leonardo"], ["Corte muito bom", "Luiz Otávio"], ["O melhor barbeiro!", "Bruno C."],
    ["Muito bom", "Marlon"], ["10000", "Paulo D."], ["Muito bom", "Felipe F."], ["Muito bom", "Wagner C."],
  ];
  const GAL = [
    ["g-penteado", "corte", "Desondulação", 1], ["g-interior", "casa", "O salão"], ["g-barba2", "corte", "Barba alinhada"], ["g-lavatorio", "cuidado", "Hidratação", 1],
    ["g-perfil", "corte", "Corte e barba"], ["g-tijolo", "casa", "A casa"], ["g-tesoura", "corte", "Na tesoura"], ["g-produtos", "cuidado", "Produtos"],
    ["g-fachada", "casa", "Fachada", 1], ["sv-terapia", "cuidado", "Lavatório"], ["g-sorriso", "corte", "Visual em dia"], ["g-cadeira", "casa", "A cadeira"],
    ["g-pente", "corte", "Detalhe"], ["g-produtos2", "cuidado", "Cuidados"], ["g-entrada", "casa", "Entrada", 1], ["poste", "casa", "Desde 2018"],
  ];

  // ---------- hora de Sarzedo (America/Sao_Paulo) ----------
  function nowBR() {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    const d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
    return { d, dow: d.getUTCDay(), min: +p.hour * 60 + +p.minute };
  }
  const pad = (n) => String(n).padStart(2, "0");
  const hm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

  // ---------- status ao vivo + horários ----------
  function live() {
    const { dow, min } = nowBR(); const h = HOURS[dow];
    const open = h && min >= h[0] * 60 && min < h[1] * 60;
    const el = $("#live"); el.classList.toggle("closed", !open);
    let t = "Aberto agora";
    if (!open) {
      if (h && min < h[0] * 60) t = `Abre hoje às ${h[0]}h`;
      else { let k = 1; while (!HOURS[(dow + k) % 7]) k++; const nh = HOURS[(dow + k) % 7]; t = `Abre ${k === 1 ? "amanhã" : DOW[(dow + k) % 7].toLowerCase()} às ${nh[0]}h`; }
    } else t = `Aberto até ${h[1]}h`;
    $("#live-t").textContent = t;
    const ul = $("#hours"); ul.innerHTML = "";
    [1, 2, 3, 4, 5, 6, 0].forEach((i) => { const li = document.createElement("li"); const hh = HOURS[i]; li.className = (i === dow ? "today " : "") + (hh ? "" : "off"); li.innerHTML = `<span>${DOW[i]}</span><span>${hh ? `${pad(hh[0])}:00 – ${hh[1]}:00` : "Fechado"}</span>`; ul.appendChild(li); });
  }
  live(); setInterval(live, 60000);

  // ---------- toast ----------
  let tt;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2400); }

  // ---------- som ----------
  const sb = $("#snd");
  const paintSnd = () => { const m = window.SFX?.muted; sb.setAttribute("aria-pressed", String(!m)); sb.setAttribute("aria-label", m ? "Som desligado. Tocar para ligar" : "Som ligado. Tocar para desligar"); };
  sb.addEventListener("click", () => { window.SFX?.setMuted(!window.SFX.muted); paintSnd(); sfx("tap"); });

  // ---------- fita ----------
  const STACHE = '<svg viewBox="0 0 46 18"><path d="M23 7c-3-5-8-6-12-3-3 2-5 2-8 0 1 6 6 9 12 7 3-1 6-3 8-4 2 1 5 3 8 4 6 2 11-1 12-7-3 2-5 2-8 0-4-3-9-2-12 3z"/></svg>';
  const tapeWords = [["Precisão nos detalhes", 0], ["excelência no resultado", 1], ["Padrão Los’ Alves", 0], ["venha para o alto padrão", 1], ["Desde 2018", 0], ["Sarzedo", 1]];
  const tapeHTML = tapeWords.map(([w, it]) => `<span class="${it ? "it" : ""}">${w}</span>${STACHE}`).join("");
  $("#tape").innerHTML = tapeHTML + tapeHTML;

  // ---------- AGENDAMENTO ----------
  const st = { step: 0, svcs: new Set(), pro: null, day: null, time: null };
  const grid = $("#svc-grid");
  SVCS.forEach((s) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "svc"; b.dataset.svc = s.id; b.setAttribute("aria-pressed", "false");
    b.innerHTML = `${ICON[s.ico]}<span>${s.id}</span>`; grid.appendChild(b);
  });
  grid.addEventListener("click", (e) => {
    const b = e.target.closest(".svc"); if (!b) return;
    const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on));
    on ? st.svcs.add(b.dataset.svc) : st.svcs.delete(b.dataset.svc);
    sfx(on ? "sel" : "unsel");
    if (on && window.gsap) gsap.fromTo(b.querySelector("svg"), { scale: .5, rotate: -25 }, { scale: 1, rotate: 0, duration: .6, ease: "back.out(3)" });
    sync();
  });
  $("#pro-list").addEventListener("click", (e) => {
    const b = e.target.closest(".pro"); if (!b) return;
    $$(".pro").forEach((x) => x.setAttribute("aria-checked", String(x === b))); st.pro = b.dataset.pro; sfx("sel"); sync();
    setTimeout(() => go(2), 380);
  });

  // dias: próximos 14
  function buildDays() {
    const { d } = nowBR(); const box = $("#days"); box.innerHTML = "";
    for (let k = 0; k < 14; k++) {
      const x = new Date(d.getTime() + k * 864e5); const dow = x.getUTCDay();
      const b = document.createElement("button"); b.type = "button"; b.className = "day"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false");
      b.dataset.iso = x.toISOString().slice(0, 10); b.dataset.dow = dow;
      b.innerHTML = `<small>${DOW_S[dow]}</small><b>${x.getUTCDate()}</b><i>${k === 0 ? "hoje" : k === 1 ? "amanhã" : ""}</i>`;
      b.setAttribute("aria-label", `${DOW[dow]}, ${x.getUTCDate()} de ${MES[x.getUTCMonth()]}`);
      if (!HOURS[dow] || (k === 0 && freeSlots(dow, true).length === 0)) b.disabled = true;
      box.appendChild(b);
    }
    $("#mes-t").textContent = MES[d.getUTCMonth()];
  }
  function freeSlots(dow, today) {
    const h = HOURS[dow]; if (!h) return [];
    const out = []; const lim = today ? nowBR().min + 30 : -1;
    for (let m = h[0] * 60; m <= h[1] * 60 - 30; m += 30) { if (m >= LUNCH[0] && m < LUNCH[1]) continue; out.push({ m, off: m < lim }); }
    return today ? out.filter((s) => !s.off) : out;
  }
  $("#days").addEventListener("click", (e) => {
    const b = e.target.closest(".day"); if (!b || b.disabled) return;
    $$(".day").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
    const x = new Date(b.dataset.iso + "T12:00:00Z");
    st.day = { iso: b.dataset.iso, dow: +b.dataset.dow, label: `${DOW[+b.dataset.dow].toLowerCase()}, ${pad(x.getUTCDate())}/${pad(x.getUTCMonth() + 1)}`, today: b.querySelector("i").textContent === "hoje" };
    st.time = null; sfx("sel"); buildSlots(); sync();
    setTimeout(() => go(3), 380);
  });
  function buildSlots() {
    const box = $("#slots"); box.innerHTML = ""; if (!st.day) return;
    const all = freeSlots(st.day.dow, false); const lim = st.day.today ? nowBR().min + 30 : -1;
    $("#dia-t").textContent = st.day.label;
    const groups = [["Manhã", (m) => m < 12 * 60], ["Tarde", (m) => m >= 12 * 60 && m < 18 * 60], ["Noite", (m) => m >= 18 * 60]];
    let any = false;
    groups.forEach(([g, fn]) => {
      const ss = all.filter((s) => fn(s.m)); if (!ss.length) return;
      const p = document.createElement("p"); p.className = "slot-g"; p.textContent = g; box.appendChild(p);
      ss.forEach((s) => { const b = document.createElement("button"); b.type = "button"; b.className = "slot-b"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false"); b.dataset.m = s.m; b.textContent = hm(s.m); if (s.m < lim) b.disabled = true; else any = true; box.appendChild(b); });
    });
    if (!any) box.insertAdjacentHTML("beforeend", '<p class="slots-empty">Hoje não tem mais horário. Escolha outro dia.</p>');
  }
  $("#slots").addEventListener("click", (e) => {
    const b = e.target.closest(".slot-b"); if (!b || b.disabled) return;
    $$(".slot-b").forEach((x) => x.setAttribute("aria-checked", String(x === b))); st.time = hm(+b.dataset.m); sfx("snip"); sync();
    if (window.gsap) gsap.fromTo(b, { scale: .8 }, { scale: 1, duration: .5, ease: "back.out(3)" });
    setTimeout(() => go(4), 420);
  });
  $("#f-nome").addEventListener("input", sync);
  $("#f-ass").addEventListener("change", (e) => sfx(e.target.checked ? "sel" : "unsel"));

  const okStep = (i) => [st.svcs.size > 0, !!st.pro, !!st.day, !!st.time, $("#f-nome").value.trim().length >= 2][i];
  function sync() {
    const r = $("#resumo"); const tags = [];
    if (st.svcs.size) tags.push([...st.svcs].join(" + ")); if (st.pro) tags.push(st.pro); if (st.day) tags.push(st.day.label); if (st.time) tags.push(st.time);
    r.innerHTML = tags.length ? tags.map((t) => `<span class="tag">${t}</span>`).join("") : '<span class="r-empty">Escolha um serviço para começar</span>';
    $("#bk-next").disabled = !okStep(st.step);
    $("#bk-next").textContent = st.step === 4 ? "Gerar comanda" : "Continuar";
    $("#bk-back").disabled = st.step === 0;
    $$("#steps button").forEach((b, i) => { b.classList.toggle("done", i < 5 && okStep(i)); b.disabled = i > 0 && ![...Array(i).keys()].every(okStep); });
  }
  function movePill(list, active, pill, stretch = true) {
    const r = active.getBoundingClientRect(), pr = list.getBoundingClientRect();
    const x = r.left - pr.left, w = r.width;
    if (!window.gsap) { Object.assign(pill.style, { transform: `translateX(${x}px)`, width: w + "px" }); return; }
    const cur = gsap.getProperty(pill, "x"), cw = pill.offsetWidth || w;
    if (!stretch || !cw) { gsap.set(pill, { x, width: w }); return; }
    const L = Math.min(cur, x), R = Math.max(cur + cw, x + w);
    gsap.timeline().to(pill, { x: L, width: R - L, scaleY: .86, duration: .18, ease: "power2.in" }).to(pill, { x, width: w, scaleY: 1, duration: .6, ease: "elastic.out(1,.6)" });
  }
  function go(i) {
    if (i === st.step) return;
    if (i > st.step && ![...Array(i).keys()].every(okStep)) return;
    const from = $(`.pane[data-pane="${st.step}"]`), to = $(`.pane[data-pane="${i}"]`), dir = i > st.step ? 1 : -1;
    st.step = i;
    $$("#steps button").forEach((b, k) => (k === i ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
    movePill($("#steps"), $(`#steps button[data-step="${i}"]`), $(".steps-pill"));
    sfx("step");
    if (i === 2) buildDays();
    if (window.gsap) {
      gsap.to(from, { x: -40 * dir, opacity: 0, duration: .18, ease: "power2.in", onComplete: () => { from.hidden = true; gsap.set(from, { clearProps: "all" }); to.hidden = false;
        gsap.fromTo(to, { x: 40 * dir, opacity: 0 }, { x: 0, opacity: 1, duration: .45, ease: "expo.out", clearProps: "all" });
        gsap.fromTo(to.querySelectorAll(".svc,.pro,.day,.slot-b,.field,.switch-row"), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .02, ease: "power3.out", clearProps: "all" });
        if (i === 4) setTimeout(() => $("#f-nome").focus({ preventScroll: true }), 300);
        ScrollTrigger?.refresh(); } });
    } else { from.hidden = true; to.hidden = false; }
    sync();
  }
  $("#steps").addEventListener("click", (e) => { const b = e.target.closest("button[data-step]"); if (b && !b.disabled) go(+b.dataset.step); });
  $("#bk-back").addEventListener("click", () => go(st.step - 1));
  $("#bk-next").addEventListener("click", () => (st.step < 4 ? go(st.step + 1) : comanda()));
  $("#you").addEventListener("submit", (e) => { e.preventDefault(); if (okStep(4)) comanda(); });

  function comanda() {
    const nome = $("#f-nome").value.trim(), ass = $("#f-ass").checked, obs = $("#f-obs").value.trim();
    const n = String(Math.floor(1000 + Math.random() * 9000));
    $("#tk-n").textContent = n;
    const rows = [["Serviço", [...st.svcs].join(" + ")], ["Barbeiro", st.pro], ["Dia", st.day.label], ["Horário", st.time], ["Nome", nome]];
    if (ass) rows.push(["Plano", "Assinante Los’"]); if (obs) rows.push(["Detalhe", obs]);
    $("#tk-dl").innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd></dd>`).join("");
    $$("#tk-dl dd").forEach((dd, i) => (dd.textContent = rows[i][1]));
    const msg = [`Olá, Los’ Alves! Quero agendar pelo site 💈`, ``, `✂️ Serviço: ${[...st.svcs].join(" + ")}`, `💈 Barbeiro: ${st.pro}`, `📅 Dia: ${st.day.label}`, `⏰ Horário: ${st.time}`, `🙋 Nome: ${nome}`]
      .concat(ass ? [`⭐ Sou assinante Los’`] : [], obs ? [`📝 ${obs}`] : [], [``, `Comanda nº ${n}. Pode confirmar?`]).join("\n");
    $("#tk-wa").href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
    try { localStorage.setItem("la-ultimo", JSON.stringify({ n, quando: `${st.day.iso} ${st.time}` })); } catch { /* ok */ }
    const book = $("#book"), wrap = $("#ticket-wrap"), tk = $("#ticket"), stamp = $("#stamp");
    const show = () => {
      book.hidden = true; wrap.hidden = false;
      wrap.scrollIntoView({ behavior: "smooth", block: "start" });
      if (!window.gsap) return;
      sfx("print");
      gsap.timeline()
        .fromTo(tk, { clipPath: "inset(0 0 100% 0)", y: -60 }, { clipPath: "inset(0 0 -30px 0)", y: 0, duration: 1.1, ease: "steps(14)" })
        .fromTo(tk.querySelectorAll("dl > *"), { opacity: 0 }, { opacity: 1, duration: .2, stagger: .04 }, "-=.6")
        .fromTo(stamp, { opacity: 0, scale: 2.6, rotate: -30 }, { opacity: 1, scale: 1, rotate: -12, duration: .32, ease: "power4.in", onComplete: () => { sfx("stamp"); gsap.fromTo(tk, { x: -4 }, { x: 0, duration: .4, ease: "elastic.out(1,.3)" }); } }, "+=.15")
        .fromTo(".tk-actions > *", { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .4, stagger: .06, ease: "power3.out" });
      ScrollTrigger?.refresh();
    };
    if (window.gsap) gsap.to(book, { scale: .94, opacity: 0, y: 30, duration: .35, ease: "power2.in", onComplete: show }); else show();
  }
  $("#tk-new").addEventListener("click", () => {
    $("#ticket-wrap").hidden = true; const book = $("#book"); book.hidden = false;
    if (window.gsap) gsap.fromTo(book, { scale: .94, opacity: 0, y: 30 }, { scale: 1, opacity: 1, y: 0, duration: .5, ease: "expo.out", clearProps: "transform,opacity" });
    st.time = null; $$(".slot-b").forEach((x) => x.setAttribute("aria-checked", "false")); go(3);
    $("#agendar").scrollIntoView({ behavior: "smooth" }); ScrollTrigger?.refresh();
  });
  function preselect(id) {
    const b = $(`.svc[data-svc="${CSS.escape(id)}"]`); if (b && b.getAttribute("aria-pressed") !== "true") b.click();
    if (st.step !== 0) go(0);
    $("#agendar").scrollIntoView({ behavior: "smooth" });
    toast(`${id} no seu horário ✂`);
  }
  sync();

  // ---------- trilho de serviços ----------
  const rail = $("#rail");
  RAIL.forEach((s, i) => {
    const a = document.createElement("article"); a.className = "sv" + (s.img ? "" : " sv-noimg"); a.dataset.ico = s.ico;
    const img = s.img ? `<img src="img/${s.img}.webp" alt="${s.id}" width="600" height="750" loading="lazy" />` : `<div class="sv-art" aria-hidden="true">${ICON[s.ico]}</div>`;
    a.innerHTML = `<div class="sv-img">${img}<span class="sv-ico">${ICON[s.ico]}</span></div><div class="sv-body"><h3>${s.id || "E <em>mais</em>"}</h3><p>${s.t}</p>${s.id ? `<button type="button" class="btn btn-ghost btn-sm" data-pick="${s.id}">Agendar ${s.id.toLowerCase()}</button>` : `<button type="button" class="btn btn-ghost btn-sm" data-pick="">Escolher no agendamento</button>`}</div>`;
    rail.appendChild(a);
    $("#rail-dots").insertAdjacentHTML("beforeend", "<i></i>");
  });
  rail.addEventListener("click", (e) => { const b = e.target.closest("[data-pick]"); if (!b) return; sfx("tap"); if (b.dataset.pick) preselect(b.dataset.pick); else { if (st.step !== 0) go(0); $("#agendar").scrollIntoView({ behavior: "smooth" }); } });
  const cards = $$(".sv", rail), dots = $$("#rail-dots i");
  let lastIdx = -1;
  function railUpdate() {
    const c = rail.scrollLeft + rail.clientWidth / 2; let best = 0, bd = 1e9;
    cards.forEach((el, i) => {
      const mid = el.offsetLeft + el.offsetWidth / 2, dd = mid - c; if (Math.abs(dd) < bd) { bd = Math.abs(dd); best = i; }
      const im = el.querySelector(".sv-img img"); if (im) im.style.transform = `scale(1.12) translateX(${(-dd / el.offsetWidth) * 6}%)`;
    });
    dots.forEach((d, i) => d.classList.toggle("on", i === best));
    if (best !== lastIdx) { if (lastIdx !== -1) sfx("tick"); lastIdx = best; }
  }
  rail.addEventListener("scroll", () => requestAnimationFrame(railUpdate), { passive: true });
  railUpdate();
  const step = () => cards[0].offsetWidth + 14;
  $("#rail-prev").addEventListener("click", () => { rail.scrollBy({ left: -step(), behavior: "smooth" }); sfx("tap"); });
  $("#rail-next").addEventListener("click", () => { rail.scrollBy({ left: step(), behavior: "smooth" }); sfx("tap"); });

  // ---------- planos ----------
  const plans = $("#plans");
  PLANS.forEach((p) => {
    const el = document.createElement("article"); el.className = "plan" + (p.best ? " best" : "");
    const q = encodeURIComponent(`Olá, Los’ Alves! Quero saber do plano Los’ ${p.n} (R$ ${p.p}/mês).`);
    el.innerHTML = `${p.best ? '<span class="pl-badge">Melhor opção</span>' : ""}<i class="pl-chip" aria-hidden="true"></i><h3>Los’ <em>${p.n}</em></h3>${p.sub ? `<p class="sec-sub" style="margin:4px 0 0">${p.sub}</p>` : ""}<p class="pl-price"><small>R$</small><b>${p.p}</b><small>/mês</small></p><ul>${p.f.map((x) => `<li>${x}</li>`).join("")}</ul><div class="pl-ctas"><a class="btn btn-y btn-sm" href="${FRIZZAR}" target="_blank" rel="noopener">Assinar</a><a class="btn btn-ghost btn-sm" href="https://wa.me/${WA}?text=${q}" target="_blank" rel="noopener">Perguntar</a></div>`;
    plans.appendChild(el);
    if (matchMedia("(hover: hover)").matches) {
      el.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; el.style.setProperty("--ty", `${x * 10}deg`); el.style.setProperty("--tx", `${-y * 10}deg`); el.style.setProperty("--sheen", `${(1 - (x + .5)) * 200 - 50}%`); });
      el.addEventListener("pointerleave", () => { el.style.setProperty("--ty", "0deg"); el.style.setProperty("--tx", "0deg"); });
    }
  });

  // ---------- avaliações ----------
  const rvHTML = REVIEWS.map(([t, n]) => `<div class="rv"><span class="stars">★★★★★</span><p>“${t}”</p><small>${n} · via Frizzar</small></div>`).join("");
  $("#rv-track").innerHTML = rvHTML + rvHTML;

  // ---------- vitrine ----------
  const mas = $("#masonry");
  GAL.forEach(([f, cat, cap, tall]) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "mi" + (tall ? " tall" : ""); b.dataset.cat = cat; b.dataset.cap = cap;
    b.innerHTML = `<img src="img/${f}.webp" alt="${cap}" width="560" height="746" loading="lazy" /><span>${cap}</span>`; mas.appendChild(b);
  });
  const chips = $("#chips");
  chips.addEventListener("click", (e) => {
    const c = e.target.closest(".chip"); if (!c) return;
    $$(".chip").forEach((x) => x.setAttribute("aria-selected", String(x === c)));
    movePill(chips, c, $(".chip-pill")); sfx("sel");
    const f = c.dataset.f; const items = $$(".mi");
    const vis = items.filter((m) => f === "all" || m.dataset.cat === f);
    if (window.gsap) {
      gsap.to(items, { opacity: 0, scale: .94, duration: .16, ease: "power2.in", onComplete: () => {
        items.forEach((m) => m.classList.toggle("out", !vis.includes(m)));
        gsap.fromTo(vis, { opacity: 0, scale: .94, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: .5, stagger: .035, ease: "expo.out", clearProps: "transform" });
        ScrollTrigger?.refresh(); } });
    } else items.forEach((m) => m.classList.toggle("out", !vis.includes(m)));
  });
  const lb = $("#lightbox");
  mas.addEventListener("click", (e) => {
    const m = e.target.closest(".mi"); if (!m) return;
    $("#lb-img").src = m.querySelector("img").src; $("#lb-img").alt = m.dataset.cap; $("#lb-cap").textContent = m.dataset.cap; sfx("tap");
    lb.showModal(); if (window.gsap) gsap.fromTo(lb, { scale: .9, opacity: 0 }, { scale: 1, opacity: 1, duration: .45, ease: "expo.out" });
  });
  $("#lb-close").addEventListener("click", () => lb.close());
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });

  // ---------- copiar endereço ----------
  $("#copy").addEventListener("click", async () => {
    const t = "Avenida Zumbi dos Palmares, 220 - Liberdade, Sarzedo - MG";
    try { await navigator.clipboard.writeText(t); toast("Endereço copiado ✓"); } catch { toast(t); }
    sfx("sel");
  });
  $$("[data-go]").forEach((a) => a.addEventListener("click", () => sfx("tap")));

  // ---------- vídeo só visível ----------
  const vid = $("#loop");
  new IntersectionObserver(([en]) => { if (en.isIntersecting) { vid.preload = "auto"; vid.play().catch(() => {}); } else vid.pause(); }, { threshold: .25 }).observe(vid);

  // ====================================================================
  // MOTION (GSAP)
  // ====================================================================
  const ready = () => window.gsap && window.ScrollTrigger;
  function boot() {
    if (!ready()) return setTimeout(boot, 50);
    gsap.registerPlugin(ScrollTrigger, ...(window.SplitText ? [SplitText] : []));
    paintSnd();
    // pílulas no lugar
    movePill($("#steps"), $('#steps button[data-step="0"]'), $(".steps-pill"), false);
    movePill(chips, $(".chip"), $(".chip-pill"), false);
    addEventListener("resize", () => { movePill($("#steps"), $(`#steps button[data-step="${st.step}"]`), $(".steps-pill"), false); movePill(chips, $('.chip[aria-selected="true"]'), $(".chip-pill"), false); });
    const wait = html.classList.contains("intro-on") ? 700 : 1500; // a abertura não espera fonte (o logo é imagem)
    Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, wait))]).then(() => {
      if (html.classList.contains("intro-on")) intro(); else { heroIn(); }
      scrollMotion(); icons();
    });
  }

  // ---------- ABERTURA ----------
  function intro() {
    clearTimeout(window.__laFailsafe);
    try { sessionStorage.setItem("la-intro", "1"); } catch { /* ok */ }
    const I = $("#intro");
    window.SFX?.onUnlock(() => { gsap.to("#in-sound", { opacity: 0, duration: .3 }); sfx("buzz", { gain: .7 }); });
    const hairs = $(".in-hairs");
    for (let i = 0; i < 28; i++) { const b = document.createElement("b"); b.style.left = `${(i / 28) * 100 + Math.random() * 3}%`; hairs.appendChild(b); }
    let done = false;
    const end = () => {
      if (done) return; done = true;
      html.classList.remove("intro-on"); I.remove(); heroIn(); ScrollTrigger.refresh();
    };
    const tl = gsap.timeline({ onComplete: end, defaults: { ease: "expo.out" } });
    tl.to(".in-pole", { scaleY: 1, duration: .6, ease: "expo.out" }, .1)
      .call(() => sfx("buzz", { gain: .6 }), null, .15)
      .to(".in-blade", { scaleX: 1, duration: .32, ease: "power3.in" }, .7)
      .call(() => sfx("swish"), null, .62)
      .to(".in-blade", { opacity: 0, duration: .25 }, 1.04)
      .to(".in-pole", { scaleY: 0, opacity: 0, duration: .45, ease: "power3.in" }, 1.0)
      .to(".in-top .in-stage", { y: -8, duration: .12, yoyo: true, repeat: 1, ease: "power2.out" }, 1.02)
      .to(".in-bot .in-stage", { y: 8, duration: .12, yoyo: true, repeat: 1, ease: "power2.out" }, 1.02)
      .to(".in-brush path", { strokeDashoffset: 0, duration: .55, ease: "power2.inOut" }, 1.2)
      .call(() => sfx("snip"), null, 1.2)
      .fromTo(".in-logo", { opacity: 0, scale: 1.18, clipPath: "inset(0 100% 0 0)", filter: "blur(10px)" }, { opacity: 1, scale: 1, clipPath: "inset(0 0% 0 0)", filter: "blur(0px)", duration: .8, ease: "power3.out" }, 1.55)
      .to(".in-brush", { opacity: 0, scaleX: 1.08, duration: .5, ease: "power2.out" }, 1.85)
      .call(() => sfx("thump"), null, 1.95)
      .fromTo(".in-logo", { y: 0 }, { y: -6, duration: .14, yoyo: true, repeat: 1, ease: "power2.out" }, 2.1)
      .fromTo(".in-sub", { opacity: 0, letterSpacing: "1.1em" }, { opacity: 1, letterSpacing: ".5em", duration: .9 }, 2.25)
      .call(() => sfx("gold", { gain: .7 }), null, 2.4)
      // saída: a navalha corta a tela no meio e os fios caem
      .set(".in-blade", { opacity: 1, scaleX: 0, transformOrigin: "right" }, 3.4)
      .to(".in-blade", { scaleX: 1, duration: .3, ease: "power3.in" }, 3.4)
      .call(() => sfx("swish", { rate: .85 }), null, 3.34)
      .fromTo(".in-hairs b", { y: 0, opacity: 1, rotate: () => gsap.utils.random(-90, 90) }, { y: () => gsap.utils.random(120, 420), x: () => gsap.utils.random(-30, 30), rotate: () => gsap.utils.random(-260, 260), opacity: 0, duration: () => gsap.utils.random(.7, 1.2), ease: "power2.in", stagger: { each: .01, from: "random" } }, 3.66)
      .to(".in-top", { yPercent: -101, duration: .85, ease: "power3.inOut" }, 3.75)
      .to(".in-bot", { yPercent: 101, duration: .85, ease: "power3.inOut" }, 3.75)
      .to(".in-blade, .in-skip, .in-sound", { opacity: 0, duration: .3 }, 3.8)
      .to(I, { backgroundColor: "rgba(5,5,6,0)", duration: .5 }, 3.8);
    $("#in-skip").addEventListener("click", () => { sfx("tap"); tl.progress(1); end(); });
  }

  // ---------- HERO ----------
  function splitLines(el, opts = {}) {
    if (!window.SplitText) return null;
    let anim;
    SplitText.create(el, { type: "lines", mask: "lines", linesClass: "ln", autoSplit: true, onSplit(self) { self.masks?.forEach((m) => m.classList.add("ln-mask")); anim?.kill(); anim = opts.make(self.lines); return anim; } });
    return anim;
  }
  function heroIn() {
    const h1 = $("#h-t");
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    splitLines(h1, { make: (lines) => gsap.fromTo(lines, { yPercent: 115 }, { yPercent: 0, duration: 1.1, stagger: .1, ease: "expo.out", delay: .05 }) });
    tl.fromTo(".hero .eyebrow, .lead, .hero .ctas > *, .hero-facts li", { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .06 }, .25)
      .fromTo(".hero-bg img", { scale: 1.25 }, { scale: 1.08, duration: 2.2, ease: "power3.out" }, 0);
    // foto: contorno se desenha, scan desce e revela
    const fr = $(".frame"), svg = fr.querySelector(".b-outline"), rect = svg.querySelector("rect");
    const size = () => { const w = fr.offsetWidth + 16, h = fr.offsetHeight + 16; svg.setAttribute("viewBox", `0 0 ${w} ${h}`); Object.assign(rect, {}); rect.setAttribute("x", 1); rect.setAttribute("y", 1); rect.setAttribute("width", w - 2); rect.setAttribute("height", h - 2); rect.setAttribute("rx", 32); };
    size(); new ResizeObserver(size).observe(fr);
    tl.to(rect, { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut" }, .2)
      .fromTo(".frame img", { clipPath: "inset(0 0 100% 0)", scale: 1.1 }, { clipPath: "inset(0 0 0% 0)", scale: 1, duration: 1.1, ease: "power3.inOut" }, .35)
      .fromTo(".scan", { top: "0%", opacity: 1 }, { top: "100%", duration: 1.1, ease: "power3.inOut" }, .35)
      .to(".scan", { opacity: 0, duration: .2 }, 1.4)
      .call(() => sfx("buzz", { gain: .35 }), null, .4)
      .fromTo(".sticker", { scale: 0, rotate: -20 }, { scale: 1, rotate: 0, duration: .7, stagger: .14, ease: "back.out(2.6)" }, 1.2)
      .call(() => sfx("sel"), null, 1.25)
      .fromTo(".hero-photo figcaption", { opacity: 0 }, { opacity: 1, duration: .6 }, 1.5);
    // contorno respira (standby)
    gsap.to(rect, { opacity: .35, duration: 2.2, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 2 });
    gsap.to(".st-1", { y: -6, duration: 2.4, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 2 });
    gsap.to(".st-2", { y: 6, duration: 2.8, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 2.3 });
  }

  // ---------- SCROLL ----------
  function scrollMotion() {
    // poste = progresso
    const fill = $("#pole-fill");
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: (s) => { fill.style.transform = `scaleY(${s.progress})`; fill.style.backgroundPosition = `0 ${s.scroll() * -.25}px`; } });
    // hero sai recuando (câmera)
    gsap.to(".hero-copy", { yPercent: -12, opacity: .2, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero-photo", { yPercent: -6, scale: .94, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero-bg img", { yPercent: 14, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    // fita: anda sozinha e acelera com a velocidade do scroll
    const tape = $("#tape"); let tx = 0, boost = 0;
    ScrollTrigger.create({ onUpdate: (s) => { boost = Math.min(18, Math.abs(s.getVelocity()) / 120) * (s.direction || 1); } });
    const rv = $("#rv-track"); let rx = 0;
    gsap.ticker.add((_, dt) => {
      const k = dt / 16.7; boost *= .92;
      tx -= (1 + boost) * k; const half = tape.scrollWidth / 2; if (tx <= -half) tx += half; if (tx > 0) tx -= half; tape.style.transform = `translateX(${tx}px)`;
      rx -= (.6 + Math.abs(boost) * .5) * k; const rh = rv.scrollWidth / 2; if (rx <= -rh) rx += rh; rv.style.transform = `translateX(${rx}px)`;
    });
    // logo do topo pulsa com a velocidade
    ScrollTrigger.create({ onUpdate: (s) => { const v = Math.min(1, Math.abs(s.getVelocity()) / 3000); gsap.to(".brand img", { scale: 1 + v * .08, rotate: v * (s.direction > 0 ? -3 : 3), duration: .3, overwrite: true }); } });
    // títulos das seções: linhas sobem (scrub, rolar pra cima desfaz)
    $$(".sec-h h2, .casa-copy .eyebrow, .dono h2, .final h2").forEach((h) => {
      if (h.classList.contains("words") || h.id === "rv-t") return;
      splitLines(h, { make: (lines) => gsap.fromTo(lines, { yPercent: 115 }, { yPercent: 0, stagger: .12, ease: "power3.out", scrollTrigger: { trigger: h, start: "top 92%", end: "top 62%", scrub: .6 } }) });
    });
    $$(".sec-h .eyebrow, .sec-sub").forEach((e) => gsap.fromTo(e, { y: 18, opacity: 0 }, { y: 0, opacity: 1, ease: "power3.out", scrollTrigger: { trigger: e, start: "top 94%", end: "top 74%", scrub: .5 } }));
    // câmera: blocos entram do fundo (nulls: rig externo = profundidade)
    const depth = (el, o = {}) => gsap.fromTo(el, { y: 70, scale: .92, rotateX: 10, opacity: .2, transformPerspective: 1000 }, { y: 0, scale: 1, rotateX: 0, opacity: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 98%", end: o.end || "top 58%", scrub: .7 } });
    depth("#book"); depth(".casa-video"); depth(".dono-photo"); depth(".chegar-grid .card"); depth(".map");
    $$(".plan").forEach((p, i) => { depth(p, { end: "top 70%" }); gsap.fromTo(p, { "--sheen": "130%" }, { "--sheen": "-30%", ease: "none", scrollTrigger: { trigger: p, start: "top bottom", end: "bottom top", scrub: true } }); });
    $$(".sv").forEach((c, i) => gsap.fromTo(c, { y: 60, opacity: 0, rotate: 3 }, { y: 0, opacity: 1, rotate: 0, ease: "power3.out", scrollTrigger: { trigger: rail, start: "top 95%", end: "top 55%", scrub: .6 }, delay: i * .1 }));
    // polaroid: paralaxe mais perto (mexe mais)
    gsap.fromTo(".polaroid", { y: 60, rotate: 14 }, { y: -30, rotate: 4, ease: "none", scrollTrigger: { trigger: ".dono", start: "top bottom", end: "bottom top", scrub: true } });
    // frase da casa: palavras acendem
    const w = $(".words");
    if (window.SplitText) {
      SplitText.create(w, { type: "words", wordsClass: "w", autoSplit: true, onSplit: (self) => gsap.to(self.words, { opacity: 1, stagger: .1, ease: "none", scrollTrigger: { trigger: w, start: "top 80%", end: "bottom 45%", scrub: true } }) });
    }
    $$(".pillars li").forEach((li, i) => gsap.fromTo(li, { x: 40, opacity: 0 }, { x: 0, opacity: 1, ease: "power3.out", scrollTrigger: { trigger: li, start: "top 95%", end: "top 75%", scrub: .5 } }));
    // nota conta até 10,0
    const sc = $("#score"); const o = { v: 0 };
    gsap.to(o, { v: 10, ease: "power2.out", scrollTrigger: { trigger: sc, start: "top 90%", end: "top 55%", scrub: .6 }, onUpdate: () => (sc.textContent = o.v.toFixed(1).replace(".", ",")) });
    // vitrine: cada foto entra com leve câmera
    $$(".mi").forEach((m) => gsap.fromTo(m, { y: 50, opacity: 0, scale: .96 }, { y: 0, opacity: 1, scale: 1, ease: "power3.out", scrollTrigger: { trigger: m, start: "top 98%", end: "top 75%", scrub: .5 } }));
    // final: logo assenta
    gsap.fromTo(".final-logo", { scale: .7, rotate: -6, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, ease: "back.out(1.6)", scrollTrigger: { trigger: ".final", start: "top 85%", end: "top 45%", scrub: .6 } });
    ScrollTrigger.create({ trigger: ".final", start: "top 60%", once: true, onEnter: () => sfx("gold", { gain: .5 }) });
    ScrollTrigger.create({ trigger: "#agendar", start: "top 65%", once: true, onEnter: () => sfx("snip", { gain: .6 }) });
  }

  // ---------- ícones com animação do tema (standby leve, só visíveis) ----------
  function icons() {
    const loops = [];
    const mk = (root, ico) => {
      const tl = gsap.timeline({ repeat: -1, paused: true, repeatDelay: .6 });
      const q = (s) => root.querySelectorAll(s);
      if (ico === "corte") tl.to(q(".bl-a"), { rotate: -14, svgOrigin: "16 16", duration: .18, yoyo: true, repeat: 3, ease: "power2.inOut" }).to(q(".bl-b"), { rotate: 14, svgOrigin: "16 16", duration: .18, yoyo: true, repeat: 3, ease: "power2.inOut" }, 0);
      else if (ico === "barba" || ico === "sobrancelha") tl.fromTo(q(".draw"), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, ease: "power2.inOut" }).to(q(".draw"), { strokeDashoffset: -1, duration: .8, ease: "power2.in" }, "+=.6");
      else if (ico === "pezinho") tl.fromTo(q(".razor"), { x: -6 }, { x: 6, duration: .7, ease: "power2.inOut", yoyo: true, repeat: 1 }).fromTo(q(".sweep"), { strokeDashoffset: 0 }, { strokeDashoffset: -12, duration: 1.4, ease: "none" }, 0);
      else if (ico === "hidratacao") tl.fromTo(q(".drop"), { y: -6, scaleY: 1.1, svgOrigin: "16 24" }, { y: 0, scaleY: .9, duration: .5, ease: "power2.in" }).to(q(".drop"), { scaleY: 1, duration: .5, ease: "elastic.out(1,.4)" }).fromTo(q(".ripple"), { scaleX: .4, opacity: .8, svgOrigin: "16 28" }, { scaleX: 1.2, opacity: 0, duration: .7 }, .5);
      else if (ico === "desondulacao") tl.to(q(".wave"), { attr: { d: (i) => { const y = 10 + i * 6; return `M4 ${y} C8 ${y} 12 ${y} 16 ${y} S24 ${y} 28 ${y}`; } }, duration: 1.1, stagger: .12, ease: "power3.inOut" }).to(q(".wave"), { attr: { d: (i) => { const y = 10 + i * 6; return `M4 ${y} C8 ${y - 4} 12 ${y + 4} 16 ${y} S24 ${y - 4} 28 ${y}`; } }, duration: .9, stagger: .1, ease: "power2.inOut" }, "+=.8");
      else if (ico === "pele" || ico === "depil") tl.fromTo(q(".sp"), { scale: 0, svgOrigin: "16 16", opacity: 0 }, { scale: 1, opacity: 1, duration: .4, stagger: .2, ease: "back.out(3)" }).to(q(".sp"), { opacity: 0, duration: .4, stagger: .15 }, "+=.4");
      else if (ico === "maquina") tl.to(q(".teeth"), { x: 1, duration: .04, yoyo: true, repeat: 15, ease: "none" });
      else if (ico === "toalha") tl.fromTo(q(".steam"), { y: 3, opacity: 0 }, { y: -4, opacity: 1, duration: .9, ease: "sine.out" }).to(q(".steam"), { opacity: 0, duration: .5 });
      else if (ico === "pigmento") tl.fromTo(q(".dot"), { scale: 0, svgOrigin: "8 9" }, { scale: 1.3, duration: .4, ease: "back.out(3)" }).to(q(".dot"), { scale: 1, duration: .4 });
      else if (ico === "mais") tl.to(q(".pl"), { rotate: 90, svgOrigin: "16 16", duration: .8, ease: "back.inOut(2)" });
      return tl;
    };
    $$(".sv").forEach((card) => {
      const ico = card.dataset.ico;
      card.querySelectorAll(".sv-ico svg, .sv-art svg").forEach((s) => { const tl = mk(s, ico); loops.push(tl); new IntersectionObserver(([e]) => (e.isIntersecting ? tl.play() : tl.pause()), { threshold: .3 }).observe(card); });
    });
    // no grid de serviços do agendamento: anima uma vez ao marcar (feito no clique) + standby só no marcado
    grid.addEventListener("click", (e) => { const b = e.target.closest(".svc"); if (!b) return; const s = b.querySelector("svg"); const s2 = SVCS.find((x) => x.id === b.dataset.svc); if (b.getAttribute("aria-pressed") === "true") { const tl = mk(s, s2.ico); tl.repeat(0).play(); } });
  }

  boot();
})();
