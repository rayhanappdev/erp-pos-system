import { api } from "../api.js";
import {
  esc, fmtBDT, fmtDate, listOf, loadingHTML, num, openModal,
  statusBadge, toast, toastError,
} from "../utils.js";
import { dataTableHTML } from "../components/dataTable.js";

/** Purchases: PO list, new purchase order builder, receive stock. */
export async function renderPurchases(el) {
  el.innerHTML = `
    <div class="page-head flex-between">
      <div><h1>Purchases</h1><p>Purchase orders from suppliers. Receiving adds stock to inventory.</p></div>
      <button class="btn btn-primary" type="button" id="newPO">+ New Purchase Order</button>
    </div>
    <div id="poTable">${loadingHTML}</div>`;
  const tableEl = el.querySelector("#poTable");

  async function load() {
    tableEl.innerHTML = loadingHTML;
    try {
      const purchases = listOf(await api.purchases());
      tableEl.innerHTML = dataTableHTML({
        rows: purchases,
        emptyTitle: "No purchase orders yet",
        emptySub: "Create a purchase order to restock from a supplier.",
        columns: [
          { key: "id", label: "PO", render: (p) => `<strong class="mono">#${esc(p.id)}</strong>` },
          { key: "supplierName", label: "Supplier", render: (p) => esc(p.supplierName || `Supplier #${p.supplierId ?? "—"}`) },
          { key: "items", label: "Items", render: (p) => {
            const items = p.items || [];
            const qty = items.reduce((a, i) => a + num(i.qty), 0);
            return `${items.length} line${items.length === 1 ? "" : "s"} · ${qty} units`;
          } },
          { key: "date", label: "Date", render: (p) => fmtDate(p.date || p.createdAt) },
          { key: "total", label: "Total", num: true, render: (p) => `<strong>${fmtBDT(p.total)}</strong>` },
          { key: "status", label: "Status", render: (p) => statusBadge(p.status || "pending") },
        ],
        rowActions: (p) => String(p.status || "").toLowerCase() === "received"
          ? `<span class="muted small">Stock added</span>`
          : `<button class="btn btn-primary btn-sm" type="button" data-receive="${esc(p.id)}">Receive</button>`,
      });
      tableEl.querySelectorAll("[data-receive]").forEach((b) =>
        b.addEventListener("click", async () => {
          b.disabled = true; b.textContent = "Receiving…";
          try {
            await api.receivePurchase(b.dataset.receive);
            toast("Purchase received — stock updated."); load();
          } catch (err) { toastError(err); b.disabled = false; b.textContent = "Receive"; }
        }));
    } catch (err) { toastError(err); tableEl.innerHTML = `<div class="empty"><strong>Could not load purchases</strong>${esc(err.message)}</div>`; }
  }

  async function openNewPO() {
    let suppliers = [], products = [];
    try {
      [suppliers, products] = await Promise.all([
        api.suppliers().then(listOf), api.products({}).then(listOf),
      ]);
    } catch (err) { toastError(err); return; }
    if (!suppliers.length) { toast("Add a supplier first, then create a purchase order.", "error"); return; }
    if (!products.length) { toast("Add products to inventory first.", "error"); return; }

    const productOptions = products.map((p) =>
      `<option value="${esc(p.id)}" data-cost="${num(p.cost)}">${esc(p.name)} (stock ${num(p.stock)})</option>`).join("");

    openModal({
      title: "New Purchase Order",
      subtitle: "Stock is added when the order is received.",
      wide: true,
      body: `
        <div class="field mb-2"><label for="poSupplier">Supplier</label>
          <select id="poSupplier" class="select">
            ${suppliers.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}${s.phone ? ` · ${esc(s.phone)}` : ""}</option>`).join("")}
          </select></div>
        <div id="poItems"></div>
        <button class="btn btn-outline btn-sm" type="button" id="poAddLine">+ Add Item</button>
        <div class="flex-between mt-2"><span class="muted">Order total</span><strong id="poTotal" style="font-size:18px">${fmtBDT(0)}</strong></div>`,
      foot: `<button class="btn btn-outline" type="button" data-close-btn>Cancel</button>
             <button class="btn btn-primary" type="button" data-save>Create Purchase Order</button>`,
      onMount(root, close) {
        const itemsEl = root.querySelector("#poItems");
        const totalEl = root.querySelector("#poTotal");
        const recalc = () => {
          let total = 0;
          itemsEl.querySelectorAll(".po-item-row").forEach((row) => {
            total += num(row.querySelector("[data-qty]").value) * num(row.querySelector("[data-cost]").value);
          });
          totalEl.textContent = fmtBDT(total);
        };
        const addLine = () => {
          const row = document.createElement("div");
          row.className = "po-item-row";
          row.innerHTML = `
            <div class="field"><label>Product</label><select class="select" data-product>${productOptions}</select></div>
            <div class="field"><label>Qty</label><input class="input" type="number" min="1" step="any" value="10" data-qty></div>
            <div class="field"><label>Unit Cost (৳)</label><input class="input" type="number" min="0" step="any" data-cost></div>
            <button class="btn btn-danger btn-sm" type="button" data-remove aria-label="Remove line">&times;</button>`;
          const select = row.querySelector("[data-product]");
          const cost = row.querySelector("[data-cost]");
          const syncCost = () => { cost.value = select.selectedOptions[0]?.dataset.cost || ""; recalc(); };
          select.addEventListener("change", syncCost);
          row.querySelector("[data-qty]").addEventListener("input", recalc);
          cost.addEventListener("input", recalc);
          row.querySelector("[data-remove]").addEventListener("click", () => { row.remove(); recalc(); });
          itemsEl.appendChild(row);
          syncCost();
        };
        addLine();
        root.querySelector("#poAddLine").addEventListener("click", addLine);
        root.querySelector("[data-save]").addEventListener("click", async () => {
          const items = [...itemsEl.querySelectorAll(".po-item-row")].map((row) => ({
            productId: row.querySelector("[data-product]").value,
            qty: num(row.querySelector("[data-qty]").value),
            cost: num(row.querySelector("[data-cost]").value),
          })).filter((i) => i.productId && i.qty > 0);
          if (!items.length) { toast("Add at least one item with quantity.", "error"); return; }
          try {
            await api.createPurchase({ supplierId: root.querySelector("#poSupplier").value, items });
            close(); toast("Purchase order created."); load();
          } catch (err) { toastError(err); }
        });
      },
    });
  }

  el.querySelector("#newPO").addEventListener("click", openNewPO);
  await load();
}
