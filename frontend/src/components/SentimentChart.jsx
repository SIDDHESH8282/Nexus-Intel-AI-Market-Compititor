import React from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from 'recharts';
import { HeartHandshake, ThumbsUp, Star, MessageSquare } from 'lucide-react';

export default function SentimentChart({ brandOverview }) {
  // Format data for radar
  const radarData = (brandOverview || []).map((b) => ({
    brand: b.brand,
    sentiment: b.avg_sentiment_pct,
    ratingScore: Math.round(b.avg_rating * 20), // Normalize 5.0 to 100
    discountScore: Math.min(100, b.avg_discount_pct * 3.5),
  }));

  return (
    <div className="rounded-2xl bg-[#111827]/90 border border-gray-800/80 p-6 shadow-lg shadow-black/20 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-pink-400" />
            Brand Sentiment & Perception Matrix
          </h2>
          <span className="text-xs px-2.5 py-1 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/20 font-medium">
            NLP Ingestion
          </span>
        </div>
        <p className="text-xs text-gray-400 mb-4">
          Comparative multi-axis sentiment index vs customer ratings across major manufacturers
        </p>

        {/* Radar Chart */}
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData} outerRadius="75%">
              <PolarGrid stroke="#374151" />
              <PolarAngleAxis dataKey="brand" stroke="#9CA3AF" tick={{ fill: '#E5E7EB', fontSize: 12 }} />
              <PolarRadiusAxis stroke="#4B5563" domain={[0, 100]} />
              <Tooltip
                formatter={(val, name) => [
                  `${val}%`,
                  name === 'sentiment' ? 'Sentiment Index' : 'Normalized Rating',
                ]}
                contentStyle={{ backgroundColor: '#1F2937', borderColor: '#374151', borderRadius: '8px' }}
              />
              <Radar
                name="Sentiment Index"
                dataKey="sentiment"
                stroke="#EC4899"
                fill="#EC4899"
                fillOpacity={0.4}
              />
              <Radar
                name="Customer Rating Score"
                dataKey="ratingScore"
                stroke="#6366F1"
                fill="#6366F1"
                fillOpacity={0.2}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Brand Sentiment Mini List */}
      <div className="mt-4 pt-4 border-t border-gray-800 space-y-2">
        {brandOverview?.map((b) => (
          <div key={b.brand} className="flex items-center justify-between text-xs">
            <span className="font-semibold text-gray-200">{b.brand}</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 text-amber-400">
                <Star className="h-3 w-3 fill-amber-400" />
                {b.avg_rating}
              </span>
              <span className="flex items-center gap-1 text-gray-400">
                <MessageSquare className="h-3 w-3" />
                {b.total_reviews ? b.total_reviews.toLocaleString() : '0'}
              </span>
              <span className="font-bold text-pink-400 font-mono w-12 text-right">
                {b.avg_sentiment_pct}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
