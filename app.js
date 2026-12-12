/* SATORI · animaciones con GSAP (gratis, v3.15). Nada de CSS animations. */
gsap.registerPlugin(ScrollTrigger, SplitText, Flip);

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMobile = matchMedia("(max-width:820px), (hover:none)").matches;
// Profundidad de campo: sin blur con reduced-motion, la mitad en móvil
const DOF = reduce ? 0 : (isMobile ? .5 : 1);
const blur = px => `blur(${(px * DOF).toFixed(1)}px)`;
const $ = (s, r = document) => r.querySelector(s);
const money = n => "$" + n.toLocaleString("es-MX");
const wa = (txt) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(txt)}`;

["navWa", "heroWa", "ctaWa"].forEach(id => {
  $("#" + id).href = wa("Hola Satori, quiero pedir un ramo 🌸");
});

/* ---------- HERO ---------- */
const root = document.documentElement;
const hero = $("#hero");
const bigWord = $("#bigWord span");
const imgs = [$("#bouquetA"), $("#bouquetB")];
let front = 0, idx = 0, busy = false, auto;
// centrado del escenario con xPercent/yPercent: así la flotación (y en px) no lo desplaza
gsap.set("#stage", { xPercent: -50, yPercent: -50, x: 0, y: 0 });

// precarga
SCENES.forEach(s => { const i = new Image(); i.src = s.img; });

function wordChars(word) {
  bigWord.innerHTML = [...word].map(c => `<span class="ch">${c}</span>`).join("");
  return bigWord.querySelectorAll(".ch");
}

function applyScene(i, first) {
  const s = SCENES[i];
  const incoming = imgs[1 - front], outgoing = imgs[front];
  incoming.src = s.img;
  $("#bigWord").style.color = s.word_c;
  const chars = wordChars(s.word);
  const tl = gsap.timeline({ onComplete: () => { busy = false; } });

  // fondo y tinta
  tl.to(root, { "--bg": s.bg, "--bg2": s.bg2, "--ink": s.ink, duration: first ? 0 : 1.1, ease: "power2.inOut" }, 0);
  tl.to("#glow", { opacity: .55, duration: 1 }, 0);

  // SECUENCIA: 1) sale el ramo anterior  2) entra el nombre solo  3) pausa
  //            4) el nombre se desenfoca hacia el fondo  5) aparece el ramo
  const T0 = first ? .1 : .55;                                   // entra el nombre
  const wordDur = first ? 1.1 : .9;
  const Tb = T0 + wordDur + .07 * (chars.length - 1) + .7;   // fin de la palabra + pausa → desenfoque
  const Tr = Tb + .35;                                           // entra el ramo

  if (!first) {
    tl.to(outgoing, { xPercent: -6, scale: .96, opacity: 0, duration: .55, ease: "power2.in" }, 0);
  }
  tl.set(incoming, { opacity: 0 }, 0);
  tl.set("#bigWord", { filter: blur(0) }, 0);

  // 2) palabra gigante entra letra por letra, nítida
  tl.fromTo(chars, { yPercent: 110, rotate: 6, opacity: 0 },
    { yPercent: 0, rotate: 0, opacity: 1, duration: wordDur, stagger: .07, ease: "expo.out" }, T0);

  // 4) se desenfoca y pasa al fondo; después el ramo lo cubre
  tl.to("#bigWord", { filter: blur(9), duration: 1, ease: "power2.inOut" }, Tb);

  // 5) el ramo aparece: fundido + leve acercamiento
  tl.fromTo(incoming, { xPercent: 0, yPercent: 3, scale: .94, opacity: 0, rotate: 0 },
    { yPercent: 0, scale: 1, opacity: 1, duration: 1.3, ease: "power3.out" }, Tr);

  // tarjeta del producto: aparece junto con el ramo
  tl.to("#heroCard", { y: 14, opacity: 0, duration: .25 }, 0);
  tl.add(() => {
    $("#cardTag").textContent = s.tag;
    $("#cardName").textContent = s.name;
    $("#cardPrice").textContent = money(s.price);
    $("#cur").textContent = String(i + 1).padStart(2, "0");
  }, .3);
  tl.to("#heroCard", { y: 0, opacity: 1, duration: .6, ease: "back.out(1.6)" }, Tr + .3);

  // pétalos y bokeh cambian de color
  document.querySelectorAll(".petal").forEach((p, n) => {
    p.style.background = s.petal[n % s.petal.length];
  });
  document.querySelectorAll(".bk").forEach((b, n) => {
    b.style.setProperty("--c", s.petal[n % s.petal.length]);
  });

  front = 1 - front;
  return tl;
}

function goTo(i) {
  if (busy) return;
  busy = true;
  idx = (i + SCENES.length) % SCENES.length;
  applyScene(idx, false);
  restartAuto();
}
function restartAuto() {
  clearInterval(auto);
  if (!reduce) auto = setInterval(() => goTo(idx + 1), 8500);   // da tiempo a la secuencia completa
}
$("#next").onclick = () => goTo(idx + 1);
$("#prev").onclick = () => goTo(idx - 1);

// swipe
let sx = null;
hero.addEventListener("pointerdown", e => { sx = e.clientX; });
hero.addEventListener("pointerup", e => {
  if (sx === null) return;
  const dx = e.clientX - sx; sx = null;
  if (Math.abs(dx) > 60) goTo(idx + (dx < 0 ? 1 : -1));
});

// flotación continua + parallax de mouse (todo con GSAP/seno, determinista)
if (!reduce) gsap.ticker.add((time) => {
  const y = Math.sin(time * 1.1) * 14, r = Math.sin(time * .8) * 1.6;
  gsap.set("#stage", { y, rotate: r });
  gsap.set("#glow", { scale: 1 + Math.sin(time * .9) * .05 });
});
if (!reduce) {
  const qx = gsap.quickTo("#stage", "x", { duration: .8, ease: "power3" });
  const qw = gsap.quickTo("#bigWord", "x", { duration: 1.1, ease: "power3" });
  // cada capa se mueve distinto según su "distancia" a la cámara
  const qbb = gsap.quickTo("#bokehBack", "x", { duration: 1.6, ease: "power3" });
  hero.addEventListener("pointermove", e => {
    const nx = (e.clientX / innerWidth - .5);
    qx(nx * -40); qw(nx * 34);
    qbb(nx * 22);
  });
}

// pétalos que caen
(function bokeh() {
  if (reduce) return;
  // círculos de luz desenfocados: atrás chicos y suaves, adelante grandes y muy fuera de foco
  const make = (box, n, min, max, seed) => {
    for (let i = 0; i < n; i++) {
      const b = document.createElement("i");
      b.className = "bk";
      const r = (k) => (Math.sin((i + 1) * seed * k) * 43758.5453) % 1;
      const f = Math.abs(r(1)), g = Math.abs(r(2)), h = Math.abs(r(3));
      const size = min + f * (max - min);
      b.style.cssText = `width:${size}px;height:${size}px;left:${g * 100}%;top:${h * 100}%`;
      box.appendChild(b);
      gsap.to(b, { x: (f - .5) * 120, y: (g - .5) * 90, opacity: .35 + h * .5,
        duration: 6 + f * 6, repeat: -1, yoyo: true, ease: "sine.inOut", delay: -h * 6 });
    }
  };
  make($("#bokehBack"), isMobile ? 7 : 14, 18, 70, 3.1);
})();

(function petals() {
  if (reduce) return;
  const box = $("#petals");
  const N = innerWidth < 700 ? 16 : 30;
  for (let n = 0; n < N; n++) {
    const p = document.createElement("i");
    p.className = "petal";
    p.style.setProperty("--s", (10 + (n * 7) % 16) + "px");
    box.appendChild(p);
    const fall = () => {
      const x0 = (n / N) * innerWidth + (Math.sin(n * 12.9) * 60);
      const dur = 7 + (n % 7);
      gsap.fromTo(p, { x: x0, y: -40, rotate: n * 40, opacity: 0 },
        { y: innerHeight + 40, x: x0 + (n % 2 ? 160 : -160), rotate: "+=" + (360 + n * 20),
          opacity: .9, duration: dur, ease: "none", delay: n * .35, onComplete: fall });
    };
    fall();
  }
})();

// entrada del hero: espera a que el preloader se retire (window.SATORI_READY)
function heroIntro() {
  applyScene(0, true);
  if (reduce) { restartAuto(); return; }   // movimiento reducido: el hero aparece ya en su estado final
  SplitText.create("#heroTitle", {
    type: "lines", mask: "lines", linesClass: "line", autoSplit: true,
    onSplit: (self) => gsap.from(self.lines, {
      yPercent: 115, rotate: 2.5, opacity: 0,
      duration: 1.3, stagger: .14, ease: "expo.out", delay: .55
    })
  });
  gsap.from(["#eyebrow", "#heroSub", "#heroActions", ".hero-ctrl", "#heroCard"],
    { y: 24, opacity: 0, duration: .9, stagger: .12, ease: "power3.out", delay: .9 });
  if (!reduce) gsap.fromTo(".scroll-hint i", { scaleY: 0 }, { scaleY: 1, duration: 1.1, repeat: -1, ease: "power2.inOut", yoyo: true });
  restartAuto();
}
(window.SATORI_READY || Promise.resolve()).then(heroIntro);

// parallax al bajar
gsap.to("#stage", { scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }, scale: 1.18, opacity: .2, overwrite: "auto" });
if (!reduce) {
  gsap.to(".hero-copy", { scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }, y: -80, opacity: 0 });
}
gsap.to("#bigWord", { scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }, yPercent: -30 });

/* ---------- MARQUEE ---------- */
(function marquee() {
  const words = ["Rosas", "Lilys", "Girasoles", "Tulipanes", "Gerberas", "Hortensias", "Ramos coreanos", "Base hidratada"];
  const t = $("#track");
  t.innerHTML = [...words, ...words, ...words, ...words].map(w => `<span>${w}</span>`).join("");
  const half = t.scrollWidth / 2;
  if (reduce) return;
  gsap.to(t, { x: -half, duration: 38, ease: "none", repeat: -1 });
  gsap.to(t, { scrollTrigger: { trigger: ".marquee", scrub: .6 }, skewX: -4 });
})();

/* ---------- CATÁLOGO ---------- */
const pid = p => String(p.id).padStart(2, "0");
const tints = ["#f7dfe5", "#efe4ff", "#fff1d6", "#e6f3ea", "#ffe3d8"];
function cardHTML(p, i) {
  return `<article class="card" data-cat="${p.cat}">
    <div class="ph" style="--tint:${tints[i % tints.length]}" role="button" tabindex="0" data-id="${p.id}" aria-label="Ver ficha de ${p.name}">
      <picture>
        <source type="image/avif" srcset="assets/sm/p${pid(p)}.avif 600w" sizes="(max-width:600px) 92vw, 340px">
        <source type="image/webp" srcset="assets/sm/p${pid(p)}.webp 600w, assets/p${pid(p)}.webp 1000w" sizes="(max-width:600px) 92vw, 340px">
        <img loading="lazy" decoding="async" width="600" height="800" src="assets/p${pid(p)}.webp" alt="Ramo ${p.name}">
      </picture>
      <span class="badge">${p.tag}</span>
      <span class="glare" aria-hidden="true"></span>
    </div>
    <div class="info">
      <h3 data-id="${p.id}">${p.name}</h3>
      <p>${p.desc}</p>
      <div class="row">
        <span class="price">${p.from ? "<small>desde</small>" : ""}${money(p.price)}</span>
        <span class="acts">
        <button class="add" type="button" data-id="${p.id}" aria-label="Agregar ${p.name} al carrito"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/><path d="M12 11.5v5M9.5 14h5"/></svg></button>
        <a class="buy" target="_blank" rel="noopener" href="${wa(`Hola Satori, me interesa el ramo ${p.name} (${p.from ? "desde " : ""}${money(p.price)}) 🌸`)}">Pedir</a>
        </span>
      </div>
    </div>
  </article>`;
}
const grid = $("#grid");
grid.innerHTML = PRODUCTS.map(cardHTML).join("");
$("#filters").innerHTML = CATS.map(([k, l], i) => `<button class="chip${i ? "" : " on"}" data-k="${k}">${l}</button>`).join("");

const canHover = !reduce && matchMedia("(hover:hover) and (pointer:fine)").matches;

/* Entrada: cada ramo llega desenfocado y "cerca de la cámara" y se asienta nítido */
function revealCards(cards) {
  ScrollTrigger.batch(cards, {
    start: "top 92%", once: true,
    onEnter: batch => {
      const b = batch.filter(c => !c.classList.contains("in"));
      if (!b.length) return;
      b.forEach(c => c.classList.add("in"));
      // entrada fluida, sin desenfoque: la tarjeta sube y la foto se descubre de abajo hacia arriba
      gsap.fromTo(b, { y: 70, scale: .97, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 1.1, stagger: .12, ease: "power3.out" });
      gsap.fromTo(b.map(c => c.querySelector(".ph")),
        { clipPath: "inset(14% 0% 0% 0%)", scale: 1.06 },
        { clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 1.3, stagger: .12, ease: "power3.out", clearProps: "clipPath" });
    }
  });
  // parallax interno de cada foto
  cards.forEach(c => {
    const im = c.querySelector("img");
    gsap.fromTo(im, { yPercent: -6, scale: 1.12 }, { yPercent: 6, ease: "none",
      scrollTrigger: { trigger: c, start: "top bottom", end: "bottom top", scrub: true } });
  });
}
const cards = gsap.utils.toArray(".card");
if (reduce) cards.forEach(c => c.classList.add("in"));
else { gsap.set(cards, { opacity: 0 }); revealCards(cards); }

/* Inclinación 3D suave + brillo que sigue al cursor (solo desktop) */
if (canHover) {
  cards.forEach(c => {
    const im = c.querySelector(".ph img"), glare = c.querySelector(".glare");
    const rx = gsap.quickTo(c, "rotationX", { duration: .6, ease: "power3" });
    const ry = gsap.quickTo(c, "rotationY", { duration: .6, ease: "power3" });
    // la foto se desplaza al revés que la tarjeta: sensación de profundidad
    const px = gsap.quickTo(im, "x", { duration: .8, ease: "power3" });
    const py = gsap.quickTo(im, "y", { duration: .8, ease: "power3" });
    gsap.set(c, { transformPerspective: 1000 });
    c.addEventListener("pointermove", e => {
      const r = c.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
      ry(nx * 7); rx(-ny * 7);
      px(nx * -6); py(ny * -6);
      glare.style.setProperty("--gx", (nx + .5) * 100 + "%");
      glare.style.setProperty("--gy", (ny + .5) * 100 + "%");
    });
    c.addEventListener("pointerenter", () => gsap.to(glare, { opacity: 1, duration: .4 }));
    c.addEventListener("pointerleave", () => { rx(0); ry(0); px(0); py(0); gsap.to(glare, { opacity: 0, duration: .5 }); });
  });
}

/* Filtros: reacomodo real con GSAP Flip */
let flipTl = null;
$("#filters").addEventListener("click", e => {
  const b = e.target.closest(".chip"); if (!b || b.classList.contains("on")) return;
  document.querySelectorAll(".chip").forEach(c => c.classList.toggle("on", c === b));
  const k = b.dataset.k;
  // si el reacomodo anterior sigue en curso, se termina de golpe antes de empezar otro
  if (flipTl) { flipTl.progress(1); flipTl = null; }
  gsap.killTweensOf(cards, "opacity,scale,filter");
  cards.forEach(c => { if (c.classList.contains("in")) gsap.set(c, { opacity: 1, scale: 1, clearProps: "filter" }); });
  const state = Flip.getState(cards, { props: "opacity" });
  gsap.killTweensOf(grid, "height");
  const h0 = grid.offsetHeight;          // alto visible actual (aunque haya una transición a medias)
  grid.style.height = "";
  cards.forEach(c => {
    c.style.display = (k === "todos" || c.dataset.cat === k) ? "" : "none";
    gsap.set(c, { rotationX: 0, rotationY: 0, filter: "none" });
  });
  // al filtrar, lo que queda visible se considera ya revelado
  cards.forEach(c => { if (c.style.display !== "none" && !c.classList.contains("in")) { c.classList.add("in"); gsap.set(c, { opacity: 1, y: 0 }); } });
  if (reduce) { ScrollTrigger.refresh(); return; }
  // la cuadrícula cambia de alto suavemente (así lo de abajo no "salta" encima)
  const h1 = grid.offsetHeight;
  gsap.fromTo(grid, { height: h0 }, { height: h1, duration: .8, ease: "power3.inOut", clearProps: "height" });
  flipTl = Flip.from(state, {
    duration: .8, ease: "power3.inOut", absolute: true, stagger: .015, nested: true, prune: true,
    onEnter: els => gsap.fromTo(els, { opacity: 0, scale: .92 },
      { opacity: 1, scale: 1, duration: .6, delay: .15, ease: "power3.out", clearProps: "scale" }),
    onLeave: els => gsap.to(els, { opacity: 0, scale: .92, duration: .4, ease: "power2.in" }),
    onComplete: () => ScrollTrigger.refresh()
  });
});

/* ---------- TÍTULOS CON SPLITTEXT ---------- */
["#catTitle", "#storyTitle", "#ctaTitle"].forEach(sel => {
  const s = new SplitText(sel, { type: "words" });
  gsap.from(s.words, { yPercent: 90, opacity: 0, rotate: 4, duration: 1, stagger: .08, ease: "expo.out",
    scrollTrigger: { trigger: sel, start: "top 85%" } });
});

/* ---------- HISTORIA ---------- */
gsap.utils.toArray(".si").forEach((im, i) => {
  gsap.fromTo(im, { y: 90 + i * 30, rotate: (i - 1) * 6, opacity: 0 },
    { y: 0, rotate: (i - 1) * 2.5, opacity: 1, duration: 1.2, ease: "expo.out",
      scrollTrigger: { trigger: ".story-imgs", start: "top 80%" } });
  gsap.to(im, { yPercent: (i % 2 ? -10 : 10), ease: "none",
    scrollTrigger: { trigger: ".story", scrub: true } });
});
document.querySelectorAll(".stats b").forEach(el => {
  const o = { v: 0 }, target = +el.dataset.n;
  gsap.to(o, { v: target, duration: 2, ease: "power2.out",
    scrollTrigger: { trigger: el, start: "top 90%", once: true },
    onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString("es-MX"); } });
});

/* ---------- CTA ---------- */
gsap.from(".contact .btn", { scale: .8, opacity: 0, duration: .9, ease: "back.out(2)",
  scrollTrigger: { trigger: ".contact", start: "top 60%" } });

/* ---------- NAV: legible sobre secciones claras ---------- */
ScrollTrigger.create({
  trigger: "#catalogo", start: "top 80px", end: "max",
  onEnter: () => gsap.to(".nav", { backgroundColor: "rgba(251,245,239,.92)", color: "#3a1020", duration: .35 }),
  onLeaveBack: () => gsap.to(".nav", { backgroundColor: "rgba(251,245,239,0)", color: () => getComputedStyle(root).getPropertyValue("--ink"), duration: .35, clearProps: "color,backgroundColor" })
});
