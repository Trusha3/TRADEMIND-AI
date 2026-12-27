import React, { useEffect, useState } from 'react';
import { Search, RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import PriceChart from '../components/PriceChart';
import TradeWidget from '../components/TradeModal';
import StatusBadge from '../components/StatusBadge';

export default function MarketExplorer() {
  const [market, setMarket] = useState({ coins: [], data_status: 'cached', status_message: '' });
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState('BTC');
  const [timeframe, setTimeframe] = useState('1H');
  const [chart, setChart] = useState({ points: [], data_status: 'cached', status_message: '' });
  const [loadingChart, setLoadingChart] = useState(true);

  const fetchMarket = async (force = false) => {
    const res = await api.get(`/api/market/coins${force ? '?refresh=true' : ''}`);
    setMarket(res);
  };

  const fetchChart = async (sym, tf) => {
    setLoadingChart(true);
    try {
      const res = await api.get(`/api/market/history/${sym}?timeframe=${tf}`);
      setChart(res);
    } finally {
      setLoadingChart(false);
    }
  };

  useEffect(() => {
    fetchMarket();
  }, []);

  useEffect(() => {
    fetchChart(selected, timeframe);
  }, [selected, timeframe]);

  const filtered = market.coins.filter(
    (c) =>
      c.symbol.toLowerCase().includes(search.toLowerCase()) ||
      c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Market Explorer</h2>
          <p className="text-sm text-slate-400">Live cryptocurrency prices, volume, market cap & interactive charts</p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={market.data_status} message={market.status_message} />
          <button
            onClick={() => fetchMarket(true)}
            className="p-2.5 rounded-xl bg-navy-900 border border-slate-700 text-sky-400 hover:bg-navy-800"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <PriceChart
            symbol={selected}
            timeframe={timeframe}
            onTimeframeChange={setTimeframe}
            points={chart.points}
            dataStatus={chart.data_status}
            statusMessage={chart.status_message}
            loading={loadingChart}
            height={300}
          />
        </div>
        <div>
          <TradeWidget coins={market.coins} selectedSymbol={selected} />
        </div>
      </div>

      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search BTC, Ethereum, SOL..."
            className="w-full bg-navy-950 border border-slate-700 rounded-xl pl-10 pr-3 py-2 text-sm text-white focus:outline-none focus:border-sky-400"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-3">Asset</th>
                <th className="py-3 px-3 text-right">Price</th>
                <th className="py-3 px-3 text-right">24h Change</th>
                <th className="py-3 px-3 text-right">24h High / Low</th>
                <th className="py-3 px-3 text-right">24h Volume</th>
                <th className="py-3 px-3 text-right">Market Cap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map((coin) => {
                const up = coin.change_24h_pct >= 0;
                return (
                  <tr
                    key={coin.symbol}
                    onClick={() => setSelected(coin.symbol)}
                    className={`cursor-pointer transition hover:bg-sky-500/5 ${
                      selected === coin.symbol ? 'bg-sky-500/10' : ''
                    }`}
                  >
                    <td className="py-3 px-3 font-medium text-white">
                      {coin.name} <span className="text-xs text-slate-400 ml-1">{coin.symbol}</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-white">
                      ${coin.price.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono font-semibold ${
                        up ? 'text-[#10f59b]' : 'text-[#ff4d6d]'
                      }`}
                    >
                      {up ? '+' : ''}
                      {coin.change_24h_pct.toFixed(2)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs text-slate-400">
                      ${coin.high_24h.toLocaleString()} / ${coin.low_24h.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-300">
                      ${(coin.volume_24h / 1e6).toFixed(1)}M
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-300">
                      ${(coin.market_cap / 1e9).toFixed(2)}B
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
