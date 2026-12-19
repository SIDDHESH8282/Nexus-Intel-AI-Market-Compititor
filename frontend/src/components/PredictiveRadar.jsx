import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Search,
  ArrowUpDown,
  AlertOctagon,
  CheckCircle,
  AlertTriangle,
  Lightbulb,
  ExternalLink,
  ChevronDown,
} from 'lucide-react';

export default function PredictiveRadar({ predictions }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [selectedRisk, setSelectedRisk] = useState('All');
  const [sortField, setSortField] = useState('drop_probability');
  const [sortDirection, setSortDirection] = useState('desc');

  const brands = ['All', 'Apple', 'Samsung', 'Google', 'OnePlus', 'Xiaomi'];
  const riskTiers = ['All', 'High', 'Moderate', 'Stable'];

  const filteredAndSorted = useMemo(() => {
    let list = predictions || [];

    // Filter by brand
    if (selectedBrand !== 'All') {
      list = list.filter((p) => p.brand.toLowerCase() === selectedBrand.toLowerCase());
    }

    // Filter by risk tier
    if (selectedRisk !== 'All') {
      list = list.filter((p) => p.risk_tier.toLowerCase() === selectedRisk.toLowerCase());
    }

    // Filter by search query
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (p) =>
          p.product_name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.marketing_action.toLowerCase().includes(q)
      );
    }

    // Sort
    return [...list].sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];
      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = valB.toLowerCase();
      }
      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [predictions, selectedBrand, selectedRisk, searchTerm, sortField, sortDirection]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const getRiskBadge = (tier, probPct) => {
    if (tier === 'High' || probPct >= 70) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">
          <AlertOctagon className="h-3.5 w-3.5 text-rose-400" />
          High Drop Risk
        </span>
      );
    } else if (tier === 'Moderate' || probPct >= 45) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
          Moderate Risk
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
          <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
          Stable Pricing
        </span>
      );
    }
  };

  const getBrandBadge = (brand) => {
    const map = {
      Apple: 'bg-slate-700/60 text-slate-200 border-slate-600',
      Samsung: 'bg-blue-900/40 text-blue-300 border-blue-700',
      Google: 'bg-emerald-900/40 text-emerald-300 border-emerald-700',
      OnePlus: 'bg-red-900/40 text-red-300 border-red-700',
      Xiaomi: 'bg-amber-900/40 text-amber-300 border-amber-700',
    };
    return (
      <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${map[brand] || 'bg-gray-800 text-gray-300'}`}>
        {brand}
      </span>
    );
  };

  return (
    <div className="rounded-2xl bg-[#111827]/90 border border-gray-800/80 p-6 shadow-lg shadow-black/20">
      {/* Table Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-cyan-400" />
              Predictive Radar: LightGBM Price Drop & Marketing Positioning Forecast
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
              Inference Engine
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Machine learning probabilistic predictions of competitor price cuts within 14-30 days with tactical positioning actions.
          </p>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Search Box */}
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search model or action..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-gray-900/90 border border-gray-700 text-gray-100 text-xs rounded-xl pl-9 pr-4 py-2 focus:outline-none focus:border-indigo-500 w-48 sm:w-60"
            />
          </div>

          {/* Brand Filter */}
          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="bg-gray-900 border border-gray-700 text-gray-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            {brands.map((b) => (
              <option key={b} value={b}>
                Brand: {b}
              </option>
            ))}
          </select>

          {/* Risk Tier Filter */}
          <select
            value={selectedRisk}
            onChange={(e) => setSelectedRisk(e.target.value)}
            className="bg-gray-900 border border-gray-700 text-gray-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            {riskTiers.map((r) => (
              <option key={r} value={r}>
                Risk: {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Forecast Data Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-800">
        <table className="w-full text-left text-xs text-gray-300">
          <thead className="bg-[#1A2234] text-gray-400 uppercase font-semibold text-[11px] border-b border-gray-800 tracking-wider">
            <tr>
              <th className="py-3.5 px-4 cursor-pointer hover:text-white" onClick={() => handleSort('product_name')}>
                <div className="flex items-center gap-1">
                  Product / Competitor <ArrowUpDown className="h-3 w-3" />
                </div>
              </th>
              <th className="py-3.5 px-4 cursor-pointer hover:text-white" onClick={() => handleSort('current_price')}>
                <div className="flex items-center gap-1">
                  Price / MSRP <ArrowUpDown className="h-3 w-3" />
                </div>
              </th>
              <th className="py-3.5 px-4 cursor-pointer hover:text-white" onClick={() => handleSort('drop_probability')}>
                <div className="flex items-center gap-1">
                  Drop Probability <ArrowUpDown className="h-3 w-3" />
                </div>
              </th>
              <th className="py-3.5 px-4 cursor-pointer hover:text-white" onClick={() => handleSort('risk_tier')}>
                <div className="flex items-center gap-1">
                  Risk Tier <ArrowUpDown className="h-3 w-3" />
                </div>
              </th>
              <th className="py-3.5 px-4">Est. Price Target</th>
              <th className="py-3.5 px-4 cursor-pointer hover:text-white" onClick={() => handleSort('sentiment_score')}>
                <div className="flex items-center gap-1">
                  Sentiment <ArrowUpDown className="h-3 w-3" />
                </div>
              </th>
              <th className="py-3.5 px-4">Tactical Positioning Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/60 bg-[#111827]/60">
            {filteredAndSorted.length === 0 ? (
              <tr>
                <td colSpan="7" className="text-center py-8 text-gray-400">
                  No competitor devices match your filter criteria.
                </td>
              </tr>
            ) : (
              filteredAndSorted.map((item) => {
                const probPct = item.drop_probability_pct;
                const barColor =
                  probPct >= 65 ? 'bg-rose-500' : probPct >= 45 ? 'bg-amber-500' : 'bg-emerald-500';

                return (
                  <tr key={item.id} className="hover:bg-gray-800/40 transition-colors">
                    {/* Product & Brand */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        {getBrandBadge(item.brand)}
                        <div>
                          <div className="font-semibold text-gray-100 max-w-[220px] truncate" title={item.product_name}>
                            {item.product_name}
                          </div>
                          <div className="text-[11px] text-gray-500">
                            Age: {item.days_on_market}d | {item.review_count?.toLocaleString()} revs
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Pricing */}
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-white text-sm">
                        ${item.current_price.toLocaleString()}
                      </div>
                      {item.discount_pct > 0 && (
                        <div className="text-[11px] text-rose-400 font-mono">
                          -{item.discount_pct}% (MSRP ${item.original_price})
                        </div>
                      )}
                    </td>

                    {/* Probability Gauge */}
                    <td className="py-3.5 px-4">
                      <div className="w-28">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-mono font-bold text-white text-xs">{probPct}%</span>
                        </div>
                        <div className="w-full bg-gray-800 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-1.5 rounded-full ${barColor} transition-all duration-500`}
                            style={{ width: `${Math.min(100, Math.max(5, probPct))}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Risk Tier Badge */}
                    <td className="py-3.5 px-4">{getRiskBadge(item.risk_tier, probPct)}</td>

                    {/* Est Target Price */}
                    <td className="py-3.5 px-4 font-mono">
                      <div className="text-cyan-400 font-bold">
                        ${item.projected_future_price.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-rose-400">
                        -${item.est_drop_usd} (-{item.est_drop_pct}%)
                      </div>
                    </td>

                    {/* Sentiment */}
                    <td className="py-3.5 px-4 font-mono">
                      <div className="text-pink-400 font-bold">
                        {Math.round(item.sentiment_score * 100)}% Pos
                      </div>
                      <div className="text-[11px] text-amber-400">
                        {item.rating} ★
                      </div>
                    </td>

                    {/* Actionable Strategy */}
                    <td className="py-3.5 px-4">
                      <div className="text-xs text-gray-200 bg-gray-900/80 border border-gray-800 px-3 py-1.5 rounded-lg max-w-sm">
                        {item.marketing_action}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
