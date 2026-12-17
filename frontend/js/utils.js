// Shared helpers: formatting, escaping, toasts and modals.

export const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

export const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** Format an amount as Bangladeshi Taka, e.g. ৳1,250 */
export function fmtBDT(v, decimals = 0) {
  const n = num(v);
  const fixed = Math.abs(n).toFixed(decimals);
  const [int, frac] = fixed.split(".");
  // Indian/Bangladeshi digit grouping (lakh style): last 3, then pairs.
  let grouped = int;
  if (int.length > 3) {
    const last3 = int.slice(-3);
    const rest = int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    grouped = `${rest},${last3}`;
  }
  return `${n < 0 ? "-" : ""}৳${grouped}${frac ? "." + frac : ""}`;
}

export function fmtDate(v) {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function fmtDateTime(v) {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return (
    d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) +
    ", " +
    d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
  );
}

export const debounce = (fn, ms = 280) => {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
};

/** Tolerant list unwrap: {items:[...]} | {data:[...]} | [...] -> [...] */
export function listOf(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

export function toast(message, type = "success") {
  const root = document.getElementById("toastRoot");
  if (!root) return;
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="grow">${esc(message)}</span><button type="button" aria-label="Dismiss">&times;</button>`;
  const kill = () => el.remove();
  el.querySelector("button").addEventListener("click", kill);
  root.appendChild(el);
  setTimeout(kill, type === "error" ? 6000 : 3600);
}

export const toastError = (err) =>
  toast(err?.message || "Something went wrong. Please try again.", "error");

/**
 * Open a modal. `body` is HTML; onMount(root, close) wires events.
 * Returns close().
 */
export function openModal({ title, subtitle = "", body = "", foot = "", wide = false, onMount = null }) {
  const root = document.getElementById("modalRoot");
  root.innerHTML = `
    <div class="modal-backdrop" data-backdrop>
      <div class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-head">
          <div><h2>${esc(title)}</h2>${subtitle ? `<p>${esc(subtitle)}</p>` : ""}</div>
          <button class="modal-close" type="button" data-close aria-label="Close">&times;</button>
        </div>
        <div class="modal-body">${body}</div>
        ${foot ? `<div class="modal-foot">${foot}</div>` : ""}
      </div>
    </div>`;
  const close = () => { root.innerHTML = ""; document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  root.querySelector("[data-close]").addEventListener("click", close);
  root.querySelector("[data-backdrop]").addEventListener("mousedown", (e) => {
    if (e.target.hasAttribute("data-backdrop")) close();
  });
  root.querySelectorAll("[data-close-btn]").forEach((b) => b.addEventListener("click", close));
  if (onMount) onMount(root, close);
  const first = root.querySelector("input,select,textarea");
  if (first) setTimeout(() => first.focus(), 40);
  return close;
}

export function confirmModal({ title, message, confirmLabel = "Confirm", danger = false }) {
  return new Promise((resolve) => {
    openModal({
      title,
      body: `<p class="muted">${esc(message)}</p>`,
      foot: `<button class="btn btn-outline" data-close-btn type="button">Cancel</button>
             <button class="btn ${danger ? "btn-danger" : "btn-primary"}" data-yes type="button">${esc(confirmLabel)}</button>`,
      onMount(root, close) {
        root.querySelector("[data-yes]").addEventListener("click", () => { close(); resolve(true); });
        root.querySelector("[data-close-btn]").addEventListener("click", () => resolve(false));
      },
    });
  });
}

export const loadingHTML = `<div class="spinner" role="status" aria-label="Loading"></div>`;
export const emptyHTML = (title, sub = "") =>
  `<div class="empty"><strong>${esc(title)}</strong>${esc(sub)}</div>`;

export const searchIcon = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`;

export function statusBadge(status) {
  const s = String(status || "").toLowerCase();
  const map = {
    completed: "badge-green", paid: "badge-green", received: "badge-green", active: "badge-green",
    pending: "badge-amber", partial: "badge-amber", due: "badge-amber", ordered: "badge-blue",
    refunded: "badge-red", cancelled: "badge-red", canceled: "badge-red",
  };
  return `<span class="badge ${map[s] || ""}">${esc(status || "—")}</span>`;
}
