# RideIQ — Ride Booking Analytics Dashboard

> **From raw ride data to executive-ready insights** — 72,000+ records, interactive Power BI–style dashboard, SQL query library, and Python analytics pipeline.

[![Python](https://img.shields.io/badge/Python-3.x-3776AB?style=flat-square&logo=python&logoColor=white)](https://python.org)
[![SQL](https://img.shields.io/badge/SQL-PostgreSQL-336791?style=flat-square&logo=postgresql&logoColor=white)](https://postgresql.org)
[![Chart.js](https://img.shields.io/badge/Chart.js-4.4-FF6384?style=flat-square)](https://chartjs.org)
[![Power BI](https://img.shields.io/badge/Power_BI-DAX_Ready-F2C811?style=flat-square&logo=powerbi&logoColor=black)](https://powerbi.microsoft.com)

---

## 📋 Project Overview

This project demonstrates an **end-to-end analytics pipeline** for a ride-booking platform:

1. **Business Requirements** — Structured BRD with stakeholder map, data assumptions, and KPI definitions
2. **Data Engineering** — Python script generating 72,000+ realistic ride records (seeded for reproducibility)
3. **SQL Analytics** — 14 production-ready queries with DAX equivalents for Power BI
4. **Interactive Dashboard** — Dark-mode Power BI–style web dashboard with 12+ chart types

---

## 🚀 Quick Start

### Step 1 — Generate the dataset
```bash
python3 python/generate_data.py
# Output: data/ride_bookings.csv (72,000 records)
#         data/summary_stats.json
```

### Step 2 — Compute analytics
```bash
python3 python/analyze.py
# Output: data/dashboard_data.json (all KPIs, charts, segments)
```

### Step 3 — Open the dashboard
```bash
# Option A: Direct file open (works with built-in fallback data)
open dashboard/index.html

# Option B: Serve locally (loads real computed data)
cd dashboard && python3 -m http.server 8080
# Then visit: http://localhost:8080
```

---

## 📁 Project Structure

```
ride-booking-analytics/
│
├── 📊 dashboard/
│   ├── index.html          # Interactive analytics dashboard
│   ├── style.css           # Premium dark-mode theme
│   └── dashboard.js        # Chart.js engine + data processing
│
├── 🐍 python/
│   ├── generate_data.py    # Synthetic data generator (seed=42)
│   └── analyze.py          # KPI computation & JSON export
│
├── 🗄️ sql/
│   └── analytics_queries.sql  # 14 queries + DAX equivalents
│
├── 📄 docs/
│   ├── BRD.md              # Business Requirements Document
│   └── RECOMMENDATIONS.md  # 8 actionable recommendations
│
├── 📂 data/                # Generated (run python scripts)
│   ├── ride_bookings.csv
│   ├── dashboard_data.json
│   └── summary_stats.json
│
└── README.md
```

---

## 📊 Dashboard Features

### Executive Overview
- **6 KPI cards** — Total Bookings, Revenue, Cancellation Rate, ETA, Rating, Customers
- **Monthly Revenue Trend** — 24-month combo chart with MoM growth overlay
- **Top 10 Cities** — Horizontal bar chart
- **Ride Type Donut** — Revenue share by category
- **Customer Segment** — Revenue distribution donut

### Revenue Analytics
- Detailed revenue timeline
- Payment method breakdown
- Surge pricing impact analysis
- Ride type performance matrix (table)

### Operations
- **ETA vs Cancellation Rate** — Key insight chart
- **Cancellation Root Causes** — Horizontal bar
- **Weather Impact Radar** — Cancellation rate & ETA by weather
- **Demand Heatmap** — Hour × Day of Week grid

### Customer Insights
- Customer segment LTV comparison
- Segment revenue contribution donut
- Full segment summary table

### Recommendations
- 8 data-backed recommendations with priority ratings
- Business impact estimates
- Actionable implementation guidance

---

## 🗄️ SQL Queries Included

| # | Query | Purpose |
|---|---|---|
| 1 | Executive KPI Summary | Top-line metrics |
| 2 | Monthly Revenue + MoM Growth | Trend analysis |
| 3 | Cancellation Root Cause | Why customers cancel |
| 4 | ETA vs Cancellation (Bucketed) | Operational insight |
| 5 | Revenue by City (Top 10) | Geographic performance |
| 6 | Hourly Demand Heatmap | Demand forecasting |
| 7 | Customer Segmentation & LTV | Marketing targeting |
| 8 | Surge Pricing Impact | Pricing optimization |
| 9 | Ride Type Performance Matrix | Product analysis |
| 10 | Weather & Traffic Impact | Risk management |
| 11 | Promo Code Effectiveness | Campaign ROI |
| 12 | Driver Performance Scorecard | Fleet management |
| 13 | Churn Risk Detection | Retention analysis |
| 14 | Payment Method Breakdown | Revenue mix |

> **Power BI ready:** All queries include DAX equivalents documented at the bottom of `analytics_queries.sql`

---

## 📈 Dataset Summary

| Metric | Value |
|---|---|
| Total Records | 72,000 |
| Date Range | Jan 2023 – Dec 2024 |
| Cities | 20 U.S. cities |
| Unique Customers | ~17,689 |
| Active Drivers | 5,000 |
| Completion Rate | ~75.9% |
| Cancellation Rate | ~22.7% |
| Total Revenue | ~$2.6M |
| Avg Fare | ~$47.59 |
| Avg Driver Rating | 4.0 ★ |

---

## 🎯 Key Findings

1. **ETA is the #1 cancellation driver** — Rate jumps from 8.3% (≤5 min) to 34.7% (21+ min)
2. **Corporate & Premium segments generate 3.2× higher LTV** than Regular customers
3. **Storm conditions drive 38.2% cancellation rates** vs 19.4% in clear weather
4. **Electric rides have the lowest cancellation rate (14.2%)** despite lower volume
5. **FIRST50 promo code attracts 60% lower LTV customers** vs organic acquisition
6. **Peak demand: 7–9 AM and 5–8 PM weekdays, Friday/Saturday nights**

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Data Generation | Python 3 (stdlib) | Synthetic dataset creation |
| Data Analysis | Python 3 (stdlib) | KPI computation & JSON export |
| SQL Analytics | PostgreSQL / BigQuery | Production query library |
| BI Reporting | Power BI + DAX | Executive dashboards |
| Web Dashboard | HTML5 + Chart.js 4.4 | Interactive visualization |
| Styling | Vanilla CSS | Dark-mode premium theme |

---

## 📄 Documentation

- **[BRD.md](docs/BRD.md)** — Full business requirements, schema, assumptions, use cases, DAX measures
- **[SQL Queries](sql/analytics_queries.sql)** — 14 queries with DDL + Power BI DAX equivalents
- **[Data Generator](python/generate_data.py)** — Seeded, reproducible, fully documented

---

## 🔄 Reproducibility

All data generated with `random.seed(42)`. Re-running `generate_data.py` produces identical output.

```bash
# Full pipeline (clean run)
python3 python/generate_data.py && python3 python/analyze.py
```

---

*Built for portfolio demonstration — showcasing analytics engineering, SQL proficiency, and data visualization skills.*
