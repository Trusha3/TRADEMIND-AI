import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Bot,
  Zap,
  RefreshCw,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import PriceChart from '../components/PriceChart';
import TradeWidget from '../components/TradeModal';

export default function Dashboard() {
  const { refreshUser } = useAuth();
  const [portfolio, setPortfolio] = useState(null);
  const [market, setMarket] = useState({ coins: [], data_status: 'cached', status_message: '' });
  const [bot, setBot] = useState(null);
  const [signals, setSignals] = useState([]);
  const [trades, setTrades] = useState([]);
  const [chartSymbol, setChartSymbol] = useState('BTC');
  const [timeframe, setTimeframe] = useState('1H');
  const [chartData, setChartData] = useState({ points: [], data_status: 'cached', status_message: '' });
  const [chartLoading, setChartLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAll = async (forceMarket = false) => {
    setRefreshing(true);
    try {
      const [portRes, mktRes, botRes, sigRes, trdRes] = await Promise.all([
        api.get('/api/trading/portfolio'),
        api.get(`/api/market/coins${forceMarket ? '?refresh=true' : ''}`),
        api.get('/api/bot/status'),
        api.get('/api/signals'),
        api.get('/api/trading/history?limit=5'),
      ]);
      setPortfolio(portRes);
      setMarket(mktRes);
      setBot(botRes);
      setSignals(sigRes.signals || []);
      setTrades(trdRes);
      refreshUser();
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  const loadChart = async (sym, tf) => {
    setChartLoading(true);
    try {
      const res = await api.get(`/api/market/history/${sym}?timeframe=${tf}`);
      setChartData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setChartLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    const timer = setInterval(() => loadAll(false), 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadChart(chartSymbol, timeframe);
  }, [chartSymbol, timeframe]);

  const pnlPositive = (portfolio?.total_pnl_usd ?? 0) >= 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Command Dashboard</h2>
          <p className="text-sm text-slate-400">
            Real-time market overview, paper portfolio, and AI trading signals
          </p>
        </div>
        <button
          onClick={() => loadAll(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-sky-500/30 text-sm font-medium text-sky-400 transition"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh Market
        </button>
      </div>

      {/* Beginner Guidance Banner */}
      <div className="glass-card rounded-2xl p-4 border-sky-500/30 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <p className="text-sm text-slate-200">
            New to crypto trading? Ask the <strong className="text-white">AI Assistant</strong> to understand the market,
            learn trading basics, and explore how TradeMind AI works.
          </p>
        </div>
        <Link
          to="/ai-assistant"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition shrink-0"
        >
          Ask AI Assistant <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-card glass-card-hover rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Total Equity</span>
            <Wallet className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-bold font-mono text-white">
            ${(portfolio?.total_equity_usd ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Cash: ${(portfolio?.cash_usd ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>

        <div className="glass-card glass-card-hover rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Total Return (PnL)</span>
            {pnlPositive ? (
              <TrendingUp className="w-4 h-4 text-[#10f59b]" />
            ) : (
              <TrendingDown className="w-4 h-4 text-[#ff4d6d]" />
            )}
          </div>
          <p className={`text-2xl font-bold font-mono ${pnlPositive ? 'text-[#10f59b]' : 'text-[#ff4d6d]'}`}>
            {pnlPositive ? '+' : ''}
            ${(portfolio?.total_pnl_usd ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <p className={`text-xs font-mono mt-1 ${pnlPositive ? 'text-[#10f59b]' : 'text-[#ff4d6d]'}`}>
            {pnlPositive ? '+' : ''}
            {(portfolio?.total_pnl_pct ?? 0).toFixed(2)}% vs initial
          </p>
        </div>

        <div className="glass-card glass-card-hover rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Trading Bot</span>
            <Bot className="w-4 h-4 text-sky-400" />
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                bot?.status === 'RUNNING'
                  ? 'bg-[#10f59b] animate-pulse'
                  : bot?.status === 'PAUSED'
                  ? 'bg-amber-400'
                  : 'bg-slate-500'
              }`}
            />
            <p className="text-xl font-bold text-white">{bot?.status || 'STOPPED'}</p>
          </div>
          <p className="text-xs text-slate-400 mt-1 truncate">
            {bot?.strategy?.replaceAll('_', ' ')} ({bot?.symbol}) · {bot?.execution_count ?? 0} cycles
          </p>
        </div>

        <div className="glass-card glass-card-hover rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Open Positions</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold font-mono text-white">
            {portfolio?.holdings?.length ?? 0}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Holdings: ${(portfolio?.holdings_value_usd ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      {/* Market Ticker Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {market.coins.slice(0, 4).map((coin) => {
          const up = coin.change_24h_pct >= 0;
          const active = chartSymbol === coin.symbol;
          return (
            <button
              key={coin.symbol}
              onClick={() => setChartSymbol(coin.symbol)}
              className={`text-left glass-card rounded-2xl p-4 transition border ${
                active ? 'border-sky-400 bg-sky-500/10' : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">{coin.symbol}</span>
                <span className={`text-xs font-mono font-semibold ${up ? 'text-[#10f59b]' : 'text-[#ff4d6d]'}`}>
                  {up ? '+' : ''}
                  {coin.change_24h_pct.toFixed(2)}%
                </span>
              </div>
              <p className="text-lg font-mono font-semibold text-white mt-1">
                ${coin.price.toLocaleString(undefined, { maximumFractionDigits: 4 })}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{coin.name}</p>
            </button>
          );
        })}
      </div>

      {/* Chart + Quick Trade Ticket */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <PriceChart
            symbol={chartSymbol}
            timeframe={timeframe}
            onTimeframeChange={setTimeframe}
            points={chartData.points}
            dataStatus={chartData.data_status}
            statusMessage={chartData.status_message}
            loading={chartLoading}
            height={320}
          />
        </div>
        <div>
          <TradeWidget
            coins={market.coins}
            selectedSymbol={chartSymbol}
            onTradeSuccess={() => loadAll()}
          />
        </div>
      </div>

      {/* Bottom: Top AI Signals + Recent Trades */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-white">Top AI Signals</h3>
            <Link to="/ai-signals" className="text-xs text-sky-400 hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-3">
            {signals.slice(0, 4).map((sig) => (
              <div
                key={sig.symbol}
                className="flex items-center justify-between p-3 rounded-xl bg-navy-950/60 border border-slate-800/80"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{sig.symbol}</span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                        sig.signal.includes('BUY')
                          ? 'bg-emerald-500/15 text-[#10f59b]'
                          : sig.signal.includes('SELL')
                          ? 'bg-rose-500/15 text-[#ff4d6d]'
                          : 'bg-slate-700/60 text-slate-300'
                      }`}
                    >
                      {sig.signal}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    RSI {sig.rsi} · Confidence {sig.confidence}%
                  </p>
                </div>
                <div className="text-right font-mono text-xs">
                  <p className="text-white">${sig.price.toLocaleString()}</p>
                  <p className="text-sky-400">Target ${sig.target_price.toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-white">Recent Paper Trades</h3>
            <Link to="/trade-history" className="text-xs text-sky-400 hover:underline flex items-center gap-1">
              Full Ledger <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {trades.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              No trades yet. Execute a paper order or start the Trading Bot!
            </p>
          ) : (
            <div className="space-y-2.5">
              {trades.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-navy-950/60 border border-slate-800/80 text-sm"
                >
                  <div>
                    <span
                      className={`font-bold mr-2 ${
                        t.side === 'BUY' ? 'text-[#10f59b]' : 'text-[#ff4d6d]'
                      }`}
                    >
                      {t.side}
                    </span>
                    <span className="font-semibold text-white">
                      {t.quantity} {t.symbol}
                    </span>
                    <p className="text-xs text-slate-400">{t.strategy}</p>
                  </div>
                  <div className="text-right font-mono text-xs">
                    <p className="text-white">${t.total_usd.toLocaleString()}</p>
                    <p className="text-slate-400">@ ${t.price.toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
