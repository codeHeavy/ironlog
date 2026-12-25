import { Router } from 'express';
import crypto from 'node:crypto';
import db, { parseWorkoutRow } from '../db.js';

const router = Router();

export function computeWorkoutTotals(exercises = []) {
  let totalVolume = 0;
  let totalSets = 0;
  for (const ex of exercises) {
    for (const s of ex.sets || []) {
      if (s.completed) {
        totalSets += 1;
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        totalVolume += w * r;
      }
    }
  }
  return { totalVolume: Math.round(totalVolume * 100) / 100, totalSets };
}

router.get('/', (req, res) => {
  const { from, to, limit } = req.query;
  let sql = 'SELECT * FROM workouts WHERE deleted = 0';
  const params = [];
  if (from) {
    sql += ' AND started_at >= ?';
    params.push(Number(from));
  }
  if (to) {
    sql += ' AND started_at <= ?';
    params.push(Number(to));
  }
  sql += ' ORDER BY started_at DESC';
  if (limit) {
    sql += ' LIMIT ?';
    params.push(Number(limit));
  }
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map(parseWorkoutRow));
});

router.post('/', (req, res) => {
  const body = req.body || {};
  const id = body.id || crypto.randomUUID();
  const now = body.updatedAt || Date.now();
  const exercises = body.exercises || [];
  const { totalVolume, totalSets } = computeWorkoutTotals(exercises);

  db.prepare(`
    INSERT INTO workouts (
      id, name, routine_id, started_at, completed_at, duration_seconds,
      notes, exercises, total_volume, total_sets, deleted, updated_at
    ) VALUES (
      @id, @name, @routine_id, @started_at, @completed_at, @duration_seconds,
      @notes, @exercises, @total_volume, @total_sets, 0, @updated_at
    )
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      routine_id = excluded.routine_id,
      started_at = excluded.started_at,
      completed_at = excluded.completed_at,
      duration_seconds = excluded.duration_seconds,
      notes = excluded.notes,
      exercises = excluded.exercises,
      total_volume = excluded.total_volume,
      total_sets = excluded.total_sets,
      deleted = 0,
      updated_at = excluded.updated_at
  `).run({
    id,
    name: String(body.name || 'Workout').trim(),
    routine_id: body.routineId || null,
    started_at: body.startedAt || now,
    completed_at: body.completedAt || now,
    duration_seconds: body.durationSeconds || 0,
    notes: body.notes || '',
    exercises: JSON.stringify(exercises),
    total_volume: totalVolume,
    total_sets: totalSets,
    updated_at: now
  });

  const saved = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id);
  res.status(201).json(parseWorkoutRow(saved));
});

router.delete('/:id', (req, res) => {
  const now = Date.now();
  db.prepare('UPDATE workouts SET deleted = 1, updated_at = ? WHERE id = ?').run(now, req.params.id);
  res.json({ ok: true, id: req.params.id });
});

export default router;
