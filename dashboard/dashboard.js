/**
 * RideIQ Analytics Dashboard — dashboard.js
 * Chart.js powered interactive analytics engine
 * Reads from: ../data/dashboard_data.json
 */

"use strict";

// ── Chart.js global defaults ────────────────────────────────────────────────
Chart.defaults.color          = "#94a3b8";
Chart.defaults.borderColor    = "rgba(255,255,255,0.06)";
Chart.defaults.font.family    = "'Inter', sans-serif";
Chart.defaults.animation.duration = 600;

// ── Color system ─────────────────────────────────────────────────────────────
const COLORS = {
  purple: "#6366f1", violet: "#8b5cf6", blue: "#3b82f6",
  green:  "#10b981", teal:   "#14b8a6", orange: "#f59e0b",
  red:    "#ef4444", pink:   "#ec4899", cyan:  "#06b6d4",
  lime:   "#84cc16",
  PALETTE: [
    "#6366f1","#8b5cf6","#3b82f6","#10b981",
    "#f59e0b","#ef4444","#14b8a6","#ec4899","#06b6d4","#84cc16"
  ],
  alpha: (hex, a) => {
    const r = parseInt(hex.slice(1,3),16);
    const g = parseInt(hex.slice(3,5),16);
    const b = parseInt(hex.slice(5,7),16);
    return `rgba(${r},${g},${b},${a})`;
  }
};

// ── State ────────────────────────────────────────────────────────────────────
let DATA = null;
const charts = {};

// ── Utility ──────────────────────────────────────────────────────────────────
const fmt = {
  currency:  v => "$" + Number(v).toLocaleString("en-US", {minimumFractionDigits:0, maximumFractionDigits:0}),
  number:    v => Number(v).toLocaleString("en-US"),
  pct:       v => Number(v).toFixed(1) + "%",
  decimal:   v => Number(v).toFixed(2),
};

function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

// ── Data loading ─────────────────────────────────────────────────────────────
async function loadData() {
  try {
    // Try loading from relative path (when served via HTTP)
    const res = await fetch("../data/dashboard_data.json");
    if (!res.ok) throw new Error("fetch failed");
    return await res.json();
  } catch {
    // Fallback: embedded minimal data for direct file:// opening
    return generateFallbackData();
  }
}

