import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { computeDashboardAnalytics } from '../../lib/analytics';

export default function AnalyticsTab() {
  const { workouts, settings } = useApp();
  const unit = settings.unit || 'kg';

  const data = useMemo(() => computeDashboardAnalytics(workouts, 'week', unit), [workouts, unit]);
  const [selectedExId, setSelectedExId] = useState('');

  useEffect(() => {
    if (!selectedExId && data.loggedExercises.length > 0) {
      setSelectedExId(data.loggedExercises[0].exerciseId);
    }
  }, [data.loggedExercises, selectedExId]);

  const activeExercise = useMemo(
    () => data.loggedExercises.find((e) => e.exerciseId === selectedExId),
    [data.loggedExercises, selectedExId]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Strength & Muscle Analytics</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Track exercise progression (estimated 1RM & top weight) and muscle group workload
        </p>
      </div>

      <div className="rounded-2xl bg-[#0b1120] border border-slate-800/80 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">Exercise Progression</h3>
            <p className="text-xs text-slate-400">Estimated 1RM vs Heaviest Weight ({unit})</p>
          </div>
          {data.loggedExercises.length > 0 && (
            <select
              value={selectedExId}
              onChange={(e) => setSelectedExId(e.target.value)}
              className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
            >
              {data.loggedExercises.map((ex) => (
                <option key={ex.exerciseId} value={ex.exerciseId}>
                  {ex.exerciseName} ({ex.points.length} sessions)
                </option>
              ))}
            </select>
          )}
        </div>

        {!activeExercise || activeExercise.points.length === 0 ? (
          <div className="h-72 flex items-center justify-center text-sm text-slate-500">
            Log workouts with completed sets to see exercise progression curves.
          </div>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={activeExercise.points}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #1e293b',
                    borderRadius: '12px',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="best1RM"
                  name={`Est. 1RM (${unit})`}
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="maxWeight"
                  name={`Max Weight (${unit})`}
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-[#0b1120] border border-slate-800/80 p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-white">Muscle Group Distribution</h3>
          <p className="text-xs text-slate-400">Total completed sets per primary muscle group</p>
        </div>

        {data.muscleBreakdown.length === 0 ? (
          <div className="h-72 flex items-center justify-center text-sm text-slate-500">
            No muscle group data recorded yet.
          </div>
        ) : (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.muscleBreakdown} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" stroke="#64748b" fontSize={11} />
                <YAxis
                  type="category"
                  dataKey="muscle"
                  stroke="#94a3b8"
                  fontSize={11}
                  width={100}
                  tickFormatter={(v) => v.charAt(0).toUpperCase() + v.slice(1)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #1e293b',
                    borderRadius: '12px',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="sets" name="Completed Sets" fill="#6366f1" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
