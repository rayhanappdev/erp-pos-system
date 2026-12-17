import { esc, fmtBDT, num, emptyHTML } from "../utils.js";

export function stockBadge(product) {
  const stock = num(product.stock);
  if (stock <= 0) return `<span class="badge badge-red stock-badge">Out of stock</span>`;
  if (stock <= num(product.reorderLevel || 5)) return `<span class="badge badge-amber stock-badge">Low · ${stock} left</span>`;
  return `<span class="badge badge-green stock-badge">${stock} in stock</span>`;
}

/** Render photo product cards into `el`; onAdd(product) when a card is tapped. */
export function renderProductGrid(el, products, onAdd) {
  if (!products?.length) {
    el.innerHTML = emptyHTML("No products found", "Try a different search or category.");
    return;
  }
  el.innerHTML = `<div class="product-grid">${products.map((p) => {
    const out = num(p.stock) <= 0;
    return `<button type="button" class="product-card" data-id="${esc(p.id)}" ${out ? "disabled" : ""}>
      <span class="product-photo">
        ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" onerror="this.remove()">` : ""}
        ${stockBadge(p)}
        ${p.category ? `<span class="badge cat-badge">${esc(p.category)}</span>` : ""}
      </span>
      <span class="product-info">
        <span class="p-name">${esc(p.name)}</span>
        <span class="p-sku mono">${esc(p.sku || p.barcode || "")}</span>
        <span class="p-price">${fmtBDT(p.price)}${p.unit ? ` <span>/ ${esc(p.unit)}</span>` : ""}</span>
      </span>
    </button>`;
  }).join("")}</div>`;
  el.querySelectorAll(".product-card").forEach((card) => {
    card.addEventListener("click", () => {
      const product = products.find((p) => String(p.id) === card.dataset.id);
      if (product) onAdd(product);
    });
  });
}
