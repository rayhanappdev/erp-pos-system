// Minimal app store: session user, shop settings, current mode/route.
import { cachedUser } from "./api.js";

const listeners = new Set();

export const store = {
  user: cachedUser(),
  settings: { shopName: "ERP POS", address: "", phone: "", vatRate: 0, currency: "BDT" },
  mode: "pos",          // "pos" | "erp"
  route: "dashboard",   // ERP sub-route
};

export function setState(patch) {
  Object.assign(store, patch);
  listeners.forEach((fn) => { try { fn(store); } catch { /* view errors stay local */ } });
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const vatRate = () => {
  const v = Number(store.settings?.vatRate);
  return Number.isFinite(v) ? v : 0;
};
