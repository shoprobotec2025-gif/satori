// Datos tomados del catálogo PDF de Satori (precios en MXN).
window.WA_FLORERIA = "528342095585"; // 834 209 5585 + lada de México (52)
window.WA_PRUEBAS  = "528341250992"; // número personal para pruebas
// ⚠️ MODO PRUEBAS: todos los pedidos van al número de pruebas.
// Al publicar, cambia esta línea a:  window.WA_NUMBER = window.WA_FLORERIA;
window.WA_NUMBER = window.WA_PRUEBAS;

window.PRODUCTS = [
  { id: 2,  name: "Mi Lugar Seguro", tag: "Luxury Bouquet", price: 1900, size: "Grande", cat: "luxury", desc: "Rosas, gerberas pintadas a mano y flores mixtas en tonos morados. Base hidratada." },
  { id: 3,  name: "Fairytale", tag: "Best seller", price: 1350, size: "Grande", cat: "luxury", desc: "Mezcla de flores en tonos suaves. Incluye base de hidratación." },
  { id: 4,  name: "Mi Amor", tag: "Luxury Bouquet", price: 2850, size: "Grande", cat: "luxury", desc: "Rosas, gerbera y flores mixtas, con flor fina de anturio. Base hidratada." },
  { id: 5,  name: "Jardín", tag: "Luxury Bouquet", price: 2350, size: "Grande", cat: "luxury", desc: "Rosas, gerberas, flores mixtas y lilys. Base hidratada." },
  { id: 6,  name: "Taylor", tag: "El más femenino", price: 1600, size: "Grande", cat: "rosas", desc: "Bouquet en tonos rosados, el más femenino del catálogo." },
  { id: 7,  name: "Petal Luxe", tag: "El favorito", price: 3500, size: "Grande", cat: "luxury", desc: "Rosas premium mixtas en rosa y lila, hortensias, astromelia y encaje, con nube de gypso y tul de perlas." },
  { id: 8,  name: "Dream", tag: "Bouquet coreano", price: 1850, size: "Grande", cat: "coreano", desc: "24 rosas sobre cama de margaritas, verónicas, follaje, 5 lilys y 1 gerbera central." },
  { id: 9,  name: "Buchón", tag: "Rose", price: 1600, from: true, size: "Varios", cat: "rosas", desc: "Rosas con o sin follaje: 50 por $1,600 · 75 por $2,350 · 100 por $3,000 · 200 por $5,900 · 500 por $14,000. Envoltura circular o coreana." },
  { id: 10, name: "Danna", tag: "Flor fina", price: 2500, size: "Grande", cat: "luxury", desc: "Tulipanes, lisianthus, maxumoto, follaje fino y flores mixtas variadas." },
  { id: 11, name: "Mi Sol", tag: "Girasoles", price: 1500, size: "Grande", cat: "girasoles", desc: "Maxi 10 girasoles con margaritas y follaje mixto." },
  { id: 12, name: "Layla", tag: "Bouquet", price: 1200, size: "Mediano", cat: "coreano", desc: "Rosas, Roxana, gerbera, margaritas y follaje mixto en tonalidad lila y rosa." },
  { id: 13, name: "Maxi Lily", tag: "Bouquet", price: 1300, size: "Grande", cat: "lilys", desc: "Maxi lilys, astromelia y follaje fino. Blanco, rosa, vino, naranja o amarillo." },
  { id: 14, name: "Olivia", tag: "Corazón de gerbera", price: 900, size: "Mediano", cat: "gerberas", desc: "Corazón de gerbera en rosa, amarillo, blanco, naranja, fucsia o rojo." },
  { id: 15, name: "Mi Delirio", tag: "Bouquet", price: 950, size: "Grande", cat: "lilys", desc: "Lirios stargazer XL premium con follaje fino. Fragancia exquisita." },
  { id: 16, name: "Tulipanes", tag: "Desde 5 piezas", price: 1000, from: true, size: "Varios", cat: "tulipanes", desc: "5 por $1,000 · 10 por $1,800 · 20 por $3,000. Envoltura coreana y papel seda." },
  { id: 17, name: "Amelie", tag: "Bouquet", price: 850, size: "Mediano", cat: "rosas", desc: "Bouquet de clavel, dólar y Miller." },
  { id: 18, name: "Clasic Rose", tag: "Rose", price: 650, from: true, size: "Varios", cat: "rosas", desc: "Rosas con follaje: 12 por $650 · 24 por $950." },
  { id: 19, name: "Queen", tag: "Bouquet", price: 1500, size: "Grande", cat: "luxury", desc: "24 rosas, hortensia central, lily lateral, crisantemos, snapdragon, astromelia, eucalipto y nube, con tul y encaje." },
  { id: 20, name: "Madeline", tag: "Bouquet", price: 1300, size: "Mediano", cat: "tulipanes", desc: "5 tulipanes y 3 gerberas sobre cama de follaje fino. Colores a elección." },
  { id: 21, name: "Princesa", tag: "Bouquet", price: 950, size: "Mediano", cat: "rosas", desc: "12 rosas en cama de nube gypso, dólar y lily." },
  { id: 22, name: "Lilys My Baby", tag: "Bouquet", price: 750, size: "Mediano", cat: "lilys", desc: "Lilys, margaritas y follaje mixto. Blanco, rosa, vino, amarillo o naranja." },
  { id: 23, name: "Tinkerbell", tag: "Bouquet", price: 900, size: "Mediano", cat: "gerberas", desc: "Hortensia central, clavel, gerbera, mini gerberas (picolines) y follaje variado." },
  { id: 24, name: "Victoria", tag: "Corean Style", price: 780, size: "Mediano", cat: "coreano", desc: "Bouquet coreano de rosa premium, gerberas, margaritas, astromelia y follaje fino." },
  { id: 25, name: "Lea", tag: "Bouquet", price: 600, size: "Mediano", cat: "gerberas", desc: "Gerberas, clavel y follaje mixto." },
  { id: 26, name: "Gerberas", tag: "Desde 5 piezas", price: 500, from: true, size: "Varios", cat: "gerberas", desc: "5 gerberas $500 · 10 gerberas $700, en cama de estatil y clavo japonés." },
  { id: 27, name: "Bella", tag: "Corean Style", price: 680, size: "Mediano", cat: "coreano", desc: "Bouquet coreano de 5 gerberas, lily, cama de margaritas, follaje mixto y snapdragon." },
  { id: 28, name: "Ariana", tag: "Un acierto", price: 500, size: "Chico", cat: "detalles", desc: "El bouquet pequeño que lo tiene todo: rosas, lily, gerbera y floracitas hermosas." },
  { id: 29, name: "Termo con flores", tag: "Regalo", price: 1200, size: "Mediano", cat: "detalles", desc: "Flores mixtas en tonalidad elegida por el cliente, dentro de un termo." },
  { id: 30, name: "Cariñito", tag: "Details", price: 530, size: "Chico", cat: "detalles", desc: "Bouquet chico de flores mixtas, según disponibilidad del mercado." },
  { id: 31, name: "Valentina", tag: "Small details", price: 350, size: "Chico", cat: "detalles", desc: "Gerberas, cama de margaritas, mixtas, follaje mixto y snapdragon." },
  { id: 32, name: "Hortensia Love", tag: "Small details", price: 350, size: "Chico", cat: "detalles", desc: "Hortensia con dólar o nube, estatil y envoltura rusa." },
  { id: 33, name: "Luna", tag: "Small details", price: 330, size: "Chico", cat: "detalles", desc: "Lily, gerbera, flores y follaje mixto, snapdragon." },
  { id: 34, name: "Petite Details", tag: "Corazonitos", price: 200, from: true, size: "Mini", cat: "detalles", desc: "Rosas $220 · Gerbera $200. Modelos solo con la flor y tonalidad que haya disponible en local." },
  { id: 35, name: "Daisies", tag: "Margaritas", price: 500, from: true, size: "Mediano", cat: "girasoles", desc: "Margaritas con follaje variado $680 · Crisantemos con eucalipto, nube y astromelia $500." },
  { id: 36, name: "Para el Dante", tag: "Para él", price: 680, size: "Mediano", cat: "para-el", desc: "Bouquet coreano de lilys, eucalipto, follaje y astromelias." },
  { id: 37, name: "Para el Carlos", tag: "Para él", price: 680, size: "Mediano", cat: "para-el", desc: "Bouquet de hortensia, gerberas, lily, dónde cama de dólar y statil." },
  { id: 38, name: "Para el Emiliano", tag: "Para él", price: 1200, size: "Grande", cat: "para-el", desc: "Bouquet en tonos azules, hortensia y flores frescas." },
  { id: 39, name: "Satori Exclusive", tag: "Diseño de autor", price: 1000, from: true, size: "A medida", cat: "luxury", desc: "Libertad creativa desde $1,000 MXN. La florista diseña una pieza única según la ocasión." }
];

