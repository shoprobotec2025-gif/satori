/* SATORI · distorsión líquida de imágenes al pasar el mouse (OGL / WebGL).
   Un solo lienzo compartido que se mueve a la foto bajo el cursor. Solo desktop, sin reduced-motion.
   OGL se descarga bajo demanda (vendor/ogl.min.js), así que móvil no paga su peso. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  if (reduce || !fine) return;
  const probe = document.createElement("canvas");
  if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return;

  const TARGETS = ".card .ph, .feat-ph";
  let O = null, loading = null;
  const loadOGL = () => loading || (loading = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "vendor/ogl.min.js"; s.async = true;
    s.onload = () => { O = window.OGL; res(); };
    s.onerror = rej;
    document.head.appendChild(s);
  }));
  // precarga en reposo para que el primer hover ya tenga el motor listo
  (window.requestIdleCallback || (f => setTimeout(f, 2500)))(() => loadOGL().catch(() => {}));

  const vertex = /* glsl */ `
    attribute vec2 uv; attribute vec2 position;
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position, 0., 1.); }`;

  const fragment = /* glsl */ `
    precision highp float;
    uniform sampler2D tMap;
    uniform vec2 uRes;        // tamaño del lienzo (px)
    uniform vec4 uBox;        // caja de la <img> dentro del lienzo, normalizada (x, y, w, h), y hacia abajo
    uniform vec2 uCover;      // escala de object-fit: cover
    uniform vec2 uMouse;      // cursor (0..1, y hacia abajo)
    uniform vec2 uVel;        // velocidad del cursor
    uniform float uStrength;  // 0 = imagen idéntica, 1 = efecto completo
    uniform float uTime;
    varying vec2 vUv;

    vec4 sampleImg(vec2 p) {
      vec2 b = (p - uBox.xy) / uBox.zw;          // posición dentro de la caja de la imagen
      vec2 c = (b - .5) * uCover + .5;           // object-fit: cover
      return texture2D(tMap, vec2(c.x, 1. - c.y));
    }

    void main() {
      vec2 p = vec2(vUv.x, 1. - vUv.y);
      float aspect = uRes.x / uRes.y;
      vec2 d = p - uMouse; d.x *= aspect;
      float dist = length(d);
      vec2 dir = d / max(dist, 1e-4); dir.x /= aspect;

      // onda líquida que nace del cursor + lupa suave hacia el centro del cursor
      float ripple = sin(dist * 26. - uTime * 3.2) * exp(-dist * 5.5) * .010;
      float lens = smoothstep(.38, 0., dist) * .028;
      vec2 q = p + dir * (ripple - lens) * uStrength;

      // separación cromática según la velocidad del mouse
      vec2 shift = uVel * smoothstep(.55, 0., dist) * uStrength;
      vec4 g = sampleImg(q);
      float r = sampleImg(q + shift).r;
      float b = sampleImg(q - shift).b;
      gl_FragColor = vec4(r, g.g, b, g.a);
    }`;

  let renderer, gl, program, mesh, canvas;
  const textures = new Map();
  const state = { ph: null, img: null, mx: .5, my: .5, tx: .5, ty: .5, vx: 0, vy: 0, strength: { v: 0 } };

  function setup() {
    renderer = new O.Renderer({ dpr: Math.min(devicePixelRatio, 2), alpha: true, premultipliedAlpha: false, antialias: false });
    gl = renderer.gl;
    canvas = gl.canvas;
    canvas.className = "distort-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); deactivate(true); renderer = null; });
    program = new O.Program(gl, {
      vertex, fragment, transparent: true,
      uniforms: {
        tMap: { value: null }, uRes: { value: [1, 1] }, uBox: { value: [0, 0, 1, 1] }, uCover: { value: [1, 1] },
        uMouse: { value: [.5, .5] }, uVel: { value: [0, 0] }, uStrength: { value: 0 }, uTime: { value: 0 }
      }
    });
    mesh = new O.Mesh(gl, { geometry: new O.Triangle(gl), program });
  }

  function textureFor(img) {
    const src = img.currentSrc || img.src;
    if (!textures.has(src)) {
      const t = new O.Texture(gl, { generateMipmaps: false, minFilter: gl.LINEAR, magFilter: gl.LINEAR });
      t.image = img;
      textures.set(src, t);
    }
    return textures.get(src);
  }

  // alinea la imagen del shader con la <img> real (que tiene parallax y escala aplicados)
  function syncGeometry() {
    const r = state.ph.getBoundingClientRect(), ir = state.img.getBoundingClientRect();
    const w = state.ph.clientWidth, h = state.ph.clientHeight;
    if (canvas.width !== Math.round(w * renderer.dpr) || canvas.height !== Math.round(h * renderer.dpr)) renderer.setSize(w, h);
    const sx = r.width / w || 1, sy = r.height / h || 1;          // compensa la escala del tilt/selección
    const u = program.uniforms;
    u.uRes.value = [w, h];
    u.uBox.value = [(ir.left - r.left) / sx / w, (ir.top - r.top) / sy / h, ir.width / sx / w, ir.height / sy / h];
    const boxA = ir.width / ir.height, imgA = state.img.naturalWidth / state.img.naturalHeight;
    u.uCover.value = boxA > imgA ? [1, imgA / boxA] : [boxA / imgA, 1];
  }

  function frame(time) {
    if (!state.ph || !renderer) return;
    state.mx += (state.tx - state.mx) * .12;
    state.my += (state.ty - state.my) * .12;
    const vx = (state.tx - state.mx) * .25, vy = (state.ty - state.my) * .25;
    state.vx += (vx - state.vx) * .2; state.vy += (vy - state.vy) * .2;
    syncGeometry();
    const u = program.uniforms;
    u.uMouse.value = [state.mx, state.my];
    u.uVel.value = [Math.max(-.03, Math.min(.03, state.vx)), Math.max(-.03, Math.min(.03, state.vy))];
    u.uStrength.value = state.strength.v;
    u.uTime.value = time;
    renderer.render({ scene: mesh });
  }

  function activate(ph) {
    if (!O) return;
    if (!renderer) setup();
    const img = ph.querySelector("img");
    if (!img || !img.complete || !img.naturalWidth) return;
    if (state.ph && state.ph !== ph) deactivate(true);
    state.ph = ph; state.img = img;
    program.uniforms.tMap.value = textureFor(img);
    ph.querySelector("picture").after(canvas);
    gsap.killTweensOf(state.strength);
    state.strength.v = 0;
    frame(gsap.ticker.time);                     // primer cuadro idéntico a la foto: el cambio no se nota
    img.style.opacity = "0";
    canvas.style.opacity = "1";
    gsap.ticker.add(frame);
    gsap.to(state.strength, { v: 1, duration: .6, ease: "power2.out" });
  }

  function deactivate(instant) {
    if (!state.ph) return;
    const { img } = state;
    const end = () => {
      gsap.ticker.remove(frame);
      img.style.opacity = "";
      if (canvas) { canvas.style.opacity = "0"; canvas.remove(); }
      if (state.img === img) { state.ph = null; state.img = null; }
    };
    gsap.killTweensOf(state.strength);
    if (instant) { end(); return; }
    gsap.to(state.strength, { v: 0, duration: .45, ease: "power2.inOut", onComplete: end });
  }

  document.addEventListener("pointerover", e => {
    if (e.pointerType !== "mouse") return;
    const ph = e.target.closest(TARGETS);
    if (!ph || ph === state.ph) return;
    if (O) { if (!renderer) setup(); activate(ph); }
    else loadOGL().then(() => { if (ph.matches(":hover")) { setup(); activate(ph); } }).catch(() => {});
  });
  document.addEventListener("pointerout", e => {
    if (!state.ph) return;
    if (!state.ph.contains(e.relatedTarget)) deactivate(false);
  });
  document.addEventListener("pointermove", e => {
    if (!state.ph) return;
    const r = state.ph.getBoundingClientRect();
    state.tx = (e.clientX - r.left) / r.width;
    state.ty = (e.clientY - r.top) / r.height;
  }, { passive: true });
  // al abrir la ficha (o agregar), la foto real vuelve al instante para la transición compartida
  document.addEventListener("pointerdown", () => deactivate(true), true);
  addEventListener("scroll", () => { if (state.ph && !state.ph.matches(":hover")) deactivate(false); }, { passive: true });
})();
