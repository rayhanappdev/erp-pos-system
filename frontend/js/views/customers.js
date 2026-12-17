import { api } from "../api.js";
import {
  esc, fmtBDT, listOf, loadingHTML, num, openModal, searchIcon, toast, toastError,
} from "../utils.js";
import { dataTableHTML } from "../components/dataTable.js";
import { PAYMENT_METHODS } from "../components/cartPanel.js";

function customerForm(c = {}) {
  const field = (key, label, type = "text", span = false) => `
    <div class="field ${span ? "span-2" : ""}"><label for="cf-${key}">${label}</label>
    <input id="cf-${key}" class="input" type="${type}" value="${esc(c[key] ?? "")}"></div>`;
  return `<form class="form-grid">
    ${field("name", "Customer Name *", "text", true)}
    ${field("phone", "Phone", "tel")}${field("email", "Email", "email")}
    ${field("address", "Address", "text", true)}
  </form>`;
}

/** Customers: dues, add/edit, collect due payment. */
export async function renderCustomers(el) {
  el.innerHTML = `
    <div class="page-head flex-between">
      <div><h1>Customers</h1><p>Customer records, total purchases and outstanding dues.</p></div>
      <button class="btn btn-primary" type="button" id="addCustomer">+ Add Customer</button>
    </div>
    <div class="toolbar">
      <div class="search-wrap">${searchIcon}<input id="custSearch" class="input" type="search" placeholder="Filter by name or phone…"></div>
      <span class="muted small" id="custCount"></span>
    </div>
    <div id="custTable">${loadingHTML}</div>`;
  const tableEl = el.querySelector("#custTable");
  let customers = [];

  function draw() {
    const term = el.querySelector("#custSearch").value.trim().toLowerCase();
    const rows = term
      ? customers.filter((c) => `${c.name} ${c.phone || ""}`.toLowerCase().includes(term))
      : customers;
    const totalDue = customers.reduce((a, c) => a + num(c.due), 0);
    el.querySelector("#custCount").textContent =
      `${rows.length} customers · total due ${fmtBDT(totalDue)}`;
    tableEl.innerHTML = dataTableHTML({
      rows,
      emptyTitle: "No customers found",
      emptySub: "Add a customer to track dues and purchase history.",
      columns: [
        { key: "name", label: "Customer", render: (c) => `
          <div class="cell-main"><span class="avatar">${esc((c.name || "?").trim().charAt(0).toUpperCase())}</span>
          <div><strong>${esc(c.name)}</strong><span>${esc(c.phone || c.email || "")}</span></div></div>` },
        { key: "address", label: "Address", render: (c) => esc(c.address || "—") },
        { key: "totalPurchases", label: "Total Purchases", num: true, render: (c) => fmtBDT(c.totalPurchases) },
        { key: "due", label: "Due", num: true, render: (c) => num(c.due) > 0
          ? `<span class="badge badge-amber">${fmtBDT(c.due)}</span>`
          : `<span class="badge badge-green">Clear</span>` },
      ],
      rowActions: (c) => `
        ${num(c.due) > 0 ? `<button class="btn btn-primary btn-sm" type="button" data-collect="${esc(c.id)}">Collect Due</button>` : ""}
        <button class="btn btn-outline btn-sm" type="button" data-edit="${esc(c.id)}">Edit</button>`,
    });
    wire();
  }

  async function load() {
    tableEl.innerHTML = loadingHTML;
    try { customers = listOf(await api.customers()); draw(); }
    catch (err) { toastError(err); tableEl.innerHTML = `<div class="empty"><strong>Could not load customers</strong>${esc(err.message)}</div>`; }
  }

  function openEditor(customer = null) {
    openModal({
      title: customer ? "Edit Customer" : "Add Customer",
      body: customerForm(customer || {}),
      foot: `<button class="btn btn-outline" type="button" data-close-btn>Cancel</button>
             <button class="btn btn-primary" type="button" data-save>${customer ? "Save Changes" : "Add Customer"}</button>`,
      onMount(root, close) {
        root.querySelector("[data-save]").addEventListener("click", async () => {
          const data = {
            name: root.querySelector("#cf-name").value.trim(),
            phone: root.querySelector("#cf-phone").value.trim(),
            email: root.querySelector("#cf-email").value.trim(),
            address: root.querySelector("#cf-address").value.trim(),
          };
          if (!data.name) { toast("Customer name is required.", "error"); return; }
          try {
            if (customer) await api.updateCustomer(customer.id, data);
            else await api.createCustomer(data);
            close(); toast(customer ? "Customer updated." : "Customer added."); load();
          } catch (err) { toastError(err); }
        });
      },
    });
  }

  function openCollect(customer) {
    openModal({
      title: `Collect Due — ${customer.name}`,
      subtitle: `Outstanding due: ${fmtBDT(customer.due)}`,
      body: `<div class="form-grid">
        <div class="field"><label for="collectAmount">Amount (৳)</label>
          <input id="collectAmount" class="input" type="number" min="0" step="any" value="${num(customer.due)}"></div>
        <div class="field"><label for="collectMethod">Payment Method</label>
          <select id="collectMethod" class="select">
            ${PAYMENT_METHODS.map((m) => `<option>${m}</option>`).join("")}
          </select></div>
      </div>`,
      foot: `<button class="btn btn-outline" type="button" data-close-btn>Cancel</button>
             <button class="btn btn-primary" type="button" data-save>Collect Payment</button>`,
      onMount(root, close) {
        root.querySelector("[data-save]").addEventListener("click", async () => {
          const amount = num(root.querySelector("#collectAmount").value);
          if (amount <= 0) { toast("Enter an amount greater than zero.", "error"); return; }
          try {
            await api.collectDue(customer.id, amount, root.querySelector("#collectMethod").value);
            close(); toast(`Collected ${fmtBDT(amount)} from ${customer.name}.`); load();
          } catch (err) { toastError(err); }
        });
      },
    });
  }

  function wire() {
    tableEl.querySelectorAll("[data-edit]").forEach((b) =>
      b.addEventListener("click", () => openEditor(customers.find((c) => String(c.id) === b.dataset.edit))));
    tableEl.querySelectorAll("[data-collect]").forEach((b) =>
      b.addEventListener("click", () => openCollect(customers.find((c) => String(c.id) === b.dataset.collect))));
  }

  el.querySelector("#addCustomer").addEventListener("click", () => openEditor());
  el.querySelector("#custSearch").addEventListener("input", draw);
  await load();
}
