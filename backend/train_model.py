import os
import random
import datetime
import numpy as np
import pandas as pd
import duckdb
import joblib
import lightgbm as lgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
from db_setup import DB_PATH, init_db

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
MODEL_PATH = os.path.join(MODEL_DIR, "price_drop_model.pkl")

BRANDS = ["Apple", "Samsung", "Google", "OnePlus", "Xiaomi"]

def generate_synthetic_market_history(n_samples: int = 3000, seed: int = 42) -> pd.DataFrame:
    """
    Generates 12 months of synthetic competitor pricing, sentiment, and promotional dynamics.
    """
    np.random.seed(seed)
    random.seed(seed)
    
    records = []
    base_date = datetime.date.today() - datetime.timedelta(days=365)
    
    device_templates = [
        {"brand": "Apple", "base_price": 1199, "name_suffix": "Pro Max Flagship", "deprec_rate": 0.0003},
        {"brand": "Apple", "base_price": 899, "name_suffix": "Standard Flagship", "deprec_rate": 0.0004},
        {"brand": "Samsung", "base_price": 1299, "name_suffix": "Ultra AI Flagship", "deprec_rate": 0.0009},
        {"brand": "Samsung", "base_price": 799, "name_suffix": "Plus Series", "deprec_rate": 0.0011},
        {"brand": "Google", "base_price": 999, "name_suffix": "Pro Series", "deprec_rate": 0.0008},
        {"brand": "Google", "base_price": 499, "name_suffix": "A-Series Midrange", "deprec_rate": 0.0007},
        {"brand": "OnePlus", "base_price": 799, "name_suffix": "Performance Flagship", "deprec_rate": 0.0012},
        {"brand": "OnePlus", "base_price": 499, "name_suffix": "R-Series Speed", "deprec_rate": 0.0010},
        {"brand": "Xiaomi", "base_price": 1199, "name_suffix": "Leica Camera Master", "deprec_rate": 0.0013},
        {"brand": "Xiaomi", "base_price": 349, "name_suffix": "Note Series Pro", "deprec_rate": 0.0014},
    ]

    for i in range(n_samples):
        tmpl = random.choice(device_templates)
        days_on_market = random.randint(10, 480)
        day_offset = random.randint(0, 365)
        rec_date = base_date + datetime.timedelta(days=day_offset)
        
        # Natural price decay over time
        brand_deprec = tmpl["deprec_rate"]
        deprec_factor = max(0.65, 1.0 - (brand_deprec * days_on_market) + np.random.normal(0, 0.03))
        current_price = round(tmpl["base_price"] * deprec_factor, 2)
        original_price = tmpl["base_price"]
        discount_pct = max(0.0, round(((original_price - current_price) / original_price) * 100.0, 1))
        
        # Rating & reviews
        rating = round(np.clip(np.random.normal(4.4, 0.3), 3.0, 5.0), 1)
        review_count = int(np.clip(days_on_market * np.random.uniform(5, 35), 50, 25000))
        
        # Sentiment score (0.50 to 0.98)
        base_sentiment = 0.85 if tmpl["brand"] in ["Apple", "Google"] else 0.82
        sentiment_score = round(np.clip(base_sentiment + (rating - 4.4) * 0.15 + np.random.normal(0, 0.05), 0.45, 0.99), 2)
        
        # Ground truth target: probability of a price drop within the next 30 days
        # Driven by: market age (>200 days), high original price, sentiment drops, brand strategy
        age_factor = min(1.0, days_on_market / 365.0) * 0.45
        sentiment_pressure = max(0.0, (0.85 - sentiment_score) * 0.70)
        brand_weight = 0.18 if tmpl["brand"] in ["Xiaomi", "OnePlus", "Samsung"] else 0.06
        current_discount_saturation = (1.0 - (discount_pct / 50.0)) * 0.15 # if already heavily discounted, less chance of further steep drops
        
        raw_prob = age_factor + sentiment_pressure + brand_weight + current_discount_saturation + np.random.normal(0, 0.04)
        target_price_drop_prob = float(np.clip(raw_prob, 0.02, 0.98))
        
        records.append({
            "id": f"hist_{i:05d}",
            "record_date": rec_date,
            "product_name": f"{tmpl['brand']} {tmpl['name_suffix']}",
            "brand": tmpl["brand"],
            "price": current_price,
            "original_price": original_price,
            "discount_pct": discount_pct,
            "rating": rating,
            "review_count": review_count,
            "sentiment_score": sentiment_score,
            "days_on_market": days_on_market,
            "target_price_drop_probability": round(target_price_drop_prob, 4)
        })
        
    return pd.DataFrame(records)

