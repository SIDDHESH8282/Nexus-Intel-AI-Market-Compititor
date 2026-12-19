import asyncio
import os
import re
import uuid
from datetime import datetime
import duckdb
from playwright.async_api import async_playwright
from bs4 import BeautifulSoup
from db_setup import DB_PATH, init_db

def parse_price(price_str: str) -> float:
    """Extracts numeric price from strings like '$1,199.99'."""
    if not price_str:
        return 0.0
    match = re.search(r'[\$£€]?\s*([0-9,]+(?:\.[0-9]+)?)', price_str)
    if match:
        cleaned = match.group(1).replace(',', '')
        try:
            return float(cleaned)
        except ValueError:
            return 0.0
    return 0.0

def parse_reviews(review_str: str) -> int:
    """Extracts integer review count from strings like '(4,820 reviews)'."""
    if not review_str:
        return 0
    match = re.search(r'([0-9,]+)', review_str)
    if match:
        cleaned = match.group(1).replace(',', '')
        try:
            return int(cleaned)
        except ValueError:
            return 0
    return 0

def parse_rating(rating_str: str) -> float:
    """Extracts float rating score from strings like '4.8'."""
    if not rating_str:
        return 4.0
    match = re.search(r'([0-9]+(?:\.[0-9]+)?)', rating_str)
    if match:
        try:
            return float(match.group(1))
        except ValueError:
            return 4.0
    return 4.0

def parse_sentiment(sentiment_str: str) -> float:
    """Extracts sentiment percentage (e.g. 94% -> 0.94) or infers score."""
    if not sentiment_str:
        return 0.80
    match = re.search(r'([0-9]+)%', sentiment_str)
    if match:
        return float(match.group(1)) / 100.0
    
    lower = sentiment_str.lower()
    if "positive" in lower or "praised" in lower or "king" in lower:
        return 0.88
    elif "negative" in lower or "criticism" in lower:
        return 0.65
    return 0.75

def parse_days_on_market(days_str: str) -> int:
    """Extracts days on market from string or attribute."""
    if not days_str:
        return 90
    match = re.search(r'([0-9]+)', str(days_str))
    if match:
        return int(match.group(1))
    return 90

def infer_brand(product_name: str, given_brand: str = "") -> str:
    """Ensures consistent brand classification."""
    if given_brand and given_brand.strip():
        return given_brand.strip().capitalize()
    
    name_lower = product_name.lower()
    if "iphone" in name_lower or "apple" in name_lower:
        return "Apple"
    elif "samsung" in name_lower or "galaxy" in name_lower:
        return "Samsung"
    elif "pixel" in name_lower or "google" in name_lower:
        return "Google"
    elif "oneplus" in name_lower:
        return "OnePlus"
    elif "xiaomi" in name_lower or "redmi" in name_lower:
        return "Xiaomi"
    return "Other"

