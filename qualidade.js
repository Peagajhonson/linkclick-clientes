// Qualidade HD/SD do site inteiro (vale para o workspace e todos os projetos: mesma origem, mesmo localStorage).
// Carrega SÍNCRONO no <head>, antes do CSS pintar, para a classe html.sd já estar lá no primeiro quadro.
// SD = canvas em resolução menor, capas e vídeo menores, sem desfoque/brilho/filtros (o que mais pesa na GPU).
// Sem escolha salva: começa em SD em aparelho fraco e, se o site medir quadros lentos nos primeiros segundos,
// cai para SD sozinho (como o "ajuste automático" dos jogos). A escolha da pessoa sempre vence.
(() => {
  const KEY = "lc-q";
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* sem storage: automático */ }
  const nav = navigator;
  const weak = !!(nav.connection?.saveData || (nav.deviceMemory && nav.deviceMemory <= 3) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4));
  let sd = saved ? saved === "sd" : weak;
  root.classList.toggle("sd", sd);
  // regra base do SD para qualquer página que carregar este script (cada página ainda pode refinar no CSS dela)
  const st = document.createElement("style");
  st.textContent = "html.sd *,html.sd *::before,html.sd *::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;filter:none!important;text-shadow:none!important}";
  document.head.appendChild(st);
  const buttons = new Set();
  const paint = (b) => {
    b.textContent = sd ? "SD" : "HD";
    b.setAttribute("aria-pressed", String(!sd));
    b.setAttribute("aria-label", sd ? "Qualidade SD (leve). Tocar para HD" : "Qualidade HD. Tocar para SD (leve)");
    b.title = sd ? "SD: mais leve, roda em mais aparelhos" : "HD: qualidade máxima";
  };
  function set(next, persist) {
    sd = next;
    root.classList.toggle("sd", sd);
    buttons.forEach(paint);
    if (persist) {
      try { localStorage.setItem(KEY, sd ? "sd" : "hd"); } catch { /* ok */ }
      // canvas, imagens e vídeo já foram montados na qualidade anterior: recarrega no mesmo ponto
      setTimeout(() => location.reload(), 120);
    }
  }
  function bind(b) {
    buttons.add(b);
    paint(b);
    b.addEventListener("click", () => { window.SFX?.play("tap"); set(!sd, true); });
  }
  // capa local "assets/.../x.jpg" -> "x-sd.jpg" (geradas junto, 400 px); capa da Blob fica como está
  const img = (src) => (sd && src && /^(\.\.\/)*\.?\/?assets\/hub\/[^/]+\.jpg$/.test(src) ? src.replace(/\.jpg$/, "-sd.jpg") : src);
  window.LCQ = { get sd() { return sd; }, bind, img, dpr: (max = 2) => (sd ? 0.75 : Math.min(window.devicePixelRatio || 1, max)) };

  document.addEventListener("DOMContentLoaded", () => document.querySelectorAll("[data-quality-toggle]").forEach(bind));

  // automático: mede ~2 s depois de carregar; mediana de quadro > 26 ms (abaixo de ~38 fps) => SD sem recarregar
  if (!saved && !sd && "requestAnimationFrame" in window) {
    addEventListener("load", () => setTimeout(() => {
      const ds = [];
      let last = performance.now();
      const f = (t) => {
        ds.push(t - last); last = t;
        if (ds.length < 90) return requestAnimationFrame(f);
        if (document.hidden) return;
        ds.sort((a, b) => a - b);
        if (ds[45] > 26) set(true, false);
      };
      requestAnimationFrame(f);
    }, 2000));
  }
})();
