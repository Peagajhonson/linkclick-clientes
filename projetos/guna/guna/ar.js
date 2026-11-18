// Guna · realidade aumentada em três caminhos, do melhor para o mais simples:
// 1) WebXR (Android/Chrome): acha a mesa, põe o item em TAMANHO REAL e deixa montar o lanche ao vivo (camadas caindo na mesa).
// 2) Quick Look (iPhone/iPad): gera o USDZ do item na hora, com a escala travada em 1:1.
// 3) Modo câmera (qualquer aparelho): o 3D por cima da câmera, arrastável, como prévia de tamanho.
import { THREE, CM, studio } from "./engine3d.js";

const UA = navigator.userAgent;
export const AR = {
  async caps() {
    const c = { webxr: false, quicklook: false, android: /Android/i.test(UA), camera: !!navigator.mediaDevices?.getUserMedia, inApp: /Instagram|FBAN|FBAV|WhatsApp|Line\//i.test(UA) };
    try { c.webxr = !!(navigator.xr && (await navigator.xr.isSessionSupported("immersive-ar"))); } catch {}
    const a = document.createElement("a"); c.quicklook = !!a.relList?.supports?.("ar");
    // iPadOS se apresenta como Mac: Quick Look existe mesmo assim
    if (!c.quicklook && (/iP(hone|ad|od)/.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1))) c.quicklook = true;
    c.mobile = c.android || c.quicklook || /Mobi/i.test(UA);
    // o melhor caminho para "ver na mesa": Android → Scene Viewer (app do Google, funciona até dentro do Instagram/WhatsApp),
    // iPhone → Quick Look, PC → QR para abrir no celular
    c.best = c.android ? "scene" : c.quicklook ? "ios" : c.mobile && c.camera ? "cam" : "qr";
    return c;
  },

  // ---------------------------------------------------------------- 0) Android: Scene Viewer (GLB pronto no servidor, escala travada 1:1)
  sceneViewer(glbUrl, title, fallbackUrl) {
    const abs = new URL(glbUrl, location.href).href;
    const p = new URLSearchParams({ file: abs, mode: "ar_preferred", resizable: "false", title, disable_occlusion: "false" });
    const fb = fallbackUrl || location.href.split("#")[0] + "#ar-sem-app";
    location.href = `intent://arvr.google.com/scene-viewer/1.0?${p}#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(fb)};end;`;
  },

  // ---------------------------------------------------------------- PC: QR para abrir o mesmo item no celular
  _qrLib: null,
  async qrSvg(text, px = 6) {
    if (!window.qrcode) {
      this._qrLib ||= new Promise((res, rej) => { const s = document.createElement("script"); s.src = "vendor/qrcode.js"; s.onload = res; s.onerror = rej; document.head.append(s); });
      await this._qrLib;
    }
    const q = window.qrcode(0, "M"); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: px, margin: 2, scalable: true });
  },

  // ---------------------------------------------------------------- 1) WebXR
  async webxr(obj, ui) {
    // ui: { overlay: HTMLElement (vira dom-overlay), onPlaced(), onEnd(), status(txt) }
    const canvas = document.createElement("canvas");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(devicePixelRatio); renderer.xr.enabled = true; renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera();
    studio(renderer, scene, 0.7);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(0.3, 1, 0.2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -0.35, right: 0.35, top: 0.35, bottom: -0.35, near: 0.05, far: 3 }); scene.add(sun); scene.add(sun.target);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.ShadowMaterial({ opacity: 0.35 })); shadow.rotation.x = -Math.PI / 2; shadow.receiveShadow = true;
    // mira: anel amarelo Guna
    const ret = new THREE.Mesh(new THREE.RingGeometry(5 * CM, 6 * CM, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfcd90c, transparent: true, opacity: 0.9 }));
    ret.matrixAutoUpdate = false; ret.visible = false; scene.add(ret);
    const anchor = new THREE.Group(); anchor.visible = false; scene.add(anchor); anchor.add(shadow);
    const oldParent = obj.parent, oldPos = obj.position.clone(), oldRot = obj.rotation.clone();
    anchor.add(obj); obj.position.set(0, 0, 0);
    const session = await navigator.xr.requestSession("immersive-ar", { requiredFeatures: ["hit-test", "local-floor"].slice(0, 1), optionalFeatures: ["dom-overlay", "local-floor", "light-estimation"], domOverlay: ui.overlay ? { root: ui.overlay } : undefined });
    renderer.xr.setReferenceSpaceType("local");
    await renderer.xr.setSession(session);
    const ref = await session.requestReferenceSpace("viewer");
    const hitSrc = await session.requestHitTestSource({ space: ref });
    let placed = false, last = performance.now();
    // toques na interface por cima não contam como "colocar na mesa"
    ui.overlay?.addEventListener("beforexrselect", (e) => { if (e.target.closest("button,input,label,.ar-ui")) e.preventDefault(); });
    session.addEventListener("select", () => {
      if (!ret.visible) return;
      anchor.position.setFromMatrixPosition(ret.matrix); anchor.visible = true;
      // de frente para quem está olhando
      const camPos = new THREE.Vector3().setFromMatrixPosition(renderer.xr.getCamera().matrixWorld);
      anchor.rotation.y = Math.atan2(camPos.x - anchor.position.x, camPos.z - anchor.position.z);
      sun.target.position.copy(anchor.position); sun.position.copy(anchor.position).add(new THREE.Vector3(0.3, 1, 0.2));
      if (!placed) { placed = true; ui.onPlaced?.(); } else ui.status?.("Movido. Toque na mesa de novo para mudar de lugar.");
    });
    // girar o item com um dedo arrastando na tela (pela camada de interface)
    let drag = null;
    ui.overlay?.addEventListener("touchstart", (e) => { if (e.target.closest("button,input,.ar-ui")) return; drag = e.touches[0].clientX; }, { passive: true });
    ui.overlay?.addEventListener("touchmove", (e) => { if (drag == null || !placed) return; const x = e.touches[0].clientX; anchor.rotation.y += (x - drag) * 0.01; drag = x; }, { passive: true });
    ui.overlay?.addEventListener("touchend", () => (drag = null));
    renderer.setAnimationLoop((t, frame) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      obj.traverse((o) => o.tick?.(dt)); ui.tick?.(dt);
      if (frame) {
        const hits = frame.getHitTestResults(hitSrc);
        if (hits.length) { const pose = hits[0].getPose(renderer.xr.getReferenceSpace()); ret.visible = true; ret.matrix.fromArray(pose.transform.matrix); if (!placed) ui.status?.("Mesa encontrada! Toque para colocar."); }
        else { ret.visible = false; if (!placed) ui.status?.("Aponte para a mesa e mova o celular devagar…"); }
        ret.material.opacity = placed ? 0.25 : 0.9;
      }
      renderer.render(scene, cam);
    });
    const end = () => { renderer.setAnimationLoop(null); hitSrc.cancel?.(); anchor.remove(obj); if (oldParent) { oldParent.add(obj); obj.position.copy(oldPos); obj.rotation.copy(oldRot); } renderer.dispose(); ui.onEnd?.(); };
    session.addEventListener("end", end);
    return { end: () => session.end() };
  },

  // ---------------------------------------------------------------- 2) Quick Look (USDZ gerado na hora, escala travada)
  _usdzCache: new WeakMap(),
  async usdz(obj) {
    const { USDZExporter } = await import("./vendor/three/exporters/USDZExporter.js");
    const scene = new THREE.Scene(); const clone = obj.clone(true); clone.position.set(0, 0, 0); clone.rotation.set(0, 0, 0); scene.add(clone);
    clone.traverse((o) => { o.userData = {}; });
    // o exportador só entende MeshStandardMaterial
    clone.traverse((o) => { if (o.isMesh && !o.material.isMeshStandardMaterial) o.visible = false; });
    const data = await new USDZExporter().parseAsync(scene, { quickLookCompatible: true });
    return URL.createObjectURL(new Blob([data], { type: "model/vnd.usdz+zip" }));
  },
  async prepareQuickLook(obj, key) {
    // gerar ANTES do toque: o iOS só abre o Quick Look se o clique for síncrono ao gesto
    const url = await this.usdz(obj);
    if (this._last) URL.revokeObjectURL(this._last);
    this._last = url; this._key = key;
    return url;
  },
  openQuickLook(url, title = "Guna") {
    const a = document.createElement("a"); a.rel = "ar";
    a.href = url + "#allowsContentScaling=0&checkoutTitle=" + encodeURIComponent(title);
    const img = document.createElement("img"); img.alt = ""; a.appendChild(img); // o Safari exige uma <img> filha
    document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000);
  },

  // ---------------------------------------------------------------- 3) Modo câmera (prévia: sem rastreio de superfície)
  async camera(obj, host, ui = {}) {
    const video = document.createElement("video"); video.playsInline = true; video.muted = true; video.className = "cam-video";
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
    video.srcObject = stream; await video.play();
    const canvas = document.createElement("canvas"); canvas.className = "cam-3d";
    host.prepend(canvas); host.prepend(video);
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true;
    const scene = new THREE.Scene(); studio(r, scene, 0.7); scene.add(new THREE.HemisphereLight(0xffffff, 0x555555, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(0.2, 1, 0.5); sun.castShadow = true; scene.add(sun);
    // câmera de celular típica: ~63° na vertical; item a 35 cm, mesa 22 cm abaixo dos olhos → tamanho na tela próximo do real
    const cam = new THREE.PerspectiveCamera(63, 1, 0.01, 10); cam.position.set(0, 0.22, 0.35); cam.lookAt(0, 0.02, 0);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.4 })); shadow.rotation.x = -Math.PI / 2; shadow.receiveShadow = true; scene.add(shadow);
    const g = new THREE.Group(); scene.add(g);
    const oldParent = obj.parent, oldPos = obj.position.clone(); g.add(obj); obj.position.set(0, 0, 0);
    let last = performance.now(), raf, drag = null;
    const size = () => { const w = host.clientWidth, h = host.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    size(); const ro = new ResizeObserver(size); ro.observe(host);
    canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (e.shiftKey || e.pointerType === "mouse" && e.buttons === 2) g.rotation.y += dx * 0.01; else { g.position.x += dx * 0.0006; g.position.z += dy * 0.0009; } drag = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener("pointerup", () => (drag = null));
    const loop = (t) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; obj.traverse((o) => o.tick?.(dt)); ui.tick?.(dt); g.rotation.y += ui.spin ? dt * 0.4 : 0; r.render(scene, cam); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return {
      group: g,
      end: () => { cancelAnimationFrame(raf); ro.disconnect(); stream.getTracks().forEach((t) => t.stop()); g.remove(obj); if (oldParent) { oldParent.add(obj); obj.position.copy(oldPos); } r.dispose(); video.remove(); canvas.remove(); },
    };
  },
};
