import { esc, fmtBDT, fmtDateTime, num } from "../utils.js";

/** Thermal-style receipt HTML for a sale. */
export function receiptHTML(sale, settings = {}) {
  const items = sale.items || [];
  const rows = items.map((i) => `
    <tr>
      <td>${esc(i.name)}<br><span style="color:#666">${fmtBDT(i.price)} × ${num(i.qty)}</span></td>
      <td style="text-align:right">${fmtBDT(i.lineTotal ?? num(i.price) * num(i.qty))}</td>
    </tr>`).join("");
  return `<div class="receipt" id="receiptPaper">
    <div class="r-shop">
      <h2>${esc(settings.shopName || "ERP POS")}</h2>
      ${settings.address ? `<p>${esc(settings.address)}</p>` : ""}
      ${settings.phone ? `<p>Phone: ${esc(settings.phone)}</p>` : ""}
    </div>
    <div class="r-rule"></div>
    <div class="r-meta">
      <div><span>Invoice</span><b>${esc(sale.invoiceNo || `#${sale.id ?? ""}`)}</b></div>
      <div><span>Date</span><span>${fmtDateTime(sale.date || sale.createdAt)}</span></div>
      <div><span>Customer</span><span>${esc(sale.customerName || "Walk-in Customer")}</span></div>
      ${sale.cashierName ? `<div><span>Cashier</span><span>${esc(sale.cashierName)}</span></div>` : ""}
    </div>
    <div class="r-rule"></div>
    <table>
      <thead><tr><th>Item</th><th style="text-align:right">Amount</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="2">No items</td></tr>`}</tbody>
    </table>
    <div class="r-rule"></div>
    <div class="r-total">
      <div><span>Subtotal</span><span>${fmtBDT(sale.subtotal)}</span></div>
      ${num(sale.discount) ? `<div><span>Discount</span><span>− ${fmtBDT(sale.discount)}</span></div>` : ""}
      <div><span>VAT (${num(sale.vatRate)}%)</span><span>${fmtBDT(sale.vat)}</span></div>
      <div class="r-grand"><span>TOTAL</span><span>${fmtBDT(sale.total)}</span></div>
      <div><span>Paid (${esc(sale.paymentMethod || "Cash")})</span><span>${fmtBDT(sale.paidAmount)}</span></div>
      ${num(sale.change) > 0 ? `<div><span>Change</span><span>${fmtBDT(sale.change)}</span></div>` : ""}
      ${num(sale.due) > 0 ? `<div><span><b>Due</b></span><span><b>${fmtBDT(sale.due)}</b></span></div>` : ""}
    </div>
    <div class="r-rule"></div>
    <p class="r-thanks">Thank you for shopping with us.<br>Please come again.</p>
    <div class="r-barcode" aria-hidden="true"></div>
    <div class="r-code">${esc(sale.invoiceNo || sale.id || "")}</div>
  </div>`;
}

/**
 * Show receipt modal with Print + New Sale actions.
 * onNewSale() runs when the cashier starts the next sale / closes.
 */
export function showReceipt(sale, settings, { onNewSale = null } = {}) {
  const root = document.getElementById("receiptRoot");
  root.innerHTML = `
    <div class="receipt-backdrop">
      <div class="receipt-shell">
        ${receiptHTML(sale, settings)}
        <div class="receipt-actions">
          <button class="btn btn-dark" type="button" data-print>Print Receipt</button>
          <button class="btn btn-primary" type="button" data-new>New Sale</button>
        </div>
      </div>
    </div>`;
  const close = () => { root.innerHTML = ""; };
  root.querySelector("[data-print]").addEventListener("click", () => window.print());
  root.querySelector("[data-new]").addEventListener("click", () => { close(); if (onNewSale) onNewSale(); });
  root.querySelector(".receipt-backdrop").addEventListener("mousedown", (e) => {
    if (e.target.classList.contains("receipt-backdrop")) { close(); if (onNewSale) onNewSale(); }
  });
  return close;
}
