import React, { useEffect, useState } from 'react';
import { Zap, RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function AISignals() {
  const [data, setData] = useState({ signals: [], data_status: 'cached', status_message: '' });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  const loadSignals = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/signals');
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSignals();
  }, []);

  const quickTrade = async (sig) => {
    setFeedback('');
    const side = sig.signal.includes('SELL') ? 'SELL' : 'BUY';
    const qty = Number((1000 / sig.price).toFixed(5));
    try {
      const trade = await api.post('/api/trading/order', {
        symbol: sig.symbol,
        side,
        quantity: qty,
        source: 'AI_SIGNAL',
        strategy: `AI Signal (${sig.signal})`,
      });
      setFeedback(`Executed ${trade.side} ${trade.quantity} ${trade.symbol} @ $${trade.price.toLocaleString()}`);
    } catch (err) {
      setFeedback(`Order error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Zap className="w-6 h-6 text-amber-400" /> AI Technical Signals
          </h2>
          <p className="text-sm text-slate-400">
            Real-time RSI-14, EMA-9/21, and MACD confluence signals with suggested targets
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={data.data_status} message={data.status_message} />
          <button
            onClick={loadSignals}
            className="p-2.5 rounded-xl bg-navy-900 border border-slate-700 text-sky-400 hover:bg-navy-800"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {feedback && (
        <div className="glass-card rounded-xl px-4 py-3 text-sm text-sky-300 border-sky-500/40">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.signals.map((sig) => {
          const isBuy = sig.signal.includes('BUY');
          const isSell = sig.signal.includes('SELL');
          return (
            <div key={sig.symbol} className="glass-card glass-card-hover rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {sig.name} <span className="text-sm text-slate-400">({sig.symbol})</span>
                  </h3>
                  <p className="text-xs font-mono text-slate-400">
                    Price: ${sig.price.toLocaleString()} ({sig.change_24h_pct >= 0 ? '+' : ''}
                    {sig.change_24h_pct}%)
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    isBuy
                      ? 'bg-emerald-500/15 text-[#10f59b] border border-emerald-500/30'
                      : isSell
                      ? 'bg-rose-500/15 text-[#ff4d6d] border border-rose-500/30'
                      : 'bg-slate-800 text-slate-300 border border-slate-700'
                  }`}
                >
                  {sig.signal} · {sig.confidence}%
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center bg-navy-950/70 rounded-xl p-3 border border-slate-800/80 text-xs">
                <div>
                  <p className="text-slate-400">RSI (14)</p>
                  <p className="font-mono font-semibold text-white mt-0.5">{sig.rsi}</p>
                </div>
                <div>
                  <p className="text-slate-400">Trend</p>
                  <p
                    className={`font-semibold mt-0.5 ${
                      sig.trend === 'BULLISH' ? 'text-[#10f59b]' : 'text-[#ff4d6d]'
                    }`}
                  >
                    {sig.trend}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Target</p>
                  <p className="font-mono text-[#10f59b] mt-0.5">${sig.target_price.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-slate-400">Stop</p>
                  <p className="font-mono text-[#ff4d6d] mt-0.5">${sig.stop_loss.toLocaleString()}</p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{sig.rationale}</p>

              <button
                onClick={() => quickTrade(sig)}
                className="w-full py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 border border-sky-500/30 text-xs font-semibold transition"
              >
                Paper {isSell ? 'Sell' : 'Buy'} $1,000 {sig.symbol}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
