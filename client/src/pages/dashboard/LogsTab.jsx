import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Download, Search, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateTime, formatDuration, formatVolume, formatWeight, toDisplayWeight } from '../../lib/units';

export default function LogsTab() {
  const { workouts, deleteWorkout, settings } = useApp();
  const unit = settings.unit || 'kg';
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return workouts;
    return workouts.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        (w.exercises || []).some((e) => e.exerciseName.toLowerCase().includes(q))
    );
  }, [workouts, query]);

  const exportCSV = () => {
    const rows = [['Date', 'Workout', 'Exercise', 'Set', 'Type', `Weight (${unit})`, 'Reps']];
    for (const w of workouts) {
      const dt = new Date(w.startedAt).toISOString();
      for (const ex of w.exercises || []) {
        (ex.sets || []).forEach((s, idx) => {
          if (!s.completed) return;
          rows.push([
            dt,
            `"${(w.name || '').replace(/"/g, '""')}"`,
            `"${(ex.exerciseName || '').replace(/"/g, '""')}"`,
            idx + 1,
            s.type || 'normal',
            toDisplayWeight(s.weight, unit),
            s.reps
          ]);
        });
      }
    }
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ironlog-workouts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Workout Logs</h2>
          <p className="text-xs text-slate-400 mt-0.5">{workouts.length} recorded sessions</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title or exercise..."
              className="rounded-xl bg-slate-900 border border-slate-800 pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-[#0b1120] border border-slate-800/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4 w-8" />
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Workout</th>
                <th className="py-3 px-4">Exercises</th>
                <th className="py-3 px-4">Sets</th>
                <th className="py-3 px-4">Volume</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.map((w) => {
                const isOpen = openId === w.id;
                return (
                  <React.Fragment key={w.id}>
                    <tr
                      onClick={() => setOpenId(isOpen ? null : w.id)}
                      className="hover:bg-slate-800/40 cursor-pointer"
                    >
                      <td className="py-3 px-4 text-slate-400">
                        {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </td>
                      <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                        {formatDateTime(w.startedAt)}
                      </td>
                      <td className="py-3 px-4 font-semibold text-white">{w.name}</td>
                      <td className="py-3 px-4 text-slate-300">{w.exercises?.length || 0}</td>
                      <td className="py-3 px-4 text-slate-300 tabular-nums">{w.totalSets}</td>
                      <td className="py-3 px-4 text-blue-400 font-semibold tabular-nums">
                        {formatVolume(w.totalVolume, unit)}
                      </td>
                      <td className="py-3 px-4 text-slate-300 tabular-nums">
                        {formatDuration(w.durationSeconds)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm(`Delete "${w.name}"?`)) deleteWorkout(w);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-slate-950/60">
                        <td colSpan={8} className="px-6 py-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {(w.exercises || []).map((ex, i) => (
                              <div key={i} className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 space-y-1.5">
                                <p className="text-xs font-semibold text-blue-400">{ex.exerciseName}</p>
                                {(ex.sets || [])
                                  .filter((s) => s.completed)
                                  .map((s, si) => (
                                    <p key={si} className="text-xs text-slate-300 tabular-nums">
                                      Set {si + 1}: {formatWeight(s.weight, unit)} × {s.reps}
                                    </p>
                                  ))}
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No workout logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
