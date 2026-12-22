/* Catálogo en forma de libro: hojas 3D que se pasan con arrastre, clic, teclado o cintas de capítulo.
   Desktop: doble página. Celular: una página a la vez. Sin librerías nuevas (GSAP + CSS 3D). */
(() => {
  const wrap = document.getElementById("bookWrap");
  if (!wrap || !window.PRODUCTS || !window.gsap) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mqDesk = matchMedia("(min-width: 821px)");
  const html = document.documentElement;
  const book = document.getElementById("book");
  const stage = document.getElementById("bookStage");
  const prevBtn = document.getElementById("bookPrev"), nextBtn = document.getElementById("bookNext");
  const countEl = document.getElementById("bookCount"), barEl = document.getElementById("bookBar");
  const ribbons = document.getElementById("bookRibbons"), hint = document.getElementById("bookHint");

  const money = n => "$" + n.toLocaleString("es-MX");
  const wa = t => `https://wa.me/${window.WA_NUMBER}?text=${encodeURIComponent(t)}`;
  const pid = id => String(id).padStart(2, "0");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // colores de fondo de foto por capítulo (paleta complementaria del catálogo)
  const TINT = { luxury: "#FBD9E4", rosas: "#FBD9E4", coreano: "#E6DCF0", lilys: "#FBE3D6", gerberas: "#FFF0A3",
    tulipanes: "#F9D7C6", girasoles: "#FFF0A3", detalles: "#DFE6D6", "para-el": "#DCE3EF" };

  /* ---------- páginas ---------- */
  const chapters = CATS.filter(([k]) => k !== "todos")
    .map(([k, label]) => ({ k, label, items: PRODUCTS.filter(p => p.cat === k) }))
    .filter(c => c.items.length);
  const loose = PRODUCTS.filter(p => !chapters.some(c => c.k === p.cat));
  if (loose.length) chapters.push({ k: "otros", label: "Más", items: loose });

  const P = [{ t: "cover" }, { t: "index" }];
  // cada colección abre con su propia página (portadilla) y luego sus ramos
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  chapters.forEach((c, i) => { c.first = P.length; c.num = ROMAN[i] || i + 1; P.push({ t: "chap", c }); c.items.forEach(p => P.push({ t: "prod", p, c })); });
  P.push({ t: "exclusive" });
  if (P.length % 2 === 0) P.push({ t: "notes" });    // la contraportada debe caer (índice impar) al reverso de la última hoja
  P.push({ t: "back" });
  const LAST = P.length - 1;

  const bagSVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/><path d="M12 11.5v5M9.5 14h5"/></svg>`;
  const logoIMG = `<img class="cv-logo" src="assets/logo.webp" width="160" height="160" alt="Logo Satori Flores y Café" decoding="async">`;
  const flowerSVG = `<svg class="cv-mark" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M32 40c0 9-3 15-8 20" fill="none" stroke="#478C0B" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M27 52c-7-1-11-5-12-11 6 0 11 4 12 11z" fill="#478C0B"/>
    <g fill="#FFDD00" stroke="#4D0825" stroke-width="1.2">
      <ellipse cx="32" cy="15" rx="7" ry="10"/><ellipse cx="32" cy="15" rx="7" ry="10" transform="rotate(72 32 28)"/>
      <ellipse cx="32" cy="15" rx="7" ry="10" transform="rotate(144 32 28)"/><ellipse cx="32" cy="15" rx="7" ry="10" transform="rotate(216 32 28)"/>
      <ellipse cx="32" cy="15" rx="7" ry="10" transform="rotate(288 32 28)"/></g>
    <circle cx="32" cy="28" r="5.5" fill="#4D0825"/></svg>`;

  const run = (l, r) => `<header class="pg-run"><span>${l}</span><span>${r}</span></header>`;
  const folio = j => `<footer class="pg-folio">${j}</footer>`;

  function render(pg, j) {
    switch (pg.t) {
      case "cover": return `<div class="pg cover" data-go="1">
        <i class="cv-corners" aria-hidden="true"></i>
        <div class="cv-frame">${logoIMG}
          <p class="cv-k">Catálogo · Colección</p>
          <h3 class="cv-title">SATORI</h3>
          <p class="cv-sub">Flowers &amp; Coffee</p>
          <span class="cv-line"></span>
          <p class="cv-foot">Ciudad Victoria · Tamaulipas</p>
        </div>
        <span class="cv-shine" aria-hidden="true"></span>
        <span class="cv-open">Abrir catálogo</span></div>`;
      case "index": return `<div class="pg idx">${run("SATORI", "Índice")}
        <p class="pg-kick">Bienvenida</p>
        <h3 class="idx-title">Nuestra <em>colección</em></h3>
        <p class="idx-p">Ramos hechos a mano, con base hidratada para lucir desde que llegan. Todos incluyen envoltura a elección según existencia.</p>
        <ol class="idx-list">${chapters.map(c => `<li><button type="button" data-page="${c.first}"><span>${c.label}</span><i></i><b>${c.first}</b></button></li>`).join("")}
          <li><button type="button" data-page="${P.findIndex(x => x.t === "exclusive")}"><span>Satori Exclusive</span><i></i><b>${P.findIndex(x => x.t === "exclusive")}</b></button></li></ol>
        ${folio(j)}</div>`;
      case "chap": {
        const { c } = pg, min = Math.min(...c.items.map(x => x.price)), n3 = c.items.slice(0, 3);
        return `<div class="pg chap" style="--mat:${TINT[c.k] || "#FBD9E4"}">${run("SATORI", "Colección")}
          <div class="ch-body">
            <p class="ch-num">Capítulo ${c.num}</p>
            <h3 class="ch-title">${c.label}</h3>
            <span class="ch-rule" aria-hidden="true"><i></i></span>
            <p class="ch-count">${c.items.length} ${c.items.length === 1 ? "diseño" : "diseños"} · desde ${money(min)}</p>
            <div class="ch-thumbs n${n3.length}">${n3.map((x, q) => `<button type="button" class="ch-th" data-page="${c.first + 1 + q}" aria-label="Ir a ${x.name}">
              <img alt="" width="600" height="800" decoding="async" data-src="assets/sm/p${pid(x.id)}.webp" data-srcset="assets/sm/p${pid(x.id)}.webp 600w"></button>`).join("")}</div>
          </div>
          ${folio(j)}</div>`;
      }
      case "prod": {
        const { p, c } = pg;
        return `<div class="pg prod" style="--mat:${TINT[c.k] || "#FBD9E4"}">${run("SATORI", c.label)}
          <div class="pg-ph" role="button" tabindex="0" data-id="${p.id}" aria-label="Ver ficha de ${p.name}">
            <img alt="Ramo ${p.name}" width="600" height="800" decoding="async"
              data-src="assets/sm/p${pid(p.id)}.webp" data-srcset="assets/sm/p${pid(p.id)}.webp 600w, assets/p${pid(p.id)}.webp 1000w">
            <i class="pc" aria-hidden="true"></i>
          </div>
          <div class="pg-info">
            <p class="pg-tag">${p.tag}</p>
            <h3 class="pg-name">${p.name}</h3>
            <p class="pg-meta"><span>Tamaño ${p.size}</span><span>Ref. SAT-${pid(p.id)}</span></p>
            <p class="pg-desc">${p.desc}</p>
            <div class="pg-row">
              <span class="pg-price">${p.from ? "<small>desde</small>" : ""}${money(p.price)}</span>
              <span class="pg-acts">
                <button class="add" type="button" data-id="${p.id}" aria-label="Agregar ${p.name} al carrito">${bagSVG}</button>
                <a class="buy" target="_blank" rel="noopener" href="${wa(`Hola Satori, me interesa el ramo ${p.name} (${p.from ? "desde " : ""}${money(p.price)}) 🌸`)}">Pedir</a>
              </span>
            </div>
          </div>
          ${folio(j)}</div>`;
      }
      case "exclusive": return `<div class="pg excl">${run("SATORI", "Exclusive")}
        <div class="excl-body">${flowerSVG}
          <p class="pg-kick">Satori Exclusive</p>
          <h3 class="excl-title">¿No encuentras <em>lo que buscas?</em></h3>
          <p class="excl-p">Nos cuentas la ocasión y diseñamos una pieza única desde $1,000.</p>
          <a class="buy big" target="_blank" rel="noopener" href="${wa("Hola Satori, quiero un ramo Satori Exclusive 🌸")}">Diseñar el mío</a>
        </div>${folio(j)}</div>`;
      case "notes": return `<div class="pg notes">${run("SATORI", "Notas")}<div class="notes-lines"></div>${folio(j)}</div>`;
      case "back": return `<div class="pg backc">
        <div class="bc-in">${logoIMG}
          <h3 class="bc-title">SATORI</h3><p class="bc-sub">Flowers &amp; Coffee</p>
          <a class="buy big light" target="_blank" rel="noopener" href="${wa("Hola Satori, quiero hacer un pedido 🌸")}">Pedir por WhatsApp</a>
          <button class="bc-again" type="button" data-go="0">Volver a la portada</button>
        </div></div>`;
    }
    return "";
  }

  /* ---------- construcción ---------- */
  let desk = false, n = 0, k = 0, W = 0, H = 0, leaves = [], tl = null, interacted = false, opened = false;

  function size() {
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    if (desk) {
      // ancho: deja lugar para pestañas y flechas a los lados; alto: casi toda la pantalla bajo la barra
      W = Math.round(clamp(Math.min((vw - 390) / 2, (vh - 150) / 1.38), 280, 700));
      H = Math.round(W * 1.38);
    } else {
      W = Math.round(clamp(Math.min(vw - 44, (vh - 150) / 1.46), 270, 480));
      H = Math.round(W * 1.46);
    }
    wrap.style.setProperty("--pw", W + "px");
    wrap.style.setProperty("--ph", H + "px");
  }

  function build(page = 0) {
    settle();
    desk = mqDesk.matches;
    wrap.classList.toggle("is-desk", desk);
    wrap.classList.toggle("is-mob", !desk);
    size();
    n = desk ? P.length / 2 : P.length;
    book.querySelectorAll(".leaf").forEach(l => l.remove());
    leaves = [];
    const face = (side, inner) => `<div class="face ${side}">${inner}<span class="shade"></span><span class="gloss"></span><span class="cast"></span></div>`;
    for (let i = 0; i < n; i++) {
      const el = document.createElement("div");
      el.className = "leaf";
      const fj = desk ? 2 * i : i;
      el.innerHTML = face("front", render(P[fj], fj)) + face("back", desk ? render(P[2 * i + 1], 2 * i + 1) : `<div class="pg paper"></div>`);
      book.appendChild(el);
      const [f, b] = el.children;
      leaves.push({ el, f, b, fs: f.querySelector(".shade"), bs: b.querySelector(".shade"),
        fg: f.querySelector(".gloss"), bg: b.querySelector(".gloss"), fc: f.querySelector(".cast"), bc: b.querySelector(".cast") });
    }
    k = leafFor(page);
    buildTabs();
    apply();
    if (tabsEl) placeTabs(k, false);
  }

  // hoja que hay que tener pasada para ver la página j
  const leafFor = j => desk ? (j % 2 ? (j + 1) / 2 : j / 2) : clamp(j, 0, n - 1);
  const maxK = () => desk ? n : n - 1;
  const shiftFor = t => !desk ? 0 : t === 0 ? -W / 2 : t === n ? W / 2 : 0;
  const pageOf = t => desk ? (t === 0 ? 0 : t === n ? LAST : 2 * t - 1) : t;

  /* ---------- estado visual de una hoja (p: 0 = sin pasar, 1 = pasada) ---------- */
  function setLeaf(i, p) {
    const L = leaves[i]; if (!L) return;
    const base = (1 - p) * (n - i) * .6 + p * i * .6;           // apilado real en profundidad
    gsap.set(L.el, { rotationY: -180 * p, z: base + Math.sin(Math.PI * p) * (desk ? 42 : 22) });
    L.fs.style.opacity = (p * .55).toFixed(3);
    L.bs.style.opacity = ((1 - p) * .55).toFixed(3);
    const g = (Math.sin(Math.PI * p) * .45).toFixed(3);
    L.fg.style.opacity = g; L.bg.style.opacity = g;
    if (!desk) L.f.style.opacity = L.b.style.opacity = p < .5 ? 1 : clamp(1 - (p - .5) / .45).toFixed(3);   // en celular la hoja pasada se desvanece
  }
  function castFor(i, p) {
    const s = (Math.sin(Math.PI * p) * .4).toFixed(3);
    if (leaves[i + 1]) leaves[i + 1].fc.style.opacity = s;
    if (desk && leaves[i - 1]) leaves[i - 1].bc.style.opacity = s;
  }

  function loadLeaf(i) {
    if (!leaves[i]) return;
    leaves[i].el.querySelectorAll("img[data-src]").forEach(img => {
      img.sizes = desk ? `${W}px` : "92vw";
      img.srcset = img.dataset.srcset; img.src = img.dataset.src;
      img.removeAttribute("data-src");
    });
  }
  function loadAround(t) {
    for (let i = Math.max(0, t - 3); i <= Math.min(n - 1, t + 3); i++) loadLeaf(i);
  }
  function showRange(a, b) {
    for (let i = Math.max(0, a); i <= Math.min(n - 1, b); i++) leaves[i].el.style.display = "";
  }

  function apply() {
    const focused = book.contains(document.activeElement) ? document.activeElement : null;
    leaves.forEach((L, i) => {
      setLeaf(i, i < k ? 1 : 0);
      L.fc.style.opacity = 0; L.bc.style.opacity = 0;
      const vis = desk ? (i >= k - 2 && i <= k + 1) : (i >= k && i <= k + 1);
      L.el.style.display = vis ? "" : "none";
      // solo la cara a la vista es interactiva
      const fOn = i === k, bOn = desk && i === k - 1;
      L.f.inert = !fOn; L.f.setAttribute("aria-hidden", !fOn);
      L.b.inert = !bOn; L.b.setAttribute("aria-hidden", !bOn);
    });
    loadAround(k);
    gsap.set(book, { x: shiftFor(k) });
    ui(k);
    if (focused && focused.closest("[inert]")) {
      const live = [...book.querySelectorAll(".face:not([inert]) button, .face:not([inert]) a, .face:not([inert]) [tabindex='0']")];
      (live[0] || nextBtn).focus({ preventScroll: true });
    }
  }

  /* ---------- pestañas de índice en el canto del libro (escritorio) ---------- */
  let tabsEl = null;
  function buildTabs() {
    if (tabsEl) tabsEl.remove();
    tabsEl = null;
    if (!desk) return;
    tabsEl = document.createElement("div");
    tabsEl.className = "tabs";
    tabsEl.style.setProperty("--n", chapters.length);
    tabsEl.innerHTML = chapters.map((c, i) => `<button type="button" class="tab" data-k="${c.k}" style="--c:${TINT[c.k] || "#FBD9E4"};--i:${i}" aria-label="Ir a ${c.label}"><span>${c.label}</span></button>`).join("");
    book.appendChild(tabsEl);
    tabsEl.querySelectorAll(".tab").forEach(b => b.classList.add("r"));
  }
  function placeTabs(t, animate) {
    if (!tabsEl) return;
    tabsEl.querySelectorAll(".tab").forEach(b => {
      const c = chapters.find(x => x.k === b.dataset.k);
      const right = Math.floor(c.first / 2) >= t;           // la pestaña viaja con su hoja
      if (b.classList.contains("r") === right) return;
      if (!animate || reduce) { b.classList.toggle("r", right); b.classList.toggle("l", !right); return; }
      // se esconde bajo las hojas, cambia de lado y vuelve a asomar
      const inward = right ? 1 : -1;                          // hacia el centro del libro
      gsap.timeline()
        .to(b, { x: inward * 70, opacity: 0, duration: .28, ease: "power2.in" })
        .add(() => { b.classList.toggle("r", right); b.classList.toggle("l", !right); gsap.set(b, { x: right ? -70 : 70 }); })
        .to(b, { x: 0, opacity: 1, duration: .5, ease: "power3.out" }, "+=.35");
    });
  }

  function ui(t) {
    const total = P.length - 2;                       // sin portada ni contraportada
    let label;
    if (t === 0) label = "Portada";
    else if (desk && t === n) label = "Contraportada";
    else if (!desk && t === LAST) label = "Contraportada";
    else if (desk) label = `Páginas ${2 * t - 1}–${Math.min(2 * t, total)} de ${total}`;
    else label = `Página ${t} de ${total}`;
    countEl.textContent = label;
    barEl.style.transform = `scaleX(${(t / maxK()).toFixed(3)})`;
    prevBtn.disabled = t === 0;
    nextBtn.disabled = t === maxK();
    const pg = desk ? [2 * t - 1, 2 * t] : [t];
    const chap = chapters.find(c => pg.some(j => P[j] && P[j].c === c));
    ribbons.querySelectorAll("button").forEach(b => b.classList.toggle("on", !!chap && b.dataset.k === chap.k));
    if (tabsEl) { tabsEl.querySelectorAll(".tab").forEach(b => b.classList.toggle("on", !!chap && b.dataset.k === chap.k)); placeTabs(t, true); }
    wrap.style.setProperty("--el", (2 + 12 * t / maxK()).toFixed(1) + "px");
    wrap.classList.toggle("closed-front", desk && t === 0);
    wrap.classList.toggle("at-cover", t === 0);
    wrap.classList.toggle("closed-back", desk && t === n);
    wrap.style.setProperty("--er", (2 + 12 * (1 - t / maxK())).toFixed(1) + "px");
  }

  /* ---------- pasar páginas ---------- */
  function turn(i, to, dur, ease, zLift) {
    const o = { p: to ? 0 : 1 };
    leaves[i].el.style.zIndex = zLift;
    return gsap.to(o, { p: to, duration: dur, ease, onUpdate: () => { setLeaf(i, o.p); castFor(i, o.p); } });
  }

  // termina la transición en curso o cancela el arrastre, para que solo haya un dueño del estado
  function settle() {
    if (drag && drag.active) cancelDrag();
    drag = null;
    if (tl) { const t0 = tl; tl = null; t0.progress(1); }
  }
  function commit(tlRef, t) { if (tl !== tlRef && tl !== null) return; k = t; tl = null; leaves.forEach(L => (L.el.style.zIndex = "")); apply(); }

  function flipTo(t, quick, auto) {
    settle();
    t = clamp(Math.round(t), 0, maxK());
    if (t === k) return;
    if (!auto) markInteracted();
    const fwd = t > k;
    let list = [];
    if (fwd) for (let i = k; i < t; i++) list.push(i); else for (let i = k - 1; i >= t; i--) list.push(i);
    // saltos largos: se hojean la primera y las últimas 4 hojas; las de en medio se acomodan ocultas
    if (list.length > 6) {
      const skip = list.slice(1, -4);
      skip.forEach(i => { setLeaf(i, fwd ? 1 : 0); leaves[i].el.style.display = "none"; });
      list = [list[0], ...list.slice(-4)];
    }
    list.forEach(i => loadLeaf(i));
    loadAround(t);
    list.forEach(i => (leaves[i].el.style.display = ""));
    showRange(t - 2, t + 1);
    ui(t);
    if (reduce) { k = t; apply(); return; }
    const many = list.length > 1;
    const me = tl = gsap.timeline({ onComplete: () => commit(me, t) });
    list.forEach((i, j) => tl.add(turn(i, fwd ? 1 : 0, many ? .75 : (quick ? .55 : 1.05), many ? "power2.inOut" : "power3.inOut", 1000 + (fwd ? j : -j)), j * (many ? .11 : 0)));
    if (desk) tl.to(book, { x: shiftFor(t), duration: many ? .9 : 1, ease: "power3.inOut" }, 0);
  }
  const next = () => { settle(); flipTo(k + 1); };
  const prev = () => { settle(); flipTo(k - 1); };

  function markInteracted() {
    if (interacted) return;
    interacted = true;
    if (hint) gsap.to(hint, { opacity: 0, y: 6, duration: .5, delay: 2.5, onComplete: () => hint.remove() });
  }

  /* ---------- arrastre (mouse y dedo) ---------- */
  let drag = null, suppressClick = false, down = null;
  const suppress = ms => { suppressClick = true; clearTimeout(suppress.t); suppress.t = setTimeout(() => (suppressClick = false), ms); };
  book.addEventListener("pointerdown", e => {
    if (e.button !== 0 || (drag && drag.id !== e.pointerId)) return;   // un solo dedo a la vez
    down = { target: e.target, x: e.clientX, y: e.clientY, t: performance.now(), type: e.pointerType, id: e.pointerId };
    if (tl) return;
    if (e.target.closest("input, textarea, select")) return;   // en botones también se puede arrastrar; el clic se anula si hubo arrastre
    drag = { x: e.clientX, y: e.clientY, active: false, id: e.pointerId };
  });
  book.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.abs(dx) < 10) { if (Math.abs(dy) > 10) drag = null; return; }
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      const fwd = dx < 0, i = fwd ? k : k - 1;
      if (i < 0 || i >= n || (!desk && fwd && k >= n - 1)) { drag = null; return; }
      Object.assign(drag, { active: true, fwd, i, p: fwd ? 0 : 1, t0: performance.now(), k0: k });
      book.setPointerCapture(e.pointerId);
      loadAround(fwd ? k + 1 : k - 1);
      showRange(k - 2, k + 2);
      leaves[i].el.style.zIndex = 1000;
      markInteracted();
      wrap.classList.add("dragging");
    }
    const span = desk ? W * 1.5 : W * 1.05;
    drag.p = drag.fwd ? clamp(-dx / span) : 1 - clamp(dx / span);
    setLeaf(drag.i, drag.p); castFor(drag.i, drag.p);
  });
  function cancelDrag() {
    const d = drag; drag = null;
    if (!d || !d.active) return;
    wrap.classList.remove("dragging");
    if (d.i < leaves.length && d.k0 === k) { setLeaf(d.i, d.fwd ? 0 : 1); castFor(d.i, 0); leaves[d.i].el.style.zIndex = ""; }
    apply();
  }
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return false;
    const d = drag; drag = null;
    if (!d.active) return false;
    wrap.classList.remove("dragging");
    suppress(80);
    const fast = performance.now() - d.t0 < 260;
    const done = d.fwd ? (d.p > .28 || (fast && d.p > .06)) : (d.p < .72 || (fast && d.p < .94));
    const target = d.fwd ? (done ? 1 : 0) : (done ? 0 : 1);
    const t = done ? (d.fwd ? k + 1 : k - 1) : k;
    ui(t);
    const o = { p: d.p };
    const me = tl = gsap.timeline({ onComplete: () => commit(me, t) });
    tl.to(o, { p: target, duration: .35 + .5 * Math.abs(target - d.p), ease: "power2.out", onUpdate: () => { setLeaf(d.i, o.p); castFor(d.i, o.p); } }, 0);
    if (desk) tl.to(book, { x: shiftFor(t), duration: .7, ease: "power3.out" }, 0);
    return true;
  };
  book.addEventListener("pointerup", e => {
    const dragged = endDrag(e);
    const d = down; if (!d || d.id !== e.pointerId) return; down = null;
    if (dragged || !d || d.type === "mouse") return;
    // toque con el dedo: dentro del libro 3D el navegador puede corregir el punto del toque y mandar
    // el clic al elemento vecino; resolvemos la acción con el elemento que realmente se tocó.
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12 || performance.now() - d.t > 700) return;
    if (activate(d.target, e.clientX, e)) suppress(500);
  });
  const abort = e => { if (drag && drag.id === e.pointerId) cancelDrag(); if (down && down.id === e.pointerId) down = null; };
  book.addEventListener("pointercancel", abort);
  book.addEventListener("lostpointercapture", e => { if (drag && drag.active && drag.id === e.pointerId) abort(e); });

  /* ---------- acciones dentro del libro (clic o toque) ---------- */
  function activate(target, clientX, ev) {
    const add = target.closest(".add");
    if (add) {
      const ph = add.closest(".pg").querySelector(".pg-ph");
      window.SatoriUI ? SatoriUI.addToCart(+add.dataset.id, 1, ph) : SatoriCart.add(+add.dataset.id, 1);
      return true;
    }
    const link = target.closest("a");
    if (link) {                                                       // "Pedir" abre WhatsApp como siempre
      if (ev.type !== "click") window.open(link.href, "_blank", "noopener");
      return ev.type !== "click";
    }
    const tab = target.closest(".tab");
    if (tab) { const c = chapters.find(x => x.k === tab.dataset.k); if (c) flipTo(leafFor(c.first)); return true; }
    const idx = target.closest("[data-page]");
    if (idx) { flipTo(leafFor(+idx.dataset.page)); return true; }
    const go = target.closest("[data-go]");
    if (go) { flipTo(+go.dataset.go); return true; }
    const ph = target.closest(".pg-ph");
    if (ph && window.SatoriUI) { SatoriUI.openSheet(+ph.dataset.id, ph); return true; }
    const face = target.closest(".face");
    if (!face) return false;
    if (desk) { face.classList.contains("front") ? next() : prev(); return true; }
    const r = book.getBoundingClientRect(), x = (clientX - r.left) / r.width;
    if (x > .62) next(); else if (x < .38) prev();
    return true;
  }
  book.addEventListener("click", e => {
    if (suppressClick) { e.preventDefault(); e.stopPropagation(); return; }
    activate(e.target, e.clientX, e);
  });
  book.addEventListener("keydown", e => {
    const ph = e.target.closest(".pg-ph");
    if (ph && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); window.SatoriUI && SatoriUI.openSheet(+ph.dataset.id, ph); }
  });
  // flechas del teclado cuando el libro está a la vista y no hay ficha/carrito abiertos
  document.addEventListener("keydown", e => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    if (html.classList.contains("locked") || wrap.hidden || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    const r = book.getBoundingClientRect();
    if (r.bottom < innerHeight * .3 || r.top > innerHeight * .7) return;
    e.preventDefault();
    e.key === "ArrowRight" ? next() : prev();
  });
  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);

  ribbons.innerHTML = chapters.map(c => `<button type="button" data-k="${c.k}" style="--c:${TINT[c.k] || "#FBD9E4"}">${c.label}</button>`).join("");
  ribbons.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const c = chapters.find(x => x.k === b.dataset.k);
    if (c) flipTo(leafFor(c.first));
  });

  /* ---------- vista libro / cuadrícula ---------- */
  const gridView = document.getElementById("gridView");
  document.getElementById("viewSwitch").addEventListener("click", e => {
    const b = e.target.closest("button[data-view]"); if (!b) return;
    const grid = b.dataset.view === "grid";
    if (grid === !gridView.hidden) return;
    e.currentTarget.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
    wrap.hidden = grid; gridView.hidden = !grid;
    if (grid) {
      const cards = gridView.querySelectorAll(".card");
      cards.forEach(c => c.classList.add("in"));
      if (!reduce) gsap.fromTo(cards, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: .8, stagger: .03, ease: "power3.out", clearProps: "y" });
      else gsap.set(cards, { opacity: 1 });
    }
    ScrollTrigger.refresh();
  });

  /* ---------- arranque ---------- */
  build(0);
  let lastW = innerWidth, lastDesk = mqDesk.matches;
  addEventListener("resize", () => {
    if (mqDesk.matches !== lastDesk) { settle(); const pg = pageOf(k); lastDesk = mqDesk.matches; build(pg); }
    else if (Math.abs(innerWidth - lastW) > 2 || desk) { size(); gsap.set(book, { x: shiftFor(k) }); leaves.forEach((L, i) => setLeaf(i, i < k ? 1 : 0)); }
    lastW = innerWidth;
  });

  // entrada: el libro se asienta y la portada se abre sola
  if (!reduce) {
    gsap.set(stage, { opacity: 0, y: 70, rotationX: 14 });
    ScrollTrigger.create({
      trigger: wrap, start: "top 72%", once: true,
      onEnter: () => {
        gsap.to(stage, { opacity: 1, y: 0, rotationX: 0, duration: 1.3, ease: "power3.out" });
        gsap.delayedCall(1.25, () => { if (k === 0 && !interacted && !opened) { opened = true; flipTo(1, false, true); } });
      }
    });
  }

  window.SatoriBook = { flipTo, next, prev, get page() { return k; }, get leaves() { return n; }, leafFor };
})();
