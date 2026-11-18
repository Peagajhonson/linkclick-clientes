// Guna · pilha FOTOGRÁFICA 2.5D (camadas reais recortadas, flutuando no preto).
// Mesma interface da Stack 3D (ids, insert, removeId, setAll, setPao, pao) para o montador não precisar mudar.
// Cada camada: <img> de img/ing/<id>.webp, largura proporcional ao diâmetro real e "passo" (quanto ela levanta a de cima).
import { ordem } from "./ing.js";
const G = () => window.gsap; // GSAP carrega com defer: pega na hora do uso

// diâmetro real (cm) e passo visual (fração da altura da foto que a camada ocupa na pilha)
export const FOTO = {
  pao_top: [11.5, 1], pao_bot: [11.5, 0.5], pao_int_top: [11.2, 1], pao_int_bot: [11.2, 0.5], pao_bd_top: [10, 1], pao_bd_bot: [10, 0.5],
  brioche_top: [10, 1], brioche_bot: [10, 0.5], tapioca: [13, 0.35],
  carne: [11, 0.5], carne_jr: [9.8, 0.5], picanha: [11.2, 0.52], smash: [10.6, 0.42], grao: [10.6, 0.5], lentilha: [10.6, 0.5], frango: [11, 0.45],
  cheddar: [10, 0.22], mussarela: [10, 0.22], sem_lactose: [10, 0.22], brie: [9, 0.3], gorgonzola: [9, 0.3],
  bacon: [11, 0.3], ovo: [10.8, 0.3], alface: [12.4, 0.32], rucula: [11, 0.28], broto: [10, 0.25], tomate: [10.5, 0.32],
  cebola_roxa: [9, 0.2], picles_cebola: [9, 0.2], picles: [9, 0.2], cebola_chap: [9.5, 0.25], abacate: [9.5, 0.3], abacaxi: [9.5, 0.35],
  shitake: [9.5, 0.28], farofa: [9.5, 0.2], aioli: [9.2, 0.14], ketchup: [8.8, 0.12], geleia: [8.8, 0.12], geleia_tom: [8.8, 0.12], salsa: [9, 0.18],
  maio_vegana: [9.2, 0.14], maio_bacon: [9.2, 0.14], pesto: [8.8, 0.12], chimi: [8.8, 0.14], siracha: [8.8, 0.12], bbq: [8.8, 0.12],
};
// medido nos recortes: [passo (quanto levanta a de cima, fração da altura da foto), afundamento (pingos/sombra abaixo do assento)]
const PASSO = {"abacate":[0.112,0.225],"abacaxi":[0.165,0.121],"aioli":[0.141,0.524],"alface":[0.213,0.214],"bacon":[0.309,0.191],"bbq":[0.096,0.472],"brie":[0.142,0.235],"brioche_bot":[0.74,0.01],"brioche_top":[0.45,0.05],"broto":[0.213,0.23],"carne":[0.363,0.073],"cebola_chap":[0.097,0.358],"cebola_roxa":[0.436,0.08],"cheddar":[0.119,0.367],"chimi":[0.141,0.1],"farofa":[0.174,0.133],"frango":[0.321,0.152],"geleia":[0.219,0.29],"geleia_tom":[0.245,0.296],"gorgonzola":[0.129,0.162],"grao":[0.394,0.102],"ketchup":[0.093,0.464],"lentilha":[0.317,0.097],"maio_bacon":[0.118,0.321],"maio_vegana":[0.125,0.403],"mussarela":[0.105,0.366],"pao_bd_bot":[0.74,0.01],"pao_bd_top":[0.45,0.05],"pao_bot":[0.74,0.01],"pao_int_bot":[0.74,0.01],"pao_int_top":[0.45,0.05],"pao_top":[0.45,0.05],"pesto":[0.242,0.155],"picanha":[0.341,0.096],"picles":[0.17,0.328],"picles_cebola":[0.184,0.066],"rucula":[0.144,0.245],"salsa":[0.324,0.17],"shitake":[0.13,0.226],"siracha":[0.092,0.486],"smash":[0.166,0.105],"tapioca":[0.226,0.079],"tomate":[0.396,0.045]};
const ALIAS = { sem_lactose: "mussarela", carne_jr: "carne" }; // mesma foto (com ajuste)
const FILTRO = { sem_lactose: "sepia(.25) saturate(1.3) brightness(1.04)" };
export const fotoSrc = (id) => `img/ing/${ALIAS[id] || id}.webp`;
const PAO_IDS = ["pao", "pao_int", "pao_bd", "brioche", "tapioca"];
const topOf = (p) => (p === "tapioca" ? "tapioca" : p + "_top"), botOf = (p) => (p === "tapioca" ? "tapioca" : p + "_bot");

