import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, RefreshCw, Scale, Target, Timer } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateTime, formatVolume } from '../../lib/units';
import DataTransferCard from '../../components/DataTransferCard';

export default function ProfilePage() {
  const { workouts, settings, updateSettings, syncState, syncNow } = useApp();
  const unit = settings.unit || 'kg';

  const stats = useMemo(() => {
    const now = Date.now();
    const weekAgo = now - 7 * 86400000;
    let weekWorkouts = 0;
    let totalVolume = 0;
    for (const w of workouts) {
      totalVolume += w.totalVolume || 0;
      if (w.startedAt >= weekAgo) weekWorkouts += 1;
    }
    return { totalWorkouts: workouts.length, weekWorkouts, totalVolume };
  }, [workouts]);

  const goalPct = Math.min(100, Math.round((stats.weekWorkouts / (settings.weeklyGoal || 4)) * 100));

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-br from-blue-600/20 via-slate-900 to-slate-900 border border-blue-500/25 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-blue-300 font-medium">Weekly Goal Progress</p>
            <p className="text-2xl font-bold text-white mt-0.5">
              {stats.weekWorkouts} / {settings.weeklyGoal || 4} workouts
            </p>
          </div>
          <Target className="w-8 h-8 text-blue-400/80" />
        </div>
        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
          <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${goalPct}%` }} />
        </div>
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="rounded-xl bg-slate-950/60 p-2.5">
            <p className="text-[10px] uppercase tracking-wider text-slate-400">All-Time Workouts</p>
            <p className="text-base font-bold text-white">{stats.totalWorkouts}</p>
          </div>
          <div className="rounded-xl bg-slate-950/60 p-2.5">
            <p className="text-[10px] uppercase tracking-wider text-slate-400">Total Volume</p>
            <p className="text-base font-bold text-white">{formatVolume(stats.totalVolume, unit)}</p>
          </div>
        </div>
      </div>

      <Link
        to="/dashboard"
        className="flex items-center justify-between rounded-2xl bg-slate-900 border border-slate-800 hover:border-blue-500/50 p-4 transition"
      >
        <div>
          <p className="text-sm font-semibold text-white">Open Self-Hosted Dashboard</p>
          <p className="text-xs text-slate-400 mt-0.5">
            Charts, 1RM progression, muscle splits, heatmap & CSV/JSON export
          </p>
        </div>
        <ArrowUpRight className="w-5 h-5 text-blue-400 shrink-0" />
      </Link>

      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 divide-y divide-slate-800/80">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2.5">
            <Scale className="w-4 h-4 text-slate-400" />
            <div>
              <p className="text-sm font-medium text-white">Weight Unit</p>
              <p className="text-xs text-slate-400">Stored canonically, displayed in {unit}</p>
            </div>
          </div>
          <div className="flex rounded-xl bg-slate-950 border border-slate-800 p-0.5">
            {['kg', 'lbs'].map((u) => (
              <button
                key={u}
                onClick={() => updateSettings({ unit: u })}
                className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase cursor-pointer ${
                  unit === u ? 'bg-blue-600 text-white' : 'text-slate-400'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2.5">
            <Timer className="w-4 h-4 text-slate-400" />
            <div>
              <p className="text-sm font-medium text-white">Default Rest Timer</p>
              <p className="text-xs text-slate-400">Auto-starts when checking off a set</p>
            </div>
          </div>
          <select
            value={settings.defaultRestSeconds || 90}
            onChange={(e) => updateSettings({ defaultRestSeconds: Number(e.target.value) })}
            className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white"
          >
            {[30, 45, 60, 90, 120, 150, 180].map((sec) => (
              <option key={sec} value={sec}>
                {sec}s
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2.5">
            <Target className="w-4 h-4 text-slate-400" />
            <div>
              <p className="text-sm font-medium text-white">Weekly Workout Goal</p>
              <p className="text-xs text-slate-400">Sessions per week</p>
            </div>
          </div>
          <select
            value={settings.weeklyGoal || 4}
            onChange={(e) => updateSettings({ weeklyGoal: Number(e.target.value) })}
            className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white"
          >
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n} / wk
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-white">Self-Hosted Server Sync</p>
          <p className="text-xs text-slate-400 mt-0.5">
            {syncState.lastSyncAt ? `Last synced ${formatDateTime(syncState.lastSyncAt)}` : 'Not synced yet'}
            {syncState.pendingCount > 0 ? ` · ${syncState.pendingCount} queued` : ''}
          </p>
        </div>
        <button
          onClick={() => syncNow()}
          disabled={syncState.status === 'syncing'}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncState.status === 'syncing' ? 'animate-spin' : ''}`} />
          Sync Now
        </button>
      </div>
      <DataTransferCard />
    </div>
  );
}
