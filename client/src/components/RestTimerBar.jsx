import React, { useEffect } from 'react';
import { Minus, Plus, Timer, X } from 'lucide-react';
import { formatClock } from '../lib/units';

export default function RestTimerBar({ remaining, total, onAdjust, onSkip }) {
  useEffect(() => {
    if (remaining === 0 && typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([150, 80, 150]);
    }
  }, [remaining]);

  if (remaining <= 0) return null;

  const pct = total > 0 ? Math.min(100, Math.round((remaining / total) * 100)) : 0;

  return (
    <div className="fixed bottom-safe left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md rounded-2xl bg-slate-900 border border-blue-500/40 shadow-2xl shadow-blue-950/60 overflow-hidden">
      <div className="h-1 bg-slate-800">
        <div
          className="h-full bg-blue-500 transition-all duration-1000 ease-linear"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex items-center justify-between px-3.5 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
            <Timer className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">Rest Timer</p>
            <p className="text-lg font-bold tabular-nums text-white leading-tight">{formatClock(remaining)}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onAdjust(-15)}
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 inline-flex items-center gap-0.5"
          >
            <Minus className="w-3 h-3" /> 15s
          </button>
          <button
            onClick={() => onAdjust(15)}
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 inline-flex items-center gap-0.5"
          >
            <Plus className="w-3 h-3" /> 15s
          </button>
          <button
            onClick={onSkip}
            className="rounded-lg bg-blue-600/20 text-blue-300 px-2.5 py-1.5 text-xs font-semibold hover:bg-blue-600/30 inline-flex items-center gap-1"
          >
            Skip <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
