"use strict";

const ARTIST = Object.freeze({
  name: "SACIG",
  instagram: "https://www.instagram.com/sacig/",
  instagramInk: "https://www.instagram.com/sacigink/",
  whatsapp: null,
});

(() => {
  const root = document.documentElement;
  const motionToggle = document.getElementById("motion-toggle");
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const hero = document.querySelector(".hero");
  const logo = document.querySelector(".logo-tilt");
  const floatingLogo = document.querySelector(".hero-logo");
  const header = document.querySelector(".site-header");
  const artButtons = [...document.querySelectorAll(".art-open")];
  let userPaused = false;
  let pointerFrame = 0;

  // Chromium refracts the backdrop through the SVG lens; WebKit and Gecko keep the plain blur.
  if (/Chrome\/\d+/.test(navigator.userAgent) && !/CriOS|EdgiOS|FxiOS/.test(navigator.userAgent)) root.classList.add("lens-ok");

  try {
    userPaused = localStorage.getItem("sacig-motion-paused") === "true";
  } catch {
    // Storage is optional, including when opening the local HTML file.
  }

  function motionIsOff() {
    return userPaused || motionPreference.matches || document.hidden;
  }
  function resetTilt() {
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    logo?.style.removeProperty("--rx");
    logo?.style.removeProperty("--ry");
  }
  function resetEffects() {
    resetTilt();
    hero?.style.setProperty("--hp", "0");
    artButtons.forEach((button) => {
      button.style.removeProperty("--tx");
      button.style.removeProperty("--ty");
    });
  }
  // Hidden-until-revealed states apply only while motion is allowed.
  function syncMotionClass() {
    root.classList.toggle("motion-on", root.classList.contains("motion-ready") && !userPaused && !motionPreference.matches);
  }
  function updateMotion() {
    const paused = userPaused || motionPreference.matches;
    root.classList.toggle("motion-paused", userPaused);
    root.classList.toggle("motion-reduced", motionPreference.matches);
    root.classList.toggle("document-hidden", document.hidden);
    // Pause only the decorative loop while hidden; entry animations can finish.
    if (floatingLogo) floatingLogo.style.animationPlayState = document.hidden ? "paused" : "";
    if (motionToggle) {
      motionToggle.hidden = false;
      motionToggle.setAttribute("aria-pressed", String(paused));
      const label = motionPreference.matches
        ? "Movimento reduzido pela preferência do sistema"
        : paused ? "Retomar movimento" : "Pausar movimento";
      motionToggle.setAttribute("aria-label", label);
      motionToggle.title = label;
      motionToggle.disabled = motionPreference.matches;
    }
    syncMotionClass();
    if (motionIsOff()) resetEffects();
  }
  motionToggle?.addEventListener("click", () => {
    if (motionPreference.matches) return;
    userPaused = !userPaused;
    try {
      localStorage.setItem("sacig-motion-paused", String(userPaused));
    } catch {
      // The current choice still works without persistence.
    }
    updateMotion();
  });
  motionPreference.addEventListener("change", updateMotion);
  finePointer.addEventListener("change", resetTilt);
  document.addEventListener("visibilitychange", updateMotion);
  updateMotion();

  const reveals = [...document.querySelectorAll("[data-reveal]")];
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -16px 0px" });
    reveals.forEach((item) => observer.observe(item));
    root.classList.add("motion-ready");
    syncMotionClass();
  } else {
    reveals.forEach((item) => item.classList.add("in-view"));
  }

  // Scroll drives the hero parallax, the progress bar, the glass sheen and the compact header.
  let scrollFrame = 0;
  let lastHeroProgress = -1;
  function updateScrollEffects() {
    scrollFrame = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    root.style.setProperty("--progress", progress.toFixed(4));
    root.style.setProperty("--sheen-x", (18 + progress * 64).toFixed(1) + "%");
    header?.classList.toggle("is-scrolled", window.scrollY > 40);
    if (!hero || motionIsOff()) return;
    const heroProgress = Math.min(1, Math.max(0, window.scrollY / (hero.offsetHeight || 1)));
    if (heroProgress !== lastHeroProgress) {
      hero.style.setProperty("--hp", heroProgress.toFixed(4));
      lastHeroProgress = heroProgress;
    }
  }
  function requestScrollEffects() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollEffects);
  }
  window.addEventListener("scroll", requestScrollEffects, { passive: true });
  window.addEventListener("resize", requestScrollEffects, { passive: true });
  updateScrollEffects();

  let sheenFrame = 0;
  document.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || sheenFrame) return;
    sheenFrame = requestAnimationFrame(() => {
      root.style.setProperty("--sheen-x", (event.clientX / window.innerWidth * 100).toFixed(1) + "%");
      sheenFrame = 0;
    });
  }, { passive: true });

  // A glass drop slides to the active control and stretches while it travels.
  function createGlassDrop(container, getActive) {
    const drop = container?.querySelector(".glass-drop");
    if (!drop) return () => {};
    let lastX = null;
    let stretchTimer = 0;
    return function place(instant = false) {
      const active = getActive();
      if (!active || !active.offsetWidth) return;
      const x = active.offsetLeft;
      if (x === lastX && !instant) return;
      const animate = !instant && lastX !== null && !motionIsOff();
      drop.classList.toggle("no-anim", !animate);
      if (animate) {
        drop.classList.add("is-moving");
        clearTimeout(stretchTimer);
        stretchTimer = setTimeout(() => drop.classList.remove("is-moving"), 260);
      }
      drop.style.setProperty("--x", x + "px");
      drop.style.setProperty("--w", active.offsetWidth + "px");
      lastX = x;
      container.classList.add("has-drop");
    };
  }
  const dock = document.querySelector(".mobile-dock");
  const placeDockDrop = createGlassDrop(dock, () => dock?.querySelector("a[aria-current]"));
  const placeFilterDrop = createGlassDrop(document.getElementById("portfolio-filters"), () => document.querySelector("[data-filter][aria-pressed=true]"));
  function placeDrops() {
    placeDockDrop(true);
    placeFilterDrop(true);
  }
  window.addEventListener("resize", placeDrops, { passive: true });
  window.addEventListener("load", placeDrops);

  artButtons.forEach((button) => {
    button.addEventListener("pointermove", (event) => {
      const rect = button.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      button.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      button.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      if (motionIsOff() || !finePointer.matches || event.pointerType !== "mouse") return;
      button.style.setProperty("--ty", ((x - 0.5) * 8).toFixed(2) + "deg");
      button.style.setProperty("--tx", ((0.5 - y) * 8).toFixed(2) + "deg");
    }, { passive: true });
    button.addEventListener("pointerleave", () => {
      button.style.removeProperty("--tx");
      button.style.removeProperty("--ty");
    });
  });

  // Every tap leaves a burst of paint in the logo colors.
  const SPLASH_COLORS = ["#f7b91f", "#f33a9c", "#11ade1", "#14af6b", "#ea4e1a", "#85c244"];
  document.addEventListener("pointerdown", (event) => {
    const target = event.target.closest?.(".button, .profile-card, .mobile-dock a, .portfolio-filters button, .art-open");
    if (!target || motionIsOff()) return;
    if (event.pointerType === "touch") {
      try {
        navigator.vibrate?.(8);
      } catch {
        // Haptics are optional.
      }
    }
    const drops = document.createDocumentFragment();
    const count = 9;
    for (let index = 0; index < count; index += 1) {
      const dot = document.createElement("span");
      const angle = index / count * Math.PI * 2 + Math.random() * 0.6;
      const distance = 22 + Math.random() * 28;
      dot.className = "splash-dot";
      dot.style.cssText = "--c:" + SPLASH_COLORS[index % SPLASH_COLORS.length]
        + ";--sz:" + (4 + Math.random() * 6).toFixed(1) + "px"
        + ";--x0:" + event.clientX + "px;--y0:" + event.clientY + "px"
        + ";--dx:" + (Math.cos(angle) * distance).toFixed(1) + "px"
        + ";--dy:" + (Math.sin(angle) * distance).toFixed(1) + "px";
      dot.addEventListener("animationend", () => dot.remove(), { once: true });
      drops.append(dot);
    }
    document.body.append(drops);
  }, { passive: true });

  hero?.addEventListener("pointermove", (event) => {
    if (!logo || motionIsOff() || !finePointer.matches || event.pointerType !== "mouse") return;
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = requestAnimationFrame(() => {
      const rect = hero.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
      const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
      logo.style.setProperty("--rx", (-y * 2).toFixed(2) + "deg");
      logo.style.setProperty("--ry", (x * 2.5).toFixed(2) + "deg");
      pointerFrame = 0;
    });
  }, { passive: true });
  hero?.addEventListener("pointerleave", resetTilt);

  const profiles = Object.freeze({
    art: { href: ARTIST.instagram, handle: "@sacig" },
    ink: { href: ARTIST.instagramInk, handle: "@sacigink" },
  });
  document.querySelectorAll("[data-profile]").forEach((link) => {
    const profile = profiles[link.dataset.profile];
    if (profile) link.href = profile.href;
  });

  const sections = [...document.querySelectorAll("[data-section][id]")];
  const sectionLinks = [...document.querySelectorAll("[data-nav-section]")];
  let navigationFrame = 0;
  function updateActiveSection() {
    navigationFrame = 0;
    if (!sections.length) return;
    const activationLine = Math.min(220, Math.max(110, window.innerHeight * 0.25));
    let active = sections[0].id;
    sections.forEach((section) => {
      if (section.getBoundingClientRect().top <= activationLine) active = section.id;
    });
    if (window.scrollY > 0 && Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 3) {
      active = sections[sections.length - 1].id;
    }
    sectionLinks.forEach((link) => {
      if (link.dataset.navSection === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    placeDockDrop();
  }
  function requestNavigationUpdate() {
    if (!navigationFrame) navigationFrame = requestAnimationFrame(updateActiveSection);
  }
  window.addEventListener("scroll", requestNavigationUpdate, { passive: true });
  window.addEventListener("resize", requestNavigationUpdate, { passive: true });
  window.addEventListener("load", requestNavigationUpdate);
  window.addEventListener("pageshow", requestNavigationUpdate);
  updateActiveSection();

  const projects = [...document.querySelectorAll("#portfolio-grid figure[data-project]")];
  const filterControls = document.getElementById("portfolio-filters");
  const filterButtons = [...document.querySelectorAll("[data-filter]")];
  const filterStatus = document.getElementById("filter-status");
  if (filterControls) filterControls.hidden = !projects.length || !filterButtons.length;
  placeFilterDrop(true);
  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const category = button.dataset.filter;
      if (!["all", "graffiti", "tattoo"].includes(category)) return;
      let count = 0;
      projects.forEach((project) => {
        const visible = category === "all" || project.dataset.project === category;
        project.hidden = !visible;
        if (visible) {
          count += 1;
          project.classList.add("in-view");
        }
      });
      filterButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      placeFilterDrop();
      if (filterStatus) {
        const label = category === "all" ? "" : " de " + category;
        filterStatus.textContent = count + " " + (count === 1 ? "trabalho" : "trabalhos") + label + " " + (count === 1 ? "exibido" : "exibidos") + ".";
      }
      requestNavigationUpdate();
    });
  });

  const lightbox = document.getElementById("lightbox");
  const lightboxImage = document.getElementById("lightbox-image");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const briefingDialog = document.getElementById("briefing-dialog");
  const dialogs = [lightbox, briefingDialog].filter(Boolean);
  const previousFocus = new WeakMap();

  function openDialog(dialog, trigger) {
    if (!dialog || dialog.open) return;
    previousFocus.set(dialog, trigger || document.activeElement);
    dialog.showModal();
    document.body.classList.add("dialog-open");
  }
  dialogs.forEach((dialog) => {
    dialog.querySelectorAll("[data-close-dialog]").forEach((button) => {
      button.addEventListener("click", () => dialog.close());
    });
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (!dialogs.some((item) => item.open)) document.body.classList.remove("dialog-open");
      const trigger = previousFocus.get(dialog);
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    });
  });
  document.querySelectorAll("[data-lightbox]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      if (!lightbox || !lightboxImage || !lightboxCaption) return;
      lightboxImage.src = trigger.dataset.lightbox;
      lightboxImage.alt = trigger.querySelector("img")?.alt || "";
      lightboxCaption.textContent = trigger.dataset.caption || "";
      openDialog(lightbox, trigger);
      // Zoom out of the tapped card instead of the screen center.
      const rect = trigger.getBoundingClientRect();
      lightbox.style.setProperty("--ox", (rect.left + rect.width / 2 - lightbox.offsetLeft).toFixed(0) + "px");
      lightbox.style.setProperty("--oy", (rect.top + rect.height / 2 - lightbox.offsetTop).toFixed(0) + "px");
    });
  });
  document.querySelectorAll("[data-open-briefing]").forEach((trigger) => {
    trigger.addEventListener("click", () => openDialog(briefingDialog, trigger));
  });

  const briefingForm = document.getElementById("briefing-form");
  const briefingResult = document.getElementById("briefing-result");
  const messageField = document.getElementById("briefing-message");
  const copyButton = document.getElementById("copy-message");
  const copyFeedback = document.getElementById("copy-feedback");
  const formatInput = document.getElementById("briefing-format");
  const profileLink = document.getElementById("briefing-profile-link");
  let briefingProfile = profiles.ink;

  function updateBriefingProfile() {
    const key = String(formatInput?.value || "").toLowerCase().includes("tattoo") ? "ink" : "art";
    briefingProfile = profiles[key];
    if (profileLink) {
      profileLink.href = briefingProfile.href;
      profileLink.dataset.profile = key;
      const arrow = document.createElement("span");
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";
      profileLink.replaceChildren("Abrir " + briefingProfile.handle + " ", arrow);
    }
  }
  formatInput?.addEventListener("change", updateBriefingProfile);
  updateBriefingProfile();

  briefingForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(briefingForm);
    const name = String(formData.get("name") || "").trim();
    const idea = String(formData.get("idea") || "").trim();
    const nameInput = document.getElementById("briefing-name");
    const ideaInput = document.getElementById("briefing-idea");
    nameInput.setCustomValidity(name ? "" : "Digite seu nome.");
    ideaInput.setCustomValidity(idea.length >= 5 ? "" : "Conte um pouco mais sobre a sua ideia.");
    if (!briefingForm.reportValidity()) return;
    updateBriefingProfile();
    messageField.value = "Olá, " + ARTIST.name + "! Meu nome é " + name + ".\n\nQuero conversar sobre uma ideia.\nFormato que imaginei: " + formData.get("format") + ".\n\n" + idea + "\n\nPodemos conversar sobre as possibilidades?";
    briefingForm.hidden = true;
    briefingResult.hidden = false;
    copyFeedback.textContent = "Depois de copiar, envie a mensagem pelo Instagram " + briefingProfile.handle + ".";
    copyButton.focus({ preventScroll: true });
    briefingDialog.scrollTo({ top: 0, behavior: "instant" });
  });
  briefingForm?.addEventListener("input", (event) => {
    if (typeof event.target.setCustomValidity === "function") event.target.setCustomValidity("");
  });
  document.getElementById("edit-message")?.addEventListener("click", () => {
    briefingResult.hidden = true;
    briefingForm.hidden = false;
    document.getElementById("briefing-idea").focus();
  });

  copyButton?.addEventListener("click", async () => {
    let copied = false;
    copyButton.disabled = true;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(messageField.value);
        copied = true;
      }
    } catch {
      // Local files and denied clipboard access can use the selection fallback.
    }
    if (!copied) {
      messageField.focus();
      messageField.select();
      messageField.setSelectionRange(0, messageField.value.length);
      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      }
    }
    copyButton.disabled = false;
    copyFeedback.textContent = copied
      ? "Mensagem copiada. Agora é só colar na conversa com " + briefingProfile.handle + "."
      : "A mensagem está selecionada. Use Copiar no seu dispositivo ou Ctrl/Cmd + C e envie para " + briefingProfile.handle + ".";
    if (copied) copyButton.focus({ preventScroll: true });
  });
})();
