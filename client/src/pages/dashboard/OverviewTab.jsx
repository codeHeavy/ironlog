import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { CalendarDays, Clock, Dumbbell, Flame, Trophy } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { computeDashboardAnalytics } from '../../lib/analytics';
import { formatDateShort, formatVolume, formatWeight } from '../../lib/units';

export default function OverviewTab() {
  const { workouts, settings } = useApp();
  const unit = settings.unit || 'kg';
  const [period, setPeriod] = useState('week');

  const data = useMemo(
    () => computeDashboardAnalytics(workouts, period, unit),
    [workouts, period, unit]
  );

  // Build 84-day (12-week) consistency heatmap
  const heatmapDays = useMemo(() => {
    const days = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const entry = data.calendarMap.get(key);
      days.push({
        key,
        workouts: entry?.workouts || 0,
        volume: entry?.volume || 0
      });
    }
    return days;
  }, [data.calendarMap]);

  const kpis = [
    {
      label: 'Total Workouts',
      value: data.totals.workouts,
      sub: `${data.totals.weekWorkouts} this week · ${data.totals.monthWorkouts} this month`,
      icon: Dumbbell,
      color: 'text-blue-400'
    },
    {
      label: '30-Day Volume',
      value: formatVolume(data.totals.monthVolume, unit),
      sub: `${formatVolume(data.totals.weekVolume, unit)} last 7 days`,
      icon: CalendarDays,
      color: 'text-emerald-400'
    },
    {
      label: 'Weekly Streak',
      value: `${data.totals.streakWeeks} wk`,
      sub: `${data.totals.totalSets.toLocaleString()} total completed sets`,
      icon: Flame,
      color: 'text-amber-400'
    },
    {
      label: 'Avg Session',
      value: `${data.totals.avgDurationMinutes} min`,
      sub: `All-time volume ${formatVolume(data.totals.totalVolume, unit)}`,
      icon: Clock,
      color: 'text-purple-400'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Training Overview</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Synced from your mobile PWA into local SQLite storage
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-1 self-start">
          {[
            { id: 'day', label: 'Daily' },
            { id: 'week', label: 'Weekly' },
            { id: 'month', label: 'Monthly' }
          ].map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                period === p.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="rounded-2xl bg-[#0b1120] border border-slate-800/80 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">{label}</span>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <p className="text-2xl font-bold text-white tabular-nums">{value}</p>
            <p className="text-[11px] text-slate-400 truncate">{sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-2xl bg-[#0b1120] border border-slate-800/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Volume Lifted ({unit})</h3>
              <p className="text-xs text-slate-400 capitalize">Grouped by {period}</p>
            </div>
          </div>

          {data.series.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              Log your first workout on the mobile app to populate volume charts.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.series}>
                  <defs>
                    <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #1e293b',
                      borderRadius: '12px',
                      fontSize: '12px'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="volume"
                    name={`Volume (${unit})`}
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fill="url(#volGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#0b1120] border border-slate-800/80 p-5">
          <h3 className="text-sm font-semibold text-white mb-1">Sessions & Sets</h3>
          <p className="text-xs text-slate-400 mb-4 capitalize">Grouped by {period}</p>
          {data.series.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              No workout data yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #1e293b',
                      borderRadius: '12px',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="sets" name="Completed Sets" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#0b1120] border border-slate-800/80 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">12-Week Consistency Heatmap</h3>
              <p className="text-xs text-slate-400">Each square represents one day</p>
            </div>
          </div>
          <div className="grid grid-cols-12 gap-1.5">
            {heatmapDays.map((d) => {
              const level =
                d.workouts === 0
                  ? 'bg-slate-800/70'
                  : d.volume > 8000
                  ? 'bg-emerald-400'
                  : d.volume > 3000
                  ? 'bg-emerald-500'
                  : 'bg-emerald-700';
              return (
                <div
                  key={d.key}
                  title={`${d.key}: ${d.workouts} workout(s), ${formatVolume(d.volume, unit)}`}
                  className={`aspect-square rounded-md ${level} transition hover:ring-2 hover:ring-blue-400`}
                />
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-[#0b1120] border border-slate-800/80 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Personal Records (Top Est. 1RM)</h3>
              <p className="text-xs text-slate-400">Epley formula from completed working sets</p>
            </div>
            <Trophy className="w-4 h-4 text-amber-400" />
          </div>

          {data.personalRecords.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">Complete sets to unlock PR tracking.</p>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {data.personalRecords.slice(0, 6).map((pr) => (
                <div key={pr.exerciseId} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{pr.exerciseName}</p>
                    <p className="text-[11px] text-slate-400 capitalize">
                      {pr.primaryMuscle} · {formatDateShort(pr.achievedAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-amber-400 tabular-nums">
                      {formatWeight(pr.best1RM, unit)} <span className="text-[10px] text-slate-400">1RM</span>
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Max {formatWeight(pr.maxWeight, unit)}
                    </p>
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