window.CATS = [
  ["todos", "Todos"], ["luxury", "Luxury"], ["rosas", "Rosas"], ["coreano", "Coreano"],
  ["lilys", "Lilys"], ["gerberas", "Gerberas"], ["tulipanes", "Tulipanes"],
  ["girasoles", "Girasoles"], ["detalles", "Detalles"], ["para-el", "Para él"]
];

// Escenas del hero (cada una con su paleta y su ramo recortado; assets/hero/ = recorte al contorno, sin personas)
window.SCENES = [
  { word: "ROSE",  img: "assets/hero/p04.webp", name: "Mi Amor", tag: "Luxury Bouquet", price: 2850,
    bg: "#7d0f2e", bg2: "#c2203f", ink: "#fff3ee", word_c: "rgba(255,210,200,.16)", petal: ["#ff5a73","#ff9aa8","#b3122e"] },
  { word: "LILAC", img: "assets/hero/p12.webp", name: "Layla", tag: "Bouquet", price: 1200,
    bg: "#b9a6e8", bg2: "#f1e6ff", ink: "#2c1a4d", word_c: "rgba(255,255,255,.35)", petal: ["#d9c6ff","#ffffff","#a78bfa"] },
  { word: "BLUSH", img: "assets/hero/p27.webp", name: "Bella", tag: "Corean Style", price: 680,
    bg: "#f4a9b9", bg2: "#ffe3e8", ink: "#4a1426", word_c: "rgba(255,255,255,.42)", petal: ["#ffb3c1","#ffffff","#ff7f9a"] }
];

// Video de fondo del hero (opcional). Cuando exista, pon la ruta, p. ej. "videos/hero.mp4".
// Si queda vacío, el hero simula el enfoque con capas (blur → nítido) y parallax.
window.HERO_VIDEO = "";
