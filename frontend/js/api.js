// API client. Same-origin backend: base "" -> relative /api/... paths.
// Bearer token from localStorage; tolerant response parsing.

const TOKEN_KEY = "erppos_token";
const USER_KEY = "erppos_user";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setSession = (token, user) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
};
export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};
export const cachedUser = () => {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); }
  catch { return null; }
};

let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

async function request(method, path, body) {
  const headers = { Accept: "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const opts = { method, headers };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(path, opts);
  } catch {
    throw new Error("Cannot reach the server. Check that the backend is running.");
  }
  const text = await res.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = { message: text }; }
  }
  if (!res.ok) {
    if (res.status === 401 && onUnauthorized) onUnauthorized();
    throw new Error(data?.error || data?.message || `Request failed (${res.status})`);
  }
  return data ?? {};
}

const qs = (params = {}) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") p.set(k, v);
  });
  const s = p.toString();
  return s ? `?${s}` : "";
};

export const api = {
  get: (path) => request("GET", path),
  post: (path, body = {}) => request("POST", path, body),
  put: (path, body = {}) => request("PUT", path, body),
  del: (path) => request("DELETE", path),

  login: (email, password) => request("POST", "/api/auth/login", { email, password }),
  me: () => request("GET", "/api/auth/me"),

  products: (params) => request("GET", `/api/products${qs(params)}`),
  createProduct: (data) => request("POST", "/api/products", data),
  updateProduct: (id, data) => request("PUT", `/api/products/${id}`, data),
  deleteProduct: (id) => request("DELETE", `/api/products/${id}`),
  adjustStock: (id, delta) => request("POST", `/api/products/${id}/stock`, { delta }),
  categories: () => request("GET", "/api/categories"),

  customers: () => request("GET", "/api/customers"),
  createCustomer: (data) => request("POST", "/api/customers", data),
  updateCustomer: (id, data) => request("PUT", `/api/customers/${id}`, data),
  collectDue: (id, amount, method) =>
    request("POST", `/api/customers/${id}/collect`, { amount, method }),

  suppliers: () => request("GET", "/api/suppliers"),
  createSupplier: (data) => request("POST", "/api/suppliers", data),
  updateSupplier: (id, data) => request("PUT", `/api/suppliers/${id}`, data),

  purchases: () => request("GET", "/api/purchases"),
  createPurchase: (data) => request("POST", "/api/purchases", data),
  receivePurchase: (id) => request("POST", `/api/purchases/${id}/receive`, {}),

  sales: () => request("GET", "/api/sales"),
  sale: (id) => request("GET", `/api/sales/${id}`),
  createSale: (data) => request("POST", "/api/sales", data),
  refundSale: (id) => request("POST", `/api/sales/${id}/refund`, {}),

  heldBills: () => request("GET", "/api/held-bills"),
  createHeldBill: (data) => request("POST", "/api/held-bills", data),
  deleteHeldBill: (id) => request("DELETE", `/api/held-bills/${id}`),

  expenses: () => request("GET", "/api/expenses"),
  createExpense: (data) => request("POST", "/api/expenses", data),
  deleteExpense: (id) => request("DELETE", `/api/expenses/${id}`),

  dashboard: () => request("GET", "/api/dashboard"),
  reportSummary: (days) => request("GET", `/api/reports/summary${qs({ days })}`),

  settings: () => request("GET", "/api/settings"),
  updateSettings: (data) => request("PUT", "/api/settings", data),
};