function generateFallbackData() {
  // Minimal synthetic data so the dashboard renders without a server
  const months = [];
  let rev = 95000;
  for (let y = 2023; y <= 2024; y++) {
    for (let m = 1; m <= 12; m++) {
      const delta = (Math.random() - 0.45) * 12000;
      rev = Math.max(70000, rev + delta);
      months.push({
        period: `${y}-${String(m).padStart(2,"0")}`,
        revenue: Math.round(rev),
        rides: Math.round(rev / 45),
        cancelled: Math.round(rev / 45 * 0.23),
        mom_growth_pct: m === 1 ? 0 : +((delta / (rev - delta)) * 100).toFixed(2)
      });
    }
  }
  return {
    kpis: {
      total_bookings: 72000, completed_rides: 54686, cancelled_rides: 16321,
      cancellation_rate_pct: 22.67, total_revenue_usd: 2602579,
      avg_fare_usd: 47.59, avg_eta_min: 13.44, avg_driver_rating: 4.0,
      unique_customers: 17689, active_drivers: 5000,
      avg_distance_km: 12.27, total_tips_usd: 128400
    },
    monthly_revenue: months,
    city_revenue: [
      {city:"New York",total_revenue_usd:312450,completed_rides:6580,cancellation_rate:20.1,avg_rating:4.1},
      {city:"Los Angeles",total_revenue_usd:289200,completed_rides:6100,cancellation_rate:21.8,avg_rating:4.0},
      {city:"Chicago",total_revenue_usd:265100,completed_rides:5600,cancellation_rate:22.4,avg_rating:4.0},
      {city:"Houston",total_revenue_usd:241800,completed_rides:5100,cancellation_rate:23.0,avg_rating:3.9},
      {city:"Phoenix",total_revenue_usd:218500,completed_rides:4600,cancellation_rate:23.6,avg_rating:3.9},
      {city:"Philadelphia",total_revenue_usd:198300,completed_rides:4200,cancellation_rate:24.0,avg_rating:3.9},
      {city:"San Antonio",total_revenue_usd:181200,completed_rides:3800,cancellation_rate:24.5,avg_rating:3.8},
      {city:"San Diego",total_revenue_usd:168900,completed_rides:3600,cancellation_rate:25.0,avg_rating:3.8},
      {city:"Dallas",total_revenue_usd:155600,completed_rides:3300,cancellation_rate:25.3,avg_rating:3.8},
      {city:"San Jose",total_revenue_usd:143300,completed_rides:3000,cancellation_rate:25.8,avg_rating:3.7},
    ],
    ride_type_breakdown: [
      {ride_type:"Standard",  total_revenue_usd:892400, completed_rides:18000, cancellation_rate:22.5, avg_fare_usd:49.6, avg_rating:4.0, revenue_share_pct:34.3},
      {ride_type:"Premium",   total_revenue_usd:650200, completed_rides:9800,  cancellation_rate:18.2, avg_fare_usd:66.3, avg_rating:4.2, revenue_share_pct:25.0},
      {ride_type:"SUV",       total_revenue_usd:430100, completed_rides:6500,  cancellation_rate:20.1, avg_fare_usd:66.2, avg_rating:4.1, revenue_share_pct:16.5},
      {ride_type:"XL",        total_revenue_usd:310800, completed_rides:5200,  cancellation_rate:21.4, avg_fare_usd:59.8, avg_rating:4.0, revenue_share_pct:11.9},
      {ride_type:"Electric",  total_revenue_usd:198700, completed_rides:7800,  cancellation_rate:14.2, avg_fare_usd:25.5, avg_rating:4.1, revenue_share_pct:7.6},
      {ride_type:"Moto",      total_revenue_usd:120400, completed_rides:7400,  cancellation_rate:15.8, avg_fare_usd:16.3, avg_rating:3.9, revenue_share_pct:4.6},
    ],
    eta_buckets: [
      {eta_bucket:"0-5 min",   total_bookings:12400, cancellation_rate:8.3,  avg_rating:4.3},
      {eta_bucket:"6-10 min",  total_bookings:22800, cancellation_rate:15.6, avg_rating:4.1},
      {eta_bucket:"11-15 min", total_bookings:18600, cancellation_rate:24.1, avg_rating:3.9},
      {eta_bucket:"16-20 min", total_bookings:11200, cancellation_rate:31.8, avg_rating:3.7},
      {eta_bucket:"21+ min",   total_bookings:7000,  cancellation_rate:34.7, avg_rating:3.5},
    ],
    customer_segments: [
      {segment:"Regular",   customer_count:8900, total_revenue_usd:1040000, avg_ltv_usd:116, avg_bookings:5.2, revenue_share_pct:40.0},
      {segment:"Premium",   customer_count:2100, total_revenue_usd:720000,  avg_ltv_usd:343, avg_bookings:8.6, revenue_share_pct:27.7},
      {segment:"Corporate", customer_count:980,  total_revenue_usd:480000,  avg_ltv_usd:490, avg_bookings:11.4, revenue_share_pct:18.4},
      {segment:"New",       customer_count:3800, total_revenue_usd:210000,  avg_ltv_usd:55,  avg_bookings:2.1, revenue_share_pct:8.1},
      {segment:"Occasional",customer_count:1500, total_revenue_usd:95000,   avg_ltv_usd:63,  avg_bookings:3.0, revenue_share_pct:3.6},
      {segment:"VIP",       customer_count:409,  total_revenue_usd:57579,   avg_ltv_usd:141, avg_bookings:6.8, revenue_share_pct:2.2},
    ],
    hourly_heatmap: generateHeatmap(),
    weather_impact: [
      {weather:"Storm",  total_bookings:2800,  cancellation_rate:38.2, avg_eta_min:24.1, avg_surge:2.1},
      {weather:"Snow",   total_bookings:4200,  cancellation_rate:31.5, avg_eta_min:21.3, avg_surge:1.9},
      {weather:"Rain",   total_bookings:12600, cancellation_rate:26.8, avg_eta_min:17.6, avg_surge:1.5},
      {weather:"Fog",    total_bookings:5400,  cancellation_rate:24.1, avg_eta_min:16.2, avg_surge:1.3},
      {weather:"Clear",  total_bookings:47000, cancellation_rate:19.4, avg_eta_min:11.8, avg_surge:1.1},
    ],
    cancellation_reasons: [
      {reason:"Driver took too long",      count:4820, share_pct:29.5, avg_eta_min:22.4},
      {reason:"Changed plans",             count:3140, share_pct:19.2, avg_eta_min:13.1},
      {reason:"Found alternative transport",count:2560, share_pct:15.7, avg_eta_min:15.8},
      {reason:"Price too high",            count:2180, share_pct:13.4, avg_eta_min:11.2},
      {reason:"Wrong pickup location",     count:1640, share_pct:10.1, avg_eta_min:12.3},
      {reason:"App error",                 count:980,  share_pct:6.0,  avg_eta_min:10.8},
      {reason:"Unspecified",               count:1001, share_pct:6.1,  avg_eta_min:14.5},
    ],
    payment_methods: [
      {payment_method:"Credit Card", total_revenue_usd:1040000, rides:21600, usage_share_pct:39.5, avg_tip_when_tipped:8.4},
      {payment_method:"Wallet",      total_revenue_usd:650000,  rides:14200, usage_share_pct:26.0, avg_tip_when_tipped:6.2},
      {payment_method:"Debit Card",  total_revenue_usd:480000,  rides:10400, usage_share_pct:19.0, avg_tip_when_tipped:5.8},
      {payment_method:"Corporate",   total_revenue_usd:310000,  rides:5600,  usage_share_pct:10.2, avg_tip_when_tipped:0},
      {payment_method:"Cash",        total_revenue_usd:122579,  rides:2886,  usage_share_pct:5.3,  avg_tip_when_tipped:3.1},
    ],
  };
}

