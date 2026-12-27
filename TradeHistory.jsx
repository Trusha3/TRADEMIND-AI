import React, { useEffect, useState } from 'react';
import { History, Download } from 'lucide-react';
import { api } from '../api/client';

export default function TradeHistory() {
  const [trades, setTrades] = useState([]);
  const [sideFilter, setSideFilter] = useState('ALL');
  const [symbolFilter, setSymbolFilter] = useState('');

  const loadHistory = async () => {
    const params = new URLSearchParams();
    if (sideFilter !== 'ALL') params.set('side', sideFilter);
    if (symbolFilter.trim()) params.set('symbol', symbolFilter.trim().toUpperCase());
    const res = await api.get(`/api/trading/history?${params.toString()}`);
    setTrades(res);
  };

  useEffect(() => {
    loadHistory();
  }, [sideFilter, symbolFilter]);

  const exportCsv = () => {
    const headers = ['ID', 'Timestamp', 'Symbol', 'Side', 'Quantity', 'Price', 'TotalUSD', 'FeeUSD', 'RealizedPnL', 'Source', 'Strategy'];
    const rows = trades.map((t) => [
      t.id,
      t.created_at,
      t.symbol,
      t.side,
      t.quantity,
      t.price,
      t.total_usd,
      t.fee_usd,
      t.realized_pnl_usd,
      t.source,
      `"${t.strategy}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'trademind-history.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <History className="w-6 h-6 text-sky-400" /> Trade History Ledger
          </h2>
          <p className="text-sm text-slate-400">Complete audit log of manual, bot, and AI-signal paper executions</p>
        </div>
        <button
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-sky-500/30 text-sm font-medium text-sky-400"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={symbolFilter}
            onChange={(e) => setSymbolFilter(e.target.value)}
            placeholder="Filter by symbol (e.g. BTC)"
            className="bg-navy-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white w-56"
          />
          <select
            value={sideFilter}
            onChange={(e) => setSideFilter(e.target.value)}
            className="bg-navy-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          >
            <option value="ALL">All Sides</option>
            <option value="BUY">BUY Only</option>
            <option value="SELL">SELL Only</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-2">Time</th>
                <th className="py-3 px-2">Asset</th>
                <th className="py-3 px-2">Side</th>
                <th className="py-3 px-2 text-right">Qty</th>
                <th className="py-3 px-2 text-right">Price</th>
                <th className="py-3 px-2 text-right">Total</th>
                <th className="py-3 px-2 text-right">Realized PnL</th>
                <th className="py-3 px-2">Strategy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {trades.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-slate-400">
                    No matching trades found.
                  </td>
                </tr>
              ) : (
                trades.map((t) => (
                  <tr key={t.id}>
                    <td className="py-3 px-2 text-xs text-slate-400 font-mono">
                      {new Date(t.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-2 font-semibold text-white">{t.symbol}</td>
                    <td
                      className={`py-3 px-2 font-bold ${
                        t.side === 'BUY' ? 'text-[#10f59b]' : 'text-[#ff4d6d]'
                      }`}
                    >
                      {t.side}
                    </td>
                    <td className="py-3 px-2 text-right font-mono">{t.quantity}</td>
                    <td className="py-3 px-2 text-right font-mono">${t.price.toLocaleString()}</td>
                    <td className="py-3 px-2 text-right font-mono text-white">${t.total_usd.toLocaleString()}</td>
                    <td
                      className={`py-3 px-2 text-right font-mono ${
                        t.realized_pnl_usd > 0
                          ? 'text-[#10f59b]'
                          : t.realized_pnl_usd < 0
                          ? 'text-[#ff4d6d]'
                          : 'text-slate-400'
                      }`}
                    >
                      {t.realized_pnl_usd !== 0 ? `$${t.realized_pnl_usd.toLocaleString()}` : '—'}
                    </td>
                    <td className="py-3 px-2 text-xs text-slate-300">{t.strategy}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
