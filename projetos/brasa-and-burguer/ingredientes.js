"use strict";

// Brasa and Burguer: dados do cardápio oficial (shop.beetech.com.br/brasaandburguer, lido em 23/10/2026)
// e a arte de cada camada desenhada em SVG (vista de lado, largura 300).
// Cada camada encosta na de baixo pela base (y = V) e oferece "step" de altura para a próxima.
// Escorridos (queijo, molho) podem passar de V: os <svg> usam overflow visível.
(() => {
  // ---------- aleatório com semente: o desenho é sempre igual ----------
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const f1 = (n) => Math.round(n * 10) / 10;

  // ---------- gradientes (definidos uma vez na página) ----------
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
    <linearGradient id="g-ring" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb21a"/><stop offset=".45" stop-color="#fa7c0b"/><stop offset="1" stop-color="#e24441"/></linearGradient>
    <linearGradient id="g-flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c41200"/><stop offset=".35" stop-color="#fa5a0b"/><stop offset=".7" stop-color="#ffa514"/><stop offset="1" stop-color="#ffd23f"/></linearGradient>
    <linearGradient id="g-flame-in" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffb21a"/><stop offset="1" stop-color="#fff2a8"/></linearGradient>
    <radialGradient id="g-brioche" cx=".38" cy=".28" r=".85"><stop offset="0" stop-color="#e8a050"/><stop offset=".45" stop-color="#b8601c"/><stop offset=".85" stop-color="#7c3510"/><stop offset="1" stop-color="#5e260a"/></radialGradient>
    <radialGradient id="g-gergelim" cx=".38" cy=".28" r=".85"><stop offset="0" stop-color="#d98a3e"/><stop offset=".5" stop-color="#9c4a14"/><stop offset=".9" stop-color="#5a230a"/><stop offset="1" stop-color="#3e1806"/></radialGradient>
    <radialGradient id="g-trad" cx=".38" cy=".28" r=".85"><stop offset="0" stop-color="#f6c47a"/><stop offset=".5" stop-color="#d48a38"/><stop offset=".9" stop-color="#9a5418"/><stop offset="1" stop-color="#7a3e10"/></radialGradient>
    <radialGradient id="g-shine" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="g-bunside" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d88a3a"/><stop offset=".6" stop-color="#a85a1c"/><stop offset="1" stop-color="#6e3210"/></linearGradient>
    <linearGradient id="g-meat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a3520"/><stop offset=".45" stop-color="#4a2212"/><stop offset="1" stop-color="#26100a"/></linearGradient>
    <linearGradient id="g-cheese" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84a"/><stop offset="1" stop-color="#f5a300"/></linearGradient>
    <linearGradient id="g-cheddar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffa21a"/><stop offset="1" stop-color="#e06400"/></linearGradient>
    <linearGradient id="g-bacon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8423a"/><stop offset="1" stop-color="#7a1a1c"/></linearGradient>
    <linearGradient id="g-onion" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0b450"/><stop offset="1" stop-color="#a8601a"/></linearGradient>
    <linearGradient id="g-alface" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9be04a"/><stop offset="1" stop-color="#3f9422"/></linearGradient>
    <linearGradient id="g-frango" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2b450"/><stop offset=".6" stop-color="#c8781e"/><stop offset="1" stop-color="#8a4a10"/></linearGradient>
    <linearGradient id="g-bbq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8e2a12"/><stop offset="1" stop-color="#3e0c04"/></linearGradient>
    <linearGradient id="g-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c68a52"/><stop offset="1" stop-color="#7a4a24"/></linearGradient>
  </defs></svg>`;

  // ---------- pães ----------
  function seeds(r, mix) {
    let s = "";
    for (let i = 0; i < 30; i++) {
      // sementes na parte de cima da cúpula (dentro de uma elipse)
      const a = r() * Math.PI, d = Math.sqrt(r());
      const x = 150 + Math.cos(a) * 118 * d * (r() < 0.5 ? 1 : -1);
      const y = 70 - Math.sin(a) * 52 * d;
      const c = mix && r() < 0.45 ? "#2a1c14" : "#fff3d6";
      s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="3.6" ry="1.7" transform="rotate(${Math.round(r() * 180)} ${f1(x)} ${f1(y)})" fill="${c}"/>`;
    }
    return s;
  }
  const PAES = {
    brioche: { nome: "Brioche selado na manteiga", curto: "Brioche", grad: "g-brioche", seeds: 0 },
    gergelim: { nome: "Brioche com gergelim mesclado", curto: "Gergelim mesclado", grad: "g-gergelim", seeds: 2 },
    tradicional: { nome: "Pão tradicional da casa", curto: "Tradicional", grad: "g-trad", seeds: 1 },
  };
  const TOP_V = 120;
  function bunTop(pao) {
    const p = PAES[pao] || PAES.brioche;
    const r = rng(7);
    return `<path d="M12 104C12 38 72 6 150 6s138 32 138 98q0 14-16 14H28q-16 0-16-14z" fill="url(#${p.grad})"/>
      <path d="M14 108q136 16 272 0v4q-2 8-16 8H30q-14 0-16-8z" fill="#e9c487"/>
      <ellipse cx="108" cy="40" rx="70" ry="22" fill="url(#g-shine)"/>
      ${p.seeds ? seeds(r, p.seeds === 2) : `<ellipse cx="200" cy="30" rx="26" ry="6" fill="#fff" opacity=".12"/>`}`;
  }
  const BOT_V = 50, BOT_STEP = 42;
  function bunBottom(pao) {
    const p = PAES[pao] || PAES.brioche;
    const side = pao === "tradicional" ? "#c47a30" : pao === "gergelim" ? "#8e4416" : "#a85a1c";
    return `<path d="M16 14q2-6 14-6h240q12 0 14 6l-4 24q-4 12-26 12H46q-22 0-26-12z" fill="${side}"/>
      <path d="M16 14q2-6 14-6h240q12 0 14 6l-4 24q-4 12-26 12H46q-22 0-26-12z" fill="url(#g-bunside)" opacity=".7"/>
      <path d="M16 13q134-20 268 0-134 18-268 0z" fill="#f2cf8f"/>
      <path d="M22 13q128-15 256 0" fill="none" stroke="#b8742e" stroke-width="2" opacity=".7"/>
      <path d="M40 30q110 8 220 0" fill="none" stroke="#fff" stroke-width="3" opacity=".1" stroke-linecap="round"/>`;
  }

  // ---------- camadas ----------
  function bumps(r, n, y0, y1, cols, rmin, rmax, x0 = 26, x1 = 274) {
    let s = "";
    for (let i = 0; i < n; i++) s += `<circle cx="${f1(x0 + r() * (x1 - x0))}" cy="${f1(y0 + r() * (y1 - y0))}" r="${f1(rmin + r() * (rmax - rmin))}" fill="${pick(r, cols)}"/>`;
    return s;
  }
  function strands(r, n, x0, x1, y0, y1, cols, w = 2.4, len = 10) {
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0);
      const a = r() * Math.PI * 2, l = len * (0.6 + r() * 0.8);
      const cx = x + Math.cos(a + 1) * l * 0.6, cy = y + Math.sin(a + 1) * l * 0.6;
      s += `<path d="M${f1(x)} ${f1(y)}Q${f1(cx)} ${f1(cy)} ${f1(x + Math.cos(a) * l)} ${f1(y + Math.sin(a) * l)}" stroke="${pick(r, cols)}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
    }
    return s;
  }
  function ringPath(cx, cy, rx, ry, irx, iry) {
    return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0zM${cx - irx} ${cy}a${irx} ${iry} 0 1 0 ${irx * 2} 0a${irx} ${iry} 0 1 0 ${-irx * 2} 0z`;
  }
  function lettuceTop() {
    let d = "M6 16";
    for (let i = 0; i < 14; i++) {
      const x = 6 + (i + 1) * 20.6;
      d += `Q${f1(x - 10.3)} ${i % 2 ? 2 : 10} ${f1(x)} ${i % 2 ? 9 : 4}`;
    }
    return d + "L292 18Q150 26 8 20z";
  }

  // V = altura até a base; step = quanto a próxima camada sobe
  const ART = {
    angus(r = rng(11)) {
      return `<path d="M14 20q-2-12 18-13 58-5 118-2 65-3 118 2 22 2 18 14l2 9q2 14-20 15-118 5-236 0-22-1-19-14z" fill="url(#g-meat)"/>
        ${bumps(r, 34, 12, 41, ["#7a4026", "#1e0c06", "#5e2e18", "#2c120a"], 1.4, 3.4)}
        <path d="M32 10q118-8 236 0" stroke="#a05a34" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/>
        ${bumps(r, 7, 14, 38, ["#ff7a1a", "#ffb21a"], 0.8, 1.6)}
        <ellipse cx="96" cy="16" rx="18" ry="2.4" fill="#fff" opacity=".16"/><ellipse cx="206" cy="20" rx="12" ry="2" fill="#fff" opacity=".12"/>`;
    },
    frango(r = rng(12)) {
      return `<path d="M14 22q-4-16 22-15 44-7 114-3 72-4 114 3 28 1 24 17 4 18-22 21-116 5-232 0-26-2-20-23z" fill="url(#g-frango)"/>
        ${bumps(r, 46, 6, 44, ["#f8cc78", "#a35a14", "#e8a040", "#7a400c"], 1.4, 3.2)}
        <path d="M36 9q114-8 228 0" stroke="#ffe0a0" stroke-width="2.4" fill="none" opacity=".55" stroke-linecap="round"/>`;
    },
    pulled(r = rng(13)) {
      return `<path d="M12 40q4-22 38-26 40-12 100-8 64-6 100 8 36 4 38 26z" fill="#5c2312"/>
        ${strands(r, 80, 22, 278, 8, 38, ["#9c3e1c", "#c2602c", "#6a2410", "#3e1408", "#d07a3a"], 2.6, 12)}
        ${strands(r, 26, 40, 260, 2, 16, ["#c2602c", "#e08a4a", "#9c3e1c"], 2.2, 9)}`;
    },
    american() {
      return `<path d="M8 4h284v6q-2 4-10 3l-12 23q-4 6-10-2l-12-20h-48l-14 16q-6 6-12-2l-10-14h-44l-12 18q-6 6-12-2l-10-16H44l-10 24q-6 6-10-2L14 13q-6 0-6-3z" fill="url(#g-cheese)"/>
        <path d="M12 6h276" stroke="#fff6c0" stroke-width="1.6" opacity=".7"/>`;
    },
    cheddar() {
      return `<path d="M10 6q140-8 280 0 6 6-4 8-4 20-12 20-6 0-8-18-30 2-54 0-4 28-14 28t-12-27q-36 2-70 0-4 19-12 19t-10-20q-32 2-54-1-4 15-10 15t-8-16q-14-1-12-8z" fill="url(#g-cheddar)"/>
        <path d="M30 6q120-6 240 0" stroke="#ffd27a" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>
        <ellipse cx="198" cy="34" rx="2.4" ry="5" fill="#fff" opacity=".25"/>`;
    },
    bacon() {
      const strip = (dx, dy, op) => `<g transform="translate(${dx} ${dy})" opacity="${op}">
        <path d="M10 12c34-10 64 10 102-2s68 10 106-1c30-8 54 1 72-2v8c-18 4-40-6-72 3-38 10-68-9-106 1-38 11-68-7-102 2z" fill="url(#g-bacon)"/>
        <path d="M14 15c32-8 62 10 98-1s68 9 106-1c30-7 54 0 70-2" stroke="#f6cdb2" stroke-width="2.4" fill="none"/>
        <path d="M12 19c34-8 64 9 100 0s68 8 106-2c30-7 54 0 70-1" stroke="#9a2a26" stroke-width="1.4" fill="none" opacity=".6"/></g>`;
      return strip(6, 6, 0.85) + strip(0, 0, 1);
    },
    crispy(r = rng(17)) {
      return `<path d="M16 20q14-12 54-12 80-6 160 0 42 0 54 12z" fill="#8f4a14"/>
        ${strands(r, 60, 22, 278, 2, 18, ["#e3a046", "#c67a26", "#f2c06a", "#7a3a0e", "#d48c34"], 2.2, 9)}`;
    },
    rings(r = rng(18)) {
      const ring = (cx, cy) => `<path d="${ringPath(cx, cy + 6, 58, 16, 30, 7)}" fill="#8a4a12" fill-rule="evenodd"/>
        <path d="${ringPath(cx, cy, 58, 16, 30, 7)}" fill="url(#g-onion)" fill-rule="evenodd"/>`;
      return ring(80, 22) + ring(222, 22) + ring(150, 16) + bumps(r, 40, 6, 32, ["#ffd88a", "#a85e16", "#f4c066"], 0.9, 1.8, 30, 270);
    },
    tomate() {
      const slice = (x0, x1) => `<path d="M${x0} 9q2-5 12-5h${x1 - x0 - 22}q10 0 10 5l-2 6q-2 3-10 3H${x0 + 10}q-10 0-12-4z" fill="#c92a22"/>
        <path d="M${x0 + 2} 8q${(x1 - x0) / 2} -7 ${x1 - x0 - 4} 0q-${(x1 - x0) / 2} 5 -${x1 - x0 - 4} 0z" fill="#f05a4a"/>
        <path d="M${x0 + 30} 6l14 4M${x0 + 70} 5l14 4M${x0 + 110} 6l12 3" stroke="#4a160c" stroke-width="3" opacity=".55" stroke-linecap="round"/>
        <circle cx="${x0 + 52}" cy="8" r="1.6" fill="#ffd9a6"/><circle cx="${x0 + 92}" cy="8" r="1.6" fill="#ffd9a6"/>`;
      return slice(12, 164) + slice(136, 288);
    },
    alface() {
      return `<path d="${lettuceTop()}" fill="url(#g-alface)"/>
        <path d="M30 12q20 4 30 0M110 10q20 5 34 0M200 12q22 4 34-1" stroke="#d6f6a0" stroke-width="1.8" fill="none" opacity=".7" stroke-linecap="round"/>`;
    },
    abacaxi() {
      return `<path d="M14 8q136-6 272 0l-2 7q-134 6-268 0z" fill="#e8a414"/>
        <path d="M16 7q134-6 268 0-134 5-268 0z" fill="#ffd85a"/>
        <path d="M44 4l12 5M88 3l12 5M132 3l12 5M176 3l12 5M220 3l12 5M258 4l10 4" stroke="#5a2a0a" stroke-width="3.4" opacity=".7" stroke-linecap="round"/>`;
    },
    mel() {
      return `<path d="M16 5c20-5 30 5 50 0s30-5 50 0 30 5 50 0 30-5 50 0 30 5 50 0" stroke="#f0a010" stroke-width="3.6" fill="none" stroke-linecap="round" opacity=".92"/>
        <path d="M70 5q2 8 0 13M182 5q2 6 0 10" stroke="#f0a010" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    },
    picles() {
      let s = "";
      for (let i = 0; i < 6; i++) {
        const cx = 40 + i * 44, cy = 7 + (i % 2);
        s += `<ellipse cx="${cx}" cy="${cy}" rx="22" ry="5.4" fill="#5d8a22"/><ellipse cx="${cx}" cy="${cy - 0.6}" rx="16" ry="3.2" fill="#b5cf62"/><circle cx="${cx - 6}" cy="${cy - 0.6}" r="1" fill="#e8f2b0"/><circle cx="${cx + 5}" cy="${cy - 0.6}" r="1" fill="#e8f2b0"/>`;
      }
      return s;
    },
    maionese() {
      return `<path d="M10 6q20-6 42-1t44 0 44 0 44 0 44 0 44 0q14 1 18 3-140 6-280 0z" fill="#fff6e0"/>
        <path d="M58 6q-2 8 2 11 4 2 4-4v-7zM168 6q-2 6 2 9 4 2 4-3v-6zM248 6q-2 9 2 12 4 2 4-5v-7z" fill="#fff6e0"/>
        <path d="M18 5q130-6 262 0" stroke="#fff" stroke-width="1.4" fill="none" opacity=".8"/>`;
    },
    barbecue() {
      return `<path d="M10 6q20-6 42-1t44 0 44 0 44 0 44 0 44 0q14 1 18 3-140 6-280 0z" fill="url(#g-bbq)"/>
        <path d="M74 6q-3 12 1 18 5 3 5-6v-12zM150 6q-2 8 2 12 4 2 4-4v-8zM232 6q-3 14 1 20 5 3 5-7v-13z" fill="#6a1a0a"/>
        <path d="M30 5q60-4 110-1M180 5q40-2 80 0" stroke="#d0603e" stroke-width="1.6" fill="none" opacity=".6" stroke-linecap="round"/>`;
    },
  };

  // nome, altura de encaixe (V), quanto sobe (step), som e cor das partículas
  const ING = {
    angus: { nome: "Angus 180 g na parrilla", curto: "Angus 180 g", V: 46, step: 38, som: "meat", bits: ["#ff7a1a", "#ffb21a", "#ffd23f"] },
    american: { nome: "Queijo american cheese", curto: "American", V: 12, step: 8, som: "cheese", bits: ["#ffd84a", "#f5a300"] },
    bacon: { nome: "Bacon em fatias", curto: "Bacon", V: 30, step: 16, som: "crunch", bits: ["#c8423a", "#f6cdb2"] },
    cheddar: { nome: "Cheddar cremoso", curto: "Cheddar", V: 14, step: 10, som: "sauce", bits: ["#ffa21a", "#e06400"] },
    crispy: { nome: "Cebola crispy", curto: "Crispy", V: 20, step: 13, som: "crunch", bits: ["#e3a046", "#f2c06a"] },
    rings: { nome: "Anéis de cebola", curto: "Onion rings", V: 40, step: 28, som: "crunch", bits: ["#f0b450", "#ffd88a"] },
    tomate: { nome: "Tomate tostado na brasa", curto: "Tomate", V: 18, step: 12, som: "soft", bits: ["#f05a4a", "#c92a22"] },
    alface: { nome: "Alface americana", curto: "Alface", V: 22, step: 10, som: "leaf", bits: ["#9be04a", "#3f9422"] },
    maionese: { nome: "Maionese da casa", curto: "Maionese", V: 8, step: 5, som: "sauce", bits: ["#fff6e0", "#f3e6c4"] },
    barbecue: { nome: "Molho barbecue", curto: "Barbecue", V: 8, step: 5, som: "sauce", bits: ["#8e2a12", "#c8553a"] },
    pulled: { nome: "Pulled pork defumado", curto: "Pulled pork", V: 40, step: 30, som: "meat", bits: ["#c2602c", "#ff7a1a"] },
    frango: { nome: "Frango empanado", curto: "Frango", V: 46, step: 38, som: "crunch", bits: ["#f2b450", "#ffe0a0"] },
    abacaxi: { nome: "Abacaxi grelhado no fogo", curto: "Abacaxi", V: 18, step: 12, som: "meat", bits: ["#ffd85a", "#ffb21a"] },
    mel: { nome: "Toque de mel", curto: "Mel", V: 8, step: 3, som: "sauce", bits: ["#f0a010", "#ffd23f"] },
    picles: { nome: "Sweet picles", curto: "Picles", V: 12, step: 7, som: "soft", bits: ["#b5cf62", "#5d8a22"] },
  };
  // volume: o desenho base é baixo; cada camada ganha altura própria (carne grossa, molho fino)
  const SY = { angus: 1.45, frango: 1.35, pulled: 1.35, american: 1.2, cheddar: 1.3, bacon: 1.35, crispy: 1.35, rings: 1.25, tomate: 1.5, alface: 1.5, maionese: 1.4, barbecue: 1.4, abacaxi: 1.5, mel: 1.3, picles: 1.4 };
  Object.entries(ING).forEach(([id, g]) => {
    g.sy = SY[id] || 1;
    g.V = Math.round(g.V * g.sy);
    g.step = Math.round(g.step * g.sy);
  });
  const artOf = (id) => `<g transform="scale(1 ${ING[id].sy})">${ART[id]()}</g>`;
  // ordem no anel: do mais pedido para os especiais
  const ORDEM = ["angus", "american", "bacon", "cheddar", "crispy", "rings", "tomate", "alface", "maionese", "barbecue", "pulled", "frango", "abacaxi", "mel", "picles"];

  // ---------- cardápio oficial ----------
  // camadas de baixo para cima, como a casa monta (base: descrição do cardápio + reels de montagem)
  const BURGERS = [
    { id: "brasa-burguer", nome: "Brasa Burguer", preco: 32.5, pao: "brioche", camadas: ["maionese", "angus", "american"], desc: "Angus 180 g grelhado na parrilla, american cheese, maionese da casa e brioche selado na manteiga." },
    { id: "metadinha", nome: "Brasa Metadinha", preco: 37.5, pao: "brioche", camadas: ["maionese", "angus", "american"], desc: "O Brasa Burguer partido ao meio e grelhado na parrilla de novo, de ladinho.", variante: "brasa-burguer" },
    { id: "salad", nome: "Brasa Salad", preco: 38.5, pao: "brioche", camadas: ["maionese", "angus", "american", "tomate", "alface"], desc: "Angus 180 g, american cheese, tomate e alface ou rúcula no brioche com maionese da casa." },
    { id: "chicken-bbq", nome: "Brasa Chicken BBQ", preco: 38.5, pao: "tradicional", camadas: ["maionese", "alface", "frango", "bacon", "picles", "barbecue"], desc: "Frango empanado e frito, maionese da casa, sweet picles, bacon, alface americana e barbecue especial." },
    { id: "bacon", nome: "Brasa Bacon", preco: 39, pao: "brioche", camadas: ["maionese", "angus", "american", "bacon"], desc: "Angus 180 g na parrilla, american cheese, duas fatias de bacon e brioche tostado com maionese da casa." },
    { id: "salad-bacon", nome: "Brasa Salad Bacon", preco: 39, pao: "brioche", camadas: ["maionese", "angus", "american", "bacon", "tomate", "alface"], desc: "Angus 180 g, american cheese, bacon, tomate e alface ou rúcula no brioche com maionese da casa." },
    { id: "melt", nome: "Brasa Melt", preco: 44, pao: "brioche", camadas: ["maionese", "angus", "cheddar", "bacon", "crispy"], desc: "Angus 180 g na parrilla, cheddar cremoso, bacon e cebola crispy no brioche com maionese da casa." },
    { id: "tropical", nome: "Brasa Tropical Burger", preco: 50, pao: "brioche", camadas: ["maionese", "angus", "american", "bacon", "abacaxi", "mel"], desc: "Angus 180 g, american cheese derretido, bacon crocante e abacaxi grelhado no fogo com um toque de mel." },
    { id: "onion", nome: "Brasa Onion", preco: 52.5, pao: "tradicional", camadas: ["maionese", "angus", "cheddar", "american", "bacon", "crispy", "tomate", "rings", "barbecue"], desc: "Angus 180 g, cheddar cremoso, cebola crispy, american cheese, 2 fatias de bacon, anéis de cebola, tomate tostado na brasa e barbecue.", foto: "onion" },
    { id: "pulled-pork", nome: "Brasa Pulled Pork Burguer", preco: 55, pao: "gergelim", camadas: ["maionese", "angus", "american", "bacon", "pulled", "barbecue"], desc: "Angus 180 g na brasa, american cheese, bacon e pulled pork defumado em lenha frutífera, com bastante barbecue.", foto: "hero" },
  ];
  const OUTROS = [
    { cat: "porcoes", itens: [
      { nome: "Batata com Pulled Pork", det: "Batata com molho da casa e pulled pork defumado em lenha frutífera", preco: 37 },
      { nome: "Batata Cheddar e Bacon", det: "Batata envolvida em cheddar com bacon crispy", preco: 32 },
      { nome: "Brasa Nuggets com 8", det: "Com molho barbecue especial", preco: 27.5 },
      { nome: "Goudinha", det: "6 queijos Gouda empanados com geleia de pimenta", preco: 25 },
      { nome: "Onion Rings", det: "7 anéis de cebola empanados", preco: 19 },
      { nome: "Batata Pequena", det: "Batata frita", preco: 15 },
      { nome: "Cheddar Cremoso", det: "Servido à parte", preco: 5 },
      { nome: "Molho da Casa", det: "Extra de maionese da casa", preco: 4 },
    ] },
    { cat: "combos", itens: [
      { nome: "Batata Pequena + refri lata 350 ml", det: "Coca-Cola, Coca Zero, Fanta Laranja, Guaraná (normal ou zero) ou Sprite", preco: 19 },
      { nome: "Batata Pequena + suco Del Valle 290 ml", det: "Uva, goiaba, manga ou pêssego", preco: 19 },
      { nome: "Batata Pequena + Sprite Lemon Fresh 510 ml", det: "", preco: 21 },
    ] },
    { cat: "bebidas", itens: [
      { nome: "Refrigerantes lata 350 ml", det: "Coca-Cola, Coca Zero, Fanta, Guaraná, Sprite Zero, Schweppes", preco: 8 },
      { nome: "Suco Del Valle 290 ml", det: "Uva, goiaba, pêssego", preco: 8 },
      { nome: "Sprite Lemon Fresh 510 ml", det: "", preco: 9 },
      { nome: "Água sem gás 500 ml", det: "", preco: 5 },
      { nome: "Monster Energy 473 ml", det: "", preco: 15 },
      { nome: "Original 269 ml", det: "Ou 3 por R$ 15,00", preco: 6, mais18: true },
      { nome: "Amstel 269 ml", det: "", preco: 7, mais18: true },
      { nome: "Spaten long neck", det: "", preco: 12, mais18: true },
      { nome: "Heineken long neck", det: "", preco: 13, mais18: true },
      { nome: "Absolut Sprite 269 ml", det: "", preco: 13, mais18: true },
      { nome: "Corona long neck", det: "", preco: 14, mais18: true },
    ] },
    { cat: "sobremesa", itens: [
      { nome: "Pudim", det: "Lisinho e cremoso, de leite condensado", preco: 15 },
    ] },
  ];

  // ---------- montagem do SVG ----------
  // uma camada solta (anel, voo, pilha)
  function layerSVG(id, extra = "") {
    const g = ING[id];
    return `<svg viewBox="0 0 300 ${g.V}" style="aspect-ratio:300/${g.V}" overflow="visible" aria-hidden="true" ${extra}>${artOf(id)}</svg>`;
  }
  function bunTopSVG(pao) { return `<svg viewBox="0 0 300 ${TOP_V}" style="aspect-ratio:300/${TOP_V}" overflow="visible" aria-hidden="true">${bunTop(pao)}</svg>`; }
  function bunBottomSVG(pao) { return `<svg viewBox="0 0 300 ${BOT_V}" style="aspect-ratio:300/${BOT_V}" overflow="visible" aria-hidden="true">${bunBottom(pao)}</svg>`; }
  // arte do anel: a camada centralizada numa "bandeja" quadrada
  function cardSVG(id) {
    const g = ING[id];
    const pad = (110 - g.V) / 2;
    return `<svg viewBox="0 ${-pad - 6} 300 120" aria-hidden="true" overflow="visible">${artOf(id)}</svg>`;
  }
  // burger inteiro num SVG só (cardápio, comanda)
  function burgerSVG(pao, camadas) {
    let h = BOT_STEP + TOP_V;
    camadas.forEach((id) => (h += ING[id].step));
    const H = h + 14;
    let y = H - 4;
    const parts = [`<g transform="translate(0 ${y - BOT_V})">${bunBottom(pao)}</g>`];
    y -= BOT_STEP;
    camadas.forEach((id) => {
      parts.push(`<g transform="translate(0 ${y - ING[id].V})">${artOf(id)}</g>`);
      y -= ING[id].step;
    });
    // a tampa vai por último: fica por cima dos escorridos
    parts.push(`<g transform="translate(0 ${y - TOP_V + 4})">${bunTop(pao)}</g>`);
    return `<svg viewBox="0 0 300 ${H}" aria-hidden="true" overflow="visible"><ellipse cx="150" cy="${H - 2}" rx="132" ry="6" fill="#000" opacity=".35"/>${parts.join("")}</svg>`;
  }

  window.BRASA = { DEFS, PAES, ING, ORDEM, BURGERS, OUTROS, BOT_V, BOT_STEP, TOP_V, layerSVG, bunTopSVG, bunBottomSVG, cardSVG, burgerSVG, art: ART, rng };
})();
