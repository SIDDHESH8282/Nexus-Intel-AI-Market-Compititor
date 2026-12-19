import urllib.request
import json
import time

BASE_URL = "http://127.0.0.1:8000"

def test_endpoint(endpoint: str, method: str = "GET", payload: dict = None):
    url = f"{BASE_URL}{endpoint}"
    req = urllib.request.Request(url, method=method)
    if payload:
        req.add_header("Content-Type", "application/json")
        data = json.dumps(payload).encode("utf-8")
    else:
        data = None

    try:
        with urllib.request.urlopen(req, data=data, timeout=5) as response:
            status = response.status
            body = response.read().decode("utf-8")
            json_data = json.loads(body)
            print(f"[PASS] {method} {endpoint} -> Status {status}")
            return json_data
    except Exception as e:
        print(f"[FAIL] {method} {endpoint} -> {e}")
        return None

def run_tests():
    print("--- Testing FastAPI Backend Endpoints ---")
    
    # 1. Health
    health = test_endpoint("/api/health")
    assert health and health["status"] == "healthy", "Health check failed"
    print(f"       Connected Live Records: {health['live_records']}")
    
    # 2. Market Overview
    overview = test_endpoint("/api/market-overview")
    assert overview and "summary" in overview, "Overview missing summary"
    print(f"       Tracked Devices: {overview['summary']['total_devices']}, Avg Price: ${overview['summary']['avg_price']}")
    
    # 3. Forecast
    forecast = test_endpoint("/api/forecast")
    assert forecast and "predictions" in forecast, "Forecast missing predictions"
    print(f"       Analyzed: {forecast['forecast_summary']['total_analyzed']}, Top Prob: {forecast['predictions'][0]['drop_probability_pct']}%")
    
    # 4. Price History
    history = test_endpoint("/api/price-history")
    assert history and "monthly_trends" in history, "History missing monthly_trends"
    print(f"       Monthly Trend Data Points: {len(history['monthly_trends'])}")

    # 5. Trigger Scrape
    trigger = test_endpoint("/api/trigger-scrape", method="POST", payload={})
    assert trigger and trigger["status"] == "triggered", "Trigger scraper failed"
    print(f"       Scraper Trigger: {trigger['message']}")
    
    print("\n>>> ALL API VERIFICATION TESTS PASSED SUCCESSFULLY! <<<\n")

if __name__ == "__main__":
    run_tests()
