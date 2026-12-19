import os
import duckdb

DB_DIR = os.path.join(os.path.dirname(__file__), "data")
DB_PATH = os.path.join(DB_DIR, "competitor_intel.duckdb")

def init_db(db_path: str = DB_PATH):
    """Initializes the DuckDB database and creates necessary schemas."""
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    conn = duckdb.connect(db_path)
    
    conn.execute("""
        CREATE TABLE IF NOT EXISTS competitor_intelligence (
            id VARCHAR PRIMARY KEY,
            scraped_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            product_name VARCHAR NOT NULL,
            brand VARCHAR NOT NULL,
            current_price DOUBLE NOT NULL,
            original_price DOUBLE,
            discount_pct DOUBLE,
            rating DOUBLE,
            review_count INTEGER,
            sentiment_score DOUBLE,
            days_on_market INTEGER,
            source_url VARCHAR
        );
    """)
    
    # Table for historical time-series analytics
    conn.execute("""
        CREATE TABLE IF NOT EXISTS historical_price_tracker (
            id VARCHAR,
            record_date DATE,
            product_name VARCHAR,
            brand VARCHAR,
            price DOUBLE,
            rating DOUBLE,
            review_count INTEGER,
            sentiment_score DOUBLE,
            days_on_market INTEGER,
            target_price_drop_probability DOUBLE
        );
    """)
    
    print(f"[DB] Initialized DuckDB at: {db_path}")
    conn.close()

if __name__ == "__main__":
    init_db()
