import React from 'react';
import { DollarSign, TrendingDown, Award, Heart, Smartphone, AlertTriangle } from 'lucide-react';

export default function MetricCards({ summary, forecastSummary }) {
  const cards = [
    {
      title: 'Monitored Devices',
      value: summary?.total_devices || 0,
      subValue: `${summary?.total_brands || 5} Major Brands`,
      description: `Range: $${summary?.min_price || 349} - $${summary?.max_price || 1699}`,
      icon: Smartphone,
      accent: 'from-blue-500 to-indigo-600',
      badgeColor: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
    },
    {
      title: 'Average Market Price',
      value: `$${summary?.avg_price ? summary.avg_price.toLocaleString() : '0'}`,
      subValue: `Avg Discount: ${summary?.avg_discount_pct || 0}%`,
      description: `Total Reviews: ${summary?.total_reviews ? summary.total_reviews.toLocaleString() : '0'}`,
      icon: DollarSign,
      accent: 'from-emerald-500 to-teal-600',
      badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
    },
    {
      title: 'Forecast Drop Pressure',
      value: `${forecastSummary?.high_risk_count + forecastSummary?.mod_risk_count || 0} Models`,
      subValue: `Avg Risk: ${forecastSummary?.avg_drop_probability_pct || 0}%`,
      description: `Projected Margin Gap: -$${forecastSummary?.total_projected_market_discount_usd ? forecastSummary.total_projected_market_discount_usd.toLocaleString() : '0'}`,
      icon: TrendingDown,
      accent: 'from-rose-500 to-amber-600',
      badgeColor: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
    },
    {
      title: 'Market Sentiment Index',
      value: `${summary?.avg_sentiment_pct || 0}%`,
      subValue: `Avg Rating: ${summary?.avg_rating || 0} ★`,
      description: 'Calculated across buyer reviews',
      icon: Heart,
      accent: 'from-pink-500 to-purple-600',
      badgeColor: 'bg-pink-500/10 text-pink-400 border-pink-500/20'
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className="relative overflow-hidden rounded-2xl bg-[#111827]/90 border border-gray-800/80 p-5 shadow-lg shadow-black/20 hover:border-gray-700 transition-all group"
          >
            {/* Top gradient accent line */}
            <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.accent}`} />
            
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  {card.title}
                </span>
                <div className="text-2xl lg:text-3xl font-extrabold text-white mt-1 tracking-tight">
                  {card.value}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-gray-800/80 border border-gray-700/50 text-gray-300 group-hover:scale-110 transition-transform">
                <Icon className="h-5 w-5 text-indigo-400" />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-gray-800/60 flex items-center justify-between text-xs">
              <span className={`px-2 py-0.5 rounded-md border font-medium ${card.badgeColor}`}>
                {card.subValue}
              </span>
              <span className="text-gray-400 truncate max-w-[150px]">
                {card.description}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
