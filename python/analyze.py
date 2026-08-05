"""
Ride Booking Analytics — Python Analysis & KPI Engine
======================================================
Computes all dashboard KPIs, segmentations, and exports JSON
for the interactive HTML dashboard to consume at runtime.

Run: python3 python/analyze.py
Output: data/dashboard_data.json
"""

import csv
import json
import os
from collections import defaultdict
from datetime import datetime

BASE_DIR    = os.path.dirname(os.path.abspath(__file__))
DATA_DIR    = os.path.join(BASE_DIR, "..", "data")
INPUT_CSV   = os.path.join(DATA_DIR, "ride_bookings.csv")
OUTPUT_JSON = os.path.join(DATA_DIR, "dashboard_data.json")


# ── Helpers ────────────────────────────────────────────────────────────────────

def safe_float(v, default=0.0):
    try:
        return float(v)
    except (ValueError, TypeError):
        return default


def rounded(v, d=2):
    return round(v, d)


# ── Load data ──────────────────────────────────────────────────────────────────

def load_data():
    rows = []
    with open(INPUT_CSV, encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            row["fare_usd"]         = safe_float(row["fare_usd"])
            row["tip_usd"]          = safe_float(row["tip_usd"])
            row["distance_km"]      = safe_float(row["distance_km"])
            row["driver_eta_min"]   = safe_float(row["driver_eta_min"])
            row["trip_duration_min"]= safe_float(row["trip_duration_min"])
            row["surge_multiplier"] = safe_float(row["surge_multiplier"])
            row["driver_rating"]    = safe_float(row["driver_rating"]) if row["driver_rating"] else None
            row["hour_of_day"]      = int(safe_float(row["hour_of_day"]))
            row["month"]            = int(safe_float(row["month"]))
            row["year"]             = int(safe_float(row["year"]))
            rows.append(row)
    print(f"[OK] Loaded {len(rows):,} records")
    return rows


# ── KPI Computations ───────────────────────────────────────────────────────────

def compute_kpis(rows):
    completed = [r for r in rows if r["status"] == "Completed"]
    cancelled = [r for r in rows if r["status"] == "Cancelled"]
    total_rev = sum(r["fare_usd"] + r["tip_usd"] for r in completed)
    ratings   = [r["driver_rating"] for r in completed if r["driver_rating"]]

    return {
        "total_bookings"        : len(rows),
        "completed_rides"       : len(completed),
        "cancelled_rides"       : len(cancelled),
        "cancellation_rate_pct" : rounded(len(cancelled) / len(rows) * 100),
        "total_revenue_usd"     : rounded(total_rev),
        "avg_fare_usd"          : rounded(sum(r["fare_usd"] for r in completed) / max(len(completed), 1)),
        "avg_eta_min"           : rounded(sum(r["driver_eta_min"] for r in rows) / len(rows)),
        "avg_driver_rating"     : rounded(sum(ratings) / max(len(ratings), 1)),
        "unique_customers"      : len(set(r["customer_id"] for r in rows)),
        "active_drivers"        : len(set(r["driver_id"] for r in rows)),
        "avg_distance_km"       : rounded(sum(r["distance_km"] for r in rows) / len(rows)),
        "total_tips_usd"        : rounded(sum(r["tip_usd"] for r in completed)),
    }


def compute_monthly_revenue(rows):
    monthly = defaultdict(lambda: {"revenue": 0.0, "rides": 0, "cancelled": 0})
    for r in rows:
        key = f"{r['year']}-{r['month']:02d}"
        if r["status"] == "Completed":
            monthly[key]["revenue"] += r["fare_usd"] + r["tip_usd"]
            monthly[key]["rides"]   += 1
        elif r["status"] == "Cancelled":
            monthly[key]["cancelled"] += 1

    result = []
    for period in sorted(monthly):
        d = monthly[period]
        result.append({
            "period"   : period,
            "revenue"  : rounded(d["revenue"]),
            "rides"    : d["rides"],
            "cancelled": d["cancelled"],
        })

    # MoM growth
    for i in range(1, len(result)):
        prev = result[i - 1]["revenue"]
        curr = result[i]["revenue"]
        result[i]["mom_growth_pct"] = rounded((curr - prev) / max(prev, 1) * 100)
    if result:
        result[0]["mom_growth_pct"] = 0.0

    return result


def compute_city_revenue(rows):
    city_data = defaultdict(lambda: {"revenue": 0.0, "rides": 0, "cancelled": 0, "ratings": []})
    for r in rows:
        c = r["city"]
        if r["status"] == "Completed":
            city_data[c]["revenue"] += r["fare_usd"] + r["tip_usd"]
            city_data[c]["rides"]   += 1
            if r["driver_rating"]:
                city_data[c]["ratings"].append(r["driver_rating"])
        elif r["status"] == "Cancelled":
            city_data[c]["cancelled"] += 1

    result = []
    for city, d in city_data.items():
        total = d["rides"] + d["cancelled"]
        result.append({
            "city"              : city,
            "total_revenue_usd" : rounded(d["revenue"]),
            "completed_rides"   : d["rides"],
            "cancelled_rides"   : d["cancelled"],
            "cancellation_rate" : rounded(d["cancelled"] / max(total, 1) * 100),
            "avg_rating"        : rounded(sum(d["ratings"]) / max(len(d["ratings"]), 1)),
        })

    return sorted(result, key=lambda x: -x["total_revenue_usd"])[:10]


def compute_ride_type_breakdown(rows):
    rd = defaultdict(lambda: {"revenue": 0.0, "rides": 0, "cancelled": 0, "ratings": [], "fares": []})
    for r in rows:
        t = r["ride_type"]
        if r["status"] == "Completed":
            rd[t]["revenue"] += r["fare_usd"] + r["tip_usd"]
            rd[t]["rides"]   += 1
            rd[t]["fares"].append(r["fare_usd"])
            if r["driver_rating"]:
                rd[t]["ratings"].append(r["driver_rating"])
        elif r["status"] == "Cancelled":
            rd[t]["cancelled"] += 1

    total_rev = sum(d["revenue"] for d in rd.values())
    result = []
    for t, d in rd.items():
        total = d["rides"] + d["cancelled"]
        result.append({
            "ride_type"         : t,
            "total_revenue_usd" : rounded(d["revenue"]),
            "completed_rides"   : d["rides"],
            "cancellation_rate" : rounded(d["cancelled"] / max(total, 1) * 100),
            "avg_fare_usd"      : rounded(sum(d["fares"]) / max(len(d["fares"]), 1)),
            "avg_rating"        : rounded(sum(d["ratings"]) / max(len(d["ratings"]), 1)),
            "revenue_share_pct" : rounded(d["revenue"] / max(total_rev, 1) * 100),
        })
    return sorted(result, key=lambda x: -x["total_revenue_usd"])


def compute_eta_buckets(rows):
    buckets = {
        "0-5 min"  : {"range": (0, 5),   "rides": 0, "cancelled": 0, "ratings": []},
        "6-10 min" : {"range": (6, 10),  "rides": 0, "cancelled": 0, "ratings": []},
        "11-15 min": {"range": (11, 15), "rides": 0, "cancelled": 0, "ratings": []},
        "16-20 min": {"range": (16, 20), "rides": 0, "cancelled": 0, "ratings": []},
        "21+ min"  : {"range": (21, 99), "rides": 0, "cancelled": 0, "ratings": []},
    }

    def bucket_for(eta):
        for name, d in buckets.items():
            lo, hi = d["range"]
            if lo <= eta <= hi:
                return name
        return "21+ min"

    for r in rows:
        bkt = bucket_for(int(r["driver_eta_min"]))
        if r["status"] == "Completed":
            buckets[bkt]["rides"] += 1
            if r["driver_rating"]:
                buckets[bkt]["ratings"].append(r["driver_rating"])
        elif r["status"] == "Cancelled":
            buckets[bkt]["cancelled"] += 1

    result = []
    for name, d in buckets.items():
        total = d["rides"] + d["cancelled"]
        result.append({
            "eta_bucket"        : name,
            "total_bookings"    : total,
            "cancellation_rate" : rounded(d["cancelled"] / max(total, 1) * 100),
            "avg_rating"        : rounded(sum(d["ratings"]) / max(len(d["ratings"]), 1)),
        })
    return result


def compute_customer_segments(rows):
    seg = defaultdict(lambda: {"revenue": 0.0, "rides": 0, "customers": set(), "cancelled": 0})
    for r in rows:
        s = r["customer_segment"]
        seg[s]["customers"].add(r["customer_id"])
        if r["status"] == "Completed":
            seg[s]["revenue"] += r["fare_usd"] + r["tip_usd"]
            seg[s]["rides"]   += 1
        elif r["status"] == "Cancelled":
            seg[s]["cancelled"] += 1

    total_rev = sum(d["revenue"] for d in seg.values())
    result = []
    for s, d in seg.items():
        cust_count = len(d["customers"])
        result.append({
            "segment"           : s,
            "customer_count"    : cust_count,
            "total_revenue_usd" : rounded(d["revenue"]),
            "avg_ltv_usd"       : rounded(d["revenue"] / max(cust_count, 1)),
            "avg_bookings"      : rounded((d["rides"] + d["cancelled"]) / max(cust_count, 1)),
            "revenue_share_pct" : rounded(d["revenue"] / max(total_rev, 1) * 100),
        })
    return sorted(result, key=lambda x: -x["total_revenue_usd"])


def compute_hourly_heatmap(rows):
    heatmap = defaultdict(lambda: defaultdict(lambda: {"rides": 0, "revenue": 0.0}))
    days_order = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"]
    for r in rows:
        if r["status"] == "Completed":
            heatmap[r["day_of_week"]][r["hour_of_day"]]["rides"]   += 1
            heatmap[r["day_of_week"]][r["hour_of_day"]]["revenue"] += r["fare_usd"] + r["tip_usd"]

    result = []
    for day in days_order:
        for hour in range(24):
            d = heatmap[day][hour]
            result.append({
                "day"    : day,
                "hour"   : hour,
                "rides"  : d["rides"],
                "revenue": rounded(d["revenue"]),
            })
    return result


def compute_weather_impact(rows):
    wd = defaultdict(lambda: {"rides": 0, "cancelled": 0, "eta_sum": 0.0, "surge_sum": 0.0})
    for r in rows:
        w = r["weather"]
        wd[w]["eta_sum"]   += r["driver_eta_min"]
        wd[w]["surge_sum"] += r["surge_multiplier"]
        if r["status"] == "Completed":
            wd[w]["rides"]    += 1
        elif r["status"] == "Cancelled":
            wd[w]["cancelled"] += 1

    result = []
    for weather, d in wd.items():
        total = d["rides"] + d["cancelled"]
        result.append({
            "weather"           : weather,
            "total_bookings"    : total,
            "cancellation_rate" : rounded(d["cancelled"] / max(total, 1) * 100),
            "avg_eta_min"       : rounded(d["eta_sum"] / max(total, 1)),
            "avg_surge"         : rounded(d["surge_sum"] / max(total, 1)),
        })
    return sorted(result, key=lambda x: -x["cancellation_rate"])


def compute_cancellation_reasons(rows):
    cancelled = [r for r in rows if r["status"] == "Cancelled"]
    reason_data = defaultdict(lambda: {"count": 0, "eta_sum": 0.0})
    for r in cancelled:
        reason = r["cancellation_reason"] or "Unspecified"
        reason_data[reason]["count"]   += 1
        reason_data[reason]["eta_sum"] += r["driver_eta_min"]

    total = len(cancelled)
    result = []
    for reason, d in reason_data.items():
        result.append({
            "reason"     : reason,
            "count"      : d["count"],
            "share_pct"  : rounded(d["count"] / max(total, 1) * 100),
            "avg_eta_min": rounded(d["eta_sum"] / max(d["count"], 1)),
        })
    return sorted(result, key=lambda x: -x["count"])


def compute_payment_methods(rows):
    pm = defaultdict(lambda: {"revenue": 0.0, "rides": 0, "tips": []})
    for r in rows:
        if r["status"] == "Completed":
            p = r["payment_method"]
            pm[p]["revenue"] += r["fare_usd"] + r["tip_usd"]
            pm[p]["rides"]   += 1
            if r["tip_usd"] > 0:
                pm[p]["tips"].append(r["tip_usd"])

    total_rides = sum(d["rides"] for d in pm.values())
    result = []
    for p, d in pm.items():
        result.append({
            "payment_method"    : p,
            "total_revenue_usd" : rounded(d["revenue"]),
            "rides"             : d["rides"],
            "usage_share_pct"   : rounded(d["rides"] / max(total_rides, 1) * 100),
            "avg_tip_when_tipped": rounded(sum(d["tips"]) / max(len(d["tips"]), 1)),
        })
    return sorted(result, key=lambda x: -x["total_revenue_usd"])


# ── Main ────────────────────────────────────────────────────────────────────────

def main():
    print("[INFO] Starting analytics computation...")
    rows = load_data()

    payload = {
        "generated_at"       : datetime.now().isoformat(),
        "kpis"               : compute_kpis(rows),
        "monthly_revenue"    : compute_monthly_revenue(rows),
        "city_revenue"       : compute_city_revenue(rows),
        "ride_type_breakdown": compute_ride_type_breakdown(rows),
        "eta_buckets"        : compute_eta_buckets(rows),
        "customer_segments"  : compute_customer_segments(rows),
        "hourly_heatmap"     : compute_hourly_heatmap(rows),
        "weather_impact"     : compute_weather_impact(rows),
        "cancellation_reasons": compute_cancellation_reasons(rows),
        "payment_methods"    : compute_payment_methods(rows),
    }

    with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)

    print(f"[OK] Dashboard data exported -> {OUTPUT_JSON}")
    print(f"     KPIs   : {len(payload['kpis'])} metrics")
    print(f"     Monthly: {len(payload['monthly_revenue'])} periods")
    print(f"     Cities : {len(payload['city_revenue'])} entries")


if __name__ == "__main__":
    main()