async def scrape_competitor_data(target_url: str = None) -> list:
    """
    Crawls target product listings using Playwright and extracts competitor intelligence data.
    """
    if not target_url:
        mock_file = os.path.abspath(os.path.join(os.path.dirname(__file__), "mock_store.html"))
        target_url = f"file:///{mock_file.replace(os.sep, '/')}"

    print(f"[Crawler] Starting Playwright crawler on: {target_url}")
    records = []

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        
        await page.goto(target_url, wait_until="networkidle")
        content = await page.content()
        await browser.close()

    soup = BeautifulSoup(content, 'html.parser')
    product_cards = soup.find_all('div', class_='product-card')

    # Fallback if other page structures are targeted
    if not product_cards:
        product_cards = soup.find_all(['article', 'div'], class_=re.compile(r'product|item|card'))

    for card in product_cards:
        try:
            # Title
            title_el = card.find(class_=re.compile(r'product-title|title|name')) or card.find(['h2', 'h3', 'a'])
            product_name = title_el.get_text(strip=True) if title_el else "Unknown Smartphone"
            
            # Brand
            brand_badge = card.find(class_=re.compile(r'brand-badge|brand'))
            raw_brand = brand_badge.get_text(strip=True) if brand_badge else card.get('data-brand', '')
            brand = infer_brand(product_name, raw_brand)
            
            # Current Price
            current_price_el = card.find(class_=re.compile(r'\bcurrent-price\b|\bprice-current\b'))
            if not current_price_el:
                current_price_el = card.find(class_='current-price') or card.find(class_='price')
            current_price = parse_price(current_price_el.get_text(strip=True) if current_price_el else "0")
            
            # Original Price
            orig_price_el = card.find(class_=re.compile(r'\boriginal-price\b|\bprice-old\b|\bmsrp\b'))
            original_price = parse_price(orig_price_el.get_text(strip=True) if orig_price_el else "")
            if original_price <= 0:
                original_price = current_price
            
            # Discount %
            if original_price > 0 and original_price >= current_price:
                discount_pct = round(((original_price - current_price) / original_price) * 100.0, 1)
            else:
                discount_pct = 0.0

            # Rating
            rating_el = card.find(class_=re.compile(r'\bstar-score\b|\brating\b'))
            rating = parse_rating(rating_el.get_text(strip=True) if rating_el else "4.5")

            # Review count (use exact class to avoid matching 'discount')
            reviews_el = card.find(class_=re.compile(r'\breview-count\b|\breviews\b'))
            review_count = parse_reviews(reviews_el.get_text(strip=True) if reviews_el else "500")

            # Sentiment
            sentiment_el = card.find(class_=re.compile(r'\bsentiment-badge\b|\bsentiment\b'))
            sentiment_score = parse_sentiment(sentiment_el.get_text(strip=True) if sentiment_el else "")

            # Days on market
            age_el = card.find(class_=re.compile(r'market-age|age|days'))
            days_str = card.get('data-days') or (age_el.get_text(strip=True) if age_el else "90")
            days_on_market = parse_days_on_market(days_str)

            rec_id = str(uuid.uuid5(uuid.NAMESPACE_DNS, f"{brand}_{product_name}"))
            
            record = {
                "id": rec_id,
                "scraped_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                "product_name": product_name,
                "brand": brand,
                "current_price": current_price,
                "original_price": original_price,
                "discount_pct": discount_pct,
                "rating": rating,
                "review_count": review_count,
                "sentiment_score": sentiment_score,
                "days_on_market": days_on_market,
                "source_url": target_url
            }
            records.append(record)
        except Exception as e:
            print(f"[ETL Warning] Skipping card due to parse error: {e}")

    print(f"[Crawler] Successfully parsed {len(records)} product listings.")
    return records

def save_to_duckdb(records: list, db_path: str = DB_PATH):
    """Inserts scraped intelligence records into DuckDB with deduplication."""
    init_db(db_path)
    conn = duckdb.connect(db_path)
    
    inserted = 0
    updated = 0
    for r in records:
        # Upsert logic into competitor_intelligence
        existing = conn.execute("SELECT id FROM competitor_intelligence WHERE id = ?", [r["id"]]).fetchall()
        if existing:
            conn.execute("""
                UPDATE competitor_intelligence SET
                    scraped_at = ?,
                    current_price = ?,
                    original_price = ?,
                    discount_pct = ?,
                    rating = ?,
                    review_count = ?,
                    sentiment_score = ?,
                    days_on_market = ?,
                    source_url = ?
                WHERE id = ?
            """, [
                r["scraped_at"], r["current_price"], r["original_price"],
                r["discount_pct"], r["rating"], r["review_count"],
                r["sentiment_score"], r["days_on_market"], r["source_url"],
                r["id"]
            ])
            updated += 1
        else:
            conn.execute("""
                INSERT INTO competitor_intelligence (
                    id, scraped_at, product_name, brand, current_price, original_price,
                    discount_pct, rating, review_count, sentiment_score, days_on_market, source_url
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, [
                r["id"], r["scraped_at"], r["product_name"], r["brand"],
                r["current_price"], r["original_price"], r["discount_pct"],
                r["rating"], r["review_count"], r["sentiment_score"],
                r["days_on_market"], r["source_url"]
            ])
            inserted += 1

    conn.close()
    print(f"[ETL] DuckDB sync complete: {inserted} inserted, {updated} updated.")

async def run_pipeline(target_url: str = None):
    """Complete asynchronous ingestion pipeline execution."""
    data = await scrape_competitor_data(target_url)
    save_to_duckdb(data)
    return data

if __name__ == "__main__":
    records = asyncio.run(run_pipeline())
    print("\n--- DuckDB Verification Query (First 5 Rows) ---")
    conn = duckdb.connect(DB_PATH)
    df = conn.execute("SELECT brand, product_name, current_price, rating, review_count, sentiment_score, days_on_market FROM competitor_intelligence LIMIT 5").df()
    print(df.to_string())
    conn.close()
