import React, { useEffect, useState } from 'react';
import { Briefcase, RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import TradeWidget from '../components/TradeModal';

export default function Portfolio() {
  const { refreshUser } = useAuth();
  const [portfolio, setPortfolio] = useState(null);
  const [coins, setCoins] = useState([]);

  const loadData = async () => {
    const [port, mkt] = await Promise.all([
      api.get('/api/trading/portfolio'),
      api.get('/api/market/coins'),
    ]);
    setPortfolio(port);
    setCoins(mkt.coins || []);
    refreshUser();
  };

  useEffect(() => {
    loadData();
  }, []);

  const closePosition = async (holding) => {
    await api.post('/api/trading/order', {
      symbol: holding.symbol,
      side: 'SELL',
      quantity: holding.quantity,
      source: 'MANUAL',
      strategy: 'Close Position',
    });
    loadData();
  };

  if (!portfolio) return <div className="text-slate-400">Loading portfolio...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-sky-400" /> Paper Portfolio
          </h2>
          <p className="text-sm text-slate-400">Live holdings, cost basis, allocation, and unrealized PnL</p>
        </div>
        <button
          onClick={loadData}
          className="p-2.5 rounded-xl bg-navy-900 border border-slate-700 text-sky-400 hover:bg-navy-800"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs text-slate-400">Total Equity</p>
          <p className="text-2xl font-bold font-mono text-white mt-1">
            ${portfolio.total_equity_usd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs text-slate-400">Available USD Cash</p>
          <p className="text-2xl font-bold font-mono text-sky-400 mt-1">
            ${portfolio.cash_usd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs text-slate-400">Unrealized PnL</p>
          <p
            className={`text-2xl font-bold font-mono mt-1 ${
              portfolio.unrealized_pnl_usd >= 0 ? 'text-[#10f59b]' : 'text-[#ff4d6d]'
            }`}
          >
            {portfolio.unrealized_pnl_usd >= 0 ? '+' : ''}$
            {portfolio.unrealized_pnl_usd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs text-slate-400">Realized PnL</p>
          <p
            className={`text-2xl font-bold font-mono mt-1 ${
              portfolio.realized_pnl_usd >= 0 ? 'text-[#10f59b]' : 'text-[#ff4d6d]'
            }`}
          >
            {portfolio.realized_pnl_usd >= 0 ? '+' : ''}$
            {portfolio.realized_pnl_usd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card rounded-2xl p-5 overflow-x-auto">
          <h3 className="text-base font-semibold text-white mb-4">Open Holdings</h3>
          {portfolio.holdings.length === 0 ? (
            <p className="text-sm text-slate-400 py-10 text-center">
              No open crypto holdings. Use the Trade Ticket to open a paper position.
            </p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-2">Asset</th>
                  <th className="py-3 px-2 text-right">Qty</th>
                  <th className="py-3 px-2 text-right">Avg Entry</th>
                  <th className="py-3 px-2 text-right">Current</th>
                  <th className="py-3 px-2 text-right">Value</th>
                  <th className="py-3 px-2 text-right">Unrealized PnL</th>
                  <th className="py-3 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {portfolio.holdings.map((h) => {
                  const up = h.unrealized_pnl_usd >= 0;
                  return (
                    <tr key={h.symbol}>
                      <td className="py-3 px-2 font-semibold text-white">
                        {h.symbol}{' '}
                        <span className="text-xs text-slate-400 font-normal">({h.allocation_pct}%)</span>
                      </td>
                      <td className="py-3 px-2 text-right font-mono">{h.quantity}</td>
                      <td className="py-3 px-2 text-right font-mono">${h.avg_buy_price.toLocaleString()}</td>
                      <td className="py-3 px-2 text-right font-mono">${h.current_price.toLocaleString()}</td>
                      <td className="py-3 px-2 text-right font-mono text-white">
                        ${h.market_value_usd.toLocaleString()}
                      </td>
                      <td
                        className={`py-3 px-2 text-right font-mono font-semibold ${
                          up ? 'text-[#10f59b]' : 'text-[#ff4d6d]'
                        }`}
                      >
                        {up ? '+' : ''}${h.unrealized_pnl_usd.toLocaleString()} ({up ? '+' : ''}
                        {h.unrealized_pnl_pct}%)
                      </td>
                      <td className="py-3 px-2 text-right">
                        <button
                          onClick={() => closePosition(h)}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-[#ff4d6d] text-xs font-semibold"
                        >
                          Close
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div>
          <TradeWidget coins={coins} onTradeSuccess={loadData} />
        </div>
      </div>
    </div>
  );
}
