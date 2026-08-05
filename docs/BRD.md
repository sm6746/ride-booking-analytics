# Ride Booking Analytics Dashboard
## Business Requirements Document (BRD) — Requirements Summary

**Project:** Ride Booking Analytics Dashboard
**Version:** 1.0
**Date:** December 2024
**Author:** Analytics Team
**Classification:** Internal — Analytics & Product

---

## 1. Executive Summary

This document captures the business requirements, analytical objectives, data assumptions, and success criteria for the Ride Booking Analytics Dashboard project. The dataset covers **72,000+ ride booking records** spanning January 2023 – December 2024 across 20 U.S. cities.

The deliverable is an end-to-end analytics solution comprising:
- A structured, analytics-ready dataset
- A SQL query library (14 analytical queries + DAX equivalents)
- A Python data engineering pipeline
- An interactive Power BI–style web dashboard

---

## 2. Business Context & Problem Statement

The ride-booking operations team lacked a consolidated view of performance across cities, ride types, and customer segments. Key pain points identified:

| Pain Point | Symptom | Business Impact |
|---|---|---|
| High cancellation rate (~23%) | No ETA monitoring | Lost revenue per cancelled ride |
| Disparate city performance | No comparative view | Misallocated marketing budget |
| Customer churn | No LTV tracking | Revenue leakage from lapsed customers |
| Surge pricing backlash | No feedback loop | Negative ratings during high-surge periods |
| No weather operations plan | Reactive driver dispatch | ETA spikes during adverse weather |

---

## 3. Stakeholder Map

| Stakeholder | Role | Data Need |
|---|---|---|
| VP Operations | Decision maker | KPIs, cancellation trends, city performance |
| Product Manager | Feature prioritization | Customer journey gaps, app friction points |
| Driver Operations | Fleet management | ETA analysis, driver performance, demand heatmap |
| Marketing | Campaign targeting | Segment LTV, promo code ROI, churn segments |
| Finance | Revenue tracking | Monthly revenue trend, MoM growth, avg fare |
| Data Engineering | Pipeline owner | Schema, data quality, refresh cadence |

---

## 4. Analytical Objectives

### 4.1 Primary KPIs (Executive Dashboard)
- Total Bookings, Completed Rides, Cancelled Rides
- Cancellation Rate %
- Total Revenue (fare + tips)
- Average Fare, Average ETA, Average Driver Rating
- Unique Customers, Active Drivers

### 4.2 Analytical Dimensions
1. **Time** — Monthly trend, MoM growth, day-of-week, hour-of-day
2. **Geography** — City, pickup zone, region
3. **Ride** — Ride type, distance, duration, surge multiplier
4. **Customer** — Segment, LTV, device, promo usage, churn risk
5. **Driver** — Rating, completion rate, ETA, earnings
6. **Contextual** — Weather, traffic level, payment method

---

## 5. Dataset Schema

### 5.1 Primary Table: `ride_bookings`

| Column | Type | Description |
|---|---|---|
| `booking_id` | VARCHAR | Unique booking identifier (BK-XXXXXXX) |
| `customer_id` | VARCHAR | Customer reference (CUST-XXXXX) |
| `driver_id` | VARCHAR | Driver reference (DRV-XXXX) |
| `city` | VARCHAR | Operating city |
| `pickup_zone` | VARCHAR | Zone category (Airport, Downtown, etc.) |
| `ride_type` | VARCHAR | Standard / Premium / SUV / XL / Electric / Moto |
| `status` | VARCHAR | Completed / Cancelled / No-show |
| `booked_at` | TIMESTAMP | Booking datetime (UTC) |
| `year` | INT | Booking year |
| `month` | INT | Booking month (1–12) |
| `day_of_week` | VARCHAR | Booking day name |
| `hour_of_day` | INT | Booking hour (0–23) |
| `distance_km` | DECIMAL | Trip distance in km |
| `trip_duration_min` | INT | Estimated trip duration in minutes |
| `driver_eta_min` | INT | Estimated time to pickup in minutes |
| `fare_usd` | DECIMAL | Base fare in USD (0 if cancelled) |
| `tip_usd` | DECIMAL | Tip amount (0 if none or cancelled) |
| `surge_multiplier` | DECIMAL | Pricing multiplier (1.0–2.5×) |
| `promo_code` | VARCHAR | Applied promo code (empty if none) |
| `payment_method` | VARCHAR | Credit Card / Debit Card / Wallet / Cash / Corporate |
| `weather` | VARCHAR | Weather at booking time |
| `traffic_level` | VARCHAR | Low / Medium / High / Very High |
| `customer_segment` | VARCHAR | Regular / Premium / Corporate / New / VIP |
| `device_type` | VARCHAR | iOS / Android / Web |
| `driver_rating` | DECIMAL | Post-trip driver rating (1–5, null if not completed) |
| `cancellation_reason` | VARCHAR | Cancellation reason (empty if not cancelled) |

