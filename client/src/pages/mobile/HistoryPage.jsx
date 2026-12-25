import React, { useMemo, useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, Clock, Dumbbell, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateShort, formatDuration, formatVolume, formatWeight } from '../../lib/units';

const RANGES = [
  { id: 'day', label: 'Today' },
  { id: 'week', label: '7 Days' },
  { id: 'month', label: '30 Days' },
  { id: 'all', label: 'All Time' }
];

export default function HistoryPage() {
  const { workouts, deleteWorkout, settings } = useApp();
  const unit = settings.unit || 'kg';
  const [range, setRange] = useState('month');
  const [expandedId, setExpandedId] = useState(null);

  const filtered = useMemo(() => {
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    return workouts.filter((w) => {
      if (range === 'day') return w.startedAt >= startOfToday.getTime();
      if (range === 'week') return w.startedAt >= now - 7 * 86400000;
      if (range === 'month') return w.startedAt >= now - 30 * 86400000;
      return true;
    });
  }, [workouts, range]);

  const summary = useMemo(() => {
    return filtered.reduce(
      (acc, w) => ({
        workouts: acc.workouts + 1,
        volume: acc.volume + (w.totalVolume || 0),
        sets: acc.sets + (w.totalSets || 0)
      }),
      { workouts: 0, volume: 0, sets: 0 }
    );
  }, [filtered]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-slate-900 p-1 border border-slate-800">
        {RANGES.map((r) => (
          <button
            key={r.id}
            onClick={() => setRange(r.id)}
            className={`rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
              range === r.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">Workouts</p>
          <p className="text-lg font-bold text-white mt-0.5 tabular-nums">{summary.workouts}</p>
        </div>
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">Volume</p>
          <p className="text-lg font-bold text-blue-400 mt-0.5 tabular-nums truncate">
            {formatVolume(summary.volume, unit)}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">Sets</p>
          <p className="text-lg font-bold text-emerald-400 mt-0.5 tabular-nums">{summary.sets}</p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
          <p className="text-sm font-medium text-slate-300">No workouts logged in this period</p>
          <p className="text-xs text-slate-500 mt-1">Completed workouts appear here and sync automatically.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((w) => {
            const isOpen = expandedId === w.id;
            return (
              <div
                key={w.id}
                className="rounded-2xl bg-slate-900/80 border border-slate-800/90 overflow-hidden"
              >
                <button
                  onClick={() => setExpandedId(isOpen ? null : w.id)}
                  className="w-full p-4 text-left space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">{w.name}</h3>
                      <p className="text-xs text-slate-400 inline-flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3" /> {formatDateShort(w.startedAt)}
                      </p>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {formatDuration(w.durationSeconds)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Dumbbell className="w-3.5 h-3.5 text-slate-400" />
                      {formatVolume(w.totalVolume, unit)}
                    </span>
                    <span className="text-slate-400">{w.totalSets} sets</span>
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-slate-800 px-4 py-3 space-y-3 bg-slate-950/40">
                    {w.notes && <p className="text-xs text-slate-400 italic">{w.notes}</p>}
                    {(w.exercises || []).map((ex, i) => {
                      const doneSets = (ex.sets || []).filter((s) => s.completed);
                      return (
                        <div key={i} className="space-y-1">
                          <p className="text-xs font-semibold text-blue-400">{ex.exerciseName}</p>
                          <div className="space-y-0.5">
                            {doneSets.map((s, si) => (
                              <p key={si} className="text-xs text-slate-300 tabular-nums">
                                Set {si + 1}: {formatWeight(s.weight, unit)} × {s.reps} reps
                                {s.type && s.type !== 'normal' ? ` (${s.type})` : ''}
                              </p>
                            ))}
                            {doneSets.length === 0 && (
                              <p className="text-xs text-slate-500">No completed sets</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <div className="pt-2 border-t border-slate-800/70 flex justify-end">
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete "${w.name}" from history?`)) {
                            deleteWorkout(w);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete Workout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
