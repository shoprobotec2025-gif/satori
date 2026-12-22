/* SATORI · Fase 3: ficha de producto, carrito, vuelo al carrito y transiciones.
   La lógica del carrito vive en cart.js (window.SatoriCart); aquí solo va la parte visual. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = matchMedia("(max-width:820px), (hover:none)").matches;
  const DOF = reduce ? 0 : (isMobile ? .5 : 1);
  const blur = px => `blur(${(px * DOF).toFixed(1)}px)`;
  const Cart = window.SatoriCart;
  const byId = id => PRODUCTS.find(p => p.id === +id);
  const pid = id => String(id).padStart(2, "0");
  const money = n => "$" + n.toLocaleString("es-MX");
  const waText = t => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(t)}`;
  const html = document.documentElement;
  const PETALS = ["#e8728f", "#ff9aa8", "#c2203f", "#e9c46a", "#fbf5ef"];

  const lockScroll = on => {
    const l = window.lenis;
    if (l) on ? l.stop() : l.start();
    html.classList.toggle("locked", on);
    // con un diálogo abierto, el contenido de fondo no recibe foco ni clicks
    document.querySelector("main").inert = on;
  };

  /* Foco atrapado dentro del diálogo abierto (accesibilidad) */
  const trap = (root, e) => {
    const f = [...root.querySelectorAll("button, a[href], [tabindex]:not([tabindex='-1'])")]
      .filter(el => !el.disabled && el.getClientRects().length > 0);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  /* ================= FICHA DE PRODUCTO ================= */
  const sheet = $("#sheet"), sheetBg = $("#sheetBg"), fig = $("#sheetFig"), sImg = $("#sheetImg");
  const info = $("#sheetInfo"), closeBtn = $("#sheetClose");
  let current = null, srcPh = null, qty = 1, busy = false, lastFocus = null, nameSplit = null;

  const setQty = n => {
    qty = Math.max(1, Math.min(99, n)); $("#qtyVal").textContent = qty; updateSheetWa();
    if (current) $("#sheetTotal").textContent = money(current.price * qty);
  };
  function updateSheetWa() {
    const p = current; if (!p) return;
    $("#sheetWa").href = waText(`Hola Satori, me interesa el ramo ${p.name} (${p.from ? "desde " : ""}${money(p.price)})${qty > 1 ? ` · cantidad: ${qty}` : ""} 🌸`);
  }
  $("#qtyMinus").onclick = () => setQty(qty - 1);
  $("#qtyPlus").onclick = () => setQty(qty + 1);

  const catName = k => (CATS.find(c => c[0] === k) || [k, k])[1];
  let switched = false, openTl = null;
  function fill(p, tint) {
    $("#sheetTag").textContent = p.tag;
    $("#sheetRef").textContent = "Ref. SAT-" + pid(p.id);
    $("#sheetCat").textContent = catName(p.cat);
    const more = PRODUCTS.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4);
    $("#sheetMoreBox").hidden = !more.length;
    $("#sheetMore").innerHTML = more.map(x => `<button type="button" class="sm-item" data-id="${x.id}" aria-label="Ver ${x.name}">
        <img src="assets/sm/p${pid(x.id)}.webp" width="600" height="800" alt="" loading="lazy" decoding="async">
        <span>${x.name}</span><b>${money(x.price)}</b></button>`).join("");
    $("#sheetName").textContent = p.name;
    $("#sheetDesc").textContent = p.desc;
    $("#sheetSize").textContent = p.size;
    $("#sheetPrice").innerHTML = (p.from ? "<small>desde</small> " : "") + money(p.price);
    sImg.alt = "Ramo " + p.name;
    fig.style.setProperty("--tint", tint || getComputedStyle(srcPh).getPropertyValue("--tint") || "#f7dfe5");
    setQty(1);
    info.scrollTop = 0;
  }

  /* cambiar a otro ramo de la misma colección sin cerrar la ficha */
  function switchTo(id) {
    const p = byId(id); if (!p || busy || !current) return;
    busy = true; switched = true;
    const panel = $("#sheetPanel");
    const swap = () => {
      current = p;
      if (nameSplit) { nameSplit.revert(); nameSplit = null; }
      fill(p, fig.style.getPropertyValue("--tint"));
      sImg.src = `assets/p${pid(p.id)}.webp`;
      panel.scrollTo({ top: 0 });
    };
    if (reduce) { swap(); busy = false; return; }
    const kids = [...info.children];
    gsap.timeline({ onComplete: () => { busy = false; } })
      .to([sImg, ...kids], { opacity: 0, y: 12, duration: .28, stagger: .015, ease: "power2.in" })
      .add(() => { swap(); return sImg.decode ? sImg.decode().catch(() => {}) : null; })
      .fromTo(sImg, { opacity: 0, scale: 1.04, y: 0 }, { opacity: 1, scale: 1, duration: .6, ease: "power3.out" }, "+=.05")
      .fromTo(kids, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .5, stagger: .04, ease: "power3.out" }, "<.1");
  }
  $("#sheetMore").addEventListener("click", e => { const b = e.target.closest(".sm-item"); if (b) switchTo(+b.dataset.id); });

  /* Transición compartida: una copia de la foto viaja entre la tarjeta y la ficha.
     Se anima el recorte visible (clip) y la posición real de la imagen dentro de él,
     así el encuadre pasa de forma continua del de la tarjeta al de la ficha (solo transform). */
  const rectOf = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  function makeGhost(clip, img, src, radius) {
    const g = document.createElement("div");
    g.className = "flip-ghost";
    g.style.cssText = `left:${clip.x}px;top:${clip.y}px;width:${clip.w}px;height:${clip.h}px;border-radius:${radius}px;background:${fig.style.getPropertyValue("--tint")}`;
    const im = new Image(); im.src = src; im.alt = "";
    im.style.cssText = `left:${img.x - clip.x}px;top:${img.y - clip.y}px;width:${img.w}px;height:${img.h}px`;
    g.appendChild(im);
    document.body.appendChild(g);
    return g;
  }
  function flyGhost(g, from, to, r0, r1, opts) {
    const sx = to.clip.w / from.clip.w, sy = to.clip.h / from.clip.h;
    // caja de la imagen en coordenadas locales del contenedor (antes y después)
    const L0 = { x: from.img.x - from.clip.x, y: from.img.y - from.clip.y, w: from.img.w, h: from.img.h };
    const L1 = { x: (to.img.x - to.clip.x) / sx, y: (to.img.y - to.clip.y) / sy, w: to.img.w / sx, h: to.img.h / sy };
    const o = { duration: .85, ease: "power3.inOut", ...opts };
    return gsap.timeline()
      .fromTo(g, { borderRadius: `${r0}px` }, { x: to.clip.x - from.clip.x, y: to.clip.y - from.clip.y, scaleX: sx, scaleY: sy,
        borderRadius: `${r1 / sx}px / ${r1 / sy}px`, ...o }, 0)
      .to(g.firstChild, { x: L1.x - L0.x, y: L1.y - L0.y, scaleX: L1.w / L0.w, scaleY: L1.h / L0.h, ...o }, 0);
  }

  function openSheet(id, ph) {
    if (busy || current) return;
    const p = byId(id); if (!p) return;
    busy = true; current = p; srcPh = ph; switched = false; lastFocus = document.activeElement;
    if (nameSplit) { nameSplit.revert(); nameSplit = null; }
    fill(p);
    const cardImg = ph.querySelector("img");
    const card = ph.closest(".card");
    if (card) gsap.set(card, { rotationX: 0, rotationY: 0 });          // sin inclinación al medir
    const lowSrc = cardImg.currentSrc || cardImg.src;
    sImg.src = lowSrc;
    const hi = new Image(); hi.src = `assets/p${pid(p.id)}.webp`;
    const hiReady = hi.decode().then(() => true).catch(() => false);

    const from = { clip: rectOf(ph), img: rectOf(cardImg) };
    sheet.hidden = false;
    html.classList.add("sheet-open");
    lockScroll(true);
    $("#sheetPanel").focus({ preventScroll: true });   // el foco entra al diálogo desde el inicio
    nameSplit = new SplitText("#sheetName", { type: "lines", mask: "lines" });
    const parts = [$(".sheet-top"), $("#sheetDesc"), $(".sheet-feats"), $(".sheet-buy"), $(".sheet-actions"), $(".sheet-note"), $("#sheetMoreBox")];
    const swapHi = () => hiReady.then(ok => { if (ok && current === p) sImg.src = hi.src; });

    if (reduce) {
      gsap.set([sheetBg, fig, info, closeBtn], { opacity: 1, clearProps: "clipPath" });
      swapHi(); busy = false; closeBtn.focus(); return;
    }

    const to = { clip: rectOf(fig), img: rectOf(sImg) };
    const ox = from.clip.x + from.clip.w / 2, oy = from.clip.y + from.clip.h / 2;
    const ghost = makeGhost(from.clip, from.img, lowSrc, 26);
    gsap.set(fig, { visibility: "hidden" });
    gsap.set(ph, { visibility: "hidden" });

    openTl = gsap.timeline({ onComplete: () => { openTl = null; gsap.set(fig, { visibility: "visible" }); ghost.remove(); swapHi(); busy = false; closeBtn.focus(); } })
      // la nueva "página" se abre en círculo desde el ramo
      .fromTo(sheetBg, { clipPath: `circle(0% at ${ox}px ${oy}px)` },
        { clipPath: `circle(150% at ${ox}px ${oy}px)`, duration: .9, ease: "power2.inOut" }, 0)
      .add(flyGhost(ghost, from, to, 26, 22), 0)
      // texto: se desliza suave hacia su lugar (sin desenfoque)
      .fromTo(nameSplit.lines, { yPercent: 100 }, { yPercent: 0, duration: .9, stagger: .08, ease: "power3.out" }, .45)
      .fromTo(parts, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .7, stagger: .06, ease: "power3.out" }, .5)
      .fromTo(closeBtn, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .5, ease: "power2.out" }, .7);
  }

  function closeSheet(then) {
    if (openTl) openTl.progress(1);        // cerrar durante la apertura: termina la apertura al instante
    if (busy || !current) return;
    busy = true;
    const ph = srcPh;
    const done = () => {
      sheet.hidden = true;
      html.classList.remove("sheet-open");
      gsap.set(ph, { visibility: "visible" });
      gsap.set([info.children, closeBtn, fig, sImg], { clearProps: "all" });
      current = null; busy = false; srcPh = null; lockScroll(false);
      if (typeof then === "function") then();
      else if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
      else { const b = document.getElementById("bookNext"); if (b) b.focus({ preventScroll: true }); }
    };
    if (reduce) { done(); return; }
    const toClip = rectOf(ph);
    const visible = !switched && toClip.y + toClip.h > 0 && toClip.y < innerHeight && ph.getClientRects().length > 0;
    const ox = toClip.x + toClip.w / 2, oy = toClip.y + toClip.h / 2;
    const tl = gsap.timeline({ onComplete: done });
    tl.to([...info.children, closeBtn], { y: 10, opacity: 0, duration: .3, stagger: .02, ease: "power2.in" }, 0);
    if (visible) {
      const from = { clip: rectOf(fig), img: rectOf(sImg) };
      const to = { clip: toClip, img: rectOf(ph.querySelector("img")) };
      const ghost = makeGhost(from.clip, from.img, sImg.currentSrc || sImg.src, 22);
      gsap.set(fig, { visibility: "hidden" });
      tl.add(flyGhost(ghost, from, to, 22, 26, { duration: .8 }), .1)
        .add(() => { gsap.set(ph, { visibility: "visible" }); ghost.remove(); }, .9);
    } else {
      tl.to(fig, { opacity: 0, scale: .96, duration: .45, ease: "power2.in" }, 0);
    }
    tl.to(sheetBg, { clipPath: `circle(0% at ${ox}px ${oy}px)`, duration: .8, ease: "power2.inOut" }, .15);
  }

  document.getElementById("grid").addEventListener("click", e => {
    const add = e.target.closest(".add");
    if (add) { const card = add.closest(".card"); addToCart(+add.dataset.id, 1, card.querySelector(".ph")); return; }
    if (e.target.closest(".buy")) return; // "Pedir" sigue abriendo WhatsApp como antes
    const t = e.target.closest(".ph, h3");
    if (t) openSheet(+t.dataset.id, t.closest(".card").querySelector(".ph"));
  });
  document.getElementById("grid").addEventListener("keydown", e => {
    const ph = e.target.closest(".ph");
    if (ph && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openSheet(+ph.dataset.id, ph); }
  });
  closeBtn.onclick = () => closeSheet();
  sheetBg.onclick = () => closeSheet();
  $("#sheetAdd").onclick = () => { if (current) addToCart(current.id, qty, fig); };

  /* ================= CARRITO: vuelo, rebote y pétalos ================= */
  const cartBtn = $("#navCart"), countEl = $("#cartCount");
  let inFlight = 0;
  const showCount = () => {
    const n = Cart.count();
    countEl.textContent = n;
    cartBtn.classList.toggle("has", n > 0);
    cartBtn.setAttribute("aria-label", `Abrir carrito (${n} artículos)`);
  };

  function addToCart(id, n, fromEl) {
    const before = Cart.count();
    if (reduce || !fromEl) { Cart.add(id, n); showCount(); if (!reduce && Cart.count() > before) bump(); return; }
    Cart.add(id, n);
    if (Cart.count() === before) { gsap.fromTo(cartBtn, { x: -4 }, { x: 0, duration: .5, ease: "elastic.out(1, .3)" }); return; } // límite de 99
    inFlight++;
    const a = fromEl.getBoundingClientRect(), b = cartBtn.getBoundingClientRect();
    const w = Math.min(a.width * .55, 150), h = w * 1.25;
    const fly = new Image();
    fly.src = `assets/sm/p${pid(id)}.webp`; fly.alt = ""; fly.className = "fly";
    fly.style.cssText = `left:${a.left + a.width / 2 - w / 2}px;top:${a.top + a.height / 2 - h / 2}px;width:${w}px;height:${h}px`;
    document.body.appendChild(fly);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    gsap.timeline({ onComplete: () => { fly.remove(); inFlight--; bump(); burst(b); } })
      .fromTo(fly, { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, duration: .25, ease: "back.out(2)" }, 0)
      .to(fly, { x: dx, duration: .85, ease: "power1.inOut" }, .15)       // horizontal lineal…
      .to(fly, { y: dy, duration: .85, ease: "back.in(1.6)" }, .15)       // …vertical con impulso = arco
      .to(fly, { scale: .14, rotate: 28, duration: .85, ease: "power2.in" }, .15)
      .to(fly, { opacity: 0, duration: .12 }, .9);
  }

  function bump() {
    if (!inFlight) showCount();
    gsap.timeline()
      .to(cartBtn, { scale: 1.32, duration: .14, ease: "power2.out" })
      .to(cartBtn, { scale: 1, duration: .8, ease: "elastic.out(1, .35)" });
    gsap.fromTo(countEl, { scale: .4 }, { scale: 1, duration: .6, ease: "back.out(3)" });
  }

  function burst(r) {
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const n = isMobile ? 10 : 18;
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.className = "burst-petal";
      p.style.cssText = `left:${cx}px;top:${cy}px;background:${PETALS[i % PETALS.length]};--s:${7 + (i * 5) % 8}px`;
      document.body.appendChild(p);
      const ang = (i / n) * Math.PI * 2 + Math.sin(i * 7.3) * .4;
      const dist = 40 + (i * 37) % 60;
      gsap.timeline({ onComplete: () => p.remove() })
        .fromTo(p, { x: 0, y: 0, scale: 0, rotate: i * 40 },
          { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist * .7 - 20, scale: 1, rotate: "+=120", duration: .45, ease: "power3.out" })
        .to(p, { y: "+=" + (120 + (i * 23) % 90), x: "+=" + Math.sin(i) * 30, rotate: "+=200", opacity: 0, duration: 1.1, ease: "power1.in" });
    }
  }

  /* ================= PANEL DEL CARRITO ================= */
  const drawer = $("#drawer"), dPanel = $("#drawerPanel"), dBg = $("#drawerBg"), list = $("#drawerList");
  let drawerOpen = false, dBusy = false, dFocus = null;

  function render(snap) {
    const items = Cart.items();
    if (!inFlight) showCount();
    list.innerHTML = items.map(it => `
      <li data-id="${it.id}">
        <img src="${it.img}" alt="" loading="lazy">
        <div class="di-info">
          <strong>${it.name}</strong>
          <span>${it.from ? "desde " : ""}${money(it.price)} c/u</span>
          <div class="di-qty">
            <button type="button" data-act="minus" aria-label="Quitar uno de ${it.name}">−</button>
            <output>${it.qty}</output>
            <button type="button" data-act="plus" aria-label="Agregar uno de ${it.name}">+</button>
          </div>
        </div>
        <div class="di-side">
          <b>${it.from ? "<small>desde</small> " : ""}${money(it.subtotal)}</b>
          <button type="button" class="di-remove" data-act="remove" aria-label="Quitar ${it.name} del carrito">Quitar</button>
        </div>
      </li>`).join("");
    const empty = !items.length;
    $("#drawerEmpty").hidden = !empty;
    $("#drawerFoot").hidden = empty;
    $("#drawerTotal").textContent = money(Cart.total());
    $("#drawerHint").textContent = Cart.hasFromPrices() ? "Algunos precios son \"desde\": te confirmamos el total por WhatsApp." : "";
    const link = Cart.waLink();
    $("#drawerSend").href = link || "#";
  }
  Cart.subscribe(render);
  render();

  list.addEventListener("click", e => {
    const b = e.target.closest("button[data-act]"); if (!b) return;
    const id = +b.closest("li").dataset.id;
    const it = Cart.items().find(x => x.id === id); if (!it) return;
    const act = b.dataset.act;
    const idx = [...list.children].indexOf(b.closest("li"));
    if (act === "plus") Cart.setQty(id, it.qty + 1);
    if (act === "minus") Cart.setQty(id, it.qty - 1);
    if (act === "remove") Cart.remove(id);       // el enlace de WhatsApp se actualiza en el mismo instante
    // el render reemplaza la lista: devolver el foco al control equivalente
    const same = list.querySelector(`li[data-id="${id}"] [data-act="${act}"]`);
    const next = list.children[Math.min(idx, list.children.length - 1)];
    (same || (next && next.querySelector('[data-act="remove"]')) || $("#drawerClose")).focus();
    if (!same && next && !reduce) gsap.from(next, { y: 12, opacity: 0, duration: .35, ease: "power2.out" });
  });
  $("#drawerClear").onclick = () => Cart.clear();

  function openDrawer() {
    if (drawerOpen || dBusy) return;
    drawerOpen = dBusy = true;
    dFocus = document.activeElement && document.activeElement !== document.body ? document.activeElement : cartBtn;
    drawer.hidden = false; lockScroll(true);
    const done = () => { dBusy = false; $("#drawerClose").focus(); };
    if (reduce) { done(); return; }
    gsap.timeline({ onComplete: done })
      .fromTo(dBg, { opacity: 0 }, { opacity: 1, duration: .5, ease: "power2.out" }, 0)
      // cortina: el panel se descubre de derecha a izquierda
      .fromTo(dPanel, { clipPath: "inset(0% 0% 0% 100%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: .8, ease: "expo.inOut" }, 0)
      .fromTo(dPanel.querySelectorAll(".drawer-head, .drawer-list li, .drawer-empty, .drawer-foot"),
        { x: 30, opacity: 0 },
        { x: 0, opacity: 1, duration: .6, stagger: .05, ease: "power3.out", clearProps: "transform" }, .3);
  }
  function closeDrawer() {
    if (!drawerOpen || dBusy) return;
    dBusy = true;
    const done = () => { drawer.hidden = true; drawerOpen = dBusy = false; lockScroll(false); if (dFocus) dFocus.focus({ preventScroll: true }); };
    if (reduce) { done(); return; }
    gsap.timeline({ onComplete: done })
      .to(dPanel, { clipPath: "inset(0% 0% 0% 100%)", duration: .6, ease: "expo.inOut" }, 0)
      .to(dBg, { opacity: 0, duration: .5 }, .1);
  }
  cartBtn.onclick = () => {
    if (!current) { openDrawer(); return; }
    if (!busy) closeSheet(openDrawer);   // primero se cierra la ficha y después entra el carrito
  };
  $("#drawerClose").onclick = closeDrawer;
  dBg.onclick = closeDrawer;

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { if (drawerOpen) closeDrawer(); else if (current) closeSheet(); }
    if (e.key === "Tab") { if (drawerOpen) trap(dPanel, e); else if (current) trap(sheet, e); }
  });

  /* ================= MÁSCARAS Y CORTINA ================= */
  // Fotos de "Nosotros": revelado de cortina de abajo hacia arriba
  if (!reduce) {
    gsap.utils.toArray(".si").forEach((im, i) => {
      gsap.fromTo(im, { clipPath: "inset(100% 0% 0% 0% round 24px)" },
        { clipPath: "inset(0% 0% 0% 0% round 24px)", duration: 1.4, delay: i * .15, ease: "expo.inOut",
          scrollTrigger: { trigger: ".story-imgs", start: "top 80%" } });
    });
  }

  // Navegación interna: el menú usa una cortina con el color de la marca;
  // el resto de enlaces internos se desliza suave con Lenis.
  const curtain = $("#curtain");
  const jump = target => {
    if (window.lenis) window.lenis.scrollTo(target, { immediate: true, force: true });
    else if (target === 0) scrollTo(0, 0); else target.scrollIntoView();
    ScrollTrigger.update();
  };
  let curtainBusy = false;
  function curtainTo(target) {
    if (curtainBusy) return;
    curtainBusy = true;
    gsap.timeline({ onComplete: () => { curtainBusy = false; gsap.set(curtain, { visibility: "hidden" }); } })
      .set(curtain, { visibility: "visible", yPercent: 100 })
      .to(curtain, { yPercent: 0, duration: .6, ease: "expo.inOut" })
      .fromTo(curtain.firstChild, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .45, ease: "power3.out" }, .3)
      .add(() => jump(target))
      .to(curtain.firstChild, { opacity: 0, y: -16, duration: .3, ease: "power2.in" }, "+=.15")
      .to(curtain, { yPercent: -100, duration: .7, ease: "expo.inOut" }, "<.1");
  }
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute("href");
    if (href.length < 2) return;
    const target = href === "#top" ? 0 : document.querySelector(href);
    if (target === null) return;
    e.preventDefault();
    if (a.closest(".nav") && !reduce) curtainTo(target);
    else if (window.lenis) window.lenis.scrollTo(target, { duration: 1.4 });
    else jump(target);
  });

  window.SatoriUI = { openSheet, addToCart };
})();
