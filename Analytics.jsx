import React, { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../api/client';

const COLORS = ['#38bdf8', '#10f59b', '#a855f7', '#f59e0b', '#ff4d6d', '#6366f1'];

export default function Analytics() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/api/analytics/summary').then(setData).catch(console.error);
  }, []);

  if (!data) return <div className="text-slate-400">Loading analytics...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-sky-400" /> Performance Analytics
        </h2>
        <p className="text-sm text-slate-400">
          Equity curve, win rate, profit factor, drawdown, and strategy attribution
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400">Win Rate</p>
          <p className="text-2xl font-bold font-mono text-[#10f59b] mt-1">{data.win_rate_pct}%</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400">Profit Factor</p>
          <p className="text-2xl font-bold font-mono text-white mt-1">{data.profit_factor}</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400">Max Drawdown</p>
          <p className="text-2xl font-bold font-mono text-[#ff4d6d] mt-1">-{data.max_drawdown_pct}%</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400">Total Trades</p>
          <p className="text-2xl font-bold font-mono text-white mt-1">{data.total_trades}</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400">Traded Volume</p>
          <p className="text-2xl font-bold font-mono text-sky-400 mt-1">
            ${data.total_volume_usd.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card rounded-2xl p-5">
          <h3 className="text-base font-semibold text-white mb-4">Paper Equity Curve</h3>
          <div style={{ width: '100%', height: 290 }}>
            <ResponsiveContainer>
              <AreaChart data={data.equity_curve}>
                <defs>
                  <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(1)}k`}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0a1024', borderColor: '#38bdf8', borderRadius: 12 }}
                  formatter={(v) => [`$${Number(v).toLocaleString()}`, 'Equity']}
                />
                <Area type="monotone" dataKey="equity" stroke="#38bdf8" strokeWidth={2} fill="url(#eqGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h3 className="text-base font-semibold text-white mb-4">Portfolio Allocation</h3>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={data.allocation}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                >
                  {data.allocation.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0a1024', borderColor: '#38bdf8', borderRadius: 12 }}
                  formatter={(v) => `$${Number(v).toLocaleString()}`}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {data.allocation.map((item, idx) => (
              <span key={item.name} className="text-xs text-slate-300 flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                />
                {item.name}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-5">
        <h3 className="text-base font-semibold text-white mb-3">Strategy Breakdown</h3>
        {data.strategy_breakdown.length === 0 ? (
          <p className="text-sm text-slate-400">No strategy trades recorded yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {data.strategy_breakdown.map((st) => (
              <div key={st.strategy} className="p-4 rounded-xl bg-navy-950/70 border border-slate-800">
                <p className="text-sm font-semibold text-white">{st.strategy}</p>
                <p className="text-xs text-slate-400 mt-1">{st.trades} executions</p>
                <p
                  className={`text-sm font-mono font-semibold mt-1 ${
                    st.realized_pnl >= 0 ? 'text-[#10f59b]' : 'text-[#ff4d6d]'
                  }`}
                >
                  Realized: {st.realized_pnl >= 0 ? '+' : ''}${st.realized_pnl.toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
