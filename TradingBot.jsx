import React, { useEffect, useState } from 'react';
import { Bot, Play, Pause, Square, Zap, Save, Clock, Activity, AlertTriangle } from 'lucide-react';
import { api } from '../api/client';

const STRATEGIES = [
  { value: 'RSI_MEAN_REVERSION', label: 'RSI Mean Reversion' },
  { value: 'EMA_CROSSOVER', label: 'EMA 9/21 + MACD Crossover' },
  { value: 'MOMENTUM_BREAKOUT', label: '12-Bar Momentum Breakout' },
];

const SYMBOLS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'AVAX', 'LINK', 'DOGE', 'DOT'];
const INTERVALS = [
  { value: 30, label: '30 seconds (Default)' },
  { value: 60, label: '60 seconds (1 min)' },
  { value: 120, label: '120 seconds (2 min)' },
];

const STATUS_BADGES = {
  RUNNING: 'bg-emerald-500/15 text-[#10f59b] border-emerald-500/30',
  PAUSED: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  STOPPED: 'bg-slate-800 text-slate-400 border-slate-700',
  ERROR: 'bg-rose-500/15 text-[#ff4d6d] border-rose-500/30',
};

export default function TradingBot() {
  const [config, setConfig] = useState(null);
  const [logs, setLogs] = useState([]);
  const [saving, setSaving] = useState(false);
  const [runningTick, setRunningTick] = useState(false);
  const [message, setMessage] = useState('');

  const loadBot = async () => {
    try {
      const [cfg, logList] = await Promise.all([api.get('/api/bot/status'), api.get('/api/bot/logs')]);
      setConfig(cfg);
      setLogs(logList);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadBot();
    const timer = setInterval(loadBot, 5000);
    return () => clearInterval(timer);
  }, []);

  const saveConfig = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const updated = await api.put('/api/bot/config', {
        strategy: config.strategy,
        symbol: config.symbol,
        trade_amount_usd: Number(config.trade_amount_usd),
        timeframe: config.timeframe,
        interval_seconds: Number(config.interval_seconds),
        rsi_oversold: Number(config.rsi_oversold),
        rsi_overbought: Number(config.rsi_overbought),
        stop_loss_pct: Number(config.stop_loss_pct),
        take_profit_pct: Number(config.take_profit_pct),
      });
      setConfig(updated);
      setMessage('Bot configuration saved.');
      loadBot();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  const lifecycleAction = async (action) => {
    const updated = await api.post(`/api/bot/${action}`);
    setConfig(updated);
    loadBot();
  };

  const runTickNow = async () => {
    setRunningTick(true);
    try {
      await api.post('/api/bot/run-tick');
      await loadBot();
    } finally {
      setRunningTick(false);
    }
  };

  if (!config) return <div className="text-slate-400">Loading Trading Bot...</div>;

  const status = config.status || (config.is_running ? 'RUNNING' : 'STOPPED');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Bot className="w-6 h-6 text-sky-400" /> Autonomous Trading Bot
          </h2>
          <p className="text-sm text-slate-400">
            Background paper-trading engine — continues running on the server even when you close your browser
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={runTickNow}
            disabled={runningTick}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition disabled:opacity-50"
          >
            <Zap className="w-4 h-4" />
            {runningTick ? 'Evaluating...' : 'Run Strategy Cycle Now'}
          </button>

          {status === 'STOPPED' || status === 'ERROR' ? (
            <button
              onClick={() => lifecycleAction('start')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#10f59b] hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition"
            >
              <Play className="w-4 h-4" /> Start Bot
            </button>
          ) : null}

          {status === 'RUNNING' ? (
            <button
              onClick={() => lifecycleAction('pause')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition"
            >
              <Pause className="w-4 h-4" /> Pause
            </button>
          ) : null}

          {status === 'PAUSED' ? (
            <button
              onClick={() => lifecycleAction('resume')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#10f59b] hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition"
            >
              <Play className="w-4 h-4" /> Resume
            </button>
          ) : null}

          {status !== 'STOPPED' ? (
            <button
              onClick={() => lifecycleAction('stop')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#ff4d6d] hover:bg-rose-500 text-white font-semibold text-sm transition"
            >
              <Square className="w-4 h-4" /> Stop
            </button>
          ) : null}
        </div>
      </div>

      {/* Live Autonomous Telemetry Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Scheduler Status</span>
            <Activity className="w-4 h-4 text-sky-400" />
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
              STATUS_BADGES[status] || STATUS_BADGES.STOPPED
            }`}
          >
            {status === 'RUNNING' && <span className="w-2 h-2 rounded-full bg-[#10f59b] animate-pulse" />}
            {status}
          </span>
          <p className="text-[11px] text-slate-400 mt-1.5">Interval: {config.interval_seconds}s</p>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Completed Cycles</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold font-mono text-white">{config.execution_count ?? 0}</p>
          <p className="text-[11px] text-slate-400 mt-0.5 truncate">{config.strategy.replaceAll('_', ' ')}</p>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Latest Decision</span>
          </div>
          <p
            className={`text-xl font-bold font-mono ${
              config.last_action === 'BUY'
                ? 'text-[#10f59b]'
                : config.last_action === 'SELL'
                ? 'text-[#ff4d6d]'
                : 'text-sky-400'
            }`}
          >
            {config.last_action || 'NONE'}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5 truncate" title={config.last_reason}>
            {config.last_reason || 'No cycle run yet'}
          </p>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Last Cycle</span>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-sm font-mono font-semibold text-white mt-1">
            {config.last_run_at ? new Date(config.last_run_at).toLocaleTimeString() : '—'}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {config.last_run_at ? new Date(config.last_run_at).toLocaleDateString() : 'Pending'}
          </p>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Next Scheduled</span>
            <Clock className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-sm font-mono font-semibold text-sky-400 mt-1">
            {config.next_run_at && status === 'RUNNING'
              ? new Date(config.next_run_at).toLocaleTimeString()
              : '—'}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {status === 'RUNNING' ? 'Auto-polling every 5s' : `Bot ${status.toLowerCase()}`}
          </p>
        </div>
      </div>

      {config.last_error && (
        <div className="glass-card rounded-2xl p-4 border-rose-500/40 bg-rose-500/10 flex items-center gap-3 text-sm text-[#ff4d6d]">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{config.last_error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={saveConfig} className="glass-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-white">Strategy & Schedule Config</h3>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Strategy</label>
            <select
              value={config.strategy}
              onChange={(e) => setConfig({ ...config, strategy: e.target.value })}
              className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
            >
              {STRATEGIES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Target Pair</label>
              <select
                value={config.symbol}
                onChange={(e) => setConfig({ ...config, symbol: e.target.value })}
                className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
              >
                {SYMBOLS.map((sym) => (
                  <option key={sym} value={sym}>
                    {sym}/USD
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Timeframe</label>
              <select
                value={config.timeframe}
                onChange={(e) => setConfig({ ...config, timeframe: e.target.value })}
                className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
              >
                {['1H', '4H', '1D', '1W'].map((tf) => (
                  <option key={tf} value={tf}>
                    {tf}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Execution Interval</label>
            <select
              value={config.interval_seconds}
              onChange={(e) => setConfig({ ...config, interval_seconds: Number(e.target.value) })}
              className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
            >
              {INTERVALS.map((iv) => (
                <option key={iv.value} value={iv.value}>
                  {iv.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Order Size (USD)</label>
            <input
              type="number"
              min="50"
              step="50"
              value={config.trade_amount_usd}
              onChange={(e) => setConfig({ ...config, trade_amount_usd: e.target.value })}
              className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-mono text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">RSI Oversold</label>
              <input
                type="number"
                value={config.rsi_oversold}
                onChange={(e) => setConfig({ ...config, rsi_oversold: e.target.value })}
                className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">RSI Overbought</label>
              <input
                type="number"
                value={config.rsi_overbought}
                onChange={(e) => setConfig({ ...config, rsi_overbought: e.target.value })}
                className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-mono text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Stop-Loss (%)</label>
              <input
                type="number"
                step="0.5"
                value={config.stop_loss_pct}
                onChange={(e) => setConfig({ ...config, stop_loss_pct: e.target.value })}
                className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Take-Profit (%)</label>
              <input
                type="number"
                step="0.5"
                value={config.take_profit_pct}
                onChange={(e) => setConfig({ ...config, take_profit_pct: e.target.value })}
                className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-mono text-white"
              />
            </div>
          </div>

          {message && <p className="text-xs text-sky-400">{message}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-sky-500/30 text-sky-400 font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </form>

        <div className="lg:col-span-2 glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-white">Real-Time Bot Execution Logs</h3>
            <span className="text-xs text-slate-400">Live updates every 5s</span>
          </div>
          {logs.length === 0 ? (
            <p className="text-sm text-slate-400 py-12 text-center">
              No bot activity yet. Click "Start Bot" for autonomous cycles or "Run Strategy Cycle Now".
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-navy-950/70 border border-slate-800/80 flex items-start justify-between gap-3 text-xs"
                >
                  <div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded font-mono font-semibold mr-2 ${
                        log.action === 'BUY'
                          ? 'bg-emerald-500/15 text-[#10f59b]'
                          : log.action === 'SELL'
                          ? 'bg-rose-500/15 text-[#ff4d6d]'
                          : log.action === 'PAUSE'
                          ? 'bg-amber-500/15 text-amber-400'
                          : 'bg-sky-500/15 text-sky-400'
                      }`}
                    >
                      {log.action}
                    </span>
                    <span className="text-slate-200">{log.message}</span>
                  </div>
                  <span className="text-slate-500 font-mono shrink-0">
                    {new Date(log.created_at).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
