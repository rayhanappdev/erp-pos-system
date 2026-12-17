import { api } from "../api.js";
import {
  confirmModal, debounce, esc, fmtBDT, listOf, loadingHTML, num,
  openModal, searchIcon, toast, toastError,
} from "../utils.js";
import { dataTableHTML } from "../components/dataTable.js";
import { stockBadge } from "../components/productGrid.js";

const FIELDS = [
  ["name", "Product Name", "text", true], ["sku", "SKU", "text"], ["barcode", "Barcode", "text"],
  ["category", "Category", "text"], ["unit", "Unit (pcs/kg/litre)", "text"],
  ["cost", "Cost Price (৳)", "number"], ["price", "Selling Price (৳)", "number"],
  ["stock", "Stock Quantity", "number"], ["reorderLevel", "Reorder Level", "number"],
  ["image", "Image URL", "url"],
];

function productForm(product = {}) {
  return `<form id="productForm" class="form-grid">
    ${FIELDS.map(([key, label, type, required]) => `
      <div class="field ${key === "image" || key === "name" ? "span-2" : ""}">
        <label for="pf-${key}">${label}${required ? " *" : ""}</label>
        <input id="pf-${key}" name="${key}" class="input" type="${type}" ${type === "number" ? 'min="0" step="any"' : ""}
          value="${esc(product[key] ?? "")}" ${required ? "required" : ""}>
      </div>`).join("")}
  </form>`;
}

function readForm(root) {
  const data = {};
  FIELDS.forEach(([key, , type]) => {
    const v = root.querySelector(`#pf-${key}`).value.trim();
    data[key] = type === "number" ? num(v) : v;
  });
  return data;
}

/** Inventory: searchable table, add/edit/delete, quick stock adjust. */
export async function renderInventory(el) {
  el.innerHTML = `
    <div class="page-head flex-between">
      <div><h1>Inventory</h1><p>Products, prices and stock levels.</p></div>
      <button class="btn btn-primary" type="button" id="addProduct">+ Add Product</button>
    </div>
    <div class="toolbar">
      <div class="search-wrap">${searchIcon}<input id="invSearch" class="input" type="search" placeholder="Search name, SKU or barcode…"></div>
      <label class="flex small" style="gap:7px"><input type="checkbox" id="lowOnly"> Low stock only</label>
      <span class="muted small" id="invCount"></span>
    </div>
    <div id="invTable">${loadingHTML}</div>`;

  const tableEl = el.querySelector("#invTable");
  let products = [];

  async function load() {
    tableEl.innerHTML = loadingHTML;
    try {
      products = listOf(await api.products({
        search: el.querySelector("#invSearch").value.trim(),
        lowStock: el.querySelector("#lowOnly").checked ? 1 : "",
      }));
      el.querySelector("#invCount").textContent = `${products.length} product${products.length === 1 ? "" : "s"}`;
      tableEl.innerHTML = dataTableHTML({
        rows: products,
        emptyTitle: "No products found",
        emptySub: "Add a product or clear the search.",
        columns: [
          { key: "name", label: "Product", render: (p) => `
            <div class="cell-main">
              ${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy" onerror="this.remove()">` : ""}
              <div><strong>${esc(p.name)}</strong><span class="mono">${esc(p.sku || p.barcode || "")}</span></div>
            </div>` },
          { key: "category", label: "Category", render: (p) => p.category ? `<span class="badge">${esc(p.category)}</span>` : "—" },
          { key: "cost", label: "Cost", num: true, render: (p) => fmtBDT(p.cost) },
          { key: "price", label: "Price", num: true, render: (p) => `<strong>${fmtBDT(p.price)}</strong>` },
          { key: "stock", label: "Stock", render: (p) => `
            <div class="flex" style="gap:8px">${stockBadge(p)}
              <span class="stock-adjust">
                <button type="button" data-stock="-1" data-id="${esc(p.id)}" aria-label="Decrease stock">−</button>
                <button type="button" data-stock="1" data-id="${esc(p.id)}" aria-label="Increase stock">+</button>
              </span>
            </div>` },
        ],
        rowActions: (p) => `
          <button class="btn btn-outline btn-sm" type="button" data-edit="${esc(p.id)}">Edit</button>
          <button class="btn btn-danger btn-sm" type="button" data-del="${esc(p.id)}">Delete</button>`,
      });
      wire();
    } catch (err) { toastError(err); tableEl.innerHTML = `<div class="empty"><strong>Could not load inventory</strong>${esc(err.message)}</div>`; }
  }

  function openEditor(product = null) {
    openModal({
      title: product ? "Edit Product" : "Add Product",
      subtitle: product ? product.name : "New item for POS and inventory.",
      wide: true,
      body: productForm(product || { unit: "pcs", reorderLevel: 5 }),
      foot: `<button class="btn btn-outline" type="button" data-close-btn>Cancel</button>
             <button class="btn btn-primary" type="button" data-save>${product ? "Save Changes" : "Add Product"}</button>`,
      onMount(root, close) {
        root.querySelector("[data-save]").addEventListener("click", async () => {
          const data = readForm(root);
          if (!data.name) { toast("Product name is required.", "error"); return; }
          try {
            if (product) await api.updateProduct(product.id, data);
            else await api.createProduct(data);
            close(); toast(product ? "Product updated." : "Product added."); load();
          } catch (err) { toastError(err); }
        });
      },
    });
  }

  function wire() {
    tableEl.querySelectorAll("[data-edit]").forEach((b) =>
      b.addEventListener("click", () => openEditor(products.find((p) => String(p.id) === b.dataset.edit))));
    tableEl.querySelectorAll("[data-del]").forEach((b) =>
      b.addEventListener("click", async () => {
        const p = products.find((x) => String(x.id) === b.dataset.del);
        const ok = await confirmModal({
          title: "Delete product?",
          message: `“${p?.name}” will be removed from inventory and the POS grid.`,
          confirmLabel: "Delete", danger: true,
        });
        if (!ok) return;
        try { await api.deleteProduct(b.dataset.del); toast("Product deleted."); load(); }
        catch (err) { toastError(err); }
      }));
    tableEl.querySelectorAll("[data-stock]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try { await api.adjustStock(b.dataset.id, num(b.dataset.stock)); load(); }
        catch (err) { toastError(err); b.disabled = false; }
      }));
  }

  el.querySelector("#addProduct").addEventListener("click", () => openEditor());
  el.querySelector("#invSearch").addEventListener("input", debounce(load, 280));
  el.querySelector("#lowOnly").addEventListener("change", load);
  await load();
}
