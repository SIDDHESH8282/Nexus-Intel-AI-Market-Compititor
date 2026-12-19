import React, { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { TrendingUp, BarChart2, Layers } from 'lucide-react';

const BRAND_COLORS = {
  Apple: '#94A3B8',
  Samsung: '#3B82F6',
  Google: '#10B981',
  OnePlus: '#EF4444',
  Xiaomi: '#F59E0B',
};

// Custom Dark Tooltip
const CustomLineTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#1F2937]/95 border border-gray-700 p-3 rounded-xl shadow-xl backdrop-blur-sm text-xs">
        <p className="font-bold text-gray-200 border-b border-gray-700 pb-1 mb-2 font-mono">
          Month: {label}
        </p>
        <div className="space-y-1">
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 font-medium" style={{ color: entry.color }}>
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}:
              </span>
              <span className="font-mono font-semibold text-white">
                ${Number(entry.value).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

const CustomBarTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#1F2937]/95 border border-gray-700 p-3 rounded-xl shadow-xl backdrop-blur-sm text-xs">
        <p className="font-bold text-white border-b border-gray-700 pb-1 mb-2">{label}</p>
        <p className="text-gray-300">
          Avg Price: <span className="font-bold text-cyan-400 font-mono">${payload[0]?.value}</span>
        </p>
        {payload[1] && (
          <p className="text-gray-300">
            Avg Discount: <span className="font-bold text-rose-400 font-mono">{payload[1]?.value}%</span>
          </p>
        )}
      </div>
    );
  }
  return null;
};

export default function PriceMatrixChart({ monthlyTrends, brandOverview, priceTiers }) {
  const [chartView, setChartView] = useState('trends'); // 'trends' | 'brands' | 'tiers'

  return (
    <div className="rounded-2xl bg-[#111827]/90 border border-gray-800/80 p-6 shadow-lg shadow-black/20">
      {/* Chart Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-indigo-400" />
            Competitor Price Matrix & Historical Trajectories
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            12-Month brand pricing trends, market discount spreads, and tier positioning
          </p>
        </div>

        {/* View Switcher */}
        <div className="flex bg-gray-900 border border-gray-800 p-1 rounded-xl text-xs font-medium">
          <button
            onClick={() => setChartView('trends')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              chartView === 'trends'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            Time-Series Trends
          </button>
          <button
            onClick={() => setChartView('brands')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              chartView === 'brands'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            Brand Benchmarks
          </button>
          <button
            onClick={() => setChartView('tiers')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              chartView === 'tiers'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            Price Tiers
          </button>
        </div>
      </div>

      {/* Chart Area */}
      <div className="h-80 w-full">
        {chartView === 'trends' && (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyTrends || []} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
              <XAxis dataKey="month" stroke="#6B7280" tick={{ fill: '#9CA3AF', fontSize: 11 }} />
              <YAxis
                stroke="#6B7280"
                tick={{ fill: '#9CA3AF', fontSize: 11 }}
                domain={['auto', 'auto']}
                tickFormatter={(v) => `$${v}`}
              />
              <Tooltip content={<CustomLineTooltip />} />
              <Legend wrapperStyle={{ paddingTop: '10px', fontSize: '12px' }} />
              {Object.keys(BRAND_COLORS).map((brand) => (
                <Line
                  key={brand}
                  type="monotone"
                  dataKey={brand}
                  stroke={BRAND_COLORS[brand]}
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: BRAND_COLORS[brand] }}
                  activeDot={{ r: 6 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}

        {chartView === 'brands' && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={brandOverview || []} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
              <XAxis dataKey="brand" stroke="#6B7280" tick={{ fill: '#9CA3AF', fontSize: 11 }} />
              <YAxis
                stroke="#6B7280"
                tick={{ fill: '#9CA3AF', fontSize: 11 }}
                tickFormatter={(v) => `$${v}`}
              />
              <Tooltip content={<CustomBarTooltip />} />
              <Legend wrapperStyle={{ paddingTop: '10px', fontSize: '12px' }} />
              <Bar dataKey="avg_price" name="Avg Price ($)" fill="#6366F1" radius={[6, 6, 0, 0]} />
              <Bar dataKey="avg_discount_pct" name="Avg Discount (%)" fill="#F43F5E" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}

        {chartView === 'tiers' && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={priceTiers || []} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
              <XAxis dataKey="price_tier" stroke="#6B7280" tick={{ fill: '#9CA3AF', fontSize: 11 }} />
              <YAxis stroke="#6B7280" tick={{ fill: '#9CA3AF', fontSize: 11 }} />
              <Tooltip
                formatter={(value, name) => [
                  name === 'count' ? `${value} Devices` : `$${value}`,
                  name === 'count' ? 'Device Count' : 'Avg Price',
                ]}
                contentStyle={{ backgroundColor: '#1F2937', borderColor: '#374151', borderRadius: '8px' }}
              />
              <Legend wrapperStyle={{ paddingTop: '10px', fontSize: '12px' }} />
              <Bar dataKey="count" name="Device Count" fill="#06B6D4" radius={[6, 6, 0, 0]} />
              <Bar dataKey="tier_avg_price" name="Tier Avg Price ($)" fill="#A855F7" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
