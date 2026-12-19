import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import MetricCards from './components/MetricCards';
import PriceMatrixChart from './components/PriceMatrixChart';
import SentimentChart from './components/SentimentChart';
import PredictiveRadar from './components/PredictiveRadar';
import { getHealth, getMarketOverview, getForecast, getPriceHistory, triggerScrape } from './services/api';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

export default function App() {
  const [healthData, setHealthData] = useState(null);
  const [marketOverview, setMarketOverview] = useState(null);
  const [forecastData, setForecastData] = useState(null);
  const [priceHistory, setPriceHistory] = useState(null);
  
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('');
  const [toastMessage, setToastMessage] = useState(null);
  const [error, setError] = useState(null);

  const showToast = (message, type = 'success') => {
    setToastMessage({ message, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const loadAllData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    setError(null);
    try {
      const [health, overview, forecast, history] = await Promise.all([
        getHealth(),
        getMarketOverview(),
        getForecast(),
        getPriceHistory(),
      ]);

      setHealthData(health);
      setMarketOverview(overview);
      setForecastData(forecast);
      setPriceHistory(history);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError('Could not connect to FastAPI intelligence backend. Ensure uvicorn is running on port 8000.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const handleTriggerScrape = async () => {
    setIsRefreshing(true);
    showToast('Playwright crawler triggered in background. Ingesting competitor feeds...', 'info');
    try {
      await triggerScrape();
      // Wait 3.5s for crawler background task to insert records, then reload data
      setTimeout(async () => {
        await loadAllData(true);
        setIsRefreshing(false);
        showToast('Competitor feeds ingested & LightGBM forecasts updated!', 'success');
      }, 3500);
    } catch (err) {
      console.error('Scrape trigger error:', err);
      setIsRefreshing(false);
      showToast('Failed to trigger crawler process.', 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F19] text-gray-100 selection:bg-indigo-500 selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl backdrop-blur-md border animate-bounce text-xs font-medium text-white bg-gray-900/95 border-gray-700">
          {toastMessage.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-rose-400" />
          ) : toastMessage.type === 'info' ? (
            <Loader2 className="h-4 w-4 text-cyan-400 animate-spin" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          )}
          <span>{toastMessage.message}</span>
        </div>
      )}

      {/* Global Header */}
      <Header
        onRefresh={handleTriggerScrape}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated}
        healthData={healthData}
      />

      {/* Main Dashboard Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        
        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => loadAllData()}
              className="px-3 py-1 bg-rose-600 hover:bg-rose-500 rounded-lg text-white font-medium cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-28 space-y-4">
            <Loader2 className="h-10 w-10 text-indigo-500 animate-spin" />
            <p className="text-sm text-gray-400 font-medium">
              Synchronizing DuckDB Intelligence & Computing LightGBM Projections...
            </p>
          </div>
        ) : (
          <>
            {/* Top KPI Metrics Row */}
            <MetricCards
              summary={marketOverview?.summary}
              forecastSummary={forecastData?.forecast_summary}
            />

            {/* Middle Row: Price Matrix Chart (2/3) + Sentiment Radar (1/3) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <PriceMatrixChart
                  monthlyTrends={priceHistory?.monthly_trends}
                  brandOverview={marketOverview?.brand_overview}
                  priceTiers={marketOverview?.price_tiers}
                />
              </div>
              <div className="lg:col-span-1">
                <SentimentChart brandOverview={marketOverview?.brand_overview} />
              </div>
            </div>

            {/* Bottom Row: Predictive Radar Table */}
            <PredictiveRadar predictions={forecastData?.predictions} />
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800/80 bg-[#0d1322]/50 py-4 px-6 text-center text-xs text-gray-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>NEXUS-INTEL Automated Multimodal Intelligence Engine</span>
          <div className="flex items-center gap-4 text-gray-400">
            <span>Playwright Crawler</span>
            <span>•</span>
            <span>DuckDB Analytical Store</span>
            <span>•</span>
            <span>LightGBM Regressor</span>
            <span>•</span>
            <span>FastAPI & React</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
