-- =============================================================================
-- RIDE BOOKING ANALYTICS — SQL QUERY LIBRARY
-- =============================================================================
-- Database: PostgreSQL / BigQuery / Snowflake compatible
-- Dataset : ride_bookings (72,000+ records)
-- Author  : Analytics Team  |  Version: 1.0  |  Updated: 2024-12-01
-- =============================================================================

-- 0. TABLE DEFINITION (DDL)
CREATE TABLE IF NOT EXISTS ride_bookings (
    booking_id          VARCHAR(12)    PRIMARY KEY,
    customer_id         VARCHAR(12)    NOT NULL,
    driver_id           VARCHAR(10)    NOT NULL,
    city                VARCHAR(50)    NOT NULL,
    pickup_zone         VARCHAR(50),
    ride_type           VARCHAR(20)    NOT NULL,
    status              VARCHAR(15)    NOT NULL,
    booked_at           TIMESTAMP      NOT NULL,
    year                INTEGER        NOT NULL,
    month               INTEGER        NOT NULL,
    day_of_week         VARCHAR(10),
    hour_of_day         INTEGER,
    distance_km         DECIMAL(6,2),
    trip_duration_min   INTEGER,
    driver_eta_min      INTEGER,
    fare_usd            DECIMAL(8,2),
    tip_usd             DECIMAL(6,2)   DEFAULT 0,
    surge_multiplier    DECIMAL(4,2)   DEFAULT 1.0,
    promo_code          VARCHAR(20),
    payment_method      VARCHAR(20),
    weather             VARCHAR(20),
    traffic_level       VARCHAR(15),
    customer_segment    VARCHAR(20),
    device_type         VARCHAR(10),
    driver_rating       DECIMAL(3,1),
    cancellation_reason VARCHAR(100)
);

-- 1. EXECUTIVE KPI SUMMARY
SELECT
    COUNT(*) AS total_bookings,
    COUNT(*) FILTER (WHERE status = 'Completed') AS completed_rides,
    COUNT(*) FILTER (WHERE status = 'Cancelled') AS cancelled_rides,
    ROUND(COUNT(*) FILTER (WHERE status='Cancelled')::DECIMAL / COUNT(*) * 100,2) AS cancellation_rate_pct,
    ROUND(SUM(fare_usd + tip_usd), 2) AS total_revenue_usd,
    ROUND(AVG(fare_usd) FILTER (WHERE status = 'Completed'), 2) AS avg_fare_usd,
    ROUND(AVG(driver_eta_min), 2) AS avg_eta_min,
    ROUND(AVG(driver_rating), 2) AS avg_driver_rating,
    COUNT(DISTINCT customer_id) AS unique_customers,
    COUNT(DISTINCT driver_id) AS active_drivers
FROM ride_bookings;

-- 2. MONTHLY REVENUE TREND (MoM Growth)
WITH monthly AS (
    SELECT
        year, month,
        TO_CHAR(DATE_TRUNC('month', booked_at), 'YYYY-MM') AS period,
        ROUND(SUM(fare_usd + tip_usd), 2) AS revenue,
        COUNT(*) AS total_rides
    FROM ride_bookings GROUP BY year, month, period
)
SELECT period, revenue, total_rides,
    ROUND((revenue - LAG(revenue) OVER (ORDER BY period))
        / NULLIF(LAG(revenue) OVER (ORDER BY period),0)*100,2) AS mom_growth_pct
FROM monthly ORDER BY period;

-- 3. CANCELLATION ROOT CAUSE
SELECT cancellation_reason, COUNT(*) AS cancellations,
    ROUND(COUNT(*)::DECIMAL / SUM(COUNT(*)) OVER () * 100,2) AS share_pct,
    ROUND(AVG(driver_eta_min),1) AS avg_eta_at_cancel
FROM ride_bookings WHERE status='Cancelled'
GROUP BY cancellation_reason ORDER BY cancellations DESC;