### 5.2 Data Summary Statistics

| Metric | Value |
|---|---|
| Total Records | 72,000 |
| Date Range | Jan 2023 – Dec 2024 |
| Cities | 20 U.S. cities |
| Unique Customers | ~17,689 |
| Active Drivers | 5,000 |
| Completed Rides | ~54,686 (75.9%) |
| Cancelled Rides | ~16,321 (22.7%) |
| Total Revenue | ~$2.6M |
| Avg Fare | ~$47.59 |

---

## 6. Data Assumptions & Reproducibility Notes

> All assumptions are documented for full reproducibility. Dataset generated with `random.seed(42)`.

| # | Assumption | Rationale |
|---|---|---|
| A1 | Cancellation probability = base 8% + (ETA/100) + 5% if storm/snow | Reflects industry data: ETA is the #1 driver of cancellations |
| A2 | Bimodal distance distribution: 65% short trips (1–8 km), 35% long (8–45 km) | Matches real-world urban ride patterns |
| A3 | Fare = (base + per_km × distance) × surge × (1 - discount) | Standard ride-hailing pricing model |
| A4 | ETA = base_eta + traffic_add + weather_add | Additive impact model for operational realism |
| A5 | Tip probability: 45% of completed rides, 5–25% of fare | Benchmarked against U.S. ride-hailing averages |
| A6 | Corporate segment capped at ~5.5% of customer pool | Reflects typical B2B proportion in mixed fleets |
| A7 | Weather conditions weighted: Clear (62%), Rain (25%), Snow/Fog/Storm (13%) | Approximate U.S. average weather distribution |
| A8 | Driver pool: 5,000 unique drivers for 72,000 rides | Average ~14.4 rides/driver over 2 years |
| A9 | Ratings only assigned to Completed status | Cancelled/No-show rides cannot generate ratings |
| A10 | Fare = 0 for Cancelled rides | No charge on cancellation (no late cancellation fee modeled) |

---

## 7. Use Cases & Customer Journey Analysis

### 7.1 Customer Journey Map

```
[Discovery] → [App Open] → [Location Entry] → [Ride Selection]
     ↓                                               ↓
[Price Review] → [Booking Confirmed] → [Driver Assigned]
     ↓                                               ↓
[ETA Display] ←──── PAIN POINT: Long ETA → Cancellation
     ↓
[Pickup] → [Trip] → [Dropoff] → [Rating] → [Repeat Booking]
                                    ↓
                           PAIN POINT: Poor experience → Churn
```

### 7.2 Identified Journey Gaps

| Stage | Gap | Evidence |
|---|---|---|
| Driver Assignment | ETA not optimized by demand zone | 34.7% cancel rate at 21+ min ETA |
| Price Review | Surge transparency insufficient | 33.8% cancel rate at 2.5× surge |
| Adverse Weather | No proactive customer communication | 38.2% cancel rate during storms |
| Post-Trip | No re-engagement for lapsed users | Cohort analysis shows 90+ day inactivity |
| Promo Strategy | FIRST50 attracts low-LTV customers | 60% lower LTV vs organic sign-ups |

### 7.3 Power BI Dashboard Use Cases

