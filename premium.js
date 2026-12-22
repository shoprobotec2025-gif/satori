/* SATORI · Fase 4: preloader, cursor, botones magnéticos y galería horizontal. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const html = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = matchMedia("(max-width:820px), (hover:none)").matches;
  const finePointer = matchMedia("(hover:hover) and (pointer:fine)").matches;
  const DOF = reduce ? 0 : (isMobile ? .5 : 1);
  const blur = px => `blur(${(px * DOF).toFixed(1)}px)`;
  const money = n => "$" + n.toLocaleString("es-MX");
  const pid = id => String(id).padStart(2, "0");
  const go = () => window.__satoriGo && window.__satoriGo();

  /* ================= PRELOADER ================= */
  (function preloader() {
    const pre = $("#preloader");
    if (!pre) { go(); return; }
    const finish = () => { pre.remove(); html.classList.remove("locked"); if (window.lenis) window.lenis.start(); };
    let seen = false;
    try { seen = sessionStorage.getItem("satori-seen") === "1"; sessionStorage.setItem("satori-seen", "1"); } catch (e) {}

    // Visitas repetidas en la misma sesión o movimiento reducido: salida inmediata
    if (reduce || seen) {
      go();
      gsap.to(pre, { opacity: 0, duration: reduce ? .2 : .5, ease: "power1.out", onComplete: finish });
      return;
    }

    html.classList.add("locked");
    if (window.lenis) window.lenis.stop();
    const paths = pre.querySelectorAll(".d");
    const countEl = $("#plCount");
    const count = { v: 0 };
    const render = () => { countEl.textContent = String(Math.round(count.v)).padStart(3, "0"); };
    const loadImg = src => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = src; });
    const timeout = ms => new Promise(r => setTimeout(r, ms));
    const ready = Promise.race([
      Promise.all([document.fonts ? document.fonts.ready : null, loadImg(SCENES[0].img)]),
      timeout(4000)
    ]);

    gsap.set(paths, { strokeDasharray: 1, strokeDashoffset: 1 });
    const draw = gsap.timeline()
      .to(paths, { strokeDashoffset: 0, duration: 1.5, stagger: .11, ease: "power2.inOut" }, 0)
      .fromTo(".pl-brand", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .9, ease: "power3.out" }, .5)
      .to(count, { v: 90, duration: 1.9, ease: "power2.inOut", onUpdate: render }, 0);

    Promise.all([draw.then(), ready]).then(() => {
      gsap.timeline({ onComplete: finish })
        .to(count, { v: 100, duration: .35, ease: "power1.out", onUpdate: render })
        .to(".pl-bouquet", { scale: 1.06, opacity: 0, duration: .6, ease: "power2.in" }, "+=.1")
        .to([".pl-brand", ".pl-count"], { y: -24, opacity: 0, duration: .5, stagger: .05, ease: "power2.in" }, "<")
        .add(go, "-=.15")                                   // el hero empieza mientras sube la cortina
        .to(pre, { yPercent: -100, duration: 1.05, ease: "expo.inOut" }, "-=.25");
    });
  })();

  /* ================= CURSOR (solo desktop) ================= */
  if (finePointer && !reduce) {
    const c = $("#cursor"), label = c.firstElementChild;
    html.classList.add("has-cursor");
    gsap.set(c, { xPercent: -50, yPercent: -50, scale: .18, opacity: 0 });
    const xTo = gsap.quickTo(c, "x", { duration: .35, ease: "power3" });
    const yTo = gsap.quickTo(c, "y", { duration: .35, ease: "power3" });
    let state = "", visible = false;
    const setState = (s, text) => {
      if (s === state) return;
      state = s;
      c.dataset.state = s;
      if (text) label.textContent = text;
      gsap.to(c, { scale: s === "view" ? 1 : s === "link" ? .42 : .18, duration: .45, ease: "expo.out", overwrite: "auto" });
      gsap.to(label, { opacity: s === "view" ? 1 : 0, scale: s === "view" ? 1 : .6, duration: .3, overwrite: "auto" });
    };
    addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      xTo(e.clientX); yTo(e.clientY);
      if (!visible) { visible = true; gsap.set(c, { x: e.clientX, y: e.clientY }); gsap.to(c, { opacity: 1, duration: .3 }); }
    }, { passive: true });
    html.addEventListener("mouseleave", () => { visible = false; gsap.to(c, { opacity: 0, duration: .3 }); });
    document.addEventListener("pointerover", e => {
      const t = e.target;
      if (t.closest(".card .ph, .feat-ph, .pg-ph")) setState("view", "Ver");
      else if (t.closest("#sheetBg")) setState("view", "Cerrar");
      else if (t.closest("a, button, [role='button'], .chip")) setState("link");
      else setState("idle");
    });
    addEventListener("pointerdown", () => gsap.to(c, { scale: "*=0.85", duration: .15, yoyo: true, repeat: 1 }));
  }

  /* ================= BOTONES MAGNÉTICOS ================= */
  if (finePointer && !reduce) {
    document.querySelectorAll(".nav-cta, .nav-cart, .hero-actions .btn, .contact .btn.big, #sheetAdd, #drawerSend")
      .forEach(el => {
        el.classList.add("magnetic");
        el.addEventListener("pointermove", e => {
          const r = el.getBoundingClientRect();
          gsap.to(el, { x: (e.clientX - (r.left + r.width / 2)) * .35, y: (e.clientY - (r.top + r.height / 2)) * .45,
            duration: .5, ease: "power3.out", overwrite: "auto" });
        });
        el.addEventListener("pointerleave", () => gsap.to(el, { x: 0, y: 0, duration: 1, ease: "elastic.out(1, .32)", overwrite: "auto" }));
      });
  }

  /* ================= GALERÍA HORIZONTAL (colección destacada) ================= */
  const track = $("#featTrack");
  const featured = PRODUCTS.filter(p => p.cat === "luxury");
  const tints = ["#f7dfe5", "#efe4ff", "#fff1d6", "#e6f3ea", "#ffe3d8"];
  track.innerHTML = featured.map((p, i) => `
    <article class="feat">
      <figure class="feat-ph" style="--tint:${tints[i % tints.length]}" role="button" tabindex="0" data-id="${p.id}" aria-label="Ver ficha de ${p.name}">
        <picture>
          <source type="image/avif" srcset="assets/sm/p${pid(p.id)}.avif 600w" sizes="(max-width:820px) 80vw, 36vw">
          <source type="image/webp" srcset="assets/sm/p${pid(p.id)}.webp 600w, assets/p${pid(p.id)}.webp 1000w" sizes="(max-width:820px) 80vw, 36vw">
          <img loading="lazy" decoding="async" width="600" height="800" src="assets/p${pid(p.id)}.webp" alt="Ramo ${p.name}">
        </picture>
      </figure>
      <div class="feat-info">
        <span class="feat-n">${String(i + 1).padStart(2, "0")} / ${String(featured.length).padStart(2, "0")}</span>
        <h3>${p.name}</h3>
        <p>${p.tag} · ${p.from ? "desde " : ""}${money(p.price)}</p>
      </div>
    </article>`).join("");

  const openFrom = ph => window.SatoriUI && window.SatoriUI.openSheet(+ph.dataset.id, ph);
  track.addEventListener("click", e => { const ph = e.target.closest(".feat-ph"); if (ph) openFrom(ph); });
  track.addEventListener("keydown", e => {
    const ph = e.target.closest(".feat-ph");
    if (ph && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openFrom(ph); }
  });

  // título por palabras, igual que los demás títulos del sitio
  const st = new SplitText("#featTitle", { type: "words" });
  gsap.from(st.words, { yPercent: 90, opacity: 0, rotate: 4, duration: 1, stagger: .08, ease: "expo.out",
    scrollTrigger: { trigger: "#featTitle", start: "top 85%" } });

  const mm = gsap.matchMedia();
  // Desktop: la sección se fija y el scroll vertical mueve la galería en horizontal
  mm.add("(min-width: 821px) and (prefers-reduced-motion: no-preference)", () => {
    const sec = $("#destacados");
    sec.classList.add("is-pinned");
    const dist = () => track.scrollWidth - document.documentElement.clientWidth;
    // el ramo del centro queda al frente; los laterales, apenas más chicos y tenues
    const panels = gsap.utils.toArray(".feat");
    const phs = panels.map(p => p.querySelector(".feat-ph"));
    const focusAll = () => {
      const tx = gsap.getProperty(track, "x"), mid = innerWidth / 2;
      panels.forEach((p, i) => {
        const c = p.offsetLeft + p.offsetWidth / 2 + tx;
        const d = Math.min(1, Math.abs(c - mid) / (mid * .9));        // 0 en el centro, 1 en el borde
        gsap.set(phs[i], { scale: 1 - .06 * d * d, opacity: 1 - .3 * d * d });   // sin desenfoque: todos los ramos se ven
      });
    };
    const h = gsap.to(track, {
      x: () => -dist(), ease: "none", onUpdate: focusAll,
      scrollTrigger: { trigger: sec, start: "top top", end: () => "+=" + dist(), pin: true, scrub: 1,
        invalidateOnRefresh: true, anticipatePin: 1 }
    });
    gsap.utils.toArray(".feat").forEach(panel => {
      const ph = panel.querySelector(".feat-ph"), img = panel.querySelector("img");
      const st = { containerAnimation: h, trigger: panel, start: "left right", end: "right left", scrub: true };
      // parallax interno de la foto
      gsap.fromTo(img, { xPercent: -7, scale: 1.18 }, { xPercent: 7, scale: 1.06, ease: "none", scrollTrigger: st });
    });
    // teclado: al enfocar un ramo fuera de vista, el scroll lleva la galería hasta él
    const onFocus = e => {
      const panel = e.target.closest(".feat"); if (!panel) return;
      const t = h.scrollTrigger;
      const x = Math.max(0, Math.min(dist(), panel.offsetLeft + panel.offsetWidth / 2 - innerWidth / 2));
      const y = t.start + x;
      if (window.lenis) window.lenis.scrollTo(y, { duration: .8 }); else scrollTo(0, y);
    };
    track.addEventListener("focusin", onFocus);
    ScrollTrigger.addEventListener("refresh", focusAll);
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    focusAll();
    return () => {
      sec.classList.remove("is-pinned");
      track.removeEventListener("focusin", onFocus);
      ScrollTrigger.removeEventListener("refresh", focusAll);
      gsap.set(phs, { clearProps: "scale,opacity" });
    };
  });
})();