-- 4. ETA vs CANCELLATION RATE (Bucketed)
SELECT
    CASE WHEN driver_eta_min<=5 THEN '0-5 min'
         WHEN driver_eta_min<=10 THEN '6-10 min'
         WHEN driver_eta_min<=15 THEN '11-15 min'
         WHEN driver_eta_min<=20 THEN '16-20 min'
         ELSE '21+ min' END AS eta_bucket,
    COUNT(*) AS total_bookings,
    ROUND(COUNT(*) FILTER(WHERE status='Cancelled')::DECIMAL/COUNT(*)*100,2) AS cancellation_rate_pct,
    ROUND(AVG(driver_rating) FILTER(WHERE status='Completed'),2) AS avg_rating
FROM ride_bookings GROUP BY eta_bucket ORDER BY MIN(driver_eta_min);

-- 5. REVENUE BY CITY (Top 10)
SELECT city, COUNT(*) AS total_rides,
    ROUND(SUM(fare_usd+tip_usd),2) AS total_revenue_usd,
    ROUND(AVG(fare_usd) FILTER(WHERE status='Completed'),2) AS avg_fare_usd,
    ROUND(COUNT(*) FILTER(WHERE status='Cancelled')::DECIMAL/COUNT(*)*100,2) AS cancellation_rate_pct
FROM ride_bookings GROUP BY city ORDER BY total_revenue_usd DESC LIMIT 10;

-- 6. HOURLY DEMAND HEATMAP
SELECT day_of_week, hour_of_day, COUNT(*) AS total_rides,
    ROUND(AVG(surge_multiplier),3) AS avg_surge,
    ROUND(SUM(fare_usd+tip_usd),2) AS total_revenue_usd
FROM ride_bookings GROUP BY day_of_week, hour_of_day
ORDER BY hour_of_day;

-- 7. CUSTOMER SEGMENTATION AND LTV
WITH cs AS (
    SELECT customer_id, customer_segment,
        COUNT(*) AS total_bookings,
        ROUND(SUM(fare_usd+tip_usd),2) AS ltv
    FROM ride_bookings GROUP BY customer_id, customer_segment
)
SELECT customer_segment, COUNT(DISTINCT customer_id) AS customer_count,
    ROUND(AVG(total_bookings),1) AS avg_bookings,
    ROUND(AVG(ltv),2) AS avg_ltv_usd,
    ROUND(SUM(ltv),2) AS total_revenue_usd,
    ROUND(SUM(ltv)/SUM(SUM(ltv)) OVER()*100,2) AS revenue_share_pct
FROM cs GROUP BY customer_segment ORDER BY total_revenue_usd DESC;

-- 8. SURGE PRICING IMPACT
SELECT surge_multiplier, COUNT(*) AS total_bookings,
    ROUND(COUNT(*) FILTER(WHERE status='Cancelled')::DECIMAL/COUNT(*)*100,2) AS cancellation_rate_pct,
    ROUND(AVG(fare_usd) FILTER(WHERE status='Completed'),2) AS avg_fare_usd
FROM ride_bookings GROUP BY surge_multiplier ORDER BY surge_multiplier;

-- 9. RIDE TYPE PERFORMANCE
SELECT ride_type, COUNT(*) AS total_bookings,
    ROUND(AVG(fare_usd) FILTER(WHERE status='Completed'),2) AS avg_fare,
    ROUND(SUM(fare_usd+tip_usd),2) AS total_revenue_usd,
    ROUND(COUNT(*) FILTER(WHERE status='Cancelled')::DECIMAL/COUNT(*)*100,2) AS cancel_rate_pct,
    ROUND(AVG(driver_rating) FILTER(WHERE status='Completed'),2) AS avg_rating
FROM ride_bookings GROUP BY ride_type ORDER BY total_revenue_usd DESC;

-- 10. WEATHER AND TRAFFIC IMPACT
SELECT weather, traffic_level, COUNT(*) AS total_bookings,
    ROUND(AVG(driver_eta_min),1) AS avg_eta_min,
    ROUND(COUNT(*) FILTER(WHERE status='Cancelled')::DECIMAL/COUNT(*)*100,2) AS cancel_rate_pct