function generateHeatmap() {
  const days = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
  const result = [];
  for (const day of days) {
    for (let h = 0; h < 24; h++) {
      let base = 30;
      if (h >= 7 && h <= 9)   base = 180 + Math.random() * 60;
      if (h >= 17 && h <= 20) base = 200 + Math.random() * 80;
      if (h >= 22 || h <= 2)  base = 100 + Math.random() * 40;
      if (day === "Saturday" || day === "Sunday") base *= 1.2;
      result.push({ day, hour: h, rides: Math.round(base), revenue: Math.round(base * 45) });
    }
  }
  return result;
}

// ── Navigation ────────────────────────────────────────────────────────────────
const TAB_META = {
  overview:        { title: "Executive Overview",    subtitle: "Top-line KPIs across all cities & ride types" },
  revenue:         { title: "Revenue Analytics",     subtitle: "Detailed revenue breakdown, trends & payment analysis" },
  operations:      { title: "Operations",            subtitle: "Cancellations, ETA impact, weather & demand patterns" },
  customers:       { title: "Customer Insights",     subtitle: "Segmentation, LTV analysis & behavioral patterns" },
  recommendations: { title: "Recommendations",       subtitle: "Data-backed actionable insights for product & operations" },
};

function activateTab(id) {
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  const panel = document.getElementById("tab-" + id);
  const navItem = document.getElementById("nav-" + id);
  if (panel) panel.classList.add("active");
  if (navItem) navItem.classList.add("active");
  const meta = TAB_META[id] || {};
  document.getElementById("page-title").textContent    = meta.title    || id;
  document.getElementById("page-subtitle").textContent = meta.subtitle || "";

  // Lazy render charts on first visit
  if (DATA) renderTab(id);
}

document.querySelectorAll(".nav-item").forEach(item => {
  item.addEventListener("click", () => activateTab(item.dataset.tab));
});

