import { Router } from 'express';
import db, { parseWorkoutRow } from '../db.js';

const router = Router();

function formatDateKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getWeekKey(ts) {
  const d = new Date(ts);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.getFullYear(), d.getMonth(), diff);
  return formatDateKey(monday.getTime());
}

function getMonthKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function epley1RM(weight, reps) {
  if (!weight || !reps) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

router.get('/summary', (req, res) => {
  const period = req.query.period || 'week'; // day | week | month
  const workouts = db
    .prepare('SELECT * FROM workouts WHERE deleted = 0 ORDER BY started_at ASC')
    .all()
    .map(parseWorkoutRow);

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

  for (const w of workouts) {
    totalVolume += w.totalVolume;
    totalSets += w.totalSets;
    totalDuration += w.durationSeconds;

    if (w.startedAt >= weekStart) {
      weekWorkouts += 1;
      weekVolume += w.totalVolume;
    }
    if (w.startedAt >= monthStart) {
      monthWorkouts += 1;
      monthVolume += w.totalVolume;
    }

    const dayKey = formatDateKey(w.startedAt);
    const cal = calendarMap.get(dayKey) || { date: dayKey, workouts: 0, volume: 0, sets: 0 };
    cal.workouts += 1;
    cal.volume += w.totalVolume;
    cal.sets += w.totalSets;
    calendarMap.set(dayKey, cal);

    const bucketKey =
      period === 'day' ? dayKey : period === 'month' ? getMonthKey(w.startedAt) : getWeekKey(w.startedAt);
    const bucket = seriesMap.get(bucketKey) || {
      label: bucketKey,
      workouts: 0,
      volume: 0,
      sets: 0,
      durationMinutes: 0
    };
    bucket.workouts += 1;
    bucket.volume = Math.round((bucket.volume + w.totalVolume) * 10) / 10;
    bucket.sets += w.totalSets;
    bucket.durationMinutes += Math.round(w.durationSeconds / 60);
    seriesMap.set(bucketKey, bucket);

    for (const ex of w.exercises || []) {
      const muscle = (ex.primaryMuscle || 'other').toLowerCase();
      let exSets = 0;
      let exVolume = 0;
      for (const s of ex.sets || []) {
        if (!s.completed) continue;
        const wt = Number(s.weight) || 0;
        const rp = Number(s.reps) || 0;
        exSets += 1;
        exVolume += wt * rp;

        const est1RM = epley1RM(wt, rp);
        const prev = prMap.get(ex.exerciseId) || {
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          primaryMuscle: muscle,
          maxWeight: 0,
          best1RM: 0,
          bestSetVolume: 0,
          achievedAt: w.startedAt
        };
        if (wt > prev.maxWeight) {
          prev.maxWeight = wt;
          prev.achievedAt = w.startedAt;
        }
        if (est1RM > prev.best1RM) {
          prev.best1RM = est1RM;
          prev.achievedAt = w.startedAt;
        }
        if (wt * rp > prev.bestSetVolume) {
          prev.bestSetVolume = wt * rp;
        }
        prMap.set(ex.exerciseId, prev);
      }

      if (exSets > 0) {
        const m = muscleMap.get(muscle) || { muscle, sets: 0, volume: 0 };
        m.sets += exSets;
        m.volume = Math.round((m.volume + exVolume) * 10) / 10;
        muscleMap.set(muscle, m);
      }
    }
  }

  // Compute current weekly streak
  const weekKeys = new Set(workouts.map((w) => getWeekKey(w.startedAt)));
  let streakWeeks = 0;
  let cursor = Date.now();
  while (weekKeys.has(getWeekKey(cursor))) {
    streakWeeks += 1;
    cursor -= 7 * dayMs;
  }

  res.json({
    totals: {
      workouts: workouts.length,
      totalVolume: Math.round(totalVolume),
      totalSets,
      avgDurationMinutes: workouts.length ? Math.round(totalDuration / workouts.length / 60) : 0,
      weekWorkouts,
      weekVolume: Math.round(weekVolume),
      monthWorkouts,
      monthVolume: Math.round(monthVolume),
      streakWeeks
    },
    series: Array.from(seriesMap.values()),
    muscleBreakdown: Array.from(muscleMap.values()).sort((a, b) => b.sets - a.sets),
    calendar: Array.from(calendarMap.values()),
    personalRecords: Array.from(prMap.values()).sort((a, b) => b.best1RM - a.best1RM)
  });
});

router.get('/exercise/:id', (req, res) => {
  const exerciseId = req.params.id;
  const workouts = db
    .prepare('SELECT * FROM workouts WHERE deleted = 0 ORDER BY started_at ASC')
    .all()
    .map(parseWorkoutRow);

  const history = [];
  for (const w of workouts) {
    const match = (w.exercises || []).find((e) => e.exerciseId === exerciseId);
    if (!match) continue;
    const completed = (match.sets || []).filter((s) => s.completed);
    if (completed.length === 0) continue;

    let maxWeight = 0;
    let best1RM = 0;
    let volume = 0;
    for (const s of completed) {
      const wt = Number(s.weight) || 0;
      const rp = Number(s.reps) || 0;
      if (wt > maxWeight) maxWeight = wt;
      const est = epley1RM(wt, rp);
      if (est > best1RM) best1RM = est;
      volume += wt * rp;
    }
    history.push({
      date: formatDateKey(w.startedAt),
      startedAt: w.startedAt,
      workoutName: w.name,
      maxWeight,
      best1RM,
      volume: Math.round(volume),
      sets: completed.length
    });
  }
  res.json(history);
});

router.get('/export', (_req, res) => {
  const workouts = db.prepare('SELECT * FROM workouts WHERE deleted = 0 ORDER BY started_at DESC').all().map(parseWorkoutRow);
  const routines = db.prepare('SELECT * FROM routines WHERE deleted = 0 ORDER BY updated_at DESC').all();
  res.json({
    exportedAt: new Date().toISOString(),
    workouts,
    routines: routines.map((r) => ({ ...r, exercises: JSON.parse(r.exercises || '[]') }))
  });
});

export default router;
