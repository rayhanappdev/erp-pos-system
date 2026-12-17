import { esc, fmtBDT, num } from "../utils.js";

export const PAYMENT_METHODS = ["Cash", "bKash", "Nagad", "Card"];

/**
 * Compute cart totals. Lines: [{product, qty}].
 * VAT applies on (subtotal - discount).
 */
export function cartTotals(lines, discount, vatRatePct) {
  const subtotal = lines.reduce((a, l) => a + num(l.product.price) * num(l.qty), 0);
  const disc = Math.min(Math.max(0, num(discount)), subtotal);
  const taxable = subtotal - disc;
  const vat = (taxable * num(vatRatePct)) / 100;
  return { subtotal, discount: disc, vat, total: taxable + vat };
}

/**
 * Render the right-hand cart panel.
 * state: {lines, customers, customerId, discount, vatRate, paymentMethod, paidAmount}
 * handlers: {onQty(id,delta), onRemove(id), onCustomer(id), onDiscount(v),
 *            onMethod(m), onPaid(v), onHold(), onHeld(), onClear(), onCharge()}
 */
export function renderCartPanel(el, state, handlers) {
  const { lines, customers, customerId, discount, vatRate, paymentMethod, paidAmount } = state;
  const t = cartTotals(lines, discount, vatRate);
  const paid = num(paidAmount);
  const change = paid - t.total;
  const itemCount = lines.reduce((a, l) => a + num(l.qty), 0);

  const linesHTML = lines.length
    ? lines.map((l) => `
      <div class="cart-line">
        <div>
          <div class="cl-name">${esc(l.product.name)}</div>
          <div class="cl-unit">${fmtBDT(l.product.price)} × ${l.qty}</div>
        </div>
        <div class="cl-total">${fmtBDT(num(l.product.price) * num(l.qty))}</div>
        <div class="flex" style="gap:10px">
          <span class="qty-ctrl">
            <button type="button" data-dec="${esc(l.product.id)}" aria-label="Decrease">−</button>
            <span>${l.qty}</span>
            <button type="button" data-inc="${esc(l.product.id)}" aria-label="Increase">+</button>
          </span>
          <button type="button" class="cl-remove" data-remove="${esc(l.product.id)}">Remove</button>
        </div>
        <div></div>
      </div>`).join("")
    : `<div class="cart-empty"><strong>Cart is empty</strong>Tap a product or scan a barcode to start a sale.</div>`;

  const changeHTML = !lines.length ? "" : paid >= t.total
    ? `<div class="change-note ok"><span>Change to return</span><span>${fmtBDT(change)}</span></div>`
    : `<div class="change-note due"><span>Due remaining</span><span>${fmtBDT(Math.abs(change))}</span></div>`;

  el.innerHTML = `
    <div class="cart-head">
      <div><h2>Current Sale</h2><p class="muted small">${itemCount} item${itemCount === 1 ? "" : "s"} in cart</p></div>
      <div class="flex">
        <button class="btn btn-outline btn-sm" type="button" data-held>Held Bills</button>
        <button class="btn btn-ghost btn-sm" type="button" data-clear ${lines.length ? "" : "disabled"}>Clear</button>
      </div>
    </div>
    <div class="cart-items">${linesHTML}</div>
    <div class="cart-foot">
      <div class="field">
        <label for="cartCustomer">Customer</label>
        <select id="cartCustomer" class="select">
          <option value="">Walk-in Customer</option>
          ${customers.map((c) => `<option value="${esc(c.id)}" ${String(c.id) === String(customerId) ? "selected" : ""}>${esc(c.name)}${c.phone ? ` · ${esc(c.phone)}` : ""}${num(c.due) > 0 ? ` (due ${fmtBDT(c.due)})` : ""}</option>`).join("")}
        </select>
      </div>
      <div class="totals">
        <div class="t-row"><span>Subtotal</span><span>${fmtBDT(t.subtotal)}</span></div>
        <div class="t-row"><span>Discount</span><span>− ${fmtBDT(t.discount)}</span></div>
        <div class="t-row"><span>VAT (${num(vatRate)}%)</span><span>${fmtBDT(t.vat)}</span></div>
        <div class="t-grand"><span>Total</span><span>${fmtBDT(t.total)}</span></div>
      </div>
      <div class="cart-row">
        <div class="field"><label for="cartDiscount">Discount (৳)</label>
          <input id="cartDiscount" class="input" type="number" min="0" step="any" value="${esc(discount || "")}" placeholder="0"></div>
        <div class="field"><label for="cartPaid">Paid Amount (৳)</label>
          <input id="cartPaid" class="input" type="number" min="0" step="any" value="${esc(paidAmount || "")}" placeholder="${Math.ceil(t.total)}"></div>
      </div>
      <div class="field"><label>Payment Method</label>
        <div class="pay-methods">
          ${PAYMENT_METHODS.map((m) => `<button type="button" class="pay-btn ${m === paymentMethod ? "active" : ""}" data-method="${m}">${m}</button>`).join("")}
        </div>
      </div>
      ${changeHTML}
      <div class="cart-row">
        <button class="btn btn-outline" type="button" data-hold ${lines.length ? "" : "disabled"}>Hold Bill</button>
        <button class="btn btn-primary" type="button" data-charge ${lines.length ? "" : "disabled"}>Charge ${lines.length ? fmtBDT(t.total) : ""}</button>
      </div>
    </div>`;

  el.querySelectorAll("[data-inc]").forEach((b) => b.addEventListener("click", () => handlers.onQty(b.dataset.inc, 1)));
  el.querySelectorAll("[data-dec]").forEach((b) => b.addEventListener("click", () => handlers.onQty(b.dataset.dec, -1)));
  el.querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", () => handlers.onRemove(b.dataset.remove)));
  el.querySelectorAll("[data-method]").forEach((b) => b.addEventListener("click", () => handlers.onMethod(b.dataset.method)));
  el.querySelector("#cartCustomer").addEventListener("change", (e) => handlers.onCustomer(e.target.value));
  el.querySelector("#cartDiscount").addEventListener("input", (e) => handlers.onDiscount(e.target.value));
  el.querySelector("#cartPaid").addEventListener("input", (e) => handlers.onPaid(e.target.value));
  el.querySelector("[data-hold]").addEventListener("click", handlers.onHold);
  el.querySelector("[data-held]").addEventListener("click", handlers.onHeld);
  el.querySelector("[data-clear]").addEventListener("click", handlers.onClear);
  el.querySelector("[data-charge]").addEventListener("click", handlers.onCharge);
  return t;
}
