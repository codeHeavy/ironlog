import { epley1RM, toDisplayWeight } from './units';

function dateKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function weekKey(ts) {
  const d = new Date(ts);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.getFullYear(), d.getMonth(), diff);
  return dateKey(monday.getTime());
}

function monthKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function computeDashboardAnalytics(workouts, period = 'week', unit = 'kg') {
  const sorted = [...workouts].sort((a, b) => a.startedAt - b.startedAt);
  const now = Date.now();
  const dayMs = 86400000;
  const weekStart = now - 7 * dayMs;
  const monthStart = now - 30 * dayMs;

  let totalVolume = 0;
  let totalSets = 0;
  let totalDuration = 0;
  let weekWorkouts = 0;
  let weekVolume = 0;
  let monthWorkouts = 0;
  let monthVolume = 0;

  const seriesMap = new Map();
  const muscleMap = new Map();
  const calendarMap = new Map();
  const prMap = new Map();
  const exerciseHistoryMap = new Map();

  for (const w of sorted) {
    totalVolume += w.totalVolume || 0;
    totalSets += w.totalSets || 0;
    totalDuration += w.durationSeconds || 0;

    if (w.startedAt >= weekStart) {
      weekWorkouts += 1;
      weekVolume += w.totalVolume || 0;
    }
    if (w.startedAt >= monthStart) {
      monthWorkouts += 1;
      monthVolume += w.totalVolume || 0;
    }

    const dk = dateKey(w.startedAt);
    const cal = calendarMap.get(dk) || { date: dk, workouts: 0, volume: 0, sets: 0 };
    cal.workouts += 1;
    cal.volume += w.totalVolume || 0;
    cal.sets += w.totalSets || 0;
    calendarMap.set(dk, cal);

    const bk = period === 'day' ? dk : period === 'month' ? monthKey(w.startedAt) : weekKey(w.startedAt);
    const bucket = seriesMap.get(bk) || { label: bk, workouts: 0, volume: 0, sets: 0, durationMinutes: 0 };
    bucket.workouts += 1;
    bucket.volume += toDisplayWeight(w.totalVolume || 0, unit);
    bucket.sets += w.totalSets || 0;
    bucket.durationMinutes += Math.round((w.durationSeconds || 0) / 60);
    seriesMap.set(bk, bucket);

    for (const ex of w.exercises || []) {
      const muscle = (ex.primaryMuscle || 'other').toLowerCase();
      let exSets = 0;
      let exVolume = 0;
      let sessionMaxWeight = 0;
      let sessionBest1RM = 0;

      for (const s of ex.sets || []) {
        if (!s.completed) continue;
        const wt = Number(s.weight) || 0;
        const rp = Number(s.reps) || 0;
        exSets += 1;
        exVolume += wt * rp;
        const est = epley1RM(wt, rp);
        if (wt > sessionMaxWeight) sessionMaxWeight = wt;
        if (est > sessionBest1RM) sessionBest1RM = est;

        const prev = prMap.get(ex.exerciseId) || {
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          primaryMuscle: muscle,
          maxWeight: 0,
          best1RM: 0,
          achievedAt: w.startedAt
        };
        if (wt > prev.maxWeight) {
          prev.maxWeight = wt;
          prev.achievedAt = w.startedAt;
        }
        if (est > prev.best1RM) {
          prev.best1RM = est;
          prev.achievedAt = w.startedAt;
        }
        prMap.set(ex.exerciseId, prev);
      }

      if (exSets > 0) {
        const m = muscleMap.get(muscle) || { muscle, sets: 0, volume: 0 };
        m.sets += exSets;
        m.volume += Math.round(toDisplayWeight(exVolume, unit));
        muscleMap.set(muscle, m);

        const list = exerciseHistoryMap.get(ex.exerciseId) || {
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          points: []
        };
        list.points.push({
          date: dk,
          maxWeight: toDisplayWeight(sessionMaxWeight, unit),
          best1RM: toDisplayWeight(sessionBest1RM, unit),
          volume: Math.round(toDisplayWeight(exVolume, unit)),
          sets: exSets
        });
        exerciseHistoryMap.set(ex.exerciseId, list);
      }
    }
  }

  const weekSet = new Set(sorted.map((w) => weekKey(w.startedAt)));
  let streakWeeks = 0;
  let cursor = now;
  while (weekSet.has(weekKey(cursor))) {
    streakWeeks += 1;
    cursor -= 7 * dayMs;
  }

  const series = Array.from(seriesMap.values()).map((b) => ({
    ...b,
    volume: Math.round(b.volume)
  }));

  return {
    totals: {
      workouts: sorted.length,
      totalVolume,
      totalSets,
      avgDurationMinutes: sorted.length ? Math.round(totalDuration / sorted.length / 60) : 0,
      weekWorkouts,
      weekVolume,
      monthWorkouts,
      monthVolume,
      streakWeeks
    },
    series,
    muscleBreakdown: Array.from(muscleMap.values()).sort((a, b) => b.sets - a.sets),
    calendarMap,
    personalRecords: Array.from(prMap.values()).sort((a, b) => b.best1RM - a.best1RM),
    loggedExercises: Array.from(exerciseHistoryMap.values()).sort((a, b) => b.points.length - a.points.length)
  };
}
