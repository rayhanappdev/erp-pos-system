// App shell: auth gate, POS/ERP mode toggle, hash routing.
import { api, clearSession, getToken, setSession, setUnauthorizedHandler } from "./api.js";
import { setState, store } from "./store.js";
import { toast } from "./utils.js";
import { renderSidebar } from "./components/sidebar.js";
import { renderLogin } from "./views/login.js";
import { renderPOS } from "./views/pos.js";
import { renderDashboard } from "./views/dashboard.js";
import { renderInventory } from "./views/inventory.js";
import { renderPurchases } from "./views/purchases.js";
import { renderSales } from "./views/sales.js";
import { renderCustomers } from "./views/customers.js";
import { renderSuppliers } from "./views/suppliers.js";
import { renderExpenses } from "./views/expenses.js";
import { renderReports } from "./views/reports.js";
import { renderSettings } from "./views/settings.js";

const ERP_VIEWS = {
  dashboard: renderDashboard,
  inventory: renderInventory,
  purchases: renderPurchases,
  sales: renderSales,
  customers: renderCustomers,
  suppliers: renderSuppliers,
  expenses: renderExpenses,
  reports: renderReports,
  settings: renderSettings,
};

const $ = (id) => document.getElementById(id);
const els = {
  topbar: $("topbar"), login: $("loginView"), pos: $("posView"), erp: $("erpView"),
  sidebar: $("erpSidebar"), erpContent: $("erpContent"),
  togglePos: $("togglePos"), toggleErp: $("toggleErp"),
};

function show(view) {
  els.login.classList.toggle("hidden", view !== "login");
  els.pos.classList.toggle("hidden", view !== "pos");
  els.erp.classList.toggle("hidden", view !== "erp");
  els.topbar.classList.toggle("hidden", view === "login");
  els.togglePos.classList.toggle("active", view === "pos");
  els.toggleErp.classList.toggle("active", view === "erp");
}

function paintUser() {
  const user = store.user || {};
  $("userName").textContent = user.name || user.email || "User";
  $("userRole").textContent = user.role || "staff";
  $("userAvatar").textContent = (user.name || user.email || "U").trim().charAt(0).toUpperCase();
  $("brandName").textContent = store.settings.shopName || "ERP POS";
}

async function loadSettings() {
  try {
    const data = await api.settings();
    setState({ settings: { ...store.settings, ...(data.settings || data) } });
  } catch { /* defaults keep POS usable */ }
  paintUser();
}

/** navigate("pos") or navigate(erpRouteKey) */
function navigate(target) {
  if (target === "pos") {
    setState({ mode: "pos" });
    location.hash = "#/pos";
    show("pos");
    renderPOS(els.pos);
    return;
  }
  const route = ERP_VIEWS[target] ? target : "dashboard";
  setState({ mode: "erp", route });
  location.hash = `#/erp/${route}`;
  show("erp");
  renderSidebar(els.sidebar, {
    active: route, user: store.user, settings: store.settings, onNav: navigate,
  });
  ERP_VIEWS[route](els.erpContent, { navigate });
  window.scrollTo({ top: 0 });
}

function routeFromHash() {
  const hash = location.hash.replace(/^#\/?/, "");
  if (hash === "pos") return "pos";
  if (hash.startsWith("erp/")) return hash.slice(4);
  return null;
}

function logout(message) {
  clearSession();
  setState({ user: null });
  location.hash = "";
  show("login");
  renderLogin(els.login, { onLogin: enterApp });
  if (message) toast(message, "error");
}

async function enterApp(user) {
  setState({ user });
  paintUser();
  await loadSettings();
  navigate(routeFromHash() || "pos");
}

async function boot() {
  els.togglePos.addEventListener("click", () => navigate("pos"));
  els.toggleErp.addEventListener("click", () => navigate(store.route || "dashboard"));
  $("logoutBtn").addEventListener("click", () => logout());
  window.addEventListener("hashchange", () => {
    if (!getToken()) return;
    const target = routeFromHash();
    if (target && target !== (store.mode === "pos" ? "pos" : store.route)) navigate(target);
  });
  setUnauthorizedHandler(() => {
    if (getToken()) logout("Session expired. Please sign in again.");
  });

  if (!getToken()) {
    show("login");
    renderLogin(els.login, { onLogin: enterApp });
    return;
  }
  // Validate the stored token; fall back to cached user if /me is tolerant.
  try {
    const data = await api.me();
    const user = data.user || data;
    if (user && (user.email || user.name)) {
      setSession(getToken(), user);
      setState({ user });
    }
  } catch {
    if (!store.user) { logout(); return; }
  }
  await enterApp(store.user || {});
}

boot();
