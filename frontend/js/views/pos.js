import { api } from "../api.js";
import { store, vatRate } from "../store.js";
import {
  debounce, esc, fmtBDT, fmtDateTime, listOf, loadingHTML, num,
  openModal, searchIcon, toast, toastError,
} from "../utils.js";
import { renderProductGrid } from "../components/productGrid.js";
import { cartTotals, renderCartPanel } from "../components/cartPanel.js";
import { showReceipt } from "../components/receipt.js";

// Cart state survives mode switches within the session.
const state = {
  products: [], categories: [], customers: [],
  category: "", search: "",
  lines: [], customerId: "", discount: "", paymentMethod: "Cash", paidAmount: "",
};

function addToCart(product) {
  const line = state.lines.find((l) => String(l.product.id) === String(product.id));
  const inCart = line ? line.qty : 0;
  if (inCart + 1 > num(product.stock)) {
    toast(`Only ${num(product.stock)} × ${product.name} in stock.`, "error");
    return;
  }
  if (line) line.qty += 1;
  else state.lines.push({ product, qty: 1 });
  refreshCart();
}

function resetSale() {
  state.lines = []; state.customerId = ""; state.discount = ""; state.paidAmount = "";
  state.paymentMethod = "Cash";
}

let cartEl = null;
let gridEl = null;

function refreshCart() {
  if (!cartEl) return;
  // Preserve focus/caret in discount & paid inputs across re-renders.
  const activeId = document.activeElement?.id;
  const caret = document.activeElement?.selectionStart;
  renderCartPanel(cartEl, {
    lines: state.lines, customers: state.customers, customerId: state.customerId,
    discount: state.discount, vatRate: vatRate(),
    paymentMethod: state.paymentMethod, paidAmount: state.paidAmount,
  }, handlers);
  if (activeId === "cartDiscount" || activeId === "cartPaid") {
    const input = cartEl.querySelector(`#${activeId}`);
    if (input) { input.focus(); try { input.setSelectionRange(caret, caret); } catch { /* number inputs */ } }
  }
}

const handlers = {
  onQty(id, delta) {
    const line = state.lines.find((l) => String(l.product.id) === String(id));
    if (!line) return;
    if (delta > 0 && line.qty + 1 > num(line.product.stock)) {
      toast(`Only ${num(line.product.stock)} in stock.`, "error"); return;
    }
    line.qty += delta;
    if (line.qty <= 0) state.lines = state.lines.filter((l) => l !== line);
    refreshCart();
  },
  onRemove(id) {
    state.lines = state.lines.filter((l) => String(l.product.id) !== String(id));
    refreshCart();
  },
  onCustomer(id) { state.customerId = id; refreshCart(); },
  onDiscount(v) { state.discount = v; refreshCart(); },
  onPaid(v) { state.paidAmount = v; refreshCart(); },
  onMethod(m) { state.paymentMethod = m; refreshCart(); },
  onClear() { resetSale(); refreshCart(); toast("Cart cleared."); },
  onHold: holdBill,
  onHeld: showHeldBills,
  onCharge: charge,
};

async function loadProducts() {
  if (!gridEl) return;
  gridEl.innerHTML = loadingHTML;
  try {
    const data = await api.products({ search: state.search, category: state.category });
    state.products = listOf(data);
    renderProductGrid(gridEl, state.products, addToCart);
  } catch (err) {
    gridEl.innerHTML = `<div class="empty"><strong>Could not load products</strong>${esc(err.message)}</div>`;
  }
}

