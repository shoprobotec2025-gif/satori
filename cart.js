(function (window) {
  "use strict";

  const storageKey = "satori-cart-v1";
  const changeEvent = "cart:change";
  const maxQty = 99;

  function productById(id) {
    return window.PRODUCTS?.find(product => product.id === id);
  }

  function getStorage() {
    try {
      return window.localStorage ?? globalThis.localStorage;
    } catch {
      return undefined;
    }
  }

  function readStorage(storage = getStorage(), fallback = null) {
    try {
      return storage?.getItem(storageKey) ?? null;
    } catch {
      return fallback;
    }
  }

  function parseCart(value) {
    const cart = new Map();
    let entries;
    try {
      entries = JSON.parse(value);
    } catch {
      return cart;
    }
    if (!Array.isArray(entries)) return cart;

    for (const entry of entries) {
      if (!entry) continue;
      const { id, qty } = entry;
      if (Number.isInteger(qty) && qty > 0 && productById(id)) {
        cart.set(id, Math.min(qty, maxQty));
      }
    }
    return cart;
  }

  let quantities = parseCart(readStorage());

  function serialize(cart) {
    return JSON.stringify(Array.from(cart, ([id, qty]) => ({ id, qty })));
  }

  function items() {
    const result = [];
    for (const [id, qty] of quantities) {
      const product = productById(id);
      if (!product) continue;
      const { name, tag, price, from } = product;
      result.push({
        id, name, tag, price, from: from === true, qty,
        subtotal: price * qty,
        img: `assets/sm/p${String(id).padStart(2, "0")}.webp`
      });
    }
    return result;
  }

  function snapshot() {
    const currentItems = items();
    return {
      items: currentItems,
      count: currentItems.reduce((sum, item) => sum + item.qty, 0),
      total: currentItems.reduce((sum, item) => sum + item.subtotal, 0)
    };
  }

  function notify() {
    const CustomEvent = window.CustomEvent ?? globalThis.CustomEvent;
    window.dispatchEvent(new CustomEvent(changeEvent, { detail: snapshot() }));
  }

  function saveAndNotify() {
    try {
      getStorage()?.setItem(storageKey, serialize(quantities));
    } catch {
      // El carrito sigue disponible en memoria.
    }
    notify();
  }

  function remove(id) {
    if (quantities.delete(id)) saveAndNotify();
  }

  function setQty(id, qty) {
    if (!Number.isFinite(qty)) return;
    if (qty <= 0) {
      remove(id);
      return;
    }
    if (!productById(id)) return;
    const nextQty = Math.min(Math.max(1, Math.trunc(qty)), maxQty);
    if (quantities.get(id) === nextQty) return;
    quantities.set(id, nextQty);
    saveAndNotify();
  }

  function add(id, qty = 1) {
    if (!Number.isFinite(qty) || qty <= 0) return;
    setQty(id, (quantities.get(id) ?? 0) + Math.max(1, Math.trunc(qty)));
  }

  function clear() {
    if (!quantities.size) return;
    quantities.clear();
    saveAndNotify();
  }

  function money(n) {
    return `$${n.toLocaleString("es-MX")}`;
  }

  function message() {
    const { items: currentItems, total } = snapshot();
    const lines = currentItems.map(({ qty, name, from, subtotal }) =>
      `• ${qty} × ${name} — ${from ? "desde " : ""}${money(subtotal)}`
    );
    const note = currentItems.some(item => item.from) ? ' (algunos precios son "desde")' : "";
    return [
      "Hola Satori, quiero hacer este pedido 🌸",
      "",
      ...lines,
      "",
      `Total estimado: ${money(total)}${note}`,
      "",
      "¿Me confirman disponibilidad y envío?"
    ].join("\n");
  }

  function waLink() {
    return items().length ? `https://wa.me/${window.WA_NUMBER}?text=${encodeURIComponent(message())}` : null;
  }

  function subscribe(fn) {
    const listener = event => fn(event.detail);
    window.addEventListener(changeEvent, listener);
    return () => window.removeEventListener(changeEvent, listener);
  }

  window.addEventListener("storage", event => {
    if (event.key !== storageKey && event.key !== null) return;
    if (event.storageArea && event.storageArea !== getStorage()) return;

    // El evento puede estar en cola mientras otra pestaña escribe un valor más reciente.
    const value = event.storageArea ? readStorage(event.storageArea, event.newValue) : event.newValue;
    const nextCart = parseCart(value);
    if (serialize(nextCart) === serialize(quantities)) return;
    quantities = nextCart;
    notify();
  });

  window.SatoriCart = {
    add, remove, setQty, clear, items,
    count: () => snapshot().count,
    total: () => snapshot().total,
    hasFromPrices: () => items().some(item => item.from),
    money, message, waLink, subscribe
  };
})(window);
