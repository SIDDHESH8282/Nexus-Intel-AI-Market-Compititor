import React from 'react';
import { RefreshCw, Database, Cpu, Activity, ShieldCheck, Sparkles } from 'lucide-react';

export default function Header({ onRefresh, isRefreshing, lastUpdated, healthData }) {
  return (
    <header className="border-b border-gray-800 bg-[#0d1322]/80 backdrop-blur-md sticky top-0 z-30 px-6 py-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Brand & Subtitle */}
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-[1px] shadow-lg shadow-indigo-500/20">
            <div className="h-full w-full bg-[#0B0F19] rounded-[11px] flex items-center justify-center">
              <Activity className="h-6 w-6 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                NEXUS-INTEL <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">BI 2.0</span>
              </h1>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                Live Feed
              </span>
            </div>
            <p className="text-xs text-gray-400">
              Competitor Smartphone Pricing Radar & Multimodal Marketing Intelligence
            </p>
          </div>
        </div>

        {/* System Meta Info & Scrape Trigger */}
        <div className="flex flex-wrap items-center gap-3">
          {/* DuckDB Status */}
          <div className="hidden sm:flex items-center gap-2 text-xs bg-gray-900/90 border border-gray-800 px-3 py-1.5 rounded-lg text-gray-300">
            <Database className="h-3.5 w-3.5 text-indigo-400" />
            <span>DuckDB: <strong className="text-white">{healthData?.live_records || 15}</strong> items</span>
          </div>

          {/* LightGBM Status */}
          <div className="hidden sm:flex items-center gap-2 text-xs bg-gray-900/90 border border-gray-800 px-3 py-1.5 rounded-lg text-gray-300">
            <Cpu className="h-3.5 w-3.5 text-cyan-400" />
            <span>Model: <strong className="text-cyan-300 font-mono">LightGBM</strong></span>
          </div>

          {/* Last updated */}
          <div className="text-xs text-gray-400 hidden lg:block">
            Updated: <span className="text-gray-200 font-mono">{lastUpdated || 'Just now'}</span>
          </div>

          {/* Refresh / Scrape Button */}
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 active:scale-95 transition-all shadow-md shadow-indigo-500/25 border border-indigo-400/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Scraping Live Web...' : 'Refresh Intelligence'}</span>
          </button>
        </div>

      </div>
    </header>
  );
}
