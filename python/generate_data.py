"""
Ride Booking Analytics - Data Generation Script
================================================
Generates 70,000+ synthetic ride booking records for analytics purposes.
Author: Analytics Team
Version: 1.0
"""

import csv
import os
import random
import json
from datetime import datetime, timedelta

# ─── Seed for reproducibility ──────────────────────────────────────────────
random.seed(42)

# ─── Configuration ──────────────────────────────────────────────────────────
TOTAL_RECORDS   = 72_000
BASE_DIR        = os.path.dirname(os.path.abspath(__file__))
DATA_DIR        = os.path.join(BASE_DIR, "..", "data")
OUTPUT_CSV      = os.path.join(DATA_DIR, "ride_bookings.csv")
OUTPUT_SUMMARY  = os.path.join(DATA_DIR, "summary_stats.json")

START_DATE = datetime(2023, 1, 1)
END_DATE   = datetime(2024, 12, 31)

# ─── Reference data ─────────────────────────────────────────────────────────
CITIES = [
    "New York", "Los Angeles", "Chicago", "Houston", "Phoenix",
    "Philadelphia", "San Antonio", "San Diego", "Dallas", "San Jose",
    "Austin", "Jacksonville", "Fort Worth", "Columbus", "Charlotte",
    "Indianapolis", "San Francisco", "Seattle", "Denver", "Nashville",
]

RIDE_TYPES       = ["Standard", "Premium", "SUV", "XL", "Electric", "Moto"]
PAYMENT_METHODS  = ["Credit Card", "Debit Card", "Wallet", "Cash", "Corporate"]
CANCELLATION_REASONS = [
    "Driver took too long", "Changed plans", "Found alternative transport",
    "Wrong pickup location", "Price too high", "App error", None
]
SURGE_MULTIPLIERS = [1.0, 1.0, 1.0, 1.2, 1.5, 2.0, 2.5]

RIDE_TYPE_BASE_FARE = {
    "Standard": 8,   "Premium": 18,  "SUV": 22,
    "Electric": 12,  "XL": 20,       "Moto": 5,
}
RIDE_TYPE_PER_KM = {
    "Standard": 1.2, "Premium": 2.5, "SUV": 2.8,
    "Electric": 1.5, "XL": 2.4,     "Moto": 0.8,
}

WEATHER_CONDITIONS = ["Clear", "Clear", "Clear", "Rain", "Rain", "Snow", "Fog", "Storm"]
TRAFFIC_LEVELS     = ["Low", "Medium", "Medium", "High", "Very High"]
PROMO_CODES        = [None, None, None, None, "SAVE10", "RIDE20", "FIRST50", "WEEKEND15"]

DEVICE_TYPES = ["iOS", "Android", "Web"]
CUSTOMER_SEGMENTS = ["Regular", "Regular", "Regular", "Premium", "Corporate", "New"]

PICKUP_ZONES = [
    "Downtown", "Airport", "Suburbs", "University District",
    "Business Park", "Shopping Mall", "Hospital", "Stadium",
    "Hotel District", "Residential"
]


def random_date(start: datetime, end: datetime) -> datetime:
    delta = end - start
    return start + timedelta(seconds=random.randint(0, int(delta.total_seconds())))


def compute_distance_km() -> float:
    # Bimodal: short trips (1–8 km) and longer trips (10–40 km)
    if random.random() < 0.65:
        return round(random.uniform(1.0, 8.0), 2)
    return round(random.uniform(8.0, 45.0), 2)


def compute_fare(ride_type: str, distance: float, surge: float, promo: str) -> float:
    base   = RIDE_TYPE_BASE_FARE[ride_type]
    per_km = RIDE_TYPE_PER_KM[ride_type]
    fare   = (base + per_km * distance) * surge
    if promo:
        discount_map = {"SAVE10": 0.10, "RIDE20": 0.20, "FIRST50": 0.50, "WEEKEND15": 0.15}
        fare *= 1 - discount_map.get(promo, 0)
    return round(max(fare, 3.0), 2)


def compute_driver_eta(traffic: str, weather: str) -> int:
    base_eta = random.randint(2, 10)
    traffic_add = {"Low": 0, "Medium": 2, "High": 5, "Very High": 10}
    weather_add = {"Clear": 0, "Rain": 3, "Snow": 7, "Fog": 4, "Storm": 12}
    return base_eta + traffic_add[traffic] + weather_add[weather]


def compute_trip_duration(distance: float, traffic: str) -> int:
    speed_kmh = {"Low": 40, "Medium": 28, "High": 18, "Very High": 10}[traffic]
    return max(3, int((distance / speed_kmh) * 60 + random.randint(-2, 4)))


