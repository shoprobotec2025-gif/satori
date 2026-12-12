/* SATORI · capa cinematográfica (scroll suave + video de hero). Se carga después de app.js. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Lenis: scroll suave sincronizado con ScrollTrigger ---------- */
  if (!reduce && window.Lenis) {
    const lenis = new Lenis({
      duration: 1.15,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // expo.out
      anchors: false,         // los enlaces internos los maneja ui.js (cortina o deslizamiento)
      smoothWheel: true,
      syncTouch: false        // en móvil se respeta el scroll nativo
    });
    window.lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    // al filtrar el catálogo cambia la altura: recalcular límites
    ScrollTrigger.addEventListener("refresh", () => lenis.resize());
  }

  /* ---------- Hero con video (si existe) ---------- */
  const src = window.HERO_VIDEO;
  if (src && !reduce) {
    const bg = document.getElementById("heroBg");
    const v = document.createElement("video");
    Object.assign(v, { src, muted: true, loop: true, playsInline: true, autoplay: true, preload: "auto" });
    v.setAttribute("aria-hidden", "true");
    v.className = "hero-video";
    v.addEventListener("canplay", () => {
      document.getElementById("hero").classList.add("has-video");
      gsap.fromTo(v, { opacity: 0, scale: 1.06 },
        { opacity: 1, scale: 1, duration: 2, ease: "power2.inOut" });
    }, { once: true });
    v.addEventListener("error", () => v.remove(), { once: true });
    bg.after(v);
  }
})();