def store_historical_data(df: pd.DataFrame, db_path: str = DB_PATH):
    """Loads historical generated market records into DuckDB."""
    init_db(db_path)
    conn = duckdb.connect(db_path)
    
    conn.execute("DELETE FROM historical_price_tracker;")
    conn.register("df_history", df[[
        "id", "record_date", "product_name", "brand", "price",
        "rating", "review_count", "sentiment_score", "days_on_market",
        "target_price_drop_probability"
    ]])
    conn.execute("""
        INSERT INTO historical_price_tracker
        SELECT id, record_date, product_name, brand, price, rating, review_count, sentiment_score, days_on_market, target_price_drop_probability
        FROM df_history;
    """)
    
    count = conn.execute("SELECT COUNT(*) FROM historical_price_tracker").fetchone()[0]
    conn.close()
    print(f"[DB] Synced {count} historical time-series records into DuckDB.")

def train_price_drop_model(df: pd.DataFrame):
    """Trains a LightGBM Regressor to predict price drop likelihood."""
    os.makedirs(MODEL_DIR, exist_ok=True)
    
    feature_cols = [
        "price", "discount_pct", "rating", "review_count",
        "sentiment_score", "days_on_market", "brand"
    ]
    
    X = df[feature_cols].copy()
    X['brand'] = X['brand'].astype('category')
    y = df["target_price_drop_probability"].values
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.20, random_state=42)
    
    params = {
        'objective': 'regression',
        'metric': 'rmse',
        'boosting_type': 'gbdt',
        'learning_rate': 0.05,
        'num_leaves': 31,
        'n_estimators': 250,
        'random_state': 42,
        'verbose': -1
    }
    
    model = lgb.LGBMRegressor(**params)
    model.fit(
        X_train, y_train,
        eval_set=[(X_test, y_test)],
        callbacks=[lgb.early_stopping(stopping_rounds=30, verbose=False)]
    )
    
    y_pred = model.predict(X_test)
    y_pred = np.clip(y_pred, 0.0, 1.0)
    
    rmse = np.sqrt(mean_squared_error(y_test, y_pred))
    mae = mean_absolute_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    
    print("\n=======================================================")
    print("      LIGHTGBM MODEL EVALUATION & VERIFICATION")
    print("=======================================================")
    print(f"  Target: Target Price Drop Probability (0.0 to 1.0)")
    print(f"  RMSE:   {rmse:.4f}")
    print(f"  MAE:    {mae:.4f}")
    print(f"  R²:     {r2:.4f}")
    print("-------------------------------------------------------")
    print("  Feature Importances:")
    
    importances = model.feature_importances_
    for feat, imp in sorted(zip(feature_cols, importances), key=lambda x: x[1], reverse=True):
        print(f"    - {feat:<20}: {imp:>5d}")
    print("=======================================================\n")
    
    # Save artifacts
    pipeline_artifact = {
        "model": model,
        "feature_cols": feature_cols,
        "metrics": {"rmse": float(rmse), "mae": float(mae), "r2": float(r2)},
        "trained_at": datetime.datetime.now().isoformat()
    }
    
    joblib.dump(pipeline_artifact, MODEL_PATH)
    print(f"[ML] Model pipeline successfully serialized to: {MODEL_PATH}")
    return pipeline_artifact

if __name__ == "__main__":
    print("[ML] Generating synthetic 12-month competitor intelligence dataset...")
    history_df = generate_synthetic_market_history(n_samples=3500)
    store_historical_data(history_df)
    train_price_drop_model(history_df)