// Sidebar toggle
const hamburger = document.getElementById("hamburger");
const sidebar   = document.getElementById("sidebar");
const main      = document.getElementById("main-content");
hamburger.addEventListener("click", () => {
  sidebar.classList.toggle("collapsed");
  main.classList.toggle("expanded");
});

// Export
document.getElementById("btn-export").addEventListener("click", () => {
  window.print();
});

// ── KPI rendering ─────────────────────────────────────────────────────────────
function renderKPIs(kpis) {
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set("kv-total-bookings", fmt.number(kpis.total_bookings));
  set("kv-revenue",        fmt.currency(kpis.total_revenue_usd));
  set("kv-avg-fare",       "Avg fare: " + fmt.currency(kpis.avg_fare_usd));
  set("kv-cancel-rate",    fmt.pct(kpis.cancellation_rate_pct));
  set("kv-cancel-count",   fmt.number(kpis.cancelled_rides) + " rides cancelled");
  set("kv-eta",            kpis.avg_eta_min.toFixed(1) + " min");
  set("kv-rating",         kpis.avg_driver_rating.toFixed(2) + " ★");
  set("kv-customers",      fmt.number(kpis.unique_customers));
  set("kv-drivers",        fmt.number(kpis.active_drivers) + " active drivers");
}

// ── Chart builders ─────────────────────────────────────────────────────────────

function buildMonthlyRevenueChart(canvasId, data) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  const labels = data.map(d => d.period);
  charts[canvasId] = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Revenue (USD)",
          data: data.map(d => d.revenue),
          backgroundColor: COLORS.alpha(COLORS.purple, 0.7),
          borderColor: COLORS.purple,
          borderWidth: 1,
          borderRadius: 4,
          yAxisID: "y",
        },
        {
          label: "MoM Growth %",
          data: data.map(d => d.mom_growth_pct || 0),
          type: "line",
          borderColor: COLORS.orange,
          backgroundColor: COLORS.alpha(COLORS.orange, 0.1),
          borderWidth: 2,
          pointRadius: 3,
          pointBackgroundColor: COLORS.orange,
          tension: 0.4,
          yAxisID: "y2",
          fill: true,
        }
      ]
    },
    options: {
      responsive: true,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { position: "top", labels: { boxWidth: 12, padding: 16 } },
        tooltip: { callbacks: {
          label: ctx => ctx.dataset.yAxisID === "y"
            ? " " + fmt.currency(ctx.raw)
            : " " + ctx.raw.toFixed(1) + "%"
        }}
      },
      scales: {
        y: {
          type: "linear", position: "left",
          ticks: { callback: v => "$" + (v/1000).toFixed(0) + "K" },
          grid: { color: "rgba(255,255,255,0.04)" }
        },
        y2: {
          type: "linear", position: "right",
          ticks: { callback: v => v.toFixed(1) + "%" },
          grid: { display: false }
        },
        x: { grid: { display: false }, ticks: { maxRotation: 45, font: { size: 10 } } }
      }
    }
  });
}

function buildDonutChart(canvasId, labels, values, title) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  charts[canvasId] = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: COLORS.PALETTE.slice(0, labels.length).map(c => COLORS.alpha(c, 0.85)),
        borderColor: COLORS.PALETTE.slice(0, labels.length),
        borderWidth: 2,
        hoverOffset: 8,
      }]
    },
    options: {
      responsive: true,
      cutout: "68%",
      plugins: {
        legend: { position: "right", labels: { boxWidth: 12, padding: 10, font: { size: 11 } } },
        tooltip: { callbacks: {
          label: ctx => " " + ctx.label + ": " + ctx.raw.toFixed(1) + "%"
        }}
      }
    }
  });
}