// alturas das fotos (carregadas uma vez)
const ratio = {};
export function preload(ids) {
  return Promise.all(ids.map((id) => new Promise((res) => {
    const k = ALIAS[id] || id; if (ratio[k]) return res();
    const im = new Image(); im.onload = () => { ratio[k] = im.naturalHeight / im.naturalWidth; res(); }; im.onerror = () => { ratio[k] = 0.35; res(); }; im.src = fotoSrc(id);
  })));
}
export const allFotoIds = () => Object.keys(FOTO);

export class PhotoStack {
  // host: elemento; opt: { cmPx (px por cm), gap (separação da explosão), onLand(id), float (flutuar) }
  constructor(host, pao = "pao", layers = [], opt = {}) {
    this.host = host; this.opt = opt; this.pao = pao; this.items = []; this.e = opt.explode ?? 0; this.onLand = opt.onLand || (() => {});
    host.classList.add("pstack"); host.innerHTML = "";
    this.wrap = document.createElement("div"); this.wrap.className = "ps-wrap"; host.append(this.wrap);
    this.bot = this._img(botOf(pao), pao); this.top = this._img(topOf(pao), pao);
    this.wrap.append(this.bot, this.top);
    for (const id of ordem(layers)) this._push(id);
    this.layout(true);
  }
  get cmPx() { return typeof this.opt.cmPx === "function" ? this.opt.cmPx() : this.opt.cmPx || 22; }
  _img(id, key) {
    const el = document.createElement("img"); el.className = "ps-l"; el.alt = ""; el.decoding = "async"; el.draggable = false;
    el.src = fotoSrc(id); el.dataset.foto = id; if (key) el.dataset.id = key; if (FILTRO[id]) el.style.filter = FILTRO[id];
    return el;
  }
  _push(id) { const el = this._img(id, id); el.dataset.id = id; this.items.push(el); this.wrap.insertBefore(el, this.top); return el; }
  ids() { return this.items.map((el) => el.dataset.id); }
  _w(id) { return (FOTO[id]?.[0] || 10) * this.cmPx * (id === "carne_jr" ? 0.9 : 1); }
  _h(id) { return this._w(id) * (ratio[ALIAS[id] || id] || 0.35); }
  // posição (bottom, px) de cada camada; e = explosão (0 junto, 1 bem separado, como a foto de referência)
  _pos() {
    const list = [this.bot, ...this.items, this.top], out = []; let y = 0;
    const gap = (this.opt.gap ?? 1.6) * this.cmPx;
    list.forEach((el, i) => { const id = el.dataset.foto, k = ALIAS[id] || id, h = this._h(id), [st, sk] = PASSO[k] || [FOTO[id]?.[1] ?? 0.4, 0]; out.push(y + i * this.e * gap - sk * h); y += h * Math.min(st, k.endsWith("_bot") ? 0.8 : 0.5); });
    return { list, out };
  }
  height() { const { list, out } = this._pos(); const last = list.length - 1; return out[last] + this._h(list[last].dataset.foto); }
  layout(instant, dur = 0.5) {
    const { list, out } = this._pos();
    const H = this.height();
    this.wrap.style.height = H + "px";
    list.forEach((el, i) => {
      const id = el.dataset.foto, w = this._w(id);
      el.style.width = w + "px"; el.style.marginLeft = -w / 2 + "px"; el.style.zIndex = i + 1;
      if (instant || !G()) el.style.bottom = out[i] + "px";
      else G().to(el, { bottom: out[i], duration: dur, ease: "back.out(1.6)", overwrite: "auto" });
    });
  }
  explode(e, dur) { this.e = e; this.layout(!dur || !G(), dur || 0.5); }
  _troca(k) {
    this.pao = k;
    for (const [el, f] of [[this.bot, botOf(k)], [this.top, topOf(k)]]) { el.src = fotoSrc(f); el.dataset.foto = f; el.dataset.id = k; }
  }
  setPao(k) {
    if (!PAO_IDS.includes(k) || k === this.pao) return; this._troca(k);
    preload([botOf(k), topOf(k)]).then(() => { this.layout(false); this._squash(this.bot); });
  }
  setAll(ids, pao) { this.items.forEach((el) => el.remove()); this.items = []; if (pao && pao !== this.pao) this._troca(pao); ordem(ids).forEach((id) => this._push(id)); this.layout(true); }
  // nova camada cai no lugar certo (ordem natural da montagem vinda de fora: ordemFn)
  insert(id, ordemFn) {
    const list = (ordemFn || ordem)([...this.ids(), id]);
    const old = this.ids(); let idx = list.length - 1;
    for (let i = 0; i < list.length; i++) if (list[i] !== old[i]) { idx = i; break; }
    const el = this._img(id, id); el.dataset.id = id;
    this.items.splice(idx, 0, el); this.wrap.insertBefore(el, this.items[idx + 1] || this.top);
    const { list: L, out } = this._pos();
    this.layout(false, 0.35);
    const w = this._w(id); el.style.width = w + "px"; el.style.marginLeft = -w / 2 + "px";
    const land = out[L.indexOf(el)];
    if (G()) {
      G().fromTo(el, { bottom: land + 18 * this.cmPx, opacity: 0, rotate: (Math.random() - 0.5) * 18 }, { bottom: land, opacity: 1, rotate: 0, duration: 0.5, ease: "power2.in", onComplete: () => { this._squash(el); this.onLand(id); } });
    } else { el.style.bottom = land + "px"; this.onLand(id); }
    return idx;
  }
  _squash(el) { if (!G()) return; G().fromTo(el, { scaleY: 0.78, scaleX: 1.08 }, { scaleY: 1, scaleX: 1, duration: 0.7, ease: "elastic.out(1,.45)", transformOrigin: "50% 100%" }); }
  removeId(id) {
    const i = this.ids().lastIndexOf(id); if (i < 0) return false;
    const el = this.items.splice(i, 1)[0];
    if (G()) G().to(el, { x: (Math.random() > 0.5 ? 1 : -1) * 260, y: -60, rotate: (Math.random() - 0.5) * 60, opacity: 0, duration: 0.45, ease: "power2.in", onComplete: () => el.remove() });
    else el.remove();
    this.layout(false, 0.4); return true;
  }
  // todas as camadas saem voando (troca de burger no hero)
  flyOut(dir = 1) {
    const all = [this.bot, ...this.items, this.top];
    return G() ? G().to(all, { x: (i) => dir * (-260 - i * 20), opacity: 0, rotate: (i) => dir * -(10 + i * 3), duration: 0.38, ease: "power2.in", stagger: 0.025 }) : null;
  }
  dropIn(stagger = 0.07) {
    const all = [this.bot, ...this.items, this.top];
    if (!G()) return;
    const { out } = this._pos();
    all.forEach((el, i) => G().fromTo(el, { bottom: out[i] + 12 * this.cmPx, opacity: 0, x: 0, rotate: (i % 2 ? 1 : -1) * 8 }, { bottom: out[i], opacity: 1, rotate: 0, duration: 0.5, ease: "power2.in", delay: i * stagger, onComplete: () => this._squash(el) }));
    return all.length * stagger + 0.5;
  }
  // centro vertical de cada camada (para as linhas de chamada)
  anchors() {
    const { list, out } = this._pos();
    return list.map((el, i) => ({ id: el.dataset.id || el.dataset.foto, y: out[i] + this._h(el.dataset.foto) * 0.5, w: this._w(el.dataset.foto) }));
  }
}
