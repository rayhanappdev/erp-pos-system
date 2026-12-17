import { api } from "../api.js";
import {
  esc, fmtBDT, fmtDateTime, listOf, loadingHTML, num, statusBadge, toastError,
} from "../utils.js";
import { statCard } from "../components/statCard.js";
import { drawDonut, drawLineChart } from "../components/charts.js";

/** ERP dashboard: KPIs, 14-day revenue, payment mix, top products, alerts. */
export async function renderDashboard(el, { navigate }) {
  el.innerHTML = `<div class="page-head"><h1>Dashboard</h1><p>Today at a glance across sales, stock and payments.</p></div>${loadingHTML}`;
  let d;
  try { d = await api.dashboard(); }
  catch (err) { toastError(err); el.innerHTML += `<div class="empty"><strong>Could not load dashboard</strong>${esc(err.message)}</div>`; return; }

  const today = d.today || {};
  const totals = d.totals || {};
  const lowStock = d.lowStock || [];
  const top = d.topProducts || [];
  const recent = d.recentSales || [];
  const maxTop = Math.max(1, ...top.map((p) => num(p.revenue)));

  el.innerHTML = `
  <div class="page-head flex-between">
    <div><h1>Dashboard</h1><p>Today at a glance across sales, stock and payments.</p></div>
    <button class="btn btn-primary" type="button" data-go-pos>Open POS Counter</button>
  </div>
  <div class="grid grid-4 mb-2">
    ${statCard({ label: "Today's Revenue", value: fmtBDT(today.revenue ?? today.sales), sub: `${num(today.orders)} orders today` })}
    ${statCard({ label: "Orders Today", value: String(num(today.orders)), sub: "Completed invoices" })}
    ${statCard({ label: "Today's Profit", value: fmtBDT(today.profit), sub: "Revenue minus product cost", tone: "dark" })}
    ${statCard({ label: "Stock Value", value: fmtBDT(totals.stockValue), sub: `${num(totals.products)} products · ${num(totals.customers)} customers`, tone: "blue" })}
  </div>
  <div class="grid" style="grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);margin-bottom:16px" data-dash-charts>
    <section class="card">
      <div class="card-head"><div><h3>Revenue — Last 14 Days</h3><p>Daily sales total</p></div>
      <button class="btn btn-ghost btn-sm" type="button" data-go="reports">Full report</button></div>
      <div class="card-pad"><div class="chart-box"><canvas id="revChart"></canvas></div></div>
    </section>
    <section class="card">
      <div class="card-head"><div><h3>Payment Mix</h3><p>By amount collected</p></div></div>
      <div class="card-pad">
        <div class="donut-wrap" style="grid-template-columns:1fr;justify-items:center">
          <canvas id="payChart"></canvas>
          <div class="donut-legend" id="payLegend" style="width:100%"></div>
        </div>
      </div>
    </section>
  </div>
  <div class="grid grid-3">
    <section class="card">
      <div class="card-head"><div><h3>Top Products</h3><p>Best sellers by revenue</p></div></div>
      <div class="list-rows">
        ${top.length ? top.slice(0, 6).map((p, i) => `
          <div class="list-row">
            <span class="rank ${i === 0 ? "top" : ""}">${i + 1}</span>
            <div class="grow" style="min-width:0">
              <strong class="small" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.name)}</strong>
              <div class="progress mt-1"><i style="width:${Math.round((num(p.revenue) / maxTop) * 100)}%"></i></div>
            </div>
            <div class="text-right"><strong class="small">${fmtBDT(p.revenue)}</strong><div class="muted small">${num(p.qty)} sold</div></div>
          </div>`).join("") : `<div class="empty"><strong>No sales yet</strong>Top products will appear here.</div>`}
      </div>
    </section>
    <section class="card">
      <div class="card-head"><div><h3>Low-Stock Alerts</h3><p>At or below reorder level</p></div>
      <button class="btn btn-ghost btn-sm" type="button" data-go="inventory">Inventory</button></div>
      <div class="list-rows">
        ${lowStock.length ? lowStock.slice(0, 6).map((p) => `
          <div class="list-row">
            ${p.image ? `<img class="thumb" src="${esc(p.image)}" alt="" loading="lazy" onerror="this.remove()">` : ""}
            <div class="grow" style="min-width:0">
              <strong class="small" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.name)}</strong>
              <span class="muted small">${esc(p.category || "")} · reorder at ${num(p.reorderLevel)}</span>
            </div>
            <span class="badge ${num(p.stock) <= 0 ? "badge-red" : "badge-amber"}">${num(p.stock)} left</span>
          </div>`).join("") : `<div class="empty"><strong>Stock looks healthy</strong>No products below reorder level.</div>`}
      </div>
    </section>
    <section class="card">
      <div class="card-head"><div><h3>Recent Sales</h3><p>Latest invoices</p></div>
      <button class="btn btn-ghost btn-sm" type="button" data-go="sales">All sales</button></div>
      <div class="list-rows">
        ${recent.length ? recent.slice(0, 6).map((s) => `
          <div class="list-row">
            <div class="grow" style="min-width:0">
              <strong class="small">${esc(s.invoiceNo || `#${s.id}`)}</strong>
              <div class="muted small">${esc(s.customerName || "Walk-in")} · ${fmtDateTime(s.date || s.createdAt)}</div>
            </div>
            <div class="text-right"><strong class="small">${fmtBDT(s.total)}</strong><div>${statusBadge(s.status || "completed")}</div></div>
          </div>`).join("") : `<div class="empty"><strong>No recent sales</strong>Completed invoices will appear here.</div>`}
      </div>
    </section>
  </div>`;

  // Collapse the 2-col chart row on narrow screens.
  if (window.innerWidth < 1100) {
    el.querySelector("[data-dash-charts]").style.gridTemplateColumns = "1fr";
  }
  drawLineChart(el.querySelector("#revChart"), d.last14Days || []);
  const slices = drawDonut(el.querySelector("#payChart"), d.paymentMix || [], { size: 176 });
  el.querySelector("#payLegend").innerHTML = slices.length
    ? slices.map((s) => `<div><i style="background:${s.color}"></i>${esc(s.label)}${s.count != null ? ` <span class="muted">(${num(s.count)})</span>` : ""}<b>${fmtBDT(s.value)}</b></div>`).join("")
    : `<p class="muted small text-center">No payments recorded yet.</p>`;

  el.querySelector("[data-go-pos]").addEventListener("click", () => navigate("pos"));
  el.querySelectorAll("[data-go]").forEach((b) =>
    b.addEventListener("click", () => navigate(b.dataset.go)));
}