FROM ride_bookings GROUP BY weather, traffic_level ORDER BY avg_eta_min DESC;

-- 11. PROMO CODE EFFECTIVENESS
SELECT COALESCE(NULLIF(promo_code,''),'No Promo') AS promo_code,
    COUNT(*) AS total_uses,
    ROUND(AVG(fare_usd) FILTER(WHERE status='Completed'),2) AS avg_fare_usd,
    ROUND(SUM(fare_usd+tip_usd),2) AS total_revenue_usd,
    COUNT(DISTINCT customer_id) AS unique_customers
FROM ride_bookings GROUP BY promo_code ORDER BY total_uses DESC;

-- 12. DRIVER PERFORMANCE SCORECARD
SELECT driver_id, COUNT(*) AS total_assignments,
    ROUND(COUNT(*) FILTER(WHERE status='Completed')::DECIMAL/COUNT(*)*100,2) AS completion_rate_pct,
    ROUND(AVG(driver_rating) FILTER(WHERE status='Completed'),2) AS avg_rating,
    ROUND(SUM(fare_usd+tip_usd),2) AS total_earnings_usd,
    ROUND(AVG(driver_eta_min),1) AS avg_eta_min
FROM ride_bookings
GROUP BY driver_id HAVING COUNT(*)>=10
ORDER BY avg_rating DESC, total_earnings_usd DESC LIMIT 20;

-- 13. CHURN RISK DETECTION
WITH la AS (
    SELECT customer_id, customer_segment, MAX(booked_at) AS last_booking,
        COUNT(*) AS total_rides, ROUND(SUM(fare_usd+tip_usd),2) AS total_spent
    FROM ride_bookings WHERE status='Completed' GROUP BY customer_id, customer_segment
)
SELECT CASE WHEN '2024-12-31'::DATE - last_booking::DATE <= 30 THEN 'Active'
            WHEN '2024-12-31'::DATE - last_booking::DATE <= 90 THEN 'At-Risk'
            WHEN '2024-12-31'::DATE - last_booking::DATE <= 180 THEN 'Lapsed'
            ELSE 'Churned' END AS churn_segment,
    customer_segment, COUNT(*) AS customers,
    ROUND(AVG(total_rides),1) AS avg_rides,
    ROUND(AVG(total_spent),2) AS avg_spend
FROM la GROUP BY churn_segment, customer_segment ORDER BY avg_spend DESC;

-- 14. PAYMENT METHOD BREAKDOWN
SELECT payment_method, COUNT(*) AS total_transactions,
    ROUND(COUNT(*)::DECIMAL/SUM(COUNT(*)) OVER()*100,2) AS usage_share_pct,
    ROUND(SUM(fare_usd+tip_usd),2) AS total_revenue_usd,
    ROUND(AVG(tip_usd) FILTER(WHERE tip_usd>0),2) AS avg_tip_when_tipped
FROM ride_bookings GROUP BY payment_method ORDER BY total_revenue_usd DESC;

-- =============================================================================
-- DAX EQUIVALENTS FOR POWER BI
-- =============================================================================
-- Total Revenue = SUMX(ride_bookings, ride_bookings[fare_usd] + ride_bookings[tip_usd])
-- Cancellation Rate % = DIVIDE(COUNTROWS(FILTER(ride_bookings,[status]="Cancelled")),COUNTROWS(ride_bookings))*100
-- Avg ETA = AVERAGE(ride_bookings[driver_eta_min])
-- Avg Rating = AVERAGEX(FILTER(ride_bookings,[status]="Completed"),[driver_rating])
-- MoM Growth = DIVIDE([Revenue]-CALCULATE([Revenue],PREVIOUSMONTH('Date'[Date])),CALCULATE([Revenue],PREVIOUSMONTH('Date'[Date])))*100
-- Customer LTV = SUMX(VALUES([customer_id]),[Total Revenue])
