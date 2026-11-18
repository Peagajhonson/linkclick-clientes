/* Company Congelado — três universos, uma página.
   Navegação primeiro (funciona sem GSAP/vidro/som); o resto é enfeite que pode falhar. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const G = () => window.gsap;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const sfx = (n, o) => { try { window.SFX && SFX.play(n, o); } catch (e) { /* som nunca quebra */ } };
  // número que o link público da bio (wa.me/message/UQN74IVY6IM6A1) resolve — conferido em 02/11/2026
  const WA = "https://wa.me/5511951143850";

  // ---------------- catálogo (só o que as fotos e legendas sustentam) ----------------
  const TECH = [
    { id: "t-iphone", name: "iPhone", det: "Na foto: azul e azul-claro. Outras cores sob consulta.", img: "iphone-duo.webp" },
    { id: "t-iphone-pro", name: "iPhone linha Pro", det: "Na caixa. Versão e armazenamento sob consulta.", img: "iphone-caixa.webp" },
    { id: "t-iphone-cores", name: "iPhone linha Pro · quatro cores", det: "Na foto: vinho, preto, azul e prata, lacrados. Modelo e armazenamento sob consulta.", img: "n-1104-iphone-pro-cores.webp", alt: "Quatro caixas lacradas de iPhone linha Pro em leque: vinho, preto, azul e prata" },
    { id: "t-dobravel", name: "iPhone Duo", det: "Na foto: duas cores, lacrados. Armazenamento sob consulta.", img: "n-1104-dobravel.webp", alt: "Duas caixas lacradas de iPhone Duo, uma clara e uma roxa, na mão" },
    { id: "t-fones", name: "AirPods e Apple Watch", det: "Na caixa. Modelos e versões sob consulta.", img: "airpods-watch.webp" },
    { id: "t-oculos", name: "Óculos inteligentes Meta", det: "Na foto: Ray-Ban Meta e Oakley Meta HSTN.", img: "oculos-meta.webp" },
    { id: "t-airtag", name: "AirTag", det: "Na foto: caixa com quatro.", img: "airtag.webp" },
    { id: "t-outros", name: "Outros eletrônicos", det: "Diga o que você procura.", icon: "chip" },
  ];
  const MODA = {
    polo: { cat: "Polo", name: "Polo piquet", desc: "Gola listrada e jacaré bordado. A peça da foto, em quatro cores.", vars: [
      { id: "m-polo-vermelha", label: "Vermelha", sw: "#c8102e", img: "cut-polo-vermelha.webp", alt: "Polo vermelha com gola listrada, com a dobrada ao lado", w: 620, h: 665 },
      { id: "m-polo-preta", label: "Preta", sw: "#1d1d1f", img: "cut-polo-preta.webp", alt: "Polo preta com frisos na gola e na manga", w: 620, h: 674 },
      { id: "m-polo-cinza", label: "Cinza", sw: "#a3a8ab", img: "cut-polo-cinza.webp", alt: "Polo cinza com frisos claros", w: 620, h: 694 },
      { id: "m-polo-branca", label: "Branca", sw: "#f4f4f1", img: "cut-polo-branca.webp", alt: "Polo branca com frisos vermelho e azul", w: 620, h: 662 },
    ] },
    sport: { cat: "Polo Sport", name: "Polo Sport", desc: "Malha texturizada, friso na gola e nas mangas. Sete cores na foto.", vars: [
      { id: "m-sport-bege", label: "Bege", sw: "#e4d9c3", img: "cut-sport-bege.webp", alt: "Polo bege com friso vermelho e marinho na gola, com a dobrada ao lado", w: 680, h: 732 },
      { id: "m-sport-branca", label: "Branca", sw: "#f4f4f1", img: "cut-sport-branca.webp", alt: "Polo branca com friso vermelho e marinho na gola", w: 680, h: 726 },
      { id: "m-sport-telha", label: "Telha", sw: "#b3462a", img: "cut-sport-telha.webp", alt: "Polo cor telha com friso claro na gola", w: 673, h: 760 },
      { id: "m-sport-preta", label: "Preta", sw: "#262626", img: "cut-sport-preta.webp", alt: "Polo preta com friso vermelho e branco", w: 680, h: 740 },
      { id: "m-sport-cinza", label: "Cinza", sw: "#b5bdbd", img: "cut-sport-cinza.webp", alt: "Polo cinza com friso claro", w: 679, h: 760 },
      { id: "m-sport-marinho", label: "Marinho", sw: "#2b3440", img: "cut-sport-marinho.webp", alt: "Polo marinho com friso vermelho e branco", w: 680, h: 757 },
      { id: "m-sport-verde", label: "Verde", sw: "#3f6e3a", img: "cut-sport-verde.webp", alt: "Polo verde com friso claro", w: 643, h: 760 },
    ] },
    camiseta: { cat: "Camiseta", name: "Camiseta estampada", desc: "Algodão e jacaré em todas as versões. Escolha a estampa.", vars: [
      { id: "m-tee-27", label: "Estampa 27 · marinho e off-white", sw: "linear-gradient(135deg,#1f2a44 50%,#f1ede4 50%)", img: "cut-tee-27.webp", alt: "Duas camisetas com estampa 27 e jacaré, marinho e off-white", w: 587, h: 760 },
      { id: "m-tee-paris", label: "Paris · preta, off-white e marinho", sw: "conic-gradient(#111 0 120deg,#f1ede4 0 240deg,#1f2a44 0)", img: "cut-tee-paris.webp", alt: "Três camisetas com estampa Paris: preta, off-white e marinho", w: 599, h: 760 },
      { id: "m-tee-trio", label: "Jacaré traçado · azul, preta e off-white", sw: "conic-gradient(#1f5fe0 0 120deg,#111 0 240deg,#f1ede4 0)", img: "cut-tee-trio.webp", alt: "Três camisetas com jacaré traçado grande: azul, preta e off-white", w: 615, h: 760 },
      { id: "m-tee-letras", label: "Letreiro · off-white e marinho", sw: "linear-gradient(135deg,#f1ede4 50%,#1f2a44 50%)", img: "cut-tee-letras.webp", alt: "Duas camisetas com letreiro e jacaré grandes, off-white e marinho", w: 553, h: 700 },
      { id: "m-tee-blocos", label: "Blocos de cor · preta, verde e marinho", sw: "conic-gradient(#111 0 120deg,#4c7a3a 0 240deg,#1f2a44 0)", img: "cut-tee-blocos.webp", alt: "Três camisetas com jacaré em blocos de cor: preta, verde e marinho", w: 639, h: 760 },
      { id: "m-tee-preta", label: "Jacaré contorno · preta", sw: "#111", img: "cut-tee-preta.webp", alt: "Camiseta preta com jacaré grande em contorno branco", w: 680, h: 598 },
      { id: "m-tee-salmao", label: "Jacaré salmão · off-white", sw: "linear-gradient(135deg,#f1ede4 55%,#f0a58a 55%)", img: "cut-tee-salmao.webp", alt: "Camiseta off-white com jacaré grande salmão nas costas", w: 680, h: 664 },
    ] },
    bermuda: { cat: "Bermuda", name: "Bermuda com cordão", desc: "Cós com elástico, cordão branco e jacaré bordado.", vars: [
      { id: "m-berm-trio", label: "Preta, branca e marinho", sw: "conic-gradient(#111 0 120deg,#fff 0 240deg,#1f2a44 0)", img: "cut-bermuda-trio.webp", alt: "Três bermudas com letreiro lateral: preta, branca e marinho", w: 538, h: 760 },
      { id: "m-berm-vermelha", label: "Vermelha", sw: "#d9123f", img: "cut-bermuda-vermelha.webp", alt: "Bermuda vermelha com cordão branco", w: 672, h: 617 },
      { id: "m-berm-preta", label: "Preta", sw: "#111", img: "cut-bermuda-preta.webp", alt: "Bermuda preta com cordão branco", w: 680, h: 544 },
    ] },
    conjunto: { cat: "Conjunto", name: "Conjunto", desc: "Peças que andam juntas: jaqueta e calça, camisa e bermuda.", vars: [
      { id: "m-conj-marinho", label: "Marinho e branco", sw: "linear-gradient(135deg,#1f2a44 50%,#f4f4f1 50%)", img: "cut-conjunto-marinho.webp", alt: "Conjunto de jaqueta e calça marinho e branco com faixa dourada", w: 680, h: 656 },
      { id: "m-conj-preto", label: "Preto e branco", sw: "linear-gradient(135deg,#111 50%,#f4f4f1 50%)", img: "cut-conjunto-preto.webp", alt: "Conjunto de jaqueta branca com recortes pretos e calça preta", w: 680, h: 668 },
      { id: "m-conj-camisa", label: "Camisa e bermuda off-white", sw: "linear-gradient(135deg,#ecebe6 60%,#b98a5c 60%)", img: "cut-camisa-offwhite.webp", alt: "Camisa off-white de botão com logo caramelo, no cabide", w: 443, h: 760 },
    ] },
    bone: { cat: "Boné", name: "Boné aba curva", desc: "Jacaré bordado na lateral. Seis cores na foto.", vars: [
      { id: "m-bone", label: "Seis cores na foto", sw: "conic-gradient(#3fbf4a 0 60deg,#8a9a6a 0 120deg,#efeee6 0 180deg,#111 0 240deg,#fff 0 300deg,#1f2a44 0)", img: "cut-bones.webp", alt: "Seis bonés enfileirados: verde, oliva, off-white, preto, branco e marinho", w: 680, h: 401 },
    ] },
    chinelo: { cat: "Chinelo", name: "Chinelo slide", desc: "Slide com o jacaré grande na tira.", vars: [
      { id: "m-slide-trio", label: "Preto, branco e marinho", sw: "conic-gradient(#111 0 120deg,#fff 0 240deg,#1f2a44 0)", img: "cut-slides-trio.webp", alt: "Chinelos slide preto, branco e marinho", w: 640, h: 589 },
      { id: "m-slide-duo", label: "Off-white e preto", sw: "linear-gradient(135deg,#efe9dc 50%,#111 50%)", img: "cut-slides.webp", alt: "Chinelos slide off-white e preto", w: 560, h: 848 },
    ] },
  };
  const VT = "Versão e tamanho sob consulta.";
  const SCENT = [
    { id: "s-goodgirl", brand: "Carolina Herrera", name: "Good Girl", det: VT, img: "good-girl.webp", alt: "Frasco Good Girl em forma de salto, na vitrine Carolina Herrera" },
    { id: "s-verygoodgirl", brand: "Carolina Herrera", name: "Very Good Girl", det: VT, img: "good-girl-very.webp", alt: "Frasco Very Good Girl vermelho em forma de salto, na vitrine" },
    { id: "s-1million", brand: "Rabanne", name: "1 Million", det: VT, img: "1million.webp", alt: "Frasco dourado 1 Million na mão, diante da vitrine" },
    { id: "s-1million-royal", brand: "Rabanne", name: "1 Million Royal", det: VT, img: "1million-royal.webp", alt: "Frasco 1 Million Royal na mão, diante da vitrine Paco Rabanne" },
    { id: "s-phantom", brand: "Rabanne", name: "Phantom", det: VT, img: "phantom-cromo.webp", alt: "Frasco Phantom na mão, diante da vitrine Rabanne" },
    { id: "s-invictus", brand: "Rabanne", name: "Invictus", det: VT, img: "invictus-ouro.webp", alt: "Frasco Invictus dourado em forma de troféu, ao lado da caixa" },
    { id: "s-212vip", brand: "Carolina Herrera", name: "212 VIP Black", det: VT, img: "212-vip-black.webp", alt: "Frasco 212 VIP Black na mão, diante da vitrine" },
    { id: "s-212heroes", brand: "Carolina Herrera", name: "212 Heroes", det: VT, img: "212-heroes.webp", alt: "Frasco prateado 212 Heroes na mão" },
    { id: "s-scandal", brand: "Jean Paul Gaultier", name: "Scandal", det: VT, img: "scandal.webp", alt: "Frasco Scandal de Jean Paul Gaultier na mão" },
    { id: "s-bleu", brand: "Chanel", name: "Bleu de Chanel", det: VT, img: "bleu.webp", alt: "Frasco Bleu de Chanel na mão, diante da prateleira Chanel" },
    { id: "s-animale", brand: "Animale", name: "Animale For Men", det: VT, img: "animale.webp", alt: "Caixa do Animale For Men na mão, diante da prateleira" },
    { id: "s-lacoste", brand: "Lacoste", name: "Perfume Lacoste", det: "Linha e versão sob consulta.", img: "lacoste-perfume.webp", alt: "Frasco Lacoste transparente com tampa verde na mão" },
    { id: "s-silver", brand: "Jacques Bogart", name: "Silver Scent", det: VT, img: "silver-scent.webp", alt: "Frasco e caixa do Silver Scent sobre fundo cinza" },
    { id: "s-angel", brand: "Mugler", name: "Angel · creme corporal", det: "“Pele macia, hidratada e perfumada.” Do nosso perfil.", img: "angel-locao.webp", alt: "Frasco e caixa do creme corporal Angel, de Mugler" },
    { id: "s-vs-aqua", brand: "Victoria’s Secret", name: "Aqua Kiss", det: "Body splash e loção. Tamanhos sob consulta.", img: "vs-aqua-kiss.webp", alt: "Body splash e loção Aqua Kiss na mão, diante da prateleira" },
    { id: "s-vs-splash", brand: "Victoria’s Secret", name: "Body splash e loções", det: "Várias fragrâncias. Pergunte pela sua.", img: "vs-body-splash.webp", alt: "Prateleira com body splash e loções em tons de rosa" },
    { id: "s-minis", brand: "Brand Collection", name: "Miniaturas", det: "“Perfeitas pra quem ama estar sempre cheiroso.” Do nosso perfil.", type: "Miniaturas<br>Brand" },
  ];
  // Complemento das fotos de novembro; preserva IDs e recortes do catálogo.
  const novos = window.CC_NOVOS || {};
  (novos.techPatches || []).forEach((p) => Object.assign(TECH.find((x) => x.id === p.id) || {}, p));
  TECH.splice(TECH.length - 1, 0, ...(novos.tech || []));
  Object.entries(novos.modaAdds || {}).forEach(([key, vars]) => MODA[key].vars.push(...vars));
  Object.assign(MODA, novos.moda || {});
  (novos.modaPatches || []).forEach((p) => {
    const v = Object.values(MODA).flatMap((g) => g.vars).find((x) => x.id === p.id);
    if (v) Object.assign(v, p);
  });
  (novos.scentPatches || []).forEach((p) => Object.assign(SCENT.find((x) => x.id === p.id) || {}, p));
  SCENT.splice(SCENT.length - 1, 0, ...(novos.scent || []));
  // Fotos de 09/11: troca a foto principal pela mais limpa, novos itens e a prateleira Brand Collection.
  const n2 = window.CC_NOVOS_1109 || {};
  (n2.techPatches || []).forEach((p) => Object.assign(TECH.find((x) => x.id === p.id) || {}, p));
  TECH.splice(TECH.length - 1, 0, ...(n2.tech || []));
  (n2.scentPhotosAdd || []).forEach((p) => { const s = SCENT.find((x) => x.id === p.id); if (s) s.photos = [...(s.photos || []), ...p.photos]; });
  const BRAND = [...(n2.brand || [])];
  if (n2.brandConsulta) {
    const i = SCENT.findIndex((x) => x.id === n2.brandConsulta.id);
    if (i > -1) BRAND.push(Object.assign(SCENT.splice(i, 1)[0], n2.brandConsulta));
  }
  SCENT.push(...(n2.scent || []));
  const EXTRA = {
    "tech-consulta": { name: "Quero consultar um modelo de iPhone", world: "tech" },
    "scent-consulta": { name: "Outro perfume (digo qual na conversa)", world: "scent" },
  };
  const WORLD_LABEL = { tech: "Eletrônicos", moda: "Roupas", scent: "Perfumes" };
  // textos da ficha (vindos da v1): falam da peça da foto, sem preço, nota ou estoque
  const DESC = {
    "t-iphone": "Do azul intenso ao tom mais suave. Descubra as opções de iPhone com a Company.",
    "t-iphone-pro": "Um novo olhar para a sua rotina. Converse com a Company e encontre o iPhone que faz sentido para você.",
    "m-polo-vermelha": "Uma cor que traz presença para o dia. Polo vermelha com detalhe contrastante na gola.",
    "m-polo-preta": "O essencial em preto. Uma peça para compor com os seus favoritos.",
    "m-polo-cinza": "Um tom discreto, muitas combinações. Escolha como vestir a sua.",
    "m-polo-branca": "Uma base clara para vestir do seu jeito. Polo branca com detalhe de cor na gola e nas mangas.",
    "m-conj-marinho": "Blocos de cor, uma composição. Conheça o conjunto marinho com detalhes em branco.",
    "m-conj-preto": "Contrastes que funcionam juntos. Um conjunto para acompanhar seu ritmo.",
    "m-bone": "O detalhe que muda a composição. Encontre sua cor entre as opções da Company.",
    "m-slide-trio": "O toque descontraído da sua combinação. Consulte cores e numerações com a Company.",
    "m-slide-duo": "O toque descontraído da sua combinação. Consulte cores e numerações com a Company.",
    "s-phantom": "A forma inconfundível de uma escolha cheia de personalidade. Conheça as opções da linha Phantom.",
    "s-invictus": "Um frasco em forma de conquista. Descubra as opções da linha Invictus na seleção Company.",
    "s-bleu": "O azul profundo de um frasco que dispensa excessos. Converse com a Company sobre a linha Bleu de Chanel.",
    "s-scandal": "Um frasco que chama o olhar. Explore a linha Scandal com a Company e encontre sua próxima escolha.",
    "s-angel": "O creme corporal Angel é perfeito para quem ama uma pele macia, hidratada e perfumada.",
    "t-fones": "Encaixou. Conectou. Consulte os modelos de AirPods e Apple Watch com a Company.",
    "t-iphone-cores": "Quatro cores, uma escolha. Consulte modelo, armazenamento e disponibilidade de cada uma.",
    "t-dobravel": "Abre. Fecha. Cabe no bolso. Consulte cores e armazenamento do iPhone Duo com a Company.",
    "t-oculos": "Óculos que fotografam, tocam música e atendem chamadas. Ray-Ban Meta e Oakley Meta na foto.",
    "t-airtag": "Encontre o que importa. AirTag na caixa com quatro.",
    "m-sport-bege": "Tom claro, friso marcante. A polo que vai do trabalho ao fim de semana.",
    "m-sport-branca": "Branca com friso de cor na gola e nas mangas. Clássica, sem esforço.",
    "m-sport-telha": "Uma cor quente que aparece. Polo Sport telha com friso claro.",
    "m-sport-preta": "Preta com friso vermelho e branco. O básico que não passa batido.",
    "m-sport-cinza": "Cinza suave, malha texturizada. Combina com tudo.",
    "m-sport-marinho": "Marinho com friso vermelho e branco. Sóbria e com detalhe.",
    "m-sport-verde": "O verde da marca, na malha esportiva. Friso claro na gola e nas mangas.",
    "m-tee-27": "A estampa 27 com o jacaré, em marinho ou off-white.",
    "m-tee-paris": "Letreiro e jacaré no peito. Três cores na foto.",
    "m-tee-trio": "O jacaré grande em traço fino. Azul, preta ou off-white.",
    "m-tee-letras": "Letreiro grande atravessando a peça. Off-white ou marinho.",
    "m-tee-blocos": "O jacaré montado em blocos de cor. Preta, verde ou marinho.",
    "m-tee-preta": "Preta com o jacaré grande em contorno. Direta ao ponto.",
    "m-tee-salmao": "Off-white com o jacaré salmão nas costas. Leve e diferente.",
    "m-berm-trio": "Letreiro na lateral e cordão branco. Preta, branca ou marinho.",
    "m-berm-vermelha": "Vermelha com cordão branco. Pra não passar despercebido.",
    "m-berm-preta": "Preta, cordão branco e jacaré bordado. Vai com tudo.",
    "m-conj-camisa": "Camisa de botão e bermuda off-white, logo caramelo. Conjunto pronto.",
    "s-goodgirl": "O salto que virou ícone. Conheça a linha Good Girl com a Company.",
    "s-verygoodgirl": "O salto em vermelho. Consulte as versões da Very Good Girl.",
    "s-1million": "O lingote dourado. Consulte as versões da linha 1 Million.",
    "s-1million-royal": "O lingote com o selo vermelho. Pergunte pelo 1 Million Royal.",
    "s-212vip": "Preto, liso, direto. Consulte o 212 VIP Black com a Company.",
    "s-212heroes": "O frasco em forma de skate. Pergunte pelo 212 Heroes.",
    "s-animale": "O raio no frasco. Consulte o Animale For Men.",
    "s-lacoste": "Frasco limpo, tampa verde. Pergunte qual linha Lacoste está disponível.",
    "s-silver": "Preto e prata, sem exagero. Consulte o Silver Scent.",
    "s-vs-aqua": "Body splash e loção da mesma fragrância. Consulte a Aqua Kiss.",
    "s-vs-splash": "Body splash e loções Victoria’s Secret. Diga qual fragrância você procura.",
  };
  const NOTA = {
    tech: "Consulte modelo, capacidade, condição do aparelho, cores e disponibilidade.",
    moda: "Consulte medidas, tamanhos, cores, composição e disponibilidade.",
    scent: "Consulte versão, concentração, volume e disponibilidade.",
  };
  const MODA_GRUPO = { polo: "polo", sport: "polo", camiseta: "camiseta", bermuda: "bermuda", conjunto: "conjunto", bone: "acessorio", chinelo: "acessorio" };
  const ITEMS = {};
  TECH.forEach((p) => (ITEMS[p.id] = { ...p, world: "tech", alt: p.alt || p.photos?.[0]?.alt || p.name }));
  Object.values(MODA).forEach((g) => g.vars.forEach((v) => (ITEMS[v.id] = { ...v, name: `${g.name} — ${v.label}`, world: "moda" })));
  [...SCENT, ...BRAND].forEach((p) => (ITEMS[p.id] = { ...p, name: `${p.name} · ${p.brand}`, world: "scent" }));
  Object.entries(EXTRA).forEach(([k, v]) => (ITEMS[k] = v));

  const ICONS = {
    fones: '<svg viewBox="0 0 64 64"><path d="M20 14c-5 0-8 4-8 9 0 6 3 10 7 10h2V14z"/><path d="M21 33v15a4 4 0 0 0 8 0V30"/><path d="M44 14c5 0 8 4 8 9 0 6-3 10-7 10h-2V14z"/><path d="M43 33v15a4 4 0 0 1-8 0V30"/></svg>',
    chip: '<svg viewBox="0 0 64 64"><rect x="16" y="16" width="32" height="32" rx="6"/><rect x="25" y="25" width="14" height="14" rx="2"/><path d="M24 10v6M32 10v6M40 10v6M24 48v6M32 48v6M40 48v6M10 24h6M10 32h6M10 40h6M48 24h6M48 32h6M48 40h6"/></svg>',
  };
  const PLUS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';

  // ---------------- lista de consulta (global, por ID) ----------------
  const KEY = "cc-lista";
  let bag = [];
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (Array.isArray(raw)) bag = [...new Set(raw.filter((id) => typeof id === "string" && ITEMS[id]))];
  } catch (e) { bag = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch (e) { /* ok */ } };
  const has = (id) => bag.includes(id);

  function toggle(id, el) {
    if (!ITEMS[id]) return;
    const on = !has(id);
    bag = on ? [...bag, id] : bag.filter((x) => x !== id);
    save(); paintBag();
    sfx(on ? "select" : "close", { pan: window.SFX && el ? SFX.panOf(el) : 0 });
    toast(on ? `Na lista: ${ITEMS[id].name}` : "Saiu da lista");
    if (on && G()) G().fromTo(".bag-btn", { scale: 1 }, { scale: 1.18, duration: .16, yoyo: true, repeat: 1, ease: "power2.out" });
  }

  function paintBag() {
    const n = bag.length, c = $(".bag-count");
    c.hidden = !n; c.textContent = n;
    $$("[data-add]").forEach((b) => {
      const on = has(b.dataset.add);
      b.setAttribute("aria-pressed", on);
      const lab = b.querySelector(".lab");
      if (lab) lab.textContent = on ? b.dataset.on : b.dataset.off;
    });
    const fa = $(".ficha-add");
    if (fa && fa.dataset.add) fa.textContent = has(fa.dataset.add) ? "Na lista ✓" : "Adicionar à lista";
    $("[data-clear]").hidden = !n;
    const sid = stageVar() && stageVar().id, sb = $("[data-add-stage]");
    if (sb && sid) { sb.textContent = has(sid) ? "Na lista ✓" : "Quero essa"; sb.classList.toggle("added", has(sid)); }
    const list = $(".bag-list");
    list.innerHTML = bag.map((id) => {
      const it = ITEMS[id];
      const pic = it.img ? `<img src="img/${it.img}" alt="" width="52" height="52" loading="lazy">` : '<span class="ph"></span>';
      return `<li>${pic}<span><span class="bi-name">${it.name}</span><span class="bi-world">${WORLD_LABEL[it.world]}</span></span><button class="rm" type="button" data-rm="${id}" aria-label="Tirar ${it.name} da lista"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></li>`;
    }).join("");
    $(".bag-empty").hidden = !!n;
    $("[data-send]").disabled = !n;
  }

  let toastT;
  function toast(msg) {
    if ($(".bag").open) { $(".bag-status").textContent = msg; return; }
    // diálogo fica na camada do topo: o aviso precisa morar dentro dele
    const t = $(".toast"), host = $(".ficha").open ? $(".ficha") : document.body;
    if (t.parentElement !== host) host.append(t);
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 1900);
  }

  // Endereço da página: segue onde ela estiver hospedada (phlinkclick, site do Cris, domínio do cliente).
  // Para fixar um endereço, preencha <meta name="cc-site"> no index.html.
  const SITE = (() => {
    const m = document.querySelector('meta[name="cc-site"]'), fixed = m && m.content.trim();
    if (fixed) return fixed.replace(/[?#].*$/, "");
    return /^https?:$/.test(location.protocol) ? location.origin + location.pathname : "";
  })();
  // link direto da ficha: abre a página já no produto (#roupas/produto/<id>)
  const itemLink = (id) => (SITE && ITEMS[id] && ITEMS[id].img ? `${SITE}#${SLUG[ITEMS[id].world]}/produto/${id}` : "");

  function message() {
    // separado por vitrine, cada item com o link da ficha para o dono achar a peça na hora
    const blocks = ["moda", "scent", "tech"].map((w) => {
      const ids = bag.filter((id) => ITEMS[id].world === w);
      if (!ids.length) return "";
      const lines = ids.map((id) => { const l = itemLink(id); return `• ${ITEMS[id].name}${l ? `\n  ${l}` : ""}`; });
      return `*${WORLD_LABEL[w]}*\n${lines.join("\n")}`;
    }).filter(Boolean);
    return `Olá, Company Congelado! Vim pela página e quero consultar:\n\n${blocks.join("\n\n")}\n\nPode me passar valores e disponibilidade?`;
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise((ok, no) => {
      const ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;opacity:0";
      document.body.append(ta); ta.select();
      try { document.execCommand("copy") ? ok() : no(); } catch (e) { no(e); } finally { ta.remove(); }
    });
  }

  function initBag() {
    const dlg = $(".bag");
    $$("[data-open-bag]").forEach((b) => b.addEventListener("click", () => {
      $(".bag-status").textContent = "";
      dlg.showModal(); sfx("sheet");
      if (location.hash !== "#lista") history.pushState({ lista: 1 }, "", "#lista");
    }));
    const close = () => { if (dlg.open) { dlg.close(); sfx("close"); } };
    $("[data-close-bag]").addEventListener("click", () => (location.hash === "#lista" ? history.back() : close()));
    dlg.addEventListener("click", (e) => { if (e.target === dlg) location.hash === "#lista" ? history.back() : close(); });
    dlg.addEventListener("close", () => { if (location.hash === "#lista") history.replaceState(null, "", "#" + SLUG[world]); });
    $(".bag-list").addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (b) toggle(b.dataset.rm, b); });
    $("[data-send]").addEventListener("click", () => {
      const msg = message();
      window.open(`${WA}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      sfx("success");
      // reserva: se o app abrir sem o texto, a lista já está na área de transferência
      copy(msg).then(() => ($(".bag-status").textContent = "Lista enviada pro WhatsApp (e copiada, por garantia)."))
        .catch(() => ($(".bag-status").textContent = "Abrimos o WhatsApp com a sua lista."));
    });
    addEventListener("popstate", () => { if (location.hash !== "#lista") close(); route(); });
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-add]"); if (b && b.dataset.add) { toggle(b.dataset.add, b); return; }
      const f = e.target.closest("[data-ficha]"); if (f) { openFicha(f.dataset.ficha); return; }
      if (e.target.closest("[data-ficha-stage]")) openFicha(stageVar().id);
    });
    $("[data-clear]").addEventListener("click", () => { bag = []; save(); paintBag(); sfx("delete"); toast("Lista limpa"); });
    // links com mensagem pronta
    $$("[data-wa]").forEach((a) => (a.href = `${WA}?text=${encodeURIComponent("Olá, Company! " + a.dataset.wa)}`));
  }

  // ---------------- ficha do produto (com link próprio: #roupas/produto/<id>) ----------------
  let fichaPushed = false;
  let fichaPhotos = [], fichaPhotoIndex = 0;
  function showFichaPhoto(index) {
    if (!fichaPhotos.length) return;
    fichaPhotoIndex = (index + fichaPhotos.length) % fichaPhotos.length;
    const p = fichaPhotos[fichaPhotoIndex], pic = $(".ficha-foto img");
    pic.src = "img/" + p.img; pic.alt = p.alt;
    $(".ficha-photo-count").textContent = `${fichaPhotoIndex + 1} / ${fichaPhotos.length}`;
    $$("[data-photo-index]").forEach((b, i) => b.setAttribute("aria-pressed", i === fichaPhotoIndex));
    const thumb = $(`[data-photo-index="${fichaPhotoIndex}"]`);
    if (thumb) $(".ficha-thumbs").scrollTo({ left: Math.max(0, thumb.offsetLeft - 24), behavior: "smooth" });
  }
  function renderFichaPhotos(it) {
    const raw = [{ img: it.img, alt: it.alt || it.name }, ...(it.photos || [])];
    fichaPhotos = raw.filter((p, i) => p.img && raw.findIndex((x) => x.img === p.img) === i);
    const many = fichaPhotos.length > 1;
    $(".ficha-gallery-nav").hidden = !many;
    const thumbs = $(".ficha-thumbs"); thumbs.hidden = !many;
    thumbs.innerHTML = many ? fichaPhotos.map((p, i) => `<button type="button" data-photo-index="${i}" aria-label="Ver foto ${i + 1}: ${p.alt}" aria-pressed="${i === 0}"><img src="img/${p.img}" alt="" width="60" height="68" loading="lazy" decoding="async"></button>`).join("") : "";
    $(".ficha-fonte").textContent = it.treated ? "Foto da Company Congelado com fundo tratado. A original está na galeria." : "Fotografia da Company Congelado. Valores e condições no atendimento.";
    showFichaPhoto(0);
  }
  function openFicha(id, push = true) {
    const it = ITEMS[id]; if (!it || !it.img) return;
    if (it.world !== world) setWorld(it.world, { push: false, instant: true });
    const d = $(".ficha");
    renderFichaPhotos(it);
    $(".ficha-mundo", d).textContent = "Company · " + WORLD_LABEL[it.world];
    $("#ficha-nome").textContent = it.name;
    $(".ficha-desc", d).textContent = it.desc || DESC[id] || "Conheça a peça fotografada e consulte as opções com a Company.";
    $(".ficha-nota", d).textContent = NOTA[it.world];
    const link = itemLink(id);
    $(".ficha-wa", d).href = `${WA}?text=${encodeURIComponent(`Olá, Company! Tenho interesse em ${it.name}.${link ? `\n${link}` : ""}\n\nPode me informar os detalhes, o valor e a disponibilidade?`)}`;
    $(".ficha-add", d).dataset.add = id;
    if (push) { history.pushState({ ficha: id }, "", `#${SLUG[it.world]}/produto/${id}`); fichaPushed = true; }
    if (!d.open) d.showModal();
    d.scrollTop = 0; paintBag(); sfx("open");
  }
  function closeFicha() {
    const d = $(".ficha"); if (!d.open) return;
    if (fichaPushed && location.hash.includes("/produto/")) { fichaPushed = false; history.back(); return; }
    d.close(); sfx("close");
    if (location.hash.includes("/produto/")) history.replaceState(null, "", "#" + SLUG[world]);
  }
  function initFicha() {
    const d = $(".ficha");
    $(".ficha-thumbs").addEventListener("click", (e) => {
      const b = e.target.closest("[data-photo-index]"); if (b) showFichaPhoto(+b.dataset.photoIndex);
    });
    $$("[data-photo-step]").forEach((b) => b.addEventListener("click", () => showFichaPhoto(fichaPhotoIndex + +b.dataset.photoStep)));
    d.addEventListener("keydown", (e) => {
      if (fichaPhotos.length < 2 || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault(); showFichaPhoto(fichaPhotoIndex + (e.key === "ArrowRight" ? 1 : -1));
    });
    let photoX = null;
    $(".ficha-foto").addEventListener("pointerdown", (e) => { if (!e.target.closest("button")) photoX = e.clientX; });
    $(".ficha-foto").addEventListener("pointercancel", () => { photoX = null; });
    $(".ficha-foto").addEventListener("pointerup", (e) => {
      if (photoX !== null && Math.abs(e.clientX - photoX) > 40) showFichaPhoto(fichaPhotoIndex + (e.clientX < photoX ? 1 : -1));
      photoX = null;
    });
    $("[data-close-ficha]").addEventListener("click", closeFicha);
    d.addEventListener("cancel", (e) => { e.preventDefault(); closeFicha(); });
    d.addEventListener("click", (e) => { if (e.target === d) closeFicha(); });
    d.addEventListener("close", () => { const t = $(".toast", d); if (t) document.body.append(t); });
  }

  // ---------------- filtros da arara + intenções do perfume ----------------
  function initExtras() {
    $(".arara-filtros").addEventListener("click", (e) => {
      const b = e.target.closest("[data-filtro]"); if (!b) return;
      $$("[data-filtro]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      const f = b.dataset.filtro, cards = $$(".mcard");
      cards.forEach((c) => (c.hidden = f !== "all" && c.dataset.group !== f));
      const vis = cards.filter((c) => !c.hidden);
      if (G()) G().fromTo(vis, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: "power3.out", stagger: .04 });
      sfx("pill");
    });
    $(".moods").addEventListener("click", (e) => {
      const b = e.target.closest("[data-mood]"); if (!b) return;
      $$("[data-mood]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      const a = $(".mood-answer"); a.hidden = false;
      const href = `${WA}?text=${encodeURIComponent(`Olá, Company! Estou procurando ${b.dataset.mood}. Pode me ajudar a escolher e informar as opções e valores?`)}`;
      a.innerHTML = `Vamos encontrar ${b.dataset.mood}.<br><a href="${href}" target="_blank" rel="noopener">Encontrar com a Company ↗</a>`;
      if (G()) G().fromTo(a, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .8, ease: "power2.out" });
      sfx("ring", { f: 587.33 });
    });
  }

  // ---------------- render das vitrines ----------------
  function renderTech() {
    $('[data-grid="tech"]').innerHTML = TECH.map((p) => `
      <article class="tcard rv">
        ${p.img ? `<button class="tcard-media" type="button" data-ficha="${p.id}" aria-label="Ver detalhes de ${p.name}"><img src="img/${p.img}" alt="${p.name}" width="720" height="960" loading="lazy" decoding="async"></button>` : `<div class="tcard-media">${ICONS[p.icon]}</div>`}
        <div><h3>${p.name}</h3><p>${p.det}</p>
        <button class="add" type="button" data-add="${p.id}" data-off="Adicionar à lista" data-on="Na lista ✓"><span class="lab">Adicionar à lista</span></button></div>
      </article>`).join("");
  }
  function renderModa() {
    const cards = [];
    Object.entries(MODA).forEach(([k, g]) => g.vars.forEach((v) => cards.push(`
      <article class="mcard rv${v.photo ? " photo" : ""}" data-group="${MODA_GRUPO[k]}">
        <h3>${g.name}</h3><small>${v.label}</small>
        <button class="mcard-img" type="button" data-ficha="${v.id}" aria-label="Ver detalhes de ${g.name} ${v.label}"><img src="img/${v.img}" alt="${v.alt}" width="${v.w}" height="${v.h}" loading="lazy" decoding="async"></button>
        <button class="add" type="button" data-add="${v.id}" aria-label="Adicionar ${g.name} ${v.label} à lista">${PLUS}</button>
      </article>`)));
    $('[data-grid="moda"]').innerHTML = cards.join("");
    $(".arara-n").textContent = `${cards.length} peças · tamanhos sob consulta`;
  }
  function renderScent() {
    const arch = (p) => `
      <article class="arch rv">
        <div class="arch-frame${p.type ? " arch-type" : ""}" data-spray>${p.img ? `<img src="img/${p.img}" alt="${p.alt}" width="720" height="960" loading="lazy" decoding="async"><span class="arch-hold">Segure</span>` : p.type}</div>
        <div class="arch-info">
          <p class="arch-brand">${p.brand}</p><h3>${p.name}</h3><p>${p.det}</p>
          <button class="add" type="button" data-add="${p.id}" data-off="Quero este" data-on="Na lista ✓"><span class="lab">Quero este</span></button>${p.img ? `<button class="info-btn" type="button" data-ficha="${p.id}">Detalhes</button>` : ""}
        </div>
      </article>`;
    $('[data-grid="scent"]').innerHTML = SCENT.map(arch).join("");
    const bg = $('[data-grid="brand"]');
    if (bg) bg.innerHTML = BRAND.map(arch).join("");
  }

  // ---------------- palco das roupas ----------------
  let cat = "polo", vi = 0;
  const stageVar = () => MODA[cat] && MODA[cat].vars[vi];
  function paintStage(dir = 0) {
    const g = MODA[cat], v = g.vars[vi], img = $(".stage-img");
    $(".stage").classList.toggle("is-photo", !!v.photo);
    $(".stage-cat").textContent = g.cat;
    $(".stage-name").textContent = g.name;
    $(".stage-desc").textContent = g.desc;
    $(".stage-var").textContent = v.label;
    $(".swatches").innerHTML = g.vars.map((x, i) => `<button class="sw" type="button" role="radio" aria-checked="${i === vi}" aria-label="${x.label}" data-vi="${i}"><i style="background:${x.sw}"></i></button>`).join("");
    const swap = () => { img.src = "img/" + v.img; img.alt = v.alt; img.width = v.w; img.height = v.h; };
    if (!G() || !dir) { swap(); paintBag(); return; }
    const gs = G();
    gs.timeline()
      .to(img, { x: -60 * dir, rotate: -8 * dir, opacity: 0, duration: .22, ease: "power2.in", onComplete: swap })
      .fromTo(img, { x: 70 * dir, rotate: 10 * dir, opacity: 0 }, { x: 0, rotate: 0, opacity: 1, duration: .6, ease: "back.out(1.6)" });
    // a bolinha corre pelo anel, como a peça girando no pedestal
    gs.to(".knob", { keyframes: { left: ["50%", dir > 0 ? "12%" : "88%", "50%"] }, duration: .8, ease: "power2.inOut" });
    paintBag();
  }
  function initModa() {
    $$(".cat").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.cat === cat) return;
      $$(".cat").forEach((x) => x.setAttribute("aria-pressed", x === b));
      cat = b.dataset.cat; vi = 0; sfx("pill"); paintStage(1);
    }));
    $(".swatches").addEventListener("click", (e) => {
      const b = e.target.closest("[data-vi]"); if (!b) return;
      const n = +b.dataset.vi; if (n === vi) return;
      const dir = n > vi ? 1 : -1; vi = n; sfx("pop", { f: 480 + n * 80 }); paintStage(dir);
    });
    // arrastar o palco troca a cor
    const st = $(".stage"); let x0 = null;
    st.addEventListener("pointerdown", (e) => (x0 = e.clientX));
    st.addEventListener("pointerup", (e) => {
      if (x0 === null) return; const dx = e.clientX - x0; x0 = null;
      const n = MODA[cat].vars.length; if (Math.abs(dx) < 40 || n < 2) return;
      const dir = dx < 0 ? 1 : -1; vi = (vi + dir + n) % n; sfx("pop"); paintStage(dir);
    });
    $("[data-add-stage]").addEventListener("click", (e) => toggle(stageVar().id, e.currentTarget));
    paintStage(0);
  }

  // ---------------- mundos ----------------
  const SLUG = { tech: "eletronicos", moda: "roupas", scent: "perfumes" };
  const FROM_SLUG = { eletronicos: "tech", roupas: "moda", perfumes: "scent" };
  const VEIL_BG = {
    tech: "radial-gradient(60% 50% at 50% 45%, #0a3a7a, #000 70%)",
    moda: "#e8e8eb",
    scent: "radial-gradient(70% 55% at 50% 40%, #6a1a36, #3b0b20 75%)",
  };
  const THEME = { tech: "#000000", moda: "#e8e8eb", scent: "#3b0b20" };
  let world = root.dataset.world || "scent", busy = false;
  const toTop = () => scrollTo({ top: 0, behavior: "instant" });

  function pillTo(w, instant) {
    const btn = $(`#t-${w}`), pill = $(".worlds-pill");
    const L = btn.offsetLeft, W = btn.offsetWidth;
    if (instant || !G()) { pill.style.left = L + "px"; pill.style.width = W + "px"; return; }
    // morph: estica cobrindo o antigo + novo e assenta (sem escala)
    const cur = pill.offsetLeft, cw = pill.offsetWidth;
    const a = Math.min(cur, L), b = Math.max(cur + cw, L + W);
    G().timeline().to(pill, { left: a, width: b - a, duration: .18, ease: "power2.in" })
      .to(pill, { left: L, width: W, duration: .7, ease: "elastic.out(1,.62)" });
  }

  function applyWorld(w) {
    world = w;
    root.dataset.world = w;
    $('meta[name="theme-color"]').setAttribute("content", THEME[w]);
    $$('[role="tab"]').forEach((t) => {
      const on = t.dataset.worldGo === w;
      t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
    });
    $$(".panel").forEach((p) => (p.hidden = p.dataset.panel !== w));
    Scent.active(w === "scent");
    Tech.active(w === "tech");
    observeReveals(w);
  }

  function setWorld(w, { from, push = true, instant = false } = {}) {
    if (!SLUG[w] || busy) return;
    if (w === world && !instant) { scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (push) history.pushState({ w }, "", "#" + SLUG[w]);
    pillTo(w, instant);
    const gs = G();
    if (instant || !gs) { applyWorld(w); toTop(); return; }
    busy = true;
    const veil = $(".veil");
    const r = (from || $(`#t-${w}`)).getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    veil.style.background = VEIL_BG[w];
    sfx(w === "tech" ? "iris" : w === "moda" ? "whoosh" : "sweep", w === "scent" ? { d: 1.2, g: .05 } : undefined);
    gs.timeline({ onComplete: () => { busy = false; } })
      .set(veil, { visibility: "visible", opacity: 1, clipPath: `circle(0px at ${cx}px ${cy}px)` })
      .to(veil, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${cx}px ${cy}px)`, duration: w === "scent" ? .8 : .55, ease: "power3.inOut" })
      .add(() => { applyWorld(w); toTop(); })
      .to(veil, { opacity: 0, duration: w === "scent" ? .9 : .45, ease: "power2.out" }, "+=.04")
      .set(veil, { visibility: "hidden" });
  }

  // #roupas · #roupas/produto/<id> · #lista
  function hashInfo() {
    const [a, b, c] = (location.hash || "").slice(1).split("/");
    return { w: FROM_SLUG[a], prod: b === "produto" && ITEMS[c] && ITEMS[c].img ? c : null, lista: a === "lista" };
  }
  function route() {
    const h = hashInfo();
    if (h.w && h.w !== world) setWorld(h.w, { push: false, instant: !!h.prod });
    if (h.prod) openFicha(h.prod, false);
    else if ($(".ficha").open) { fichaPushed = false; $(".ficha").close(); }
  }

  function initWorlds() {
    $$("[data-world-go]").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault(); setWorld(b.dataset.worldGo, { from: b.closest(".worlds") ? b : null });
    }));
    // setas do teclado nas abas
    $(".worlds-track").addEventListener("keydown", (e) => {
      const order = ["scent", "moda", "tech"], i = order.indexOf(world);
      const n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!n) return;
      e.preventDefault(); const w = order[(i + n + 3) % 3]; setWorld(w); $(`#t-${w}`).focus();
    });
    $$("[data-scroll]").forEach((b) => b.addEventListener("click", () => {
      const t = $(b.dataset.scroll); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); sfx("tap");
    }));
    addEventListener("resize", () => pillTo(world, true));
    const h = hashInfo();
    world = h.w || root.dataset.world || "scent";
    if (!h.w && !h.lista) history.replaceState(null, "", "#" + SLUG[world]);
    applyWorld(world); pillTo(world, true);
    if (h.lista) $("[data-open-bag]").click();
    if (h.prod) openFicha(h.prod, false);
  }

  // ---------------- revelações com a linguagem de cada mundo ----------------
  const REVEAL = {
    tech: (els) => G().fromTo(els, { y: 36, opacity: 0, filter: fine ? "blur(10px)" : "none" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: .9, ease: "expo.out", stagger: .07, clearProps: "filter" }),
    moda: (els) => G().fromTo(els, { x: 28, opacity: 0 }, { x: 0, opacity: 1, duration: .7, ease: "power3.out", stagger: .06 }),
    scent: (els) => G().fromTo(els, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 1.5, ease: "power2.out", stagger: .16 }),
  };
  let io, queue = [], qT;
  function observeReveals(w) {
    if (!G() || !("IntersectionObserver" in window)) return;
    if (io) io.disconnect();
    const els = $$(`#p-${w} .rv`);
    G().set(els, { opacity: 0 });
    io = new IntersectionObserver((ents) => {
      ents.forEach((e) => { if (e.isIntersecting) { queue.push(e.target); io.unobserve(e.target); } });
      clearTimeout(qT);
      qT = setTimeout(() => { if (queue.length) { REVEAL[world](queue); queue = []; } }, 30);
    }, { rootMargin: "0px 0px -8% 0px" });
    if (root.classList.contains("intro-on")) { window.__ccAfterIntro = () => els.forEach((el) => io.observe(el)); return; }
    els.forEach((el) => io.observe(el));
  }

  // ---------------- Tech: objeto flutuando + lente ----------------
  const Tech = (() => {
    let float, demo, on = false;
    function init() {
      const gs = G(); if (!gs) return;
      const ph = $(".tech-phone");
      float = gs.to(ph, { y: -12, rotation: 1.5, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1 });
      if (fine) {
        const rx = gs.quickTo(ph, "rotationX", { duration: .8, ease: "power3" }), ry = gs.quickTo(ph, "rotationY", { duration: .8, ease: "power3" });
        $(".tech-hero").addEventListener("pointermove", (e) => {
          const r = e.currentTarget.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - .5) * 26); rx(-((e.clientY - r.top) / r.height - .5) * 16);
        });
      }
      // segmentado troca a foto da lente
      const seg = $(".tech-seg"), img = () => $(".lens-img");
      const pick = (v) => {
        const src = v === "caixa" ? "img/iphone-caixa.webp" : "img/iphone-duo.webp";
        if (img().getAttribute("src") === src) return;
        sfx("morph");
        gs.to(img(), { opacity: 0, duration: .18, onComplete: () => { img().src = src; img().alt = v === "caixa" ? "iPhone linha Pro na mão, com a caixa ao fundo" : "Dois iPhones, um azul e um azul-claro, na mão"; gs.to(img(), { opacity: 1, duration: .35 }); } });
      };
      seg.addEventListener("change", (e) => pick((e.detail && e.detail.value) || seg.value));
      seg.addEventListener("click", (e) => { const b = e.target.closest("button[value]"); if (b && !root.classList.contains("lg-ready")) pick(b.value); });
      // lente passeia sozinha até alguém tocar
      const stage = $(".lens-stage"), lens = $(".tech-lens");
      const pts = [[.3, .3], [.7, .38], [.55, .7], [.3, .6], [.62, .22]];
      let k = 0;
      const tour = () => {
        if (!on || stage.classList.contains("touched") || typeof lens.moveTo !== "function") return;
        const [x, y] = pts[k++ % pts.length]; lens.moveTo(stage.clientWidth * x, stage.clientHeight * y);
      };
      const vis = new IntersectionObserver(([e]) => {
        clearInterval(demo);
        if (e.isIntersecting) { tour(); demo = setInterval(tour, 1500); }
      }, { threshold: .35 });
      vis.observe(stage);
      stage.addEventListener("pointerdown", () => { stage.classList.add("touched"); clearInterval(demo); sfx("tap"); }, { once: true });
    }
    return { init, active(v) { on = v; if (float) v ? float.resume() : float.pause(); } };
  })();

  // ---------------- Scent: fumaça quente + borrifada ----------------
  const Scent = (() => {
    let cv, cx, W, H, dpr, run = false, vis = false, on = false, raf = 0;
    const N = matchMedia("(pointer: coarse)").matches ? 22 : 38, P = [];
    let sprite;
    const ptr = { x: -999, y: -999, vx: 0 };
    function makeSprite() {
      const s = document.createElement("canvas"); s.width = s.height = 128;
      const g = s.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(232,190,130,.30)"); gr.addColorStop(.45, "rgba(170,90,80,.12)"); gr.addColorStop(1, "rgba(120,30,50,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return s;
    }
    function reset(p, init) {
      p.x = Math.random() * W; p.y = init ? Math.random() * H : H + 60;
      p.r = 50 + Math.random() * 110; p.vy = .25 + Math.random() * .45; p.ph = Math.random() * 6.28; p.a = 0; p.life = 0; p.max = 500 + Math.random() * 500;
    }
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function frame() {
      raf = 0; if (!run) return;
      cx.clearRect(0, 0, W, H); cx.globalCompositeOperation = "lighter";
      for (const p of P) {
        p.life++; p.y -= p.vy; p.ph += .01; p.x += Math.sin(p.ph) * .35;
        const d = Math.hypot(p.x - ptr.x, p.y - ptr.y);
        if (d < 160) p.x += ptr.vx * (1 - d / 160) * .5;
        const t = p.life / p.max; p.a = t < .2 ? t / .2 : 1 - (t - .2) / .8;
        if (p.life > p.max || p.y < -p.r) reset(p);
        const r = p.r * (1 + t * .8);
        cx.globalAlpha = Math.max(0, p.a) * .9; cx.drawImage(sprite, p.x - r, p.y - r, r * 2, r * 2);
      }
      ptr.vx *= .92;
      raf = requestAnimationFrame(frame);
    }
    const sync = () => { const r = on && vis && !document.hidden; if (r && !run) { run = true; size(); raf = requestAnimationFrame(frame); } else if (!r) { run = false; if (raf) cancelAnimationFrame(raf); raf = 0; } };

    // borrifada: névoa fina saindo do alto do frasco enquanto segura
    let mist = null;
    function spray(frame) {
      let c = frame.querySelector("canvas");
      if (!c) { c = document.createElement("canvas"); frame.append(c); }
      const g = c.getContext("2d"), w = c.width = frame.clientWidth * dpr, h = c.height = frame.clientHeight * dpr;
      const parts = []; let holding = true, t0 = performance.now(), id;
      const ox = w * .5, oy = h * (parseFloat(frame.dataset.oy) || .3); // data-oy = altura do bico
      const tick = () => {
        g.clearRect(0, 0, w, h); g.globalCompositeOperation = "lighter";
        if (holding && parts.length < 320) for (let i = 0; i < 12; i++) {
          const a = -Math.PI / 2 + (Math.random() - .5) * 1.9, s = (2.5 + Math.random() * 6) * dpr, fog = Math.random() < .18;
          parts.push({ x: ox + (Math.random() - .5) * 10 * dpr, y: oy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: (fog ? 10 + Math.random() * 14 : 1.2 + Math.random() * 2.6) * dpr, fog, l: 0, m: 55 + Math.random() * 70 });
        }
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i]; p.l++; p.x += p.vx; p.y += p.vy; p.vx *= .962; p.vy = p.vy * .962 + .03 * dpr; p.r *= p.fog ? 1.025 : 1.012;
          const a = 1 - p.l / p.m; if (a <= 0) { parts.splice(i, 1); continue; }
          if (p.fog) { g.globalAlpha = a * .22; g.drawImage(sprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); continue; }
          g.globalAlpha = a; g.fillStyle = p.l % 3 ? "#ffe6b8" : "#fff"; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill();
        }
        if (holding || parts.length) id = requestAnimationFrame(tick); else g.clearRect(0, 0, w, h);
      };
      id = requestAnimationFrame(tick);
      return { stop() { holding = false; return performance.now() - t0; } };
    }
    function initSpray() {
      const gal = $("#p-scent");
      gal.addEventListener("contextmenu", (e) => { if (e.target.closest("[data-spray]")) e.preventDefault(); });
      gal.addEventListener("pointerdown", (e) => {
        const f = e.target.closest("[data-spray]"); if (!f || f.classList.contains("arch-type")) return;
        f.classList.add("spraying"); mist = { f, s: spray(f) };
        if (f.matches("[data-stage-spray]") && G()) G().fromTo(".d-bottle", { scale: 1 }, { scale: .96, duration: .12, yoyo: true, repeat: 1, ease: "power2.out" });
        sfx("sweep", { down: true, d: .7, g: .07, pan: window.SFX ? SFX.panOf(f) : 0 });
        if (navigator.vibrate) try { navigator.vibrate(12); } catch (er) { /* ok */ }
        const hint = f.querySelector(".arch-hold"); if (hint) hint.style.opacity = 0;
      });
      const end = () => { if (!mist) return; mist.f.classList.remove("spraying"); mist.s.stop(); mist = null; };
      addEventListener("pointerup", end); addEventListener("pointercancel", end);
    }

    function init() {
      cv = $(".smoke"); cx = cv.getContext("2d"); sprite = makeSprite(); size();
      for (let i = 0; i < N; i++) { const p = {}; reset(p, true); P.push(p); }
      const hero = $(".scent-hero");
      hero.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); const nx = e.clientX - r.left; ptr.vx = (nx - ptr.x) * .2; ptr.x = nx; ptr.y = e.clientY - r.top; });
      new IntersectionObserver(([e]) => { vis = e.isIntersecting; sync(); }).observe(hero);
      document.addEventListener("visibilitychange", sync);
      addEventListener("resize", () => run && size());
      initSpray();
      if (G()) {
        G().to(".scent-bg", { scale: 1.16, duration: 18, ease: "sine.inOut", yoyo: true, repeat: -1 });
        G().to(".d-bottle", { y: -10, rotation: -1.5, duration: 3.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
      }
    }
    return { init, active(v) { on = v; if (cv) sync(); } };
  })();

  // ---------------- abertura ----------------
  function intro() {
    const el = $("#intro");
    const done = () => {
      window.__ccIntroDone = true;
      try { sessionStorage.setItem("cc-intro", "1"); } catch (e) { /* ok */ }
      root.classList.remove("intro-on"); root.classList.add("intro-off");
      if (el) el.remove();
      if (window.__ccAfterIntro) window.__ccAfterIntro();
    };
    if (!root.classList.contains("intro-on") || !el || !G()) { done(); return; }
    const gs = G();
    el.addEventListener("pointerdown", () => { try { SFX.unlock(); } catch (e) { /* ok */ } gs.to(".intro-hint", { opacity: 0, duration: .3 }); }, { once: true });
    const order = ["scent", "moda", "tech"], keep = order.indexOf(world);
    const slices = $$(".slice", el), others = slices.filter((_, i) => i !== keep);
    const word = $(".intro-congelado"), final = word.textContent, chars = "▓▒░#*+=-ÆØ§";
    const tl = gs.timeline({ onComplete: done });
    tl.to(".intro-frost", { opacity: 1, duration: 1.2, ease: "power2.out" }, 0)
      .to(".intro-globe *", { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut", stagger: .09 }, .1)
      .add(() => sfx("build"), .2)
      .fromTo(".intro-company span", { opacity: 0, scale: 2.4, filter: "blur(8px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: .45, ease: "back.out(2)", stagger: .055 }, .95)
      .add(() => sfx("title"), 1)
      .to(word, { opacity: 1, duration: .2 }, 1.55)
      .to({ p: 0 }, { p: 1, duration: .7, ease: "none", onUpdate() {
        const n = Math.floor(this.targets()[0].p * final.length);
        word.textContent = final.slice(0, n) + [...final.slice(n)].map(() => chars[(Math.random() * chars.length) | 0]).join("");
        sfx("scramble");
      }, onComplete: () => (word.textContent = final) }, 1.55)
      .to([".intro-word", ".intro-globe"], { opacity: 0, scale: .94, filter: "blur(6px)", duration: .45, ease: "power2.in" }, 2.45)
      .fromTo(".intro-logo", { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: .5, ease: "power2.out" }, 2.6)
      .to(".intro-logo", { opacity: 0, duration: .3 }, 3.3)
      .to(slices, { yPercent: 0, duration: .6, ease: "power4.out", stagger: .08 }, 3.25)
      .add(() => sfx("whoosh"), 3.25)
      .to(".slice span", { opacity: 1, duration: .35, stagger: .08 }, 3.5)
      .fromTo(".intro-tag", { opacity: 0, y: 10, xPercent: -50, x: 0 }, { opacity: 1, y: 0, duration: .4, ease: "power2.out" }, 3.55)
      .to(".intro-tag", { opacity: 0, duration: .25 }, 4.15)
      .to(others, { yPercent: -101, duration: .55, ease: "power3.in", stagger: .05 }, 4.15)
      .to(slices[keep], { scaleX: 3, duration: .55, ease: "power3.inOut", transformOrigin: ["0% 50%", "50% 50%", "100% 50%"][keep] }, 4.15)
      .to(el, { opacity: 0, duration: .45, ease: "power1.out" }, 4.6);
    gs.set(slices, { y: 0, yPercent: 101 });
    $(".intro-skip", el).addEventListener("click", () => { sfx("tap"); tl.progress(1); });
  }

  // ---------------- início ----------------
  function start() {
    renderTech(); renderModa(); renderScent(); initFicha(); initExtras();
    initBag(); initWorlds(); initModa(); paintBag();
    try { Tech.init(); Tech.active(world === "tech"); } catch (e) { /* enfeite */ }
    try { Scent.init(); Scent.active(world === "scent"); } catch (e) { /* enfeite */ }
    $$("[data-sound-toggle]").forEach((b) => window.SFX && SFX.bindToggle(b));
    intro();
  }
  const fontsOk = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 1500))]);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => fontsOk.then(start));
  else fontsOk.then(start);
})();