async function holdBill() {
  if (!state.lines.length) return;
  const customer = state.customers.find((c) => String(c.id) === String(state.customerId));
  const label = customer ? customer.name : `Bill · ${new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
  try {
    await api.createHeldBill({
      label,
      customerId: state.customerId || null,
      items: state.lines.map((l) => ({ productId: l.product.id, qty: l.qty, name: l.product.name, price: l.product.price })),
    });
    resetSale(); refreshCart();
    toast(`Bill held as “${label}”.`);
  } catch (err) { toastError(err); }
}

async function showHeldBills() {
  let bills = [];
  try { bills = listOf(await api.heldBills()); }
  catch (err) { toastError(err); return; }
  openModal({
    title: "Held Bills",
    subtitle: "Resume a parked sale or discard it.",
    body: bills.length ? `<div class="held-list">${bills.map((b) => {
      const items = b.items || [];
      const total = items.reduce((a, i) => a + num(i.price) * num(i.qty), 0);
      return `<div class="held-item">
        <div><strong>${esc(b.label || `Held bill #${b.id}`)}</strong>
          <div class="muted small">${items.reduce((a, i) => a + num(i.qty), 0)} items${b.createdAt || b.date ? ` · ${fmtDateTime(b.createdAt || b.date)}` : ""}${total ? ` · ${fmtBDT(total)}` : ""}</div>
        </div>
        <div class="flex">
          <button class="btn btn-primary btn-sm" type="button" data-resume="${esc(b.id)}">Resume</button>
          <button class="btn btn-danger btn-sm" type="button" data-discard="${esc(b.id)}">Discard</button>
        </div>
      </div>`;
    }).join("")}</div>`
      : `<div class="empty"><strong>No held bills</strong>Use “Hold Bill” to park the current sale.</div>`,
    onMount(root, close) {
      root.querySelectorAll("[data-resume]").forEach((btn) =>
        btn.addEventListener("click", async () => {
          const bill = bills.find((b) => String(b.id) === btn.dataset.resume);
          if (!bill) return;
          try {
            // Resolve full product records so prices/stock are current.
            const all = listOf(await api.products({}));
            const byId = new Map(all.map((p) => [String(p.id), p]));
            state.lines = (bill.items || []).map((i) => {
              const product = byId.get(String(i.productId)) ||
                { id: i.productId, name: i.name || "Item", price: i.price || 0, stock: 9999 };
              return { product, qty: num(i.qty) || 1 };
            });
            state.customerId = bill.customerId || "";
            state.discount = ""; state.paidAmount = "";
            await api.deleteHeldBill(bill.id).catch(() => {});
            close(); refreshCart();
            toast("Held bill resumed.");
          } catch (err) { toastError(err); }
        }));
      root.querySelectorAll("[data-discard]").forEach((btn) =>
        btn.addEventListener("click", async () => {
          try {
            await api.deleteHeldBill(btn.dataset.discard);
            close(); toast("Held bill discarded."); showHeldBills();
          } catch (err) { toastError(err); }
        }));
    },
  });
}

async function charge() {
  if (!state.lines.length) return;
  const t = cartTotals(state.lines, state.discount, vatRate());
  const paid = state.paidAmount === "" ? Math.ceil(t.total) : num(state.paidAmount);
  if (paid < t.total && !state.customerId) {
    toast("Paid amount is less than the total. Select a customer to keep the due, or collect full payment.", "error");
    return;
  }
  const chargeBtn = cartEl.querySelector("[data-charge]");
  if (chargeBtn) { chargeBtn.disabled = true; chargeBtn.textContent = "Processing…"; }
  try {
    const data = await api.createSale({
      customerId: state.customerId || null,
      items: state.lines.map((l) => ({ productId: l.product.id, qty: l.qty })),
      discount: num(state.discount),
      paymentMethod: state.paymentMethod,
      paidAmount: paid,
    });
    const sale = data.sale || data;
    resetSale(); refreshCart();
    loadProducts(); // stock changed
    toast(`Sale ${sale.invoiceNo || ""} completed.`);
    showReceipt(sale, store.settings, { onNewSale: () => document.getElementById("posSearch")?.focus() });
  } catch (err) {
    toastError(err);
    refreshCart();
  }
}

/** POS counter view. */
export async function renderPOS(el) {
  el.innerHTML = `
  <div class="pos-layout">
    <section class="pos-left">
      <div class="pos-toolbar">
        <div class="search-wrap">${searchIcon}
          <input id="posSearch" class="input" type="search" placeholder="Search by name, barcode or SKU — press Enter to add exact barcode match" autocomplete="off">
        </div>
        <button class="btn btn-outline" type="button" id="posRefresh">Refresh</button>
      </div>
      <div class="chip-row pos-cats" id="posCats"></div>
      <div id="posGrid">${loadingHTML}</div>
    </section>
    <aside class="cart-panel" id="cartPanel"></aside>
  </div>`;

  gridEl = el.querySelector("#posGrid");
  cartEl = el.querySelector("#cartPanel");
  const catsEl = el.querySelector("#posCats");
  const searchInput = el.querySelector("#posSearch");
  searchInput.value = state.search;

  const renderCats = () => {
    const cats = [{ name: "", count: null }, ...state.categories];
    catsEl.innerHTML = cats.map((c) => {
      const name = typeof c === "string" ? c : c.name;
      const count = typeof c === "object" && c.count != null ? ` (${c.count})` : "";
      return `<button type="button" class="chip ${state.category === name ? "active" : ""}" data-cat="${esc(name)}">${esc(name || "All Products")}${count}</button>`;
    }).join("");
    catsEl.querySelectorAll("[data-cat]").forEach((b) =>
      b.addEventListener("click", () => { state.category = b.dataset.cat; renderCats(); loadProducts(); }));
  };

  const debouncedSearch = debounce(() => loadProducts(), 260);
  searchInput.addEventListener("input", () => { state.search = searchInput.value.trim(); debouncedSearch(); });
  searchInput.addEventListener("keydown", async (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const term = searchInput.value.trim();
    if (!term) return;
    try {
      const found = listOf(await api.products({ search: term }));
      const exact = found.find((p) =>
        String(p.barcode || "") === term || String(p.sku || "").toLowerCase() === term.toLowerCase());
      const pick = exact || (found.length === 1 ? found[0] : null);
      if (pick) {
        if (num(pick.stock) <= 0) { toast(`${pick.name} is out of stock.`, "error"); return; }
        addToCart(pick);
        toast(`Added ${pick.name}.`);
        searchInput.value = ""; state.search = ""; loadProducts();
      } else {
        toast(`No exact barcode/SKU match for “${term}”.`, "error");
      }
    } catch (err) { toastError(err); }
  });
  el.querySelector("#posRefresh").addEventListener("click", () => { loadProducts(); loadSideData(); });

  async function loadSideData() {
    try {
      const [cats, customers] = await Promise.all([api.categories(), api.customers()]);
      state.categories = listOf(cats);
      state.customers = listOf(customers);
    } catch { /* grid error surface covers connectivity */ }
    renderCats(); refreshCart();
  }

  refreshCart();
  await Promise.all([loadProducts(), loadSideData()]);
  searchInput.focus();
}
