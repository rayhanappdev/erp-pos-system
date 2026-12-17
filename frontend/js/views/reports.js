import { api } from "../api.js";
import { esc, fmtBDT, loadingHTML, num, toastError } from "../utils.js";
import { statCard } from "../components/statCard.js";
import { dataTableHTML } from "../components/dataTable.js";
import { drawBarChart } from "../components/charts.js";

/** Reports: 7/14/30-day summary, daily bars, category + payment breakdowns. */
export async function renderReports(el) {
  let days = 14;
  el.innerHTML = `
    <div class="page-head flex-between">
      <div><h1>Reports</h1><p>Revenue, profit and expenses for the selected period.</p></div>
      <div class="chip-row" id="daysRow">
        ${[7, 14, 30].map((d) => `<button type="button" class="chip ${d === days ? "active" : ""}" data-days="${d}">Last ${d} days</button>`).join("")}
      </div>
    </div>
    <div id="reportBody">${loadingHTML}</div>`;
  const body = el.querySelector("#reportBody");

  async function load() {
    body.innerHTML = loadingHTML;
    let r;
    try { r = await api.reportSummary(days); }
    catch (err) { toastError(err); body.innerHTML = `<div class="empty"><strong>Could not load report</strong>${esc(err.message)}</div>`; return; }

    body.innerHTML = `
      <div class="grid grid-4 mb-2">
        ${statCard({ label: "Revenue", value: fmtBDT(r.revenue), sub: `${num(r.orders)} orders · avg ${fmtBDT(r.avgOrder)}` })}
        ${statCard({ label: "Gross Profit", value: fmtBDT(r.grossProfit), sub: `Product cost ${fmtBDT(r.cost)}`, tone: "dark" })}
        ${statCard({ label: "Expenses", value: fmtBDT(r.expenses), sub: `Last ${days} days`, tone: "amber" })}
        ${statCard({ label: "Net Profit", value: fmtBDT(r.netProfit), sub: "Gross profit minus expenses", tone: "blue" })}
      </div>
      <section class="card mb-2">
        <div class="card-head"><div><h3>Daily Revenue &amp; Profit</h3><p>Green = revenue, dark overlay = profit</p></div></div>
        <div class="card-pad">
          <div class="chart-box"><canvas id="dailyChart"></canvas></div>
          <div class="chart-legend">
            <span><i style="background:#059669"></i>Revenue</span>
            <span><i style="background:#0c1210"></i>Profit</span>
          </div>
        </div>
      </section>
      <div class="grid grid-2">
        <section>
          <h3 class="mb-1">Sales by Category</h3>
          ${dataTableHTML({
            rows: r.byCategory || [],
            emptyTitle: "No category sales", emptySub: "Sales in this period will break down here.",
            columns: [
              { key: "category", label: "Category", render: (c) => `<strong>${esc(c.category || "Uncategorised")}</strong>` },
              { key: "qty", label: "Qty Sold", num: true, render: (c) => String(num(c.qty)) },
              { key: "revenue", label: "Revenue", num: true, render: (c) => `<strong>${fmtBDT(c.revenue)}</strong>` },
            ],
          })}
        </section>
        <section>
          <h3 class="mb-1">Sales by Payment Method</h3>
          ${dataTableHTML({
            rows: r.byPayment || [],
            emptyTitle: "No payments", emptySub: "Payment breakdown will appear here.",
            columns: [
              { key: "method", label: "Method", render: (p) => `<span class="badge badge-green">${esc(p.method || "Cash")}</span>` },
              { key: "count", label: "Transactions", num: true, render: (p) => String(num(p.count)) },
              { key: "amount", label: "Amount", num: true, render: (p) => `<strong>${fmtBDT(p.amount)}</strong>` },
            ],
          })}
        </section>
      </div>`;
    drawBarChart(body.querySelector("#dailyChart"), r.daily || []);
  }

  el.querySelectorAll("[data-days]").forEach((b) =>
    b.addEventListener("click", () => {
      days = num(b.dataset.days);
      el.querySelectorAll("[data-days]").forEach((x) => x.classList.toggle("active", x === b));
      load();
    }));

  await load();
}
