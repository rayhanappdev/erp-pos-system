import { api } from "../api.js";
import { store } from "../store.js";
import {
  confirmModal, esc, fmtBDT, fmtDateTime, listOf, loadingHTML, num,
  openModal, searchIcon, statusBadge, toast, toastError,
} from "../utils.js";
import { dataTableHTML } from "../components/dataTable.js";
import { showReceipt } from "../components/receipt.js";

function invoiceBody(sale) {
  const items = sale.items || [];
  return `
    <div class="kv mb-2">
      <div><span>Invoice</span><b class="mono">${esc(sale.invoiceNo || `#${sale.id}`)}</b></div>
      <div><span>Date</span><b>${fmtDateTime(sale.date || sale.createdAt)}</b></div>
      <div><span>Customer</span><b>${esc(sale.customerName || "Walk-in Customer")}</b></div>
      <div><span>Payment</span><b>${esc(sale.paymentMethod || "Cash")}</b></div>
      <div><span>Status</span><b>${statusBadge(sale.status || "completed")}</b></div>
    </div>
    <table class="invoice-lines">
      <thead><tr><th>Item</th><th class="text-right">Qty</th><th class="text-right">Price</th><th class="text-right">Total</th></tr></thead>
      <tbody>${items.map((i) => `<tr>
        <td>${esc(i.name)}</td><td class="text-right">${num(i.qty)}</td>
        <td class="text-right">${fmtBDT(i.price)}</td>
        <td class="text-right"><strong>${fmtBDT(i.lineTotal ?? num(i.price) * num(i.qty))}</strong></td>
      </tr>`).join("") || `<tr><td colspan="4" class="muted">No line items.</td></tr>`}</tbody>
    </table>
    <div class="kv mt-2">
      <div><span>Subtotal</span><b>${fmtBDT(sale.subtotal)}</b></div>
      ${num(sale.discount) ? `<div><span>Discount</span><b>− ${fmtBDT(sale.discount)}</b></div>` : ""}
      <div><span>VAT (${num(sale.vatRate)}%)</span><b>${fmtBDT(sale.vat)}</b></div>
      <div><span>Total</span><b style="font-size:16px">${fmtBDT(sale.total)}</b></div>
      <div><span>Paid</span><b>${fmtBDT(sale.paidAmount)}</b></div>
      ${num(sale.change) > 0 ? `<div><span>Change</span><b>${fmtBDT(sale.change)}</b></div>` : ""}
      ${num(sale.due) > 0 ? `<div><span>Due</span><b>${fmtBDT(sale.due)}</b></div>` : ""}
    </div>`;
}

/** Sales history: table, invoice viewer, refund. */
export async function renderSales(el) {
  el.innerHTML = `
    <div class="page-head"><h1>Sales History</h1><p>Every invoice from the POS counter.</p></div>
    <div class="toolbar">
      <div class="search-wrap">${searchIcon}<input id="salesSearch" class="input" type="search" placeholder="Filter by invoice or customer…"></div>
      <span class="muted small" id="salesCount"></span>
    </div>
    <div id="salesTable">${loadingHTML}</div>`;
  const tableEl = el.querySelector("#salesTable");
  let sales = [];

  function draw() {
    const term = el.querySelector("#salesSearch").value.trim().toLowerCase();
    const rows = term
      ? sales.filter((s) => `${s.invoiceNo || s.id} ${s.customerName || ""}`.toLowerCase().includes(term))
      : sales;
    el.querySelector("#salesCount").textContent =
      `${rows.length} invoice${rows.length === 1 ? "" : "s"} · ${fmtBDT(rows.reduce((a, s) => a + num(s.total), 0))}`;
    tableEl.innerHTML = dataTableHTML({
      rows,
      emptyTitle: "No sales found",
      emptySub: "Completed POS sales will appear here.",
      columns: [
        { key: "invoiceNo", label: "Invoice", render: (s) => `<strong class="mono">${esc(s.invoiceNo || `#${s.id}`)}</strong>` },
        { key: "date", label: "Date", render: (s) => fmtDateTime(s.date || s.createdAt) },
        { key: "customerName", label: "Customer", render: (s) => esc(s.customerName || "Walk-in") },
        { key: "paymentMethod", label: "Payment", render: (s) => `<span class="badge">${esc(s.paymentMethod || "Cash")}</span>` },
        { key: "total", label: "Total", num: true, render: (s) => `<strong>${fmtBDT(s.total)}</strong>` },
        { key: "due", label: "Due", num: true, render: (s) => num(s.due) > 0 ? `<span class="badge badge-amber">${fmtBDT(s.due)}</span>` : "—" },
        { key: "status", label: "Status", render: (s) => statusBadge(s.status || "completed") },
      ],
      rowActions: (s) => `
        <button class="btn btn-outline btn-sm" type="button" data-view="${esc(s.id)}">View Invoice</button>
        ${String(s.status || "").toLowerCase() === "refunded" ? "" :
          `<button class="btn btn-danger btn-sm" type="button" data-refund="${esc(s.id)}">Refund</button>`}`,
    });
    wire();
  }

  async function load() {
    tableEl.innerHTML = loadingHTML;
    try { sales = listOf(await api.sales()); draw(); }
    catch (err) { toastError(err); tableEl.innerHTML = `<div class="empty"><strong>Could not load sales</strong>${esc(err.message)}</div>`; }
  }

  function wire() {
    tableEl.querySelectorAll("[data-view]").forEach((b) =>
      b.addEventListener("click", async () => {
        let sale = sales.find((s) => String(s.id) === b.dataset.view);
        try {
          const fresh = await api.sale(b.dataset.view);
          sale = fresh.sale || fresh;
        } catch { /* fall back to list row */ }
        openModal({
          title: `Invoice ${sale.invoiceNo || `#${sale.id}`}`,
          wide: true,
          body: invoiceBody(sale),
          foot: `<button class="btn btn-outline" type="button" data-close-btn>Close</button>
                 <button class="btn btn-dark" type="button" data-receipt>Print Receipt</button>`,
          onMount(root, close) {
            root.querySelector("[data-receipt]").addEventListener("click", () => {
              close(); showReceipt(sale, store.settings);
            });
          },
        });
      }));
    tableEl.querySelectorAll("[data-refund]").forEach((b) =>
      b.addEventListener("click", async () => {
        const sale = sales.find((s) => String(s.id) === b.dataset.refund);
        const ok = await confirmModal({
          title: "Refund this sale?",
          message: `Invoice ${sale?.invoiceNo || `#${b.dataset.refund}`} (${fmtBDT(sale?.total)}) will be marked refunded and stock restored.`,
          confirmLabel: "Refund Sale", danger: true,
        });
        if (!ok) return;
        try { await api.refundSale(b.dataset.refund); toast("Sale refunded."); load(); }
        catch (err) { toastError(err); }
      }));
  }

  el.querySelector("#salesSearch").addEventListener("input", draw);
  await load();
}
