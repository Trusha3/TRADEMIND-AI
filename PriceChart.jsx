import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import StatusBadge from './StatusBadge';

const TIMEFRAMES = ['1H', '4H', '1D', '1W'];

export default function PriceChart({
  symbol,
  timeframe,
  onTimeframeChange,
  points = [],
  dataStatus = 'cached',
  statusMessage = '',
  loading = false,
  height = 300,
}) {
  const first = points[0]?.close || 0;
  const last = points[points.length - 1]?.close || 0;
  const isPositive = last >= first;
  const strokeColor = isPositive ? '#10f59b' : '#ff4d6d';
  const gradientId = `grad-${symbol}-${isPositive ? 'up' : 'down'}`;

  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <h3 className="text-base font-semibold text-white">{symbol}/USD Price Action</h3>
          <StatusBadge status={dataStatus} message={statusMessage} />
        </div>
        <div className="flex items-center gap-1 bg-navy-950/70 p-1 rounded-xl border border-slate-800">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => onTimeframeChange(tf)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                timeframe === tf
                  ? 'bg-sky-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ height }} className="flex items-center justify-center text-slate-400 text-sm">
          Loading {symbol} {timeframe} chart...
        </div>
      ) : points.length === 0 ? (
        <div style={{ height }} className="flex items-center justify-center text-slate-400 text-sm">
          No chart data available.
        </div>
      ) : (
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer>
            <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={strokeColor} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={strokeColor} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
              <XAxis
                dataKey="time_label"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                domain={['auto', 'auto']}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={68}
                tickFormatter={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v}`)}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0a1024',
                  borderColor: 'rgba(56,189,248,0.35)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
                formatter={(val) => [`$${Number(val).toLocaleString(undefined, { maximumFractionDigits: 4 })}`, 'Price']}
              />
              <Area
                type="monotone"
                dataKey="close"
                stroke={strokeColor}
                strokeWidth={2}
                fillOpacity={1}
                fill={`url(#${gradientId})`}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
      {statusMessage && (
        <p className="mt-2 text-xs text-slate-400">{statusMessage}</p>
      )}
    </div>
  );
}
