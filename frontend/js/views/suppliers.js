import { api } from "../api.js";
import {
  esc, fmtBDT, listOf, loadingHTML, num, openModal, searchIcon, toast, toastError,
} from "../utils.js";
import { dataTableHTML } from "../components/dataTable.js";

function supplierForm(s = {}) {
  const field = (key, label, type = "text", span = false) => `
    <div class="field ${span ? "span-2" : ""}"><label for="sf-${key}">${label}</label>
    <input id="sf-${key}" class="input" type="${type}" value="${esc(s[key] ?? "")}"></div>`;
  return `<form class="form-grid">
    ${field("name", "Supplier / Company Name *", "text", true)}
    ${field("contact", "Contact Person")}${field("phone", "Phone", "tel")}
    ${field("email", "Email", "email")}${field("balance", "Opening Balance (৳)", "number")}
    ${field("address", "Address", "text", true)}
  </form>`;
}

/** Suppliers: CRUD table with balances. */
export async function renderSuppliers(el) {
  el.innerHTML = `
    <div class="page-head flex-between">
      <div><h1>Suppliers</h1><p>Wholesalers and distributors you purchase from.</p></div>
      <button class="btn btn-primary" type="button" id="addSupplier">+ Add Supplier</button>
    </div>
    <div class="toolbar">
      <div class="search-wrap">${searchIcon}<input id="supSearch" class="input" type="search" placeholder="Filter by name or phone…"></div>
      <span class="muted small" id="supCount"></span>
    </div>
    <div id="supTable">${loadingHTML}</div>`;
  const tableEl = el.querySelector("#supTable");
  let suppliers = [];

  function draw() {
    const term = el.querySelector("#supSearch").value.trim().toLowerCase();
    const rows = term
      ? suppliers.filter((s) => `${s.name} ${s.phone || ""} ${s.contact || ""}`.toLowerCase().includes(term))
      : suppliers;
    el.querySelector("#supCount").textContent =
      `${rows.length} suppliers · payable balance ${fmtBDT(suppliers.reduce((a, s) => a + num(s.balance), 0))}`;
    tableEl.innerHTML = dataTableHTML({
      rows,
      emptyTitle: "No suppliers found",
      emptySub: "Add a supplier before creating purchase orders.",
      columns: [
        { key: "name", label: "Supplier", render: (s) => `
          <div class="cell-main"><span class="avatar">${esc((s.name || "?").trim().charAt(0).toUpperCase())}</span>
          <div><strong>${esc(s.name)}</strong><span>${esc(s.address || "")}</span></div></div>` },
        { key: "contact", label: "Contact", render: (s) => esc(s.contact || "—") },
        { key: "phone", label: "Phone", render: (s) => esc(s.phone || "—") },
        { key: "email", label: "Email", render: (s) => esc(s.email || "—") },
        { key: "balance", label: "Balance", num: true, render: (s) => num(s.balance) > 0
          ? `<span class="badge badge-amber">${fmtBDT(s.balance)}</span>` : fmtBDT(s.balance) },
      ],
      rowActions: (s) => `<button class="btn btn-outline btn-sm" type="button" data-edit="${esc(s.id)}">Edit</button>`,
    });
    tableEl.querySelectorAll("[data-edit]").forEach((b) =>
      b.addEventListener("click", () => openEditor(suppliers.find((s) => String(s.id) === b.dataset.edit))));
  }

  async function load() {
    tableEl.innerHTML = loadingHTML;
    try { suppliers = listOf(await api.suppliers()); draw(); }
    catch (err) { toastError(err); tableEl.innerHTML = `<div class="empty"><strong>Could not load suppliers</strong>${esc(err.message)}</div>`; }
  }

  function openEditor(supplier = null) {
    openModal({
      title: supplier ? "Edit Supplier" : "Add Supplier",
      body: supplierForm(supplier || {}),
      foot: `<button class="btn btn-outline" type="button" data-close-btn>Cancel</button>
             <button class="btn btn-primary" type="button" data-save>${supplier ? "Save Changes" : "Add Supplier"}</button>`,
      onMount(root, close) {
        root.querySelector("[data-save]").addEventListener("click", async () => {
          const data = {
            name: root.querySelector("#sf-name").value.trim(),
            contact: root.querySelector("#sf-contact").value.trim(),
            phone: root.querySelector("#sf-phone").value.trim(),
            email: root.querySelector("#sf-email").value.trim(),
            address: root.querySelector("#sf-address").value.trim(),
            balance: num(root.querySelector("#sf-balance").value),
          };
          if (!data.name) { toast("Supplier name is required.", "error"); return; }
          try {
            if (supplier) await api.updateSupplier(supplier.id, data);
            else await api.createSupplier(data);
            close(); toast(supplier ? "Supplier updated." : "Supplier added."); load();
          } catch (err) { toastError(err); }
        });
      },
    });
  }

  el.querySelector("#addSupplier").addEventListener("click", () => openEditor());
  el.querySelector("#supSearch").addEventListener("input", draw);
  await load();
}