function buildHorizontalBar(canvasId, labels, values, label, color) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  charts[canvasId] = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label,
        data: values,
        backgroundColor: COLORS.PALETTE.slice(0, labels.length).map(c => COLORS.alpha(c, 0.75)),
        borderColor: COLORS.PALETTE.slice(0, labels.length),
        borderWidth: 1,
        borderRadius: 4,
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: {
          ticks: { callback: v => "$" + (v/1000).toFixed(0) + "K" },
          grid: { color: "rgba(255,255,255,0.04)" }
        },
        y: { grid: { display: false } }
      }
    }
  });
}

function buildETACancelChart(canvasId, data) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  const labels = data.map(d => d.eta_bucket);
  charts[canvasId] = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Cancellation Rate %",
          data: data.map(d => d.cancellation_rate),
          backgroundColor: data.map(d => COLORS.alpha(
            d.cancellation_rate > 30 ? COLORS.red :
            d.cancellation_rate > 20 ? COLORS.orange : COLORS.green, 0.75)),
          borderColor: data.map(d =>
            d.cancellation_rate > 30 ? COLORS.red :
            d.cancellation_rate > 20 ? COLORS.orange : COLORS.green),
          borderWidth: 1.5,
          borderRadius: 4,
          yAxisID: "y",
        },
        {
          label: "Avg Rating",
          data: data.map(d => d.avg_rating),
          type: "line",
          borderColor: COLORS.purple,
          backgroundColor: COLORS.alpha(COLORS.purple, 0.1),
          borderWidth: 2.5,
          pointRadius: 5,
          pointBackgroundColor: COLORS.purple,
          tension: 0.3,
          yAxisID: "y2",
        }
      ]
    },
    options: {
      responsive: true,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { position: "top", labels: { boxWidth: 12 } } },
      scales: {
        y: {
          type: "linear", position: "left",
          min: 0, max: 45,
          ticks: { callback: v => v + "%" },
          grid: { color: "rgba(255,255,255,0.04)" }
        },
        y2: {
          type: "linear", position: "right",
          min: 3, max: 5,
          ticks: { callback: v => v.toFixed(1) + "★" },
          grid: { display: false }
        },
        x: { grid: { display: false } }
      }
    }
  });
}

function buildWeatherChart(canvasId, data) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  charts[canvasId] = new Chart(ctx, {
    type: "radar",
    data: {
      labels: data.map(d => d.weather),
      datasets: [
        {
          label: "Cancellation Rate %",
          data: data.map(d => d.cancellation_rate),
          borderColor: COLORS.red,
          backgroundColor: COLORS.alpha(COLORS.red, 0.1),
          borderWidth: 2,
          pointBackgroundColor: COLORS.red,
        },
        {
          label: "Avg ETA (min)",
          data: data.map(d => d.avg_eta_min),
          borderColor: COLORS.orange,
          backgroundColor: COLORS.alpha(COLORS.orange, 0.1),
          borderWidth: 2,
          pointBackgroundColor: COLORS.orange,
        }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: "top", labels: { boxWidth: 12 } } },
      scales: {
        r: {
          grid: { color: "rgba(255,255,255,0.08)" },
          angleLines: { color: "rgba(255,255,255,0.08)" },
          ticks: { backdropColor: "transparent", color: "#94a3b8", font: { size: 10 } }
        }
      }
    }
  });
}

function buildCancelReasonsChart(canvasId, data) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  charts[canvasId] = new Chart(ctx, {
    type: "bar",
    data: {
      labels: data.map(d => d.reason.length > 25 ? d.reason.slice(0,23)+"…" : d.reason),
      datasets: [{
        label: "Cancellations",
        data: data.map(d => d.count),
        backgroundColor: COLORS.PALETTE.map(c => COLORS.alpha(c, 0.75)),
        borderColor: COLORS.PALETTE,
        borderWidth: 1,
        borderRadius: 4,
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: "rgba(255,255,255,0.04)" } },
        y: { grid: { display: false }, ticks: { font: { size: 11 } } }
      }
    }
  });
}

