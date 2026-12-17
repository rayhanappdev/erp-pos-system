// Hand-rolled canvas charts (line / bar / donut), HiDPI aware, no dependencies.
import { fmtBDT, num } from "../utils.js";

export const PALETTE = ["#059669", "#0c1210", "#34d399", "#d97706", "#2563eb", "#94a8a0", "#0ea5a4", "#b45309"];

function setup(canvas, height) {
  const parent = canvas.parentElement;
  const width = Math.max(260, parent ? parent.clientWidth : 600);
  const dpr = window.devicePixelRatio || 1;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = "11px Inter, system-ui, sans-serif";
  return { ctx, width, height };
}

const shortMoney = (v) => (Math.abs(v) >= 1000 ? `৳${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : fmtBDT(v));
const shortDate = (v) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v ?? "") : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

function axes(ctx, { left, top, w, h, max }) {
  ctx.strokeStyle = "#e3e9e6";
  ctx.fillStyle = "#9aa8a2";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = top + (h / 4) * i;
    ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(left + w, y); ctx.stroke();
    const val = max * (1 - i / 4);
    ctx.textAlign = "right";
    ctx.fillText(shortMoney(val), left - 8, y + 4);
  }
}

/** points: [{date|label, revenue|value}] */
export function drawLineChart(canvas, points, { height = 260, color = "#059669" } = {}) {
  if (!canvas) return;
  const { ctx, width } = setup(canvas, height);
  const data = (points || []).map((p) => ({ label: p.date ?? p.label, value: num(p.revenue ?? p.value) }));
  const pad = { l: 52, r: 14, t: 14, b: 30 };
  const w = width - pad.l - pad.r, h = height - pad.t - pad.b;
  const max = Math.max(10, ...data.map((d) => d.value)) * 1.15;
  axes(ctx, { left: pad.l, top: pad.t, w, h, max });
  if (!data.length) return;
  const x = (i) => pad.l + (data.length === 1 ? w / 2 : (w / (data.length - 1)) * i);
  const y = (v) => pad.t + h - (v / max) * h;
  // area fill
  ctx.beginPath();
  data.forEach((d, i) => (i === 0 ? ctx.moveTo(x(i), y(d.value)) : ctx.lineTo(x(i), y(d.value))));
  ctx.lineTo(x(data.length - 1), pad.t + h); ctx.lineTo(x(0), pad.t + h); ctx.closePath();
  const grad = ctx.createLinearGradient(0, pad.t, 0, pad.t + h);
  grad.addColorStop(0, "rgba(5,150,105,.26)"); grad.addColorStop(1, "rgba(5,150,105,.02)");
  ctx.fillStyle = grad; ctx.fill();
  // line
  ctx.beginPath();
  data.forEach((d, i) => (i === 0 ? ctx.moveTo(x(i), y(d.value)) : ctx.lineTo(x(i), y(d.value))));
  ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.lineJoin = "round"; ctx.stroke();
  // dots + labels
  const step = Math.ceil(data.length / 7);
  data.forEach((d, i) => {
    ctx.beginPath(); ctx.arc(x(i), y(d.value), 3.4, 0, Math.PI * 2);
    ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    if (i % step === 0 || i === data.length - 1) {
      ctx.fillStyle = "#9aa8a2"; ctx.textAlign = "center";
      ctx.fillText(shortDate(d.label), x(i), height - 10);
    }
  });
}

/** bars: [{date|label, revenue|value, profit?}] */
export function drawBarChart(canvas, bars, { height = 260 } = {}) {
  if (!canvas) return;
  const { ctx, width } = setup(canvas, height);
  const data = (bars || []).map((b) => ({
    label: b.date ?? b.label, value: num(b.revenue ?? b.value), profit: num(b.profit),
  }));
  const pad = { l: 52, r: 14, t: 14, b: 30 };
  const w = width - pad.l - pad.r, h = height - pad.t - pad.b;
  const max = Math.max(10, ...data.map((d) => d.value)) * 1.15;
  axes(ctx, { left: pad.l, top: pad.t, w, h, max });
  if (!data.length) return;
  const slot = w / data.length;
  const bw = Math.min(34, slot * 0.58);
  const step = Math.ceil(data.length / 8);
  data.forEach((d, i) => {
    const cx = pad.l + slot * i + slot / 2;
    const bh = (d.value / max) * h;
    ctx.fillStyle = "#059669";
    ctx.beginPath();
    ctx.roundRect(cx - bw / 2, pad.t + h - bh, bw, bh, [5, 5, 0, 0]);
    ctx.fill();
    if (d.profit > 0) {
      const ph = (d.profit / max) * h;
      ctx.fillStyle = "#0c1210";
      ctx.beginPath();
      ctx.roundRect(cx - bw / 2, pad.t + h - ph, bw, ph, [5, 5, 0, 0]);
      ctx.fill();
    }
    if (i % step === 0 || i === data.length - 1) {
      ctx.fillStyle = "#9aa8a2"; ctx.textAlign = "center";
      ctx.fillText(shortDate(d.label), cx, height - 10);
    }
  });
}

/** slices: [{method|label, amount|value}] -> returns slices with colors */
export function drawDonut(canvas, slices, { size = 190 } = {}) {
  if (!canvas) return [];
  const data = (slices || [])
    .map((s, i) => ({ label: s.method ?? s.label ?? "Other", value: num(s.amount ?? s.value), count: s.count, color: PALETTE[i % PALETTE.length] }))
    .filter((s) => s.value > 0);
  const dpr = window.devicePixelRatio || 1;
  canvas.width = size * dpr; canvas.height = size * dpr;
  canvas.style.width = `${size}px`; canvas.style.height = `${size}px`;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const total = data.reduce((a, s) => a + s.value, 0);
  const cx = size / 2, cy = size / 2, r = size / 2 - 8, inner = r * 0.64;
  if (!total) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = "#eef2f0"; ctx.fill();
  } else {
    let angle = -Math.PI / 2;
    data.forEach((s) => {
      const sweep = (s.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, angle, angle + sweep);
      ctx.arc(cx, cy, inner, angle + sweep, angle, true);
      ctx.closePath();
      ctx.fillStyle = s.color; ctx.fill();
      angle += sweep;
    });
  }
  ctx.beginPath(); ctx.arc(cx, cy, inner - 2, 0, Math.PI * 2);
  ctx.fillStyle = "#fff"; ctx.fill();
  ctx.fillStyle = "#71807a"; ctx.textAlign = "center"; ctx.font = "11px Inter, sans-serif";
  ctx.fillText("TOTAL", cx, cy - 8);
  ctx.fillStyle = "#101613"; ctx.font = "700 16px Inter, sans-serif";
  ctx.fillText(fmtBDT(total), cx, cy + 14);
  return data;
}
