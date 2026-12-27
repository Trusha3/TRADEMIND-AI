import React, { useState } from 'react';
import { api } from '../api/client';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function TradeWidget({ coins = [], selectedSymbol = 'BTC', onTradeSuccess }) {
  const [symbol, setSymbol] = useState(selectedSymbol);
  const [side, setSide] = useState('BUY');
  const [quantity, setQuantity] = useState('0.05');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const activeCoin = coins.find((c) => c.symbol === symbol) || coins[0];
  const price = activeCoin?.price || 0;
  const qtyNum = parseFloat(quantity) || 0;
  const estTotal = qtyNum * price;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    if (qtyNum <= 0) {
      setFeedback({ type: 'error', text: 'Enter a valid quantity greater than 0.' });
      return;
    }
    setSubmitting(true);
    try {
      const trade = await api.post('/api/trading/order', {
        symbol,
        side,
        quantity: qtyNum,
        source: 'MANUAL',
        strategy: 'Manual Paper Order',
      });
      setFeedback({
        type: 'success',
        text: `${trade.side} ${trade.quantity} ${trade.symbol} @ $${trade.price.toLocaleString()} executed!`,
      });
      if (onTradeSuccess) onTradeSuccess(trade);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-white">Paper Trade Ticket</h3>
        <span className="text-xs font-mono text-sky-400">0.1% Sim Fee</span>
      </div>

      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-navy-950/80 border border-slate-800">
        <button
          type="button"
          onClick={() => setSide('BUY')}
          className={`py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-1 transition ${
            side === 'BUY'
              ? 'bg-[#10f59b] text-slate-950'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ArrowUpRight className="w-4 h-4" /> BUY
        </button>
        <button
          type="button"
          onClick={() => setSide('SELL')}
          className={`py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-1 transition ${
            side === 'SELL'
              ? 'bg-[#ff4d6d] text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ArrowDownRight className="w-4 h-4" /> SELL
        </button>
      </div>

      <div>
        <label className="block text-xs text-slate-400 mb-1">Asset</label>
        <select
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
          className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400"
        >
          {coins.map((c) => (
            <option key={c.symbol} value={c.symbol}>
              {c.symbol} — {c.name} (${c.price.toLocaleString()})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs text-slate-400 mb-1">Quantity ({symbol})</label>
        <input
          type="number"
          step="any"
          min="0"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-sky-400"
        />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-400 bg-navy-950/60 rounded-xl px-3 py-2.5 border border-slate-800/80">
        <span>Estimated Value</span>
        <span className="font-mono text-white font-semibold">
          ${estTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      </div>

      {feedback && (
        <div
          className={`text-xs rounded-xl px-3 py-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-[#10f59b]'
              : 'bg-rose-500/10 border-rose-500/30 text-[#ff4d6d]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className={`w-full py-2.5 rounded-xl font-semibold text-sm transition disabled:opacity-50 ${
          side === 'BUY'
            ? 'bg-[#10f59b] hover:bg-emerald-400 text-slate-950'
            : 'bg-[#ff4d6d] hover:bg-rose-500 text-white'
        }`}
      >
        {submitting ? 'Executing...' : `${side} ${symbol} (Paper)`}
      </button>
    </form>
  );
}
