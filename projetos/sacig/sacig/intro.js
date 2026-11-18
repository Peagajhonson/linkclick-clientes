"use strict";

// Abertura: spray pinta a tag, a logo estoura na tela, escorre tinta e a logo voa para o hero.
(() => {
  const root = document.documentElement;
  const intro = document.getElementById("intro");
  if (!intro) return;
  clearTimeout(window.__introFailsafe);
  if (!root.classList.contains("intro-on")) {
    intro.remove();
    return;
  }

  const heroWrap = document.querySelector(".hero-logo-wrap");
  let done = false;
  function finish() {
    if (done) return;
    done = true;
    if (heroWrap) heroWrap.style.opacity = "";
    root.classList.remove("intro-on", "intro-hold");
    intro.remove();
    try {
      sessionStorage.setItem("sacig-intro", "1");
    } catch {
      // Sem storage a abertura só volta a aparecer na próxima visita.
    }
    window.dispatchEvent(new Event("resize"));
  }

  const gsap = window.gsap;
  if (!gsap) {
    finish();
    return;
  }
  if (window.SplitText) gsap.registerPlugin(window.SplitText);

  const canvas = intro.querySelector(".intro-canvas");
  const ctx = canvas.getContext("2d");
  const logo = intro.querySelector(".intro-logo");
  const center = intro.querySelector(".intro-center");
  const name = intro.querySelector(".intro-name");
  const tags = intro.querySelector(".intro-tags");
  const skip = intro.querySelector(".intro-skip");
  const band = intro.querySelector(".intro-band");
  const bg = intro.querySelector(".intro-bg");
  const COLORS = ["#f7b91f", "#ea4e1a", "#f33a9c", "#11ade1", "#14af6b", "#85c244"];

  const dpr = window.LCQ ? LCQ.dpr(2) : Math.min(2, window.devicePixelRatio || 1);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // A tag é um laço em volta da logo, saindo pela direita.
  const box = logo.getBoundingClientRect();
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  const R = Math.min(box.width * 0.62, W * 0.44);
  function pathAt(t) {
    const a = -Math.PI * 0.95 + t * Math.PI * 2.2;
    const rad = R * (0.8 + 0.2 * Math.sin(t * 8));
    return [cx + Math.cos(a) * rad * 1.12, cy + Math.sin(a) * rad * 0.6 + (t - 0.5) * R * 0.4];
  }
  function colorAt(t) {
    return COLORS[Math.min(COLORS.length - 1, Math.floor(t * COLORS.length))];
  }
  function gauss() {
    return Math.sqrt(-2 * Math.log(Math.random() || 1e-6)) * Math.cos(2 * Math.PI * Math.random());
  }

  const spray = { p: 0 };
  let painted = 0;
  const drips = [0.18, 0.34, 0.52, 0.7, 0.86].map((t) => ({ t, len: 0, max: 50 + Math.random() * 90, w: 2.5 + Math.random() * 2.5, started: false }));

  function paint() {
    const steps = Math.ceil((spray.p - painted) * 140);
    for (let s = 0; s < steps; s += 1) {
      const t = painted + (spray.p - painted) * (s / steps);
      const [x, y] = pathAt(t);
      ctx.fillStyle = colorAt(t);
      for (let k = 0; k < 26; k += 1) {
        ctx.globalAlpha = 0.45 + Math.random() * 0.45;
        ctx.beginPath();
        ctx.arc(x + gauss() * 7, y + gauss() * 7, 0.6 + Math.random() * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.05;
      ctx.beginPath();
      ctx.arc(x + gauss() * 14, y + gauss() * 14, 6 + Math.random() * 10, 0, Math.PI * 2);
      ctx.fill();
    }
    painted = spray.p;
    ctx.globalAlpha = 1;
    drips.forEach((drip) => {
      if (drip.started || spray.p < drip.t) return;
      drip.started = true;
      const [x, y] = pathAt(drip.t);
      Object.assign(drip, { x, y, c: colorAt(drip.t) });
      gsap.to(drip, { len: drip.max, duration: 1.3 + Math.random() * 0.6, ease: "power2.in", onUpdate: () => drawDrip(drip) });
    });
  }
  function drawDrip(drip) {
    ctx.strokeStyle = drip.c;
    ctx.fillStyle = drip.c;
    ctx.lineWidth = drip.w;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(drip.x, drip.y);
    ctx.lineTo(drip.x, drip.y + drip.len);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(drip.x, drip.y + drip.len, drip.w * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  function burst() {
    for (let i = 0; i < 16; i += 1) {
      const dot = document.createElement("span");
      dot.className = "intro-dot";
      dot.style.cssText = "--c:" + COLORS[i % COLORS.length] + ";--s:" + (5 + Math.random() * 9).toFixed(1) + "px";
      center.append(dot);
      const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
      const dist = box.width * (0.45 + Math.random() * 0.35);
      gsap.fromTo(dot, { x: 0, y: 0, scale: 0 }, { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist * 0.75, scale: 1, duration: 0.7, ease: "power3.out" });
      gsap.to(dot, { opacity: 0, scale: 0.4, duration: 0.5, delay: 0.9 + Math.random() * 0.4 });
    }
  }

  // A logo voa até o lugar dela no hero, enquanto a tinta sobe revelando a página.
  function handoff() {
    root.classList.remove("intro-hold");
    root.classList.add("logo-handoff");
    const heroLogo = document.querySelector(".hero-logo");
    const target = heroLogo?.getBoundingClientRect();
    const current = logo.getBoundingClientRect();
    const visible = target && target.width && target.bottom > 0 && target.top < window.innerHeight;
    if (!visible) {
      gsap.to(logo, { opacity: 0, scale: 0.9, duration: 0.4 });
      return;
    }
    heroWrap.style.opacity = "0";
    gsap.to(logo, {
      x: target.left + target.width / 2 - (current.left + current.width / 2),
      y: target.top + target.height / 2 - (current.top + current.height / 2),
      scale: (target.width / current.width) * gsap.getProperty(logo, "scale"),
      filter: "drop-shadow(0 10px 18px rgba(0,0,0,.35))",
      duration: 0.95,
      ease: "power3.inOut",
      onComplete: () => {
        heroWrap.style.opacity = "";
      },
    });
  }

  let chars = [name];
  if (window.SplitText) chars = new window.SplitText(name, { type: "chars" }).chars;

  const tl = gsap.timeline({ onComplete: finish });
  tl.to(spray, { p: 1, duration: 1.05, ease: "power1.inOut", onUpdate: paint }, 0.1)
    .fromTo(logo, { opacity: 0, scale: 0.55, rotate: -10, filter: "blur(16px) saturate(2)" }, { opacity: 1, scale: 1, rotate: 0, filter: "blur(0px) saturate(1)", duration: 0.9, ease: "back.out(1.7)" }, 0.6)
    .add(burst, 0.78)
    .from(chars, { yPercent: 120, opacity: 0, stagger: 0.025, duration: 0.5, ease: "power3.out" }, 1.0)
    .from(tags, { opacity: 0, y: 8, duration: 0.4 }, 1.25)
    .addLabel("exit", 2.35)
    .to([name, tags, skip], { opacity: 0, duration: 0.25 }, "exit")
    .to(canvas, { opacity: 0, scale: 1.06, duration: 0.6, ease: "power2.in" }, "exit")
    .add(handoff, "exit")
    .fromTo(band, { top: "100%", opacity: 1 }, { top: "-12%", duration: 0.9, ease: "power3.inOut" }, "exit+=0.05")
    .fromTo(bg, { clipPath: "inset(0 0 0% 0)" }, { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "power3.inOut" }, "exit+=0.05")
    .to({}, { duration: 0.1 });

  function skipIntro() {
    if (tl.time() < tl.labels.exit) tl.seek("exit");
  }
  skip.addEventListener("click", skipIntro);
  intro.addEventListener("pointerdown", (event) => {
    if (event.target !== skip) skipIntro();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" || event.key === "Enter" || event.key === " ") skipIntro();
  });
})();

// Efeitos de rolagem com ScrollTrigger: o letreiro acelera e entorta com a velocidade do scroll.
(() => {
  const gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(window.ScrollTrigger);

  const marquee = document.querySelector(".marquee");
  const tracks = document.querySelectorAll(".marquee-track");
  const animation = marquee?.getAnimations?.()[0];
  if (!marquee || !animation) return;

  const speed = { r: 1 };
  const skewTo = gsap.quickTo(tracks, "skewX", { duration: 0.4, ease: "power3" });
  let settle = null;
  window.ScrollTrigger.create({
    trigger: ".signature-line",
    start: "top bottom",
    end: "bottom top",
    onUpdate(self) {
      if (document.documentElement.classList.contains("motion-paused")) return;
      const v = self.getVelocity();
      const rate = gsap.utils.clamp(-5, 6, 1 + v / 320);
      gsap.to(speed, { r: rate, duration: 0.2, overwrite: true, onUpdate: () => (animation.playbackRate = speed.r) });
      gsap.to(speed, { r: 1, duration: 0.9, delay: 0.25, ease: "power2.out", onUpdate: () => (animation.playbackRate = speed.r) });
      skewTo(gsap.utils.clamp(-10, 10, v / -140));
      settle?.kill();
      settle = gsap.delayedCall(0.15, () => skewTo(0));
    },
  });
})();
