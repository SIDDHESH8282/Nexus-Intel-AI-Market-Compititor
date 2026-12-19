import os
import joblib
import pandas as pd
import numpy as np
import duckdb
from db_setup import DB_PATH

MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "price_drop_model.pkl")

_model_artifact = None

def get_model():
    """Lazy loader for cached LightGBM model artifact."""
    global _model_artifact
    if _model_artifact is None:
        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError(f"Model file not found at {MODEL_PATH}. Run train_model.py first.")
        _model_artifact = joblib.load(MODEL_PATH)
    return _model_artifact

def get_marketing_positioning_action(prob: float, brand: str, discount_pct: float) -> str:
    """Generates intelligent executive marketing positioning recommendations."""
    if prob >= 0.75:
        return f"🚨 High Drop Imminent: Counter with {brand} trade-in promo & bundle discounts"
    elif prob >= 0.55:
        return f"⚠️ Moderate Risk: Prepare ad-spend escalation & price-match contingency"
    elif prob >= 0.35:
        return f"📊 Stable Market: Maintain margin & emphasize camera/battery USP"
    else:
        return f"🛡️ High Pricing Power: Hold MSRP pricing; highlight premium tier benefits"

def predict_competitor_price_drops(df: pd.DataFrame = None) -> list:
    """
    Accepts dataframe of products or queries DuckDB directly,
    running LightGBM inference and calculating forecast metrics.
    """
    artifact = get_model()
    model = artifact["model"]
    
    if df is None:
        conn = duckdb.connect(DB_PATH)
        df = conn.execute("""
            SELECT id, product_name, brand, current_price, original_price,
                   discount_pct, rating, review_count, sentiment_score,
                   days_on_market, scraped_at
            FROM competitor_intelligence
        """).df()
        conn.close()

    if df.empty:
        return []

    # Map column names if needed
    X = pd.DataFrame()
    X["price"] = df["current_price"]
    X["discount_pct"] = df["discount_pct"].fillna(0.0)
    X["rating"] = df["rating"].fillna(4.0)
    X["review_count"] = df["review_count"].fillna(500)
    X["sentiment_score"] = df["sentiment_score"].fillna(0.80)
    X["days_on_market"] = df["days_on_market"].fillna(90)
    X["brand"] = df["brand"].astype("category")

    preds = model.predict(X)
    preds = np.clip(preds, 0.01, 0.99)

    forecast_results = []
    for idx, row in df.iterrows():
        prob = float(preds[idx])
        curr_price = float(row["current_price"])
        
        # Calculate projected drop magnitude
        if prob >= 0.70:
            risk_tier = "High"
            est_drop_pct = round(prob * 18.0, 1) # up to ~18% drop
        elif prob >= 0.45:
            risk_tier = "Moderate"
            est_drop_pct = round(prob * 12.0, 1)
        else:
            risk_tier = "Stable"
            est_drop_pct = round(prob * 5.0, 1)
            
        est_drop_usd = round(curr_price * (est_drop_pct / 100.0), 2)
        projected_future_price = round(curr_price - est_drop_usd, 2)
        action = get_marketing_positioning_action(prob, row["brand"], float(row["discount_pct"]))

        forecast_results.append({
            "id": str(row["id"]),
            "product_name": str(row["product_name"]),
            "brand": str(row["brand"]),
            "current_price": curr_price,
            "original_price": float(row.get("original_price", curr_price)),
            "discount_pct": float(row["discount_pct"]),
            "rating": float(row["rating"]),
            "review_count": int(row["review_count"]),
            "sentiment_score": float(row["sentiment_score"]),
            "days_on_market": int(row["days_on_market"]),
            "drop_probability": round(prob, 4),
            "drop_probability_pct": round(prob * 100.0, 1),
            "risk_tier": risk_tier,
            "est_drop_pct": est_drop_pct,
            "est_drop_usd": est_drop_usd,
            "projected_future_price": projected_future_price,
            "marketing_action": action,
            "scraped_at": str(row.get("scraped_at", ""))
        })

    # Sort by highest price drop probability first
    forecast_results.sort(key=lambda x: x["drop_probability"], reverse=True)
    return forecast_results

if __name__ == "__main__":
    results = predict_competitor_price_drops()
    print(f"\n--- Inference Test: {len(results)} Predictions Generated ---")
    for r in results[:5]:
        print(f"[{r['risk_tier']:<8}] {r['brand']:<8} | {r['product_name'][:35]:<35} | Prob: {r['drop_probability_pct']:>5.1f}% | Est Drop: -${r['est_drop_usd']} -> ${r['projected_future_price']}")
