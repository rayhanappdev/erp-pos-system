import { api } from "../api.js";
import {
  confirmModal, esc, fmtBDT, fmtDate, listOf, loadingHTML, num,
  openModal, toast, toastError,
} from "../utils.js";
import { dataTableHTML } from "../components/dataTable.js";
import { statCard } from "../components/statCard.js";

const CATEGORIES = ["Rent", "Salary", "Utilities", "Transport", "Marketing", "Maintenance", "Supplies", "Other"];

/** Expenses: summary cards, list, add, delete. */
export async function renderExpenses(el) {
  el.innerHTML = `
    <div class="page-head flex-between">
      <div><h1>Expenses</h1><p>Operating costs that feed into net profit reports.</p></div>
      <button class="btn btn-primary" type="button" id="addExpense">+ Add Expense</button>
    </div>
    <div id="expSummary" class="grid grid-3 mb-2"></div>
    <div id="expTable">${loadingHTML}</div>`;
  const tableEl = el.querySelector("#expTable");
  const summaryEl = el.querySelector("#expSummary");

  async function load() {
    tableEl.innerHTML = loadingHTML;
    try {
      const expenses = listOf(await api.expenses());
      const total = expenses.reduce((a, e) => a + num(e.amount), 0);
      const thisMonth = expenses.filter((e) => {
        const d = new Date(e.date || e.createdAt);
        const now = new Date();
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }).reduce((a, e) => a + num(e.amount), 0);
      const byCat = {};
      expenses.forEach((e) => { byCat[e.category || "Other"] = (byCat[e.category || "Other"] || 0) + num(e.amount); });
      const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];

      summaryEl.innerHTML =
        statCard({ label: "Total Expenses", value: fmtBDT(total), sub: `${expenses.length} entries`, tone: "amber" }) +
        statCard({ label: "This Month", value: fmtBDT(thisMonth), sub: "Current calendar month" }) +
        statCard({ label: "Largest Category", value: topCat ? topCat[0] : "—", sub: topCat ? fmtBDT(topCat[1]) : "No expenses yet", tone: "dark" });

      tableEl.innerHTML = dataTableHTML({
        rows: expenses,
        emptyTitle: "No expenses recorded",
        emptySub: "Add rent, salary, utilities and other operating costs.",
        columns: [
          { key: "title", label: "Title", render: (e) => `<strong>${esc(e.title)}</strong>${e.note ? `<div class="muted small">${esc(e.note)}</div>` : ""}` },
          { key: "category", label: "Category", render: (e) => `<span class="badge">${esc(e.category || "Other")}</span>` },
          { key: "date", label: "Date", render: (e) => fmtDate(e.date || e.createdAt) },
          { key: "amount", label: "Amount", num: true, render: (e) => `<strong>${fmtBDT(e.amount)}</strong>` },
        ],
        rowActions: (e) => `<button class="btn btn-danger btn-sm" type="button" data-del="${esc(e.id)}">Delete</button>`,
      });
      tableEl.querySelectorAll("[data-del]").forEach((b) =>
        b.addEventListener("click", async () => {
          const exp = expenses.find((e) => String(e.id) === b.dataset.del);
          const ok = await confirmModal({
            title: "Delete expense?",
            message: `“${exp?.title}” (${fmtBDT(exp?.amount)}) will be removed.`,
            confirmLabel: "Delete", danger: true,
          });
          if (!ok) return;
          try { await api.deleteExpense(b.dataset.del); toast("Expense deleted."); load(); }
          catch (err) { toastError(err); }
        }));
    } catch (err) { toastError(err); tableEl.innerHTML = `<div class="empty"><strong>Could not load expenses</strong>${esc(err.message)}</div>`; }
  }

  el.querySelector("#addExpense").addEventListener("click", () => {
    const today = new Date().toISOString().slice(0, 10);
    openModal({
      title: "Add Expense",
      body: `<form class="form-grid">
        <div class="field span-2"><label for="ef-title">Title *</label>
          <input id="ef-title" class="input" placeholder="e.g. Shop rent — December"></div>
        <div class="field"><label for="ef-category">Category</label>
          <select id="ef-category" class="select">${CATEGORIES.map((c) => `<option>${c}</option>`).join("")}</select></div>
        <div class="field"><label for="ef-amount">Amount (৳) *</label>
          <input id="ef-amount" class="input" type="number" min="0" step="any" placeholder="0"></div>
        <div class="field"><label for="ef-date">Date</label>
          <input id="ef-date" class="input" type="date" value="${today}"></div>
        <div class="field"><label for="ef-note">Note</label>
          <input id="ef-note" class="input" placeholder="Optional note"></div>
      </form>`,
      foot: `<button class="btn btn-outline" type="button" data-close-btn>Cancel</button>
             <button class="btn btn-primary" type="button" data-save>Add Expense</button>`,
      onMount(root, close) {
        root.querySelector("[data-save]").addEventListener("click", async () => {
          const data = {
            title: root.querySelector("#ef-title").value.trim(),
            category: root.querySelector("#ef-category").value,
            amount: num(root.querySelector("#ef-amount").value),
            date: root.querySelector("#ef-date").value,
            note: root.querySelector("#ef-note").value.trim(),
          };
          if (!data.title || data.amount <= 0) {
            toast("Title and an amount greater than zero are required.", "error"); return;
          }
          try { await api.createExpense(data); close(); toast("Expense added."); load(); }
          catch (err) { toastError(err); }
        });
      },
    });
  });

  await load();
}