def main():
    rows = []
    customer_pool = list(range(1, 18000))

    print(f"[INFO] Generating {TOTAL_RECORDS:,} ride records...")

    for i in range(1, TOTAL_RECORDS + 1):
        booked_at    = random_date(START_DATE, END_DATE)
        city         = random.choice(CITIES)
        ride_type    = random.choice(RIDE_TYPES)
        payment      = random.choice(PAYMENT_METHODS)
        surge        = random.choice(SURGE_MULTIPLIERS)
        promo        = random.choice(PROMO_CODES)
        weather      = random.choice(WEATHER_CONDITIONS)
        traffic      = random.choice(TRAFFIC_LEVELS)
        device       = random.choice(DEVICE_TYPES)
        segment      = random.choice(CUSTOMER_SEGMENTS)
        pickup_zone  = random.choice(PICKUP_ZONES)
        customer_id  = f"CUST-{random.choice(customer_pool):05d}"
        driver_id    = f"DRV-{random.randint(1, 5000):04d}"

        distance     = compute_distance_km()
        eta          = compute_driver_eta(traffic, weather)
        duration     = compute_trip_duration(distance, traffic)
        fare         = compute_fare(ride_type, distance, surge, promo)

        # Cancellation logic: higher ETA → higher cancel probability
        cancel_prob  = 0.08 + (eta / 100) + (0.05 if weather in ["Storm", "Snow"] else 0)
        cancelled    = random.random() < cancel_prob
        status       = "Cancelled" if cancelled else random.choices(
            ["Completed", "Completed", "Completed", "No-show"], weights=[90, 90, 90, 5]
        )[0]

        cancel_reason = random.choice(CANCELLATION_REASONS) if cancelled else None
        rating        = round(random.uniform(3.0, 5.0), 1) if status == "Completed" else None
        tip           = round(fare * random.uniform(0.05, 0.25), 2) if (
            status == "Completed" and random.random() < 0.45
        ) else 0.0

        rows.append({
            "booking_id"       : f"BK-{i:07d}",
            "customer_id"      : customer_id,
            "driver_id"        : driver_id,
            "city"             : city,
            "pickup_zone"      : pickup_zone,
            "ride_type"        : ride_type,
            "status"           : status,
            "booked_at"        : booked_at.strftime("%Y-%m-%d %H:%M:%S"),
            "year"             : booked_at.year,
            "month"            : booked_at.month,
            "day_of_week"      : booked_at.strftime("%A"),
            "hour_of_day"      : booked_at.hour,
            "distance_km"      : distance,
            "trip_duration_min": duration,
            "driver_eta_min"   : eta,
            "fare_usd"         : fare if not cancelled else 0.0,
            "tip_usd"          : tip,
            "surge_multiplier" : surge,
            "promo_code"       : promo or "",
            "payment_method"   : payment,
            "weather"          : weather,
            "traffic_level"    : traffic,
            "customer_segment" : segment,
            "device_type"      : device,
            "driver_rating"    : rating or "",
            "cancellation_reason": cancel_reason or "",
        })

        if i % 10000 == 0:
            print(f"  -> {i:,} records generated...")

    # Write CSV
    fieldnames = list(rows[0].keys())
    with open(OUTPUT_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)
    print(f"\n[OK] CSV saved -> {OUTPUT_CSV}")

    # Summary stats
    completed = [r for r in rows if r["status"] == "Completed"]
    cancelled = [r for r in rows if r["status"] == "Cancelled"]

    summary = {
        "total_records"       : len(rows),
        "total_completed"     : len(completed),
        "total_cancelled"     : len(cancelled),
        "cancellation_rate_pct": round(len(cancelled) / len(rows) * 100, 2),
        "total_revenue_usd"   : round(sum(r["fare_usd"] for r in completed), 2),
        "avg_fare_usd"        : round(sum(r["fare_usd"] for r in completed) / max(len(completed), 1), 2),
        "avg_distance_km"     : round(sum(r["distance_km"] for r in rows) / len(rows), 2),
        "avg_driver_eta_min"  : round(sum(r["driver_eta_min"] for r in rows) / len(rows), 2),
        "avg_driver_rating"   : round(
            sum(float(r["driver_rating"]) for r in completed if r["driver_rating"]) /
            max(len([r for r in completed if r["driver_rating"]]), 1), 2
        ),
        "unique_customers"    : len(set(r["customer_id"] for r in rows)),
        "unique_drivers"      : len(set(r["driver_id"] for r in rows)),
        "cities_covered"      : len(set(r["city"] for r in rows)),
        "generated_at"        : datetime.now().isoformat(),
    }

    with open(OUTPUT_SUMMARY, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    print("[OK] Summary stats saved ->", OUTPUT_SUMMARY)
    print("\nSummary")
    for k, v in summary.items():
        print(f"  {k:<28} {v}")


if __name__ == "__main__":
    main()
