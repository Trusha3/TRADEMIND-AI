import React, { useEffect, useState } from 'react';
import { ShieldAlert, Save } from 'lucide-react';
import { api } from '../api/client';

export default function RiskManagement() {
  const [risk, setRisk] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    Promise.all([api.get('/api/risk/settings'), api.get('/api/trading/portfolio')]).then(
      ([r, p]) => {
        setRisk(r);
        setPortfolio(p);
      }
    );
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSavedMsg('');
    const updated = await api.put('/api/risk/settings', {
      max_position_pct: Number(risk.max_position_pct),
      max_daily_loss_pct: Number(risk.max_daily_loss_pct),
      default_stop_loss_pct: Number(risk.default_stop_loss_pct),
      default_take_profit_pct: Number(risk.default_take_profit_pct),
      max_open_positions: Number(risk.max_open_positions),
      enforce_risk_checks: Boolean(risk.enforce_risk_checks),
    });
    setRisk(updated);
    setSavedMsg('Risk controls updated and enforced on all paper orders.');
  };

  if (!risk || !portfolio) return <div className="text-slate-400">Loading Risk Management...</div>;

  const equity = portfolio.total_equity_usd;
  const maxPosUsd = equity * (risk.max_position_pct / 100);
  const maxDailyLossUsd = equity * (risk.max_daily_loss_pct / 100);
  const rrRatio = (risk.default_take_profit_pct / Math.max(risk.default_stop_loss_pct, 0.1)).toFixed(2);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-amber-400" /> Risk Management Guardrails
        </h2>
        <p className="text-sm text-slate-400">
          Automated pre-trade risk enforcement for manual orders and the Trading Bot
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleSave} className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Guardrail Parameters</h3>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={risk.enforce_risk_checks}
                onChange={(e) => setRisk({ ...risk, enforce_risk_checks: e.target.checked })}
                className="accent-sky-400 w-4 h-4"
              />
              Enforce Pre-Trade Checks
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Max Position Size (%)</label>
              <input
                type="number"
                min="1"
                max="100"
                step="1"
                value={risk.max_position_pct}
                onChange={(e) => setRisk({ ...risk, max_position_pct: e.target.value })}
                className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Max Daily Loss (%)</label>
              <input
                type="number"
                min="0.5"
                max="100"
                step="0.5"
                value={risk.max_daily_loss_pct}
                onChange={(e) => setRisk({ ...risk, max_daily_loss_pct: e.target.value })}
                className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Default Stop-Loss (%)</label>
              <input
                type="number"
                min="0.5"
                max="50"
                step="0.5"
                value={risk.default_stop_loss_pct}
                onChange={(e) => setRisk({ ...risk, default_stop_loss_pct: e.target.value })}
                className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Default Take-Profit (%)</label>
              <input
                type="number"
                min="0.5"
                max="200"
                step="0.5"
                value={risk.default_take_profit_pct}
                onChange={(e) => setRisk({ ...risk, default_take_profit_pct: e.target.value })}
                className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-mono text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Max Simultaneous Open Positions</label>
            <input
              type="number"
              min="1"
              max="50"
              value={risk.max_open_positions}
              onChange={(e) => setRisk({ ...risk, max_open_positions: e.target.value })}
              className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-mono text-white"
            />
          </div>

          {savedMsg && <p className="text-xs text-[#10f59b]">{savedMsg}</p>}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" /> Save Risk Policy
          </button>
        </form>

        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-white">Live Position & Risk Calculator</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between p-3 rounded-xl bg-navy-950/70 border border-slate-800">
              <span className="text-slate-400">Current Portfolio Equity</span>
              <span className="font-mono text-white font-semibold">${equity.toLocaleString()}</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-navy-950/70 border border-slate-800">
              <span className="text-slate-400">Max Capital Per Asset ({risk.max_position_pct}%)</span>
              <span className="font-mono text-sky-400 font-semibold">${maxPosUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-navy-950/70 border border-slate-800">
              <span className="text-slate-400">Daily Loss Circuit Breaker</span>
              <span className="font-mono text-[#ff4d6d] font-semibold">-${maxDailyLossUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-navy-950/70 border border-slate-800">
              <span className="text-slate-400">Implied Risk : Reward Ratio</span>
              <span className="font-mono text-[#10f59b] font-semibold">1 : {rrRatio}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