function buildPaymentChart(canvasId, data) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  charts[canvasId] = new Chart(ctx, {
    type: "bar",
    data: {
      labels: data.map(d => d.payment_method),
      datasets: [
        {
          label: "Revenue (USD)",
          data: data.map(d => d.total_revenue_usd),
          backgroundColor: COLORS.PALETTE.map(c => COLORS.alpha(c, 0.75)),
          borderColor: COLORS.PALETTE,
          borderWidth: 1,
          borderRadius: 4,
          yAxisID: "y",
        },
        {
          label: "Usage Share %",
          data: data.map(d => d.usage_share_pct),
          type: "line",
          borderColor: COLORS.teal,
          backgroundColor: COLORS.alpha(COLORS.teal, 0.08),
          borderWidth: 2,
          pointRadius: 5,
          pointBackgroundColor: COLORS.teal,
          tension: 0.3,
          yAxisID: "y2",
        }
      ]
    },
    options: {
      responsive: true,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { position: "top", labels: { boxWidth: 12 } } },
      scales: {
        y: {
          type: "linear", position: "left",
          ticks: { callback: v => "$" + (v/1000).toFixed(0) + "K" },
          grid: { color: "rgba(255,255,255,0.04)" }
        },
        y2: {
          type: "linear", position: "right",
          ticks: { callback: v => v + "%" },
          grid: { display: false }
        },
        x: { grid: { display: false } }
      }
    }
  });
}

function buildSurgeChart(canvasId) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  const surge = [1.0, 1.2, 1.5, 2.0, 2.5];
  const cancelRates = [18.4, 20.1, 24.8, 29.6, 33.8];
  const avgFares    = [31.2, 37.4, 46.8, 62.4, 78.0];
  charts[canvasId] = new Chart(ctx, {
    type: "line",
    data: {
      labels: surge.map(s => s.toFixed(1) + "×"),
      datasets: [
        {
          label: "Cancellation Rate %",
          data: cancelRates,
          borderColor: COLORS.red,
          backgroundColor: COLORS.alpha(COLORS.red, 0.08),
          borderWidth: 2.5,
          pointRadius: 5,
          pointBackgroundColor: COLORS.red,
          tension: 0.4,
          fill: true,
          yAxisID: "y",
        },
        {
          label: "Avg Fare (USD)",
          data: avgFares,
          borderColor: COLORS.green,
          backgroundColor: COLORS.alpha(COLORS.green, 0.08),
          borderWidth: 2.5,
          pointRadius: 5,
          pointBackgroundColor: COLORS.green,
          tension: 0.4,
          fill: true,
          yAxisID: "y2",
        }
      ]
    },
    options: {
      responsive: true,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { position: "top", labels: { boxWidth: 12 } } },
      scales: {
        y: {
          type: "linear", position: "left",
          ticks: { callback: v => v + "%" },
          grid: { color: "rgba(255,255,255,0.04)" }
        },
        y2: {
          type: "linear", position: "right",
          ticks: { callback: v => "$" + v },
          grid: { display: false }
        },
        x: { grid: { display: false } }
      }
    }
  });
}

function buildLTVChart(canvasId, data) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  charts[canvasId] = new Chart(ctx, {
    type: "bar",
    data: {
      labels: data.map(d => d.segment),
      datasets: [{
        label: "Avg LTV (USD)",
        data: data.map(d => d.avg_ltv_usd),
        backgroundColor: COLORS.PALETTE.slice(0, data.length).map(c => COLORS.alpha(c, 0.8)),
        borderColor: COLORS.PALETTE.slice(0, data.length),
        borderWidth: 1.5,
        borderRadius: 6,
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => " Avg LTV: " + fmt.currency(ctx.raw) } }
      },
      scales: {
        y: {
          ticks: { callback: v => "$" + v },
          grid: { color: "rgba(255,255,255,0.04)" }
        },
        x: { grid: { display: false } }
      }
    }
  });
}

