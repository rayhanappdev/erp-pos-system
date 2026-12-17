import { api, setSession } from "../api.js";
import { esc, toast, toastError } from "../utils.js";

const point = (title, text) => `
  <div><span class="tick">✓</span><span><b>${esc(title)}</b> — ${esc(text)}</span></div>`;

/** Login view. onLogin(user) after a successful sign-in. */
export function renderLogin(el, { onLogin }) {
  el.innerHTML = `
  <div class="login-wrap">
    <section class="login-hero">
      <div class="topbar-brand">
        <div class="brand-mark">E</div>
        <div class="brand-text"><strong style="color:#fff">ERP POS</strong><span style="color:#9db8ad">Retail Suite</span></div>
      </div>
      <div style="position:relative;z-index:1">
        <h1>Run the counter and the whole business from one place.</h1>
        <p class="lead">Fast checkout with barcode search and thermal receipts, plus inventory, purchases, customers, expenses and live reports in the ERP console.</p>
        <div class="login-points">
          ${point("POS Counter", "photo product grid, held bills, bKash / Nagad / card payments and change calculation.")}
          ${point("Inventory & Purchases", "stock levels, low-stock alerts and purchase orders with receiving.")}
          ${point("Reports", "revenue, profit and expenses over 7, 14 or 30 days at a glance.")}
        </div>
      </div>
      <p style="color:#7d968b;font-size:12.5px;position:relative;z-index:1">Demo data is loaded for evaluation.</p>
    </section>
    <section class="login-panel">
      <form class="login-card fade-up" id="loginForm" novalidate>
        <h2>Welcome back</h2>
        <p class="sub">Sign in to open the POS counter or ERP console.</p>
        <div id="loginAlert"></div>
        <div class="field mb-2">
          <label for="loginEmail">Email address</label>
          <input id="loginEmail" class="input" type="email" autocomplete="username" placeholder="admin@erppos.bd" required>
        </div>
        <div class="field mb-2">
          <label for="loginPassword">Password</label>
          <input id="loginPassword" class="input" type="password" autocomplete="current-password" placeholder="Your password" required>
        </div>
        <button class="btn btn-primary btn-lg" type="submit" id="loginBtn">Sign In</button>
        <div class="demo-hint">
          <strong>Demo accounts</strong> — tap to fill:<br>
          <button type="button" data-demo="admin@erppos.bd|admin123">Admin</button>
          <span class="mono">admin@erppos.bd / admin123</span><br>
          <button type="button" data-demo="cashier@erppos.bd|cashier123">Cashier</button>
          <span class="mono">cashier@erppos.bd / cashier123</span>
        </div>
      </form>
    </section>
  </div>`;

  const email = el.querySelector("#loginEmail");
  const password = el.querySelector("#loginPassword");
  const alertBox = el.querySelector("#loginAlert");
  const btn = el.querySelector("#loginBtn");

  el.querySelectorAll("[data-demo]").forEach((b) =>
    b.addEventListener("click", () => {
      const [e, p] = b.dataset.demo.split("|");
      email.value = e; password.value = p; alertBox.innerHTML = "";
    }));

  el.querySelector("#loginForm").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    alertBox.innerHTML = "";
    if (!email.value.trim() || !password.value) {
      alertBox.innerHTML = `<div class="alert">Please enter your email and password.</div>`;
      return;
    }
    btn.disabled = true; btn.textContent = "Signing in…";
    try {
      const data = await api.login(email.value.trim(), password.value);
      const token = data.token || data.accessToken;
      const user = data.user || { name: email.value.trim(), email: email.value.trim() };
      if (!token) throw new Error("Login succeeded but no token was returned.");
      setSession(token, user);
      toast(`Welcome, ${user.name || user.email}`);
      onLogin(user);
    } catch (err) {
      alertBox.innerHTML = `<div class="alert">${esc(err.message)}</div>`;
      toastError(err);
    } finally {
      btn.disabled = false; btn.textContent = "Sign In";
    }
  });
}
