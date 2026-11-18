// Guna · dados LEVES dos ingredientes (nome, tipo, ordem de montagem) — sem three.js, para a página abrir na hora.
// O motor 3D (engine3d.js) só é carregado quando a pessoa chega no AR.
export const PAES = {
  pao: { n: "Pão branco" }, pao_int: { n: "Pão integral" }, pao_bd: { n: "Pão de batata-doce" }, brioche: { n: "Pão brioche" }, tapioca: { n: "Tapioca" },
};
const I = (n, kind) => ({ n, kind });
export const ING = {
  carne: I("Burger de carne 130 g", "carne"), carne_jr: I("Burger Jr", "carne"), picanha: I("Burger de picanha", "carne"), smash: I("Smash 65 g", "carne"),
  grao: I("Burger de grão-de-bico", "carne"), lentilha: I("Burger de lentilha", "carne"), frango: I("Frango grelhado", "carne"),
  cheddar: I("Cheddar", "queijo"), mussarela: I("Mussarela", "queijo"), brie: I("Brie", "queijo"), gorgonzola: I("Gorgonzola", "queijo"), sem_lactose: I("Queijo sem lactose", "queijo"),
  bacon: I("Bacon", "crocante"), ovo: I("Ovo", "molho"), alface: I("Alface", "folha"), rucula: I("Rúcula", "folha"), broto: I("Broto", "folha"), tomate: I("Tomate", "folha"),
  cebola_roxa: I("Cebola roxa", "folha"), picles_cebola: I("Picles de cebola roxa", "folha"), picles: I("Picles de pepino", "folha"), cebola_chap: I("Cebola chapeada", "crocante"),
  abacate: I("Abacate", "folha"), abacaxi: I("Abacaxi grelhado", "folha"), shitake: I("Shitake", "crocante"), farofa: I("Farofa de tortilha", "crocante"),
  aioli: I("Aioli Guna", "molho"), ketchup: I("Ketchup", "molho"), geleia: I("Geleia de pimenta", "molho"), geleia_tom: I("Geleia de tomate", "molho"), salsa: I("Salsa picante", "molho"),
  maio_vegana: I("Maionese vegana", "molho"), maio_bacon: I("Maionese de bacon", "molho"), pesto: I("Pesto de rúcula", "molho"), chimi: I("Chimichurri", "molho"), siracha: I("Sriracha", "molho"), bbq: I("Barbecue", "molho"),
};
for (const k in PAES) ING[k] = { n: PAES[k].n, kind: "pao", pao: true };

// ordem natural de montagem (de baixo para cima) — mesma regra do motor 3D
const RANK = { aioli: 10, maio_vegana: 10, maio_bacon: 10, pesto: 10, alface: 20, rucula: 22, tomate: 25, cebola_roxa: 30, picles_cebola: 31, picles: 32, broto: 33, bacon: 60, cebola_chap: 62, shitake: 64, ovo: 66, abacaxi: 68, abacate: 70, farofa: 72, ketchup: 80, geleia: 81, geleia_tom: 81, salsa: 82, chimi: 83, bbq: 84, siracha: 85 };
const isProt = (id) => /^(carne|carne_jr|picanha|smash|grao|lentilha|frango)$/.test(id);
const isCheese = (id) => ING[id]?.kind === "queijo";
export function ordem(list) {
  const prot = list.filter(isProt), chs = list.filter(isCheese), rest = list.filter((x) => !isProt(x) && !isCheese(x) && !ING[x]?.pao);
  const lower = rest.filter((x) => (RANK[x] ?? 75) < 50).sort((a, b) => RANK[a] - RANK[b]);
  const upper = rest.filter((x) => (RANK[x] ?? 75) >= 50).sort((a, b) => (RANK[a] ?? 75) - (RANK[b] ?? 75));
  const mid = [];
  prot.forEach((p, i) => { mid.push(p); if (chs[i]) mid.push(chs[i]); });
  if (!prot.length) mid.push(...chs); else mid.push(...chs.slice(prot.length));
  return [...lower, ...mid, ...upper];
}
// som de cada tipo ao pousar
export const somDe = (id) => ({ carne: "carne", crocante: "crocante", molho: "molho", queijo: "queijo", pao: "pao" })[ING[id]?.kind] || "folha";