| Use Case ID | Description | Target User | Frequency |
|---|---|---|---|
| UC-01 | Monitor daily cancellation rate by city | Ops Manager | Daily |
| UC-02 | Track MoM revenue growth | Finance | Monthly |
| UC-03 | Identify high-ETA zones for driver repositioning | Driver Ops | Real-time |
| UC-04 | Segment customers by LTV for campaign targeting | Marketing | Weekly |
| UC-05 | Compare ride type performance | Product Manager | Monthly |
| UC-06 | Assess weather impact on operations | Ops Manager | As-needed |
| UC-07 | Evaluate promo code ROI | Marketing | Campaign |
| UC-08 | Driver performance scorecard | Driver Ops | Weekly |
| UC-09 | Churn risk detection | CRM | Monthly |
| UC-10 | Hourly demand forecasting | Dispatch | Daily |

---

## 8. Power BI Implementation Notes

### 8.1 DAX Measures (Key)

```dax
-- Total Revenue
Total Revenue = SUMX(ride_bookings, ride_bookings[fare_usd] + ride_bookings[tip_usd])

-- Cancellation Rate
Cancellation Rate % = 
  DIVIDE(
    COUNTROWS(FILTER(ride_bookings, ride_bookings[status] = "Cancelled")),
    COUNTROWS(ride_bookings)
  ) * 100

-- MoM Revenue Growth
MoM Growth % = 
  DIVIDE(
    [Total Revenue] - CALCULATE([Total Revenue], PREVIOUSMONTH('Date'[Date])),
    CALCULATE([Total Revenue], PREVIOUSMONTH('Date'[Date]))
  ) * 100

-- Customer LTV
Customer LTV = 
  SUMX(VALUES(ride_bookings[customer_id]), [Total Revenue])

-- Average ETA
Avg ETA Min = AVERAGE(ride_bookings[driver_eta_min])

-- Avg Rating (Completed only)
Avg Rating = 
  AVERAGEX(
    FILTER(ride_bookings, ride_bookings[status] = "Completed"),
    ride_bookings[driver_rating]
  )
```

### 8.2 Recommended Visuals

| Visual | Chart Type | Filters |
|---|---|---|
| KPI Cards (6) | Card | Date, City |
| Monthly Revenue | Line + Bar (combo) | Year |
| City Revenue | Horizontal Bar | Ride Type |
| Cancellation by ETA | Clustered Bar | City, Weather |
| Demand Heatmap | Matrix (heat) | Day, Hour |
| Customer Segments | Donut + Table | Segment |
| Weather Impact | Radar | City |

---

## 9. Success Criteria

| Criterion | Target | Measurement |
|---|---|---|
| Dashboard load time | < 3 seconds | Browser DevTools |
| Data freshness | Daily refresh | Pipeline monitoring |
| KPI accuracy | ±0.1% vs SQL ground truth | Automated data test |
| User adoption | 80% of stakeholders active users in 30 days | Access logs |
| Actionability | ≥3 operational changes made in Q1 post-launch | Stakeholder survey |

---

## 10. Appendix

### A. File Structure
```
ride-booking-analytics/
├── data/
│   ├── ride_bookings.csv        ← 72,000 records
│   ├── dashboard_data.json      ← Pre-computed analytics
│   └── summary_stats.json       ← Top-line stats
├── python/
│   ├── generate_data.py         ← Data generation (seed=42)
│   └── analyze.py               ← KPI computation engine
├── sql/
│   └── analytics_queries.sql    ← 14 queries + DAX equivalents
├── dashboard/
│   ├── index.html               ← Interactive dashboard
│   ├── style.css                ← Dark-mode premium theme
│   └── dashboard.js             ← Chart.js powered engine
├── docs/
│   ├── BRD.md                   ← This document
│   └── RECOMMENDATIONS.md       ← Actionable insights report
└── README.md                    ← Project overview
```

### B. Technology Stack
| Layer | Technology |
|---|---|
| Data Generation | Python 3.x (stdlib only) |
| Data Analysis | Python 3.x (stdlib only) |
| SQL Analytics | PostgreSQL / BigQuery compatible |
| BI Reporting | Power BI (DAX measures documented) |
| Web Dashboard | HTML5 / Vanilla JS / Chart.js 4.4 |
| Styling | Vanilla CSS (dark mode) |
