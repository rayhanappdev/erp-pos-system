import { esc } from "../utils.js";

const icon = (path) =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;

export const ERP_ROUTES = [
  { key: "dashboard", label: "Dashboard", group: "Overview", icon: icon('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>') },
  { key: "inventory", label: "Inventory", group: "Operations", icon: icon('<path d="M21 8 12 3 3 8v8l9 5 9-5V8Z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>') },
  { key: "purchases", label: "Purchases", group: "Operations", icon: icon('<path d="M6 7h15l-1.5 9h-12z"/><path d="M6 7 5 3H2"/><circle cx="9" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/>') },
  { key: "sales", label: "Sales History", group: "Operations", icon: icon('<path d="M6 2h12v20l-3-2-3 2-3-2-3 2V2Z"/><path d="M9 7h6M9 11h6"/>') },
  { key: "customers", label: "Customers", group: "People", icon: icon('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.4 3.4-5 6.5-5s5.7 1.6 6.5 5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 5.9M17.8 15.3c2 .6 3.3 2 3.8 4.2"/>') },
  { key: "suppliers", label: "Suppliers", group: "People", icon: icon('<path d="M3 21V8l9-5 9 5v13"/><path d="M3 21h18"/><path d="M9 21v-6h6v6"/>') },
  { key: "expenses", label: "Expenses", group: "Finance", icon: icon('<rect x="2.5" y="6" width="19" height="13" rx="2.5"/><path d="M2.5 10h19"/><circle cx="17" cy="15" r="1.3" fill="currentColor"/>') },
  { key: "reports", label: "Reports", group: "Finance", icon: icon('<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>') },
  { key: "settings", label: "Settings", group: "Finance", icon: icon('<circle cx="12" cy="12" r="3.2"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z"/>') },
];

/** Render the dark ERP sidebar into `el`. onNav(routeKey) on click. */
export function renderSidebar(el, { active, user, settings, onNav }) {
  let lastGroup = "";
  const links = ERP_ROUTES.map((r) => {
    const head = r.group !== lastGroup ? `<div class="side-label">${esc(r.group)}</div>` : "";
    lastGroup = r.group;
    return `${head}<button type="button" class="side-link ${r.key === active ? "active" : ""}" data-route="${r.key}" title="${esc(r.label)}">${r.icon}<span>${esc(r.label)}</span></button>`;
  }).join("");
  el.innerHTML = `<nav class="sidebar" aria-label="ERP console">
    ${links}
    <div class="sidebar-foot">
      <strong>${esc(settings?.shopName || "ERP POS")}</strong>
      ${esc(user?.name || "")}${user?.role ? ` · ${esc(user.role)}` : ""}<br>Demo data
    </div>
  </nav>`;
  el.querySelectorAll("[data-route]").forEach((b) =>
    b.addEventListener("click", () => onNav(b.dataset.route)));
}
