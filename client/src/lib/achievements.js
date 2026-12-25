import { epley1RM } from './units';

export function buildHistoricalBests(workouts = []) {
  const bests = new Map();
  for (const w of workouts) {
    for (const ex of w.exercises || []) {
      const done = (ex.sets || []).filter((s) => s.completed);
      for (const s of done) {
        const wt = Number(s.weight) || 0;
        const rp = Number(s.reps) || 0;
        const est = epley1RM(wt, rp);
        const cur = bests.get(ex.exerciseId) || { maxWeight: 0, best1RM: 0 };
        if (wt > cur.maxWeight) cur.maxWeight = wt;
        if (est > cur.best1RM) cur.best1RM = est;
        bests.set(ex.exerciseId, cur);
      }
    }
  }
  return bests;
}

export function getSetPRType(exerciseId, set, historicalBests) {
  if (!set?.completed) return null;
  const prev = historicalBests.get(exerciseId);
  if (!prev) return null;
  const wt = Number(set.weight) || 0;
  const rp = Number(set.reps) || 0;
  if (wt <= 0 || rp <= 0) return null;
  if (prev.maxWeight > 0 && wt > prev.maxWeight) return 'Weight PR';
  const est = epley1RM(wt, rp);
  if (prev.best1RM > 0 && est > prev.best1RM + 0.2) return '1RM PR';
  return null;
}

export function detectWorkoutAchievements(workout, previousWorkouts = []) {
  const best1RM = new Map();
  const bestWeight = new Map();
  const lastSession = new Map();

  const sortedPrev = [...previousWorkouts].sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));

  for (const w of sortedPrev) {
    if (w.id === workout.id) continue;
    for (const ex of w.exercises || []) {
      const done = (ex.sets || []).filter((s) => s.completed);
      if (done.length === 0) continue;

      let sessMaxW = 0;
      let sessVol = 0;
      let sessMaxReps = 0;
      for (const s of done) {
        const wt = Number(s.weight) || 0;
        const rp = Number(s.reps) || 0;
        const est = epley1RM(wt, rp);
        if (est > (best1RM.get(ex.exerciseId) || 0)) best1RM.set(ex.exerciseId, est);
        if (wt > (bestWeight.get(ex.exerciseId) || 0)) bestWeight.set(ex.exerciseId, wt);
        if (wt > sessMaxW) sessMaxW = wt;
        if (rp > sessMaxReps) sessMaxReps = rp;
        sessVol += wt * rp;
      }

      if (!lastSession.has(ex.exerciseId)) {
        lastSession.set(ex.exerciseId, { maxWeight: sessMaxW, volume: sessVol, maxReps: sessMaxReps });
      }
    }
  }

  const prs = [];
  const improvements = [];

  for (const ex of workout.exercises || []) {
    const done = (ex.sets || []).filter((s) => s.completed);
    if (done.length === 0) continue;

    let curMaxW = 0;
    let curBest1RM = 0;
    let curVol = 0;
    let curMaxReps = 0;

    for (const s of done) {
      const wt = Number(s.weight) || 0;
      const rp = Number(s.reps) || 0;
      const est = epley1RM(wt, rp);
      if (wt > curMaxW) curMaxW = wt;
      if (est > curBest1RM) curBest1RM = est;
      if (rp > curMaxReps) curMaxReps = rp;
      curVol += wt * rp;
    }

    const prevBestW = bestWeight.get(ex.exerciseId) || 0;
    const prevBest1RM = best1RM.get(ex.exerciseId) || 0;
    const prevLast = lastSession.get(ex.exerciseId);

    if (prevBestW > 0 && curMaxW > prevBestW) {
      prs.push({
        exerciseName: ex.exerciseName,
        type: 'Heaviest Weight PR',
        prev: prevBestW,
        next: curMaxW
      });
    } else if (prevBest1RM > 0 && curBest1RM > prevBest1RM + 0.2) {
      prs.push({
        exerciseName: ex.exerciseName,
        type: 'Est. 1RM PR',
        prev: prevBest1RM,
        next: curBest1RM
      });
    } else if (prevLast) {
      if (curMaxW > prevLast.maxWeight) {
        improvements.push({
          exerciseName: ex.exerciseName,
          label: 'Weight up vs last session',
          prev: prevLast.maxWeight,
          next: curMaxW,
          isWeight: true
        });
      } else if (curVol > prevLast.volume + 1) {
        improvements.push({
          exerciseName: ex.exerciseName,
          label: 'Volume up vs last session',
          prev: prevLast.volume,
          next: curVol,
          isVolume: true
        });
      } else if (curMaxReps > prevLast.maxReps) {
        improvements.push({
          exerciseName: ex.exerciseName,
          label: `Top reps ${prevLast.maxReps} → ${curMaxReps}`
        });
      }
    }
  }

  return { prs, improvements };
}
