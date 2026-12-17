import { esc } from "../utils.js";

/** Returns HTML for one KPI stat card. tone: "" | "amber" | "blue" | "dark" */
export function statCard({ label, value, sub = "", tone = "" }) {
  return `<div class="stat-card ${esc(tone)}">
    <div class="stat-label">${esc(label)}</div>
    <div class="stat-value">${esc(value)}</div>
    ${sub ? `<div class="stat-sub">${esc(sub)}</div>` : ""}
  </div>`;
}