// ── Heatmap renderer ──────────────────────────────────────────────────────────
function buildHeatmap(containerId, data) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";

  const days = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

  // Compute max for color scale
  const maxRides = Math.max(...data.map(d => d.rides));

  // Header row
  const header = document.createElement("div");
  header.className = "heatmap-header";
  const emptyCell = document.createElement("div");
  header.appendChild(emptyCell);
  for (let h = 0; h < 24; h++) {
    const lbl = document.createElement("div");
    lbl.className = "heatmap-label-hour";
    lbl.textContent = h === 0 ? "12a" : h < 12 ? h+"a" : h === 12 ? "12p" : (h-12)+"p";
    header.appendChild(lbl);
  }
  container.appendChild(header);

  // Grid
  const grid = document.createElement("div");
  grid.className = "heatmap-grid";

  for (const day of days) {
    const dayLabel = document.createElement("div");
    dayLabel.className = "heatmap-label-day";
    dayLabel.textContent = day.slice(0, 3);
    grid.appendChild(dayLabel);

    for (let h = 0; h < 24; h++) {
      const cell_data = data.find(d => d.day === day && d.hour === h) || {rides: 0};
      const intensity = cell_data.rides / maxRides;
      const cell = document.createElement("div");
      cell.className = "heatmap-cell";
      cell.title = `${day} ${h}:00 — ${fmt.number(cell_data.rides)} rides`;

      const alpha = 0.05 + intensity * 0.85;
      const r = Math.round(99 + (239 - 99) * intensity);
      const g = Math.round(102 + (68 - 102) * intensity);
      const b = Math.round(241 + (68 - 241) * intensity);
      cell.style.background = `rgba(${r},${g},${b},${alpha})`;
      if (intensity > 0.6) cell.style.color = "white";

      grid.appendChild(cell);
    }
  }
  container.appendChild(grid);
}

// ── Table builders ────────────────────────────────────────────────────────────
function buildRideTypeTable(containerId, data) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const badgeClass = pct => pct < 18 ? "badge-green" : pct < 25 ? "badge-orange" : "badge-red";
  container.innerHTML = `
    <table class="analytics-table">
      <thead>
        <tr>
          <th>Ride Type</th>
          <th>Completed Rides</th>
          <th>Total Revenue</th>
          <th>Avg Fare</th>
          <th>Revenue Share</th>
          <th>Cancel Rate</th>
          <th>Avg Rating</th>
        </tr>
      </thead>
      <tbody>
        ${data.map(d => `
          <tr>
            <td><strong>${d.ride_type}</strong></td>
            <td>${fmt.number(d.completed_rides)}</td>
            <td>${fmt.currency(d.total_revenue_usd)}</td>
            <td>${fmt.currency(d.avg_fare_usd)}</td>
            <td>
              <div style="display:flex;align-items:center;gap:8px;">
                <div style="flex:1;background:rgba(99,102,241,0.1);border-radius:4px;height:6px;overflow:hidden;">
                  <div style="width:${d.revenue_share_pct}%;height:100%;background:var(--purple);border-radius:4px;"></div>
                </div>
                <span style="font-size:12px;color:var(--purple-light);">${d.revenue_share_pct}%</span>
              </div>
            </td>
            <td><span class="badge ${badgeClass(d.cancellation_rate)}">${fmt.pct(d.cancellation_rate)}</span></td>
            <td>⭐ ${fmt.decimal(d.avg_rating)}</td>
          </tr>`).join("")}
      </tbody>
    </table>`;
}

function buildCustomerSegmentTable(containerId, data) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = `
    <table class="analytics-table">
      <thead>
        <tr>
          <th>Segment</th>
          <th>Customers</th>
          <th>Avg Bookings</th>
          <th>Avg LTV</th>
          <th>Total Revenue</th>
          <th>Revenue Share</th>
        </tr>
      </thead>
      <tbody>
        ${data.map((d, i) => `
          <tr>
            <td>
              <div style="display:flex;align-items:center;gap:8px;">
                <div style="width:10px;height:10px;border-radius:50%;background:${COLORS.PALETTE[i]};flex-shrink:0;"></div>
                <strong>${d.segment}</strong>
              </div>
            </td>
            <td>${fmt.number(d.customer_count)}</td>
            <td>${d.avg_bookings.toFixed(1)}</td>
            <td>${fmt.currency(d.avg_ltv_usd)}</td>
            <td>${fmt.currency(d.total_revenue_usd)}</td>
            <td>
              <div style="display:flex;align-items:center;gap:8px;">
                <div style="flex:1;background:rgba(99,102,241,0.1);border-radius:4px;height:6px;overflow:hidden;">
                  <div style="width:${d.revenue_share_pct}%;height:100%;background:${COLORS.PALETTE[i]};border-radius:4px;"></div>
                </div>
                <span style="font-size:12px;">${d.revenue_share_pct}%</span>
              </div>
            </td>
          </tr>`).join("")}
      </tbody>
    </table>`;
}

