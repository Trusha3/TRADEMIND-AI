import React from 'react';

const STATUS_MAP = {
  live: {
    label: 'LIVE FEED',
    classes: 'bg-emerald-500/15 text-[#10f59b] border-emerald-500/30',
    dot: 'bg-[#10f59b] animate-pulse',
  },
  cached: {
    label: 'CACHED',
    classes: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    dot: 'bg-sky-400',
  },
  delayed: {
    label: 'DELAYED',
    classes: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    dot: 'bg-amber-400',
  },
  unavailable: {
    label: 'SIMULATED / OFFLINE',
    classes: 'bg-rose-500/15 text-[#ff4d6d] border-rose-500/30',
    dot: 'bg-[#ff4d6d]',
  },
};

export default function StatusBadge({ status = 'cached', message = '' }) {
  const cfg = STATUS_MAP[status] || STATUS_MAP.cached;
  return (
    <div
      title={message || cfg.label}
      className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-medium border ${cfg.classes}`}
    >
      <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
      <span>{cfg.label}</span>
    </div>
  );
}
