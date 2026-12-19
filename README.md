# NEXUS-INTEL BI 2.0 — Competitor Smartphone Pricing & Marketing Intelligence Dashboard

**NEXUS-INTEL** is an end-to-end, full-stack multimodal business intelligence (BI) platform that monitors competitor smartphone pricing, discounts, customer ratings, review volume, and sentiment—storing live and historical feeds in **DuckDB** and forecasting **14–30 day price drop probabilities** with a **LightGBM** regression pipeline served through **FastAPI** to an interactive **React + Vite + Recharts** dashboard.

![NEXUS-INTEL Full Dashboard Overview](docs/images/01_full_dashboard.png)

---

## Table of Contents

- [Key Capabilities](#key-capabilities)
- [How AI & Machine Learning Power NEXUS-INTEL](#how-ai--machine-learning-power-nexus-intel)
- [System Architecture & ML Pipeline](#system-architecture--ml-pipeline)
- [Segment-Wise Visual Walkthrough](#segment-wise-visual-walkthrough)
  - [1. Global Header & Executive KPI Cards](#1-global-header--executive-kpi-cards)
  - [2. Competitor Price Matrix — Time-Series Trends](#2-competitor-price-matrix--time-series-trends)
  - [3. Competitor Price Matrix — Brand Benchmarks](#3-competitor-price-matrix--brand-benchmarks)
  - [4. Competitor Price Matrix — Price Tiers](#4-competitor-price-matrix--price-tiers)
  - [5. Brand Sentiment & Perception Radar](#5-brand-sentiment--perception-radar)
  - [6. Predictive Radar — Full Forecast Table](#6-predictive-radar--full-forecast-table)
  - [7. Predictive Radar — Interactive Search & Risk Filtering](#7-predictive-radar--interactive-search--risk-filtering)
  - [8. FastAPI Backend & Swagger Documentation](#8-fastapi-backend--swagger-documentation)
  - [9. Playwright Crawler Sandbox Target (`mock_store.html`)](#9-playwright-crawler-sandbox-target-mock_storehtml)
- [LightGBM Model Evaluation](#lightgbm-model-evaluation)
- [DuckDB Database Schema](#duckdb-database-schema)
- [API Endpoints Reference](#api-endpoints-reference)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Verification & Testing](#verification--testing)
- [AI Roadmap & Planned Enhancements](#ai-roadmap--planned-enhancements)
- [Known Limitations & Notes](#known-limitations--notes)

---

## Key Capabilities

- **Automated Web Scraping Pipeline (`backend/scraper.py`)**: Headless Chromium crawler built with **Playwright** and **BeautifulSoup4** that extracts product names, brands, current price, MSRP/original price, discount percentage, star ratings, review counts, sentiment scores, and days on market. Includes deterministic UUID v5 deduplication (`upsert`) into DuckDB.
- **Analytical Time-Series Storage (`backend/db_setup.py`)**: Embedded **DuckDB** database holding both the live competitor snapshot (`competitor_intelligence`) and 12 months of synthetic historical pricing trajectories (`historical_price_tracker`, 3,500 records).
- **Predictive Price-Drop Forecasting (`backend/train_model.py`, `backend/inference.py`)**: Trained **LightGBM** regressor (`R² = 0.9064`, `RMSE = 0.0402`, `MAE = 0.0321`) that predicts each device's probability of a near-term price drop, assigns a risk tier (`High`, `Moderate`, or `Stable`), estimates dollar/percentage drop magnitude, computes a projected target price, and attaches a tactical marketing positioning recommendation.
- **Async REST API (`backend/main.py`)**: **FastAPI** backend with CORS enabled, health diagnostics, aggregated market overview KPIs, ML inference endpoint, pivoted monthly price trends, and a non-blocking `POST /api/trigger-scrape` background crawler trigger.
- **Interactive BI Frontend (`frontend/`)**: Dark-mode executive dashboard built with **React 19**, **Vite 8**, **Tailwind CSS 4**, **Recharts 3**, and **Lucide React** featuring sortable columns, multi-filter controls, chart view switching, toast notifications, and one-click live scrape refresh.

---

## How AI & Machine Learning Power NEXUS-INTEL

Rather than functioning as a static scraping dashboard, **NEXUS-INTEL** uses a **three-stage applied AI / machine learning pipeline** to turn raw competitor product listings into predictive pricing signals and actionable marketing recommendations:

### 1. Predictive Price-Drop ML Model (`backend/train_model.py`, `backend/inference.py`)
- **Algorithm:** Supervised **Gradient Boosted Decision Tree** regressor using **LightGBM** (`LGBMRegressor`, `boosting_type='gbdt'`, `objective='regression'`, `metric='rmse'`).
- **Why LightGBM?** Handles mixed **numerical + native categorical** features (`brand` as a pandas `category`), captures **non-linear feature interactions** (e.g., aging device + softening sentiment + low existing discount), trains fast on tabular market data, and delivers low-latency CPU inference without requiring a GPU.
- **Training Configuration:** 3,500 12-month market observations (`80/20` train/test split, `learning_rate=0.05`, `num_leaves=31`, `n_estimators=250`, early stopping after `30` non-improving rounds, `random_state=42`).
- **Target Variable:** Continuous probability (`0.0–1.0`) that a competitor smartphone will receive a **price drop within the next 14–30 days**.
- **Top Learned Drivers (by Split Count):** Product lifecycle age (`days_on_market`: `698` splits) and buyer sentiment (`sentiment_score`: `636` splits) account for the strongest predictive signals, followed by current discount saturation (`discount_pct`: `306`), market maturity (`review_count`: `297`), brand depreciation profile (`brand`: `211`), price level (`price`: `183`), and star rating (`rating`: `129`).
- **Real-Time Serving:** The trained pipeline (`price_drop_model.pkl`) is loaded lazily into memory via `joblib` and cached across FastAPI requests so `GET /api/forecast` scores all live devices on demand.

### 2. Automated Signal & Sentiment Feature Engineering (`backend/scraper.py`)
- **Structured + Text Signal Extraction:** The Playwright + BeautifulSoup4 ingestion pipeline converts raw HTML product cards into clean ML-ready feature vectors (`current_price`, `discount_pct`, `rating`, `review_count`, `days_on_market`, `brand`, and `sentiment_score`).
- **Sentiment Scoring (Current Implementation):** Extracts explicit percentage sentiment badges when available (e.g., `94%` → `0.94`), with a deterministic **keyword-rule fallback** (`positive` / `praised` / `king` → `0.88`, `negative` / `criticism` → `0.65`, neutral default → `0.75`). This score feeds directly into LightGBM as the **#2 most important feature** (`636` splits).

### 3. Prescriptive Decision-Intelligence Layer (`backend/inference.py`)
Once LightGBM outputs a device's drop probability (`p`), a prescriptive rules engine translates that raw ML score into executive business outputs:

| Predicted Probability (`p`) | Risk Tier | Estimated Drop Formula |
| :--- | :---: | :--- |
| `p >= 0.70` | **High** | `est_drop_pct = round(p × 18.0, 1)` |
| `0.45 <= p < 0.70` | **Moderate** | `est_drop_pct = round(p × 12.0, 1)` |
| `p < 0.45` | **Stable** | `est_drop_pct = round(p × 5.0, 1)` |

| Predicted Probability (`p`) | Automated Tactical Positioning Action |
| :--- | :--- |
| `p >= 0.75` | **High Drop Imminent:** Counter with brand trade-in promo & bundle discounts |
| `0.55 <= p < 0.75` | **Moderate Risk:** Prepare ad-spend escalation & price-match contingency |
| `0.35 <= p < 0.55` | **Stable Market:** Maintain margin & emphasize camera/battery USP |
| `p < 0.35` | **High Pricing Power:** Hold MSRP pricing; highlight premium tier benefits |

> **Transparency Note:** The current release uses **classical tabular ML (LightGBM)** combined with **rule-based sentiment parsing and prescriptive decision thresholds** trained on synthetic 12-month market dynamics (`train_model.py`). It does **not** currently call an external LLM or transformer model—see the [AI Roadmap](#ai-roadmap--planned-enhancements) below for planned generative AI and deep-NLP upgrades.

---

## System Architecture & ML Pipeline

![LightGBM Model Evaluation and End-to-End Architecture](docs/images/11_model_metrics_and_architecture.png)

```text
[mock_store.html / Live Competitor URL]
            │
            ▼  (Playwright Headless Chromium + BeautifulSoup4)
   [backend/scraper.py] ──► Upsert Deduplication (UUID v5)
            │
            ▼
  [DuckDB: competitor_intel.duckdb]
     ├── competitor_intelligence (15 live monitored devices)
     └── historical_price_tracker (3,500 synthetic 12-mo rows)
            │
            ├────────────────────────┐
            ▼                        ▼
  [backend/train_model.py]   [backend/inference.py]
  LightGBM Trainer & Eval    Cached joblib Model Loader
  (price_drop_model.pkl)     Risk Tiers & Action Rules
            │                        │
            └──────────┬─────────────┘
                       ▼
        [FastAPI Backend — :8000]
         ├── GET  /api/health
         ├── GET  /api/market-overview
         ├── GET  /api/forecast
         ├── GET  /api/price-history
         └── POST /api/trigger-scrape
                       │
                       ▼  (Axios REST Client)
    [React + Vite + Recharts UI — :5173]
```

---

## Segment-Wise Visual Walkthrough

### 1. Global Header & Executive KPI Cards

Sticky translucent navigation bar (`Header.jsx`) showing live feed status, DuckDB active item count, active ML model badge (`LightGBM`), last-updated timestamp, and a one-click **Refresh Intelligence** button that dispatches `POST /api/trigger-scrape`. Directly below sit four executive KPI cards (`MetricCards.jsx`): **Monitored Devices**, **Average Market Price**, **Forecast Drop Pressure**, and **Market Sentiment Index**.

![Header and KPI Cards](docs/images/02_header_and_kpis.png)

---

### 2. Competitor Price Matrix — Time-Series Trends

Interactive **Recharts** multi-line chart (`PriceMatrixChart.jsx`) displaying 12-month average pricing trajectories across **Apple**, **Samsung**, **Google**, **OnePlus**, and **Xiaomi**, backed by `GET /api/price-history`.

![Price Matrix Time-Series Trends](docs/images/03_price_matrix_trends.png)

---

### 3. Competitor Price Matrix — Brand Benchmarks

Grouped bar chart comparing average selling price (`avg_price`) and average discount percentage (`avg_discount_pct`) per brand, computed via SQL aggregation inside DuckDB.

![Price Matrix Brand Benchmarks](docs/images/04_price_matrix_brands.png)

---

### 4. Competitor Price Matrix — Price Tiers

Market segmentation view grouping monitored smartphones into three pricing bands:
- **Premium Flagship ($1000+)**
- **Upper Midrange ($600–$999)**
- **Budget & Entry (<$600)**

![Price Matrix Price Tiers](docs/images/05_price_matrix_tiers.png)

---

### 5. Brand Sentiment & Perception Radar

Multi-axis radar chart (`SentimentChart.jsx`) overlaying normalized customer star ratings against extracted/keyword-scored buyer sentiment percentages for each manufacturer (the UI badge reads `NLP Ingestion` as a label for the sentiment pipeline), paired with a compact per-brand summary table listing rating, total reviews, and sentiment score.

![Brand Sentiment Radar](docs/images/06_sentiment_radar.png)

---

### 6. Predictive Radar — Full Forecast Table

Core ML decision table (`PredictiveRadar.jsx`) showing every tracked smartphone ranked by LightGBM predicted drop probability, complete with:
- Brand badge, device age (`days_on_market`), and review count
- Current price, discount percentage, and original MSRP
- Visual drop probability progress bar
- Risk tier badge (`High Drop Risk` ≥ 70%, `Moderate Risk` ≥ 45%, `Stable Pricing` < 45%)
- Estimated future price target (`-$` and `-%`)
- Sentiment percentage and star rating
- Actionable tactical marketing recommendation

![Predictive Radar Full Table](docs/images/07_predictive_radar_table.png)

---

### 7. Predictive Radar — Interactive Search & Risk Filtering

Instant client-side filtering and multi-column sorting by product name, brand dropdown, risk tier dropdown, current price, drop probability, and sentiment score. Shown below filtered to `Risk: Moderate` + search query `Samsung`.

![Predictive Radar Filtered](docs/images/08_predictive_radar_filtered.png)

---

### 8. FastAPI Backend & Swagger Documentation

Auto-generated OpenAPI 3.1 / Swagger UI documentation served live at `http://127.0.0.1:8000/docs`, exposing all five backend endpoints and Pydantic request validation schemas.

![FastAPI Swagger Docs](docs/images/09_fastapi_swagger_docs.png)

---

### 9. Playwright Crawler Sandbox Target (`mock_store.html`)

Built-in local HTML storefront containing 15 realistic smartphone product cards across Apple, Samsung, Google, OnePlus, and Xiaomi. Used as the default offline target for `backend/scraper.py` so the entire Playwright → DuckDB → LightGBM pipeline runs reproducibly without hitting live external e-commerce sites.

![Mock Store Crawler Target](docs/images/10_mock_store_source.png)

---

## LightGBM Model Evaluation

The serialized model artifact at `backend/models/price_drop_model.pkl` is trained by `backend/train_model.py` using `LGBMRegressor` (`learning_rate=0.05`, `num_leaves=31`, `n_estimators=250`, early stopping `30` rounds) on an 80/20 split of **3,500** 12-month synthetic market records.

| Metric | Value | Description |
| :--- | :---: | :--- |
| **R² Score** | `0.9064` | Variance explained on 20% held-out test split |
| **RMSE** | `0.0402` | Root Mean Squared Error on `[0.0, 1.0]` probability target |
| **MAE** | `0.0321` | Mean Absolute Error (~3.21 percentage points average) |
| **Training Samples** | `3,500` | Synthetic 12-month multi-brand pricing & sentiment dataset |

### Feature Importances (Split Count)

| Rank | Feature | Importance | Role |
| :---: | :--- | :---: | :--- |
| 1 | `days_on_market` | `698` | Lifecycle aging & clearance cycle pressure |
| 2 | `sentiment_score` | `636` | Negative/softening buyer perception pressure |
| 3 | `discount_pct` | `306` | Current discount saturation |
| 4 | `review_count` | `297` | Market maturity & volume signal |
| 5 | `brand` | `211` | Brand-specific depreciation curve (categorical) |
| 6 | `price` | `183` | Current selling price level |
| 7 | `rating` | `129` | Customer star rating score |

---

## DuckDB Database Schema

Stored at `backend/data/competitor_intel.duckdb`.

### `competitor_intelligence` (Live Catalog — 15 rows)

| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `VARCHAR PRIMARY KEY` | Deterministic UUID v5 from `"{brand}_{product_name}"` |
| `scraped_at` | `TIMESTAMP` | Timestamp of most recent crawl/upsert |
| `product_name` | `VARCHAR NOT NULL` | Device title |
| `brand` | `VARCHAR NOT NULL` | Normalized manufacturer name |
| `current_price` | `DOUBLE NOT NULL` | Active listing price (USD) |
| `original_price` | `DOUBLE` | MSRP / pre-discount price (USD) |
| `discount_pct` | `DOUBLE` | Computed percentage discount |
| `rating` | `DOUBLE` | Star rating (`1.0–5.0`) |
| `review_count` | `INTEGER` | Total customer reviews |
| `sentiment_score` | `DOUBLE` | Normalized sentiment score (`0.0–1.0`) |
| `days_on_market` | `INTEGER` | Days since launch |
| `source_url` | `VARCHAR` | Crawled target URL |

### `historical_price_tracker` (Time-Series — 3,500 rows)

| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `VARCHAR` | Synthetic record identifier (`hist_00000`–`hist_03499`) |
| `record_date` | `DATE` | Observation date within trailing 12 months |
| `product_name` | `VARCHAR` | Device archetype name |
| `brand` | `VARCHAR` | Manufacturer |
| `price` | `DOUBLE` | Observed price (USD) |
| `rating` | `DOUBLE` | Observed rating |
| `review_count` | `INTEGER` | Cumulative reviews |
| `sentiment_score` | `DOUBLE` | Buyer sentiment score |
| `days_on_market` | `INTEGER` | Product age at observation |
| `target_price_drop_probability` | `DOUBLE` | Ground-truth 30-day price drop target (`0.02–0.98`) |

---

## API Endpoints Reference

Base URL: `http://127.0.0.1:8000`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Verifies DuckDB connectivity and returns live + historical record counts |
| `GET` | `/api/market-overview` | Returns KPI summary, per-brand benchmarks, and price tier segmentation |
| `GET` | `/api/forecast` | Runs LightGBM inference on live devices, returns summary counts & ranked predictions |
| `GET` | `/api/price-history` | Queries DuckDB for pivoted monthly brand pricing trends & raw history |
| `POST` | `/api/trigger-scrape` | Launches Playwright crawler as a FastAPI background task (optional `{"target_url": "..."}`) |

---

## Project Structure

```text
competitor_bi_dashboard/
├── backend/
│   ├── data/
│   │   └── competitor_intel.duckdb       # Pre-populated DuckDB database
│   ├── models/
│   │   └── price_drop_model.pkl          # Trained LightGBM regressor artifact
│   ├── db_setup.py                       # DuckDB schema initialization
│   ├── scraper.py                        # Playwright + BeautifulSoup4 async ETL crawler
│   ├── train_model.py                    # Synthetic dataset generator & LightGBM trainer
│   ├── inference.py                      # Cached ML inference & marketing action rules
│   ├── main.py                           # FastAPI REST API server
│   ├── mock_store.html                   # Offline sandbox smartphone storefront (15 SKUs)
│   ├── test_api.py                       # Endpoint verification script
│   ├── verify_e2e.py                     # Headless Playwright E2E UI verification
│   └── requirements.txt                  # Pinned Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx                # Sticky nav, live feed badges, scrape trigger
│   │   │   ├── MetricCards.jsx           # 4 executive KPI summary cards
│   │   │   ├── PriceMatrixChart.jsx      # Tabbed Trends / Benchmarks / Tiers charts
│   │   │   ├── SentimentChart.jsx        # Radar chart & brand sentiment breakdown
│   │   │   └── PredictiveRadar.jsx       # Sortable/filterable ML forecast data table
│   │   ├── services/
│   │   │   └── api.js                    # Axios API client (http://127.0.0.1:8000/api)
│   │   ├── App.jsx                       # Root dashboard state, data loader & toast UI
│   │   ├── index.css                     # Tailwind CSS v4 styles
│   │   └── main.jsx                      # React entry point
│   ├── package.json
│   └── vite.config.js
├── docs/
│   └── images/                           # 11 segment-wise dashboard & pipeline screenshots
├── start_all.bat                         # One-click Windows batch launcher
├── start_all.ps1                         # One-click Windows PowerShell launcher
├── .gitignore
└── README.md
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Web Crawling & Parsing** | Playwright (`1.62.0`), BeautifulSoup4 (`4.15.0`) |
| **Analytical Database** | DuckDB (`1.5.5`) |
| **Machine Learning** | LightGBM (`4.7.0`), scikit-learn (`1.7.2`), pandas (`2.3.3`), numpy (`2.2.6`), joblib (`1.5.3`) |
| **Backend API** | FastAPI (`0.141.1`), Uvicorn (`0.52.4`), Pydantic (`2.13.4`) |
| **Frontend Dashboard** | React (`19.2.8`), Vite (`8.2.2`), Tailwind CSS (`4.3.3`), Recharts (`3.10.1`), Axios (`1.20.0`), Lucide React (`1.34.0`) |

---

## Getting Started

### Option 1: One-Click Launch (Windows)

Once dependencies are installed, double-click **`start_all.bat`** or run:

```powershell
.\start_all.ps1
```

This starts both the FastAPI backend (`:8000`) and Vite React frontend (`:5173`) and opens the dashboard in your default browser.

### Option 2: Manual Setup

#### 1. Backend Setup

```bash
cd backend
python -m venv .venv

# Windows PowerShell
.\.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
playwright install chromium

# Optional: regenerate synthetic history, retrain LightGBM, and re-run crawler
python train_model.py
python scraper.py

# Start API server
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

#### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Open:
- **Dashboard:** `http://127.0.0.1:5173`
- **API Docs (Swagger):** `http://127.0.0.1:8000/docs`

---

## Verification & Testing

- **Backend API checks:** Run `python backend/test_api.py` while FastAPI is active to verify all 5 endpoints (`/api/health`, `/api/market-overview`, `/api/forecast`, `/api/price-history`, `/api/trigger-scrape`).
- **End-to-end UI checks:** Run `python backend/verify_e2e.py` with both servers active to verify header rendering, KPI cards, Recharts SVGs, table rows, tab switching, search filtering, and live console error checks via headless Chromium.

---

## AI Roadmap & Planned Enhancements

These upgrades are **planned** (not yet implemented) to evolve the current LightGBM + rules pipeline into a multimodal generative AI system:

- **Transformer-Based Aspect Sentiment Analysis:** Replace the keyword fallback in `scraper.py` with a fine-tuned NLP model (e.g., RoBERTa / DistilBERT) over raw customer reviews to extract aspect-level sentiment (battery, camera, pricing, thermals).
- **LLM Executive Briefings & Q&A:** Add a natural-language Copilot layer over DuckDB SQL queries and `/api/forecast` outputs to auto-generate weekly competitive intelligence memos and answer ad-hoc analyst questions.
- **SHAP Explainability in the UI:** Expose per-device SHAP feature attributions alongside each LightGBM prediction so marketers can see *why* a specific model is flagged as rising drop risk.
- **Live Time-Series Retraining:** Transition `train_model.py` from synthetic trajectories to accumulated real-world scraped snapshots with automated drift monitoring and scheduled retraining.
- **Anomaly Detection & Alerts:** Detect sudden flash sales, review spikes, or sentiment drops with Isolation Forest / statistical control limits and dispatch webhook alerts.

---

## Known Limitations & Notes

- **Synthetic Historical Data & Sandbox Store:** `historical_price_tracker` is generated synthetically by `train_model.py` and the default crawler target is `backend/mock_store.html` (15 smartphone listings). For production monitoring, pass a target URL to `POST /api/trigger-scrape` and adapt CSS selectors in `backend/scraper.py` to match the live storefront structure.
- **Brand Casing Consistency:** `scraper.py` applies `.capitalize()` to brand names (`OnePlus` → `Oneplus`), which causes `Oneplus` to appear slightly differently from the `OnePlus` series label in `PriceMatrixChart.jsx` and badge styling in `PredictiveRadar.jsx`.
- **Dual-Axis Bar Scales:** In the **Brand Benchmarks** and **Price Tiers** bar chart tabs, dollar prices and smaller unit values (discount % or device count) currently share a single Y-axis, so small bars appear visually compressed beside dollar totals.
