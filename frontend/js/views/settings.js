import { api } from "../api.js";
import { setState, store } from "../store.js";
import { esc, loadingHTML, num, toast, toastError } from "../utils.js";

/** Settings: shop identity + VAT rate used by POS and receipts. */
export async function renderSettings(el) {
  el.innerHTML = `
    <div class="page-head"><h1>Settings</h1><p>Shop details shown on receipts and the VAT rate applied at checkout.</p></div>
    <div id="settingsBody">${loadingHTML}</div>`;
  const body = el.querySelector("#settingsBody");

  let s = { ...store.settings };
  try {
    const fresh = await api.settings();
    s = { ...s, ...(fresh.settings || fresh) };
    setState({ settings: s });
  } catch (err) { toastError(err); }

  body.innerHTML = `
  <div class="settings-wrap">
    <section class="card card-pad">
      <h3 class="mb-2">Shop Profile</h3>
      <form id="settingsForm" class="form-grid">
        <div class="field span-2"><label for="set-shopName">Shop Name</label>
          <input id="set-shopName" class="input" value="${esc(s.shopName || "")}" placeholder="e.g. Dhaka General Store"></div>
        <div class="field span-2"><label for="set-address">Address</label>
          <input id="set-address" class="input" value="${esc(s.address || "")}" placeholder="Shop address for receipts"></div>
        <div class="field"><label for="set-phone">Phone</label>
          <input id="set-phone" class="input" type="tel" value="${esc(s.phone || "")}" placeholder="+880 1XXX-XXXXXX"></div>
        <div class="field"><label for="set-currency">Currency</label>
          <input id="set-currency" class="input" value="${esc(s.currency || "BDT")}" readonly></div>
        <div class="field"><label for="set-vatRate">VAT Rate (%)</label>
          <input id="set-vatRate" class="input" type="number" min="0" max="100" step="any" value="${num(s.vatRate)}"></div>
        <div class="field"><label>Preview</label>
          <div class="alert-warn alert" style="margin:0">VAT is added on (subtotal − discount) at the POS counter and printed on every receipt.</div></div>
      </form>
      <div class="flex mt-3" style="justify-content:flex-end">
        <button class="btn btn-primary" type="button" id="saveSettings">Save Settings</button>
      </div>
    </section>
    <section class="card card-pad mt-2">
      <h3 class="mb-1">Demo Data</h3>
      <p class="muted small">This workspace ships with seeded demo products, customers and sales so every screen can be evaluated immediately. Figures in the ERP console are sample data.</p>
    </section>
  </div>`;

  body.querySelector("#saveSettings").addEventListener("click", async (e) => {
    const data = {
      shopName: body.querySelector("#set-shopName").value.trim(),
      address: body.querySelector("#set-address").value.trim(),
      phone: body.querySelector("#set-phone").value.trim(),
      vatRate: num(body.querySelector("#set-vatRate").value),
      currency: body.querySelector("#set-currency").value.trim() || "BDT",
    };
    if (!data.shopName) { toast("Shop name is required.", "error"); return; }
    e.target.disabled = true; e.target.textContent = "Saving…";
    try {
      const saved = await api.updateSettings(data);
      setState({ settings: { ...data, ...(saved.settings || saved) } });
      const brand = document.getElementById("brandName");
      if (brand) brand.textContent = store.settings.shopName || "ERP POS";
      toast("Settings saved.");
    } catch (err) { toastError(err); }
    finally { e.target.disabled = false; e.target.textContent = "Save Settings"; }
  });
}