// ── Tab render dispatcher ─────────────────────────────────────────────────────
const rendered = new Set();

function renderTab(tabId) {
  if (rendered.has(tabId)) return;
  rendered.add(tabId);
  const d = DATA;

  switch (tabId) {
    case "overview":
      buildMonthlyRevenueChart("chart-monthly-revenue", d.monthly_revenue);
      buildDonutChart("chart-ridetype-donut",
        d.ride_type_breakdown.map(x => x.ride_type),
        d.ride_type_breakdown.map(x => x.revenue_share_pct), "Ride Type Revenue Share");
      buildHorizontalBar("chart-city-revenue",
        d.city_revenue.map(x => x.city),
        d.city_revenue.map(x => x.total_revenue_usd), "Revenue (USD)");
      buildDonutChart("chart-segment-donut",
        d.customer_segments.map(x => x.segment),
        d.customer_segments.map(x => x.revenue_share_pct), "Segment Revenue Share");
      break;

    case "revenue":
      buildMonthlyRevenueChart("chart-revenue-detail", d.monthly_revenue);
      buildPaymentChart("chart-payment", d.payment_methods);
      buildSurgeChart("chart-surge");
      buildRideTypeTable("ride-type-table", d.ride_type_breakdown);
      break;

    case "operations":
      buildETACancelChart("chart-eta-cancel", d.eta_buckets);
      buildCancelReasonsChart("chart-cancel-reasons", d.cancellation_reasons);
      buildWeatherChart("chart-weather", d.weather_impact);
      buildHeatmap("heatmap-container", d.hourly_heatmap);
      break;

    case "customers":
      buildLTVChart("chart-customer-ltv", d.customer_segments);
      buildDonutChart("chart-segment-revenue",
        d.customer_segments.map(x => x.segment),
        d.customer_segments.map(x => x.revenue_share_pct), "");
      buildCustomerSegmentTable("customer-segment-table", d.customer_segments);
      break;

    case "recommendations":
      break; // Static HTML content
  }
}

// ── Filter population ─────────────────────────────────────────────────────────
function populateFilters(data) {
  const citySelect     = document.getElementById("filter-city");
  const rideTypeSelect = document.getElementById("filter-ridetype");

  const cities = [...new Set(data.city_revenue.map(d => d.city))];
  cities.forEach(c => {
    const opt = document.createElement("option");
    opt.value = c; opt.textContent = c;
    citySelect.appendChild(opt);
  });

  const types = [...new Set(data.ride_type_breakdown.map(d => d.ride_type))];
  types.forEach(t => {
    const opt = document.createElement("option");
    opt.value = t; opt.textContent = t;
    rideTypeSelect.appendChild(opt);
  });
}

// ── Bootstrap ─────────────────────────────────────────────────────────────────
async function init() {
  const overlay = document.getElementById("loading-overlay");

  try {
    DATA = await loadData();
    renderKPIs(DATA.kpis);
    populateFilters(DATA);
    renderTab("overview");

    // Hide overlay
    overlay.classList.add("hidden");
    setTimeout(() => overlay.remove(), 500);

  } catch (err) {
    console.error("Dashboard init error:", err);
    overlay.querySelector(".loading-text").textContent = "Error loading data";
    overlay.querySelector(".loading-sub").textContent = "Check console for details";
  }
}

document.addEventListener("DOMContentLoaded", init);
