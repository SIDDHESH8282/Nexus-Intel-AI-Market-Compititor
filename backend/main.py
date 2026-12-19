import asyncio
from typing import Optional
from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import duckdb

from db_setup import DB_PATH, init_db
from scraper import run_pipeline
from inference import predict_competitor_price_drops

app = FastAPI(
    title="Competitor Marketing Intelligence API",
    description="Multimodal BI Backend for Competitor Smartphone Price Drops & Market Positioning",
    version="1.0.0"
)

# Enable CORS for React Vite Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ScrapeRequest(BaseModel):
    target_url: Optional[str] = None

@app.on_event("startup")
async def startup_event():
    init_db()

@app.get("/api/health")
def health_check():
    """Health status and DuckDB connection check."""
    try:
        conn = duckdb.connect(DB_PATH)
        live_count = conn.execute("SELECT COUNT(*) FROM competitor_intelligence").fetchone()[0]
        hist_count = conn.execute("SELECT COUNT(*) FROM historical_price_tracker").fetchone()[0]
        conn.close()
        return {
            "status": "healthy",
            "database": "connected",
            "live_records": live_count,
            "historical_records": hist_count
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}

@app.get("/api/market-overview")
def get_market_overview():
    """
    Returns aggregated KPIs, brand-level benchmarks, and sentiment analytics.
    """
    try:
        conn = duckdb.connect(DB_PATH)
        
        # Overall Summary KPIs
        summary_row = conn.execute("""
            SELECT 
                COUNT(*) as total_devices,
                COUNT(DISTINCT brand) as total_brands,
                AVG(current_price) as avg_price,
                MIN(current_price) as min_price,
                MAX(current_price) as max_price,
                AVG(rating) as avg_rating,
                SUM(review_count) as total_reviews,
                AVG(sentiment_score) as avg_sentiment,
                AVG(discount_pct) as avg_discount
            FROM competitor_intelligence
        """).fetchone()
        
        # Brand aggregates
        brand_df = conn.execute("""
            SELECT 
                brand,
                COUNT(*) as device_count,
                ROUND(AVG(current_price), 2) as avg_price,
                ROUND(MIN(current_price), 2) as min_price,
                ROUND(MAX(current_price), 2) as max_price,
                ROUND(AVG(rating), 2) as avg_rating,
                SUM(review_count) as total_reviews,
                ROUND(AVG(sentiment_score) * 100, 1) as avg_sentiment_pct,
                ROUND(AVG(discount_pct), 1) as avg_discount_pct
            FROM competitor_intelligence
            GROUP BY brand
            ORDER BY avg_price DESC
        """).df()
        
        # Price Tier Segmentation
        tier_df = conn.execute("""
            SELECT 
                CASE 
                    WHEN current_price >= 1000 THEN 'Premium Flagship ($1000+)'
                    WHEN current_price >= 600 THEN 'Upper Midrange ($600-$999)'
                    ELSE 'Budget & Entry (<$600)'
                END as price_tier,
                COUNT(*) as count,
                ROUND(AVG(current_price), 2) as tier_avg_price
            FROM competitor_intelligence
            GROUP BY price_tier
            ORDER BY tier_avg_price DESC
        """).df()

        conn.close()

        return {
            "summary": {
                "total_devices": summary_row[0] or 0,
                "total_brands": summary_row[1] or 0,
                "avg_price": round(summary_row[2] or 0.0, 2),
                "min_price": round(summary_row[3] or 0.0, 2),
                "max_price": round(summary_row[4] or 0.0, 2),
                "avg_rating": round(summary_row[5] or 0.0, 2),
                "total_reviews": int(summary_row[6] or 0),
                "avg_sentiment_pct": round((summary_row[7] or 0.0) * 100.0, 1),
                "avg_discount_pct": round(summary_row[8] or 0.0, 1)
            },
            "brand_overview": brand_df.to_dict(orient="records"),
            "price_tiers": tier_df.to_dict(orient="records")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Market overview failed: {str(e)}")

@app.get("/api/forecast")
def get_forecast():
    """
    Returns ML predictions for competitor price drops and marketing actions.
    """
    try:
        predictions = predict_competitor_price_drops()
        
        # Calculate risk summary
        high_risk_count = sum(1 for p in predictions if p["risk_tier"] == "High")
        mod_risk_count = sum(1 for p in predictions if p["risk_tier"] == "Moderate")
        stable_count = sum(1 for p in predictions if p["risk_tier"] == "Stable")
        
        avg_drop_prob = (
            round(sum(p["drop_probability_pct"] for p in predictions) / len(predictions), 1)
            if predictions else 0.0
        )
        total_projected_market_discount = round(sum(p["est_drop_usd"] for p in predictions), 2)

        return {
            "forecast_summary": {
                "total_analyzed": len(predictions),
                "high_risk_count": high_risk_count,
                "mod_risk_count": mod_risk_count,
                "stable_count": stable_count,
                "avg_drop_probability_pct": avg_drop_prob,
                "total_projected_market_discount_usd": total_projected_market_discount
            },
            "predictions": predictions
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Forecasting engine error: {str(e)}")

@app.get("/api/price-history")
def get_price_history():
    """
    Returns monthly time-series pricing trajectories across brands from historical tracker.
    """
    try:
        conn = duckdb.connect(DB_PATH)
        
        history_df = conn.execute("""
            SELECT 
                strftime(record_date, '%Y-%m') as month_year,
                brand,
                ROUND(AVG(price), 2) as avg_price,
                ROUND(AVG(target_price_drop_probability) * 100, 1) as avg_drop_risk
            FROM historical_price_tracker
            GROUP BY month_year, brand
            ORDER BY month_year ASC, brand ASC
        """).df()
        
        conn.close()

        # Pivot for easy charting in Recharts
        pivot_records = []
        for month, group in history_df.groupby("month_year"):
            entry = {"month": month}
            for _, row in group.iterrows():
                entry[row["brand"]] = row["avg_price"]
            pivot_records.append(entry)

        return {
            "monthly_trends": pivot_records,
            "raw_history": history_df.to_dict(orient="records")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"History query error: {str(e)}")

async def background_scrape_task(target_url: Optional[str]):
    """Background task handler for crawler."""
    try:
        await run_pipeline(target_url)
        print(f"[API] Background scrape completed for target: {target_url or 'mock_store'}")
    except Exception as e:
        print(f"[API Error] Background scraper failed: {e}")

@app.post("/api/trigger-scrape")
async def trigger_scrape(background_tasks: BackgroundTasks, req: Optional[ScrapeRequest] = None):
    """
    Triggers the Playwright scraper asynchronously in the background.
    """
    target_url = req.target_url if req else None
    background_tasks.add_task(background_scrape_task, target_url)
    return {
        "status": "triggered",
        "message": "Playwright competitor crawler launched in background.",
        "target_url": target_url or "Default Sandbox Store"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
