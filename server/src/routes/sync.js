import { Router } from 'express';
import db, { parseExerciseRow, parseRoutineRow, parseWorkoutRow } from '../db.js';
import { computeWorkoutTotals } from './workouts.js';

const router = Router();

router.post('/', (req, res) => {
  const { since = 0, changes = {} } = req.body || {};
  const serverTime = Date.now();

  const applyChanges = db.transaction(() => {
    if (Array.isArray(changes.exercises)) {
      const upsertEx = db.prepare(`
        INSERT INTO exercises (
          id, name, category, equipment, level, mechanic, force,
          primary_muscles, secondary_muscles, instructions, is_custom, deleted, updated_at
        ) VALUES (
          @id, @name, @category, @equipment, @level, @mechanic, @force,
          @primary_muscles, @secondary_muscles, @instructions, @is_custom, @deleted, @updated_at
        )
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          category = excluded.category,
          equipment = excluded.equipment,
          primary_muscles = excluded.primary_muscles,
          secondary_muscles = excluded.secondary_muscles,
          instructions = excluded.instructions,
          deleted = excluded.deleted,
          updated_at = excluded.updated_at
        WHERE excluded.updated_at >= exercises.updated_at
      `);
      for (const ex of changes.exercises) {
        if (!ex.id || !ex.name) continue;
        upsertEx.run({
          id: ex.id,
          name: ex.name,
          category: ex.category || 'strength',
          equipment: ex.equipment || 'other',
          level: ex.level || 'intermediate',
          mechanic: ex.mechanic || '',
          force: ex.force || '',
          primary_muscles: JSON.stringify(ex.primaryMuscles || []),
          secondary_muscles: JSON.stringify(ex.secondaryMuscles || []),
          instructions: JSON.stringify(ex.instructions || []),
          is_custom: ex.isCustom ? 1 : 0,
          deleted: ex.deleted ? 1 : 0,
          updated_at: ex.updatedAt || serverTime
        });
      }
    }

    if (Array.isArray(changes.routines)) {
      const upsertRoutine = db.prepare(`
        INSERT INTO routines (id, name, notes, exercises, deleted, created_at, updated_at)
        VALUES (@id, @name, @notes, @exercises, @deleted, @created_at, @updated_at)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          notes = excluded.notes,
          exercises = excluded.exercises,
          deleted = excluded.deleted,
          updated_at = excluded.updated_at
        WHERE excluded.updated_at >= routines.updated_at
      `);
      for (const r of changes.routines) {
        if (!r.id) continue;
        upsertRoutine.run({
          id: r.id,
          name: r.name || 'Untitled Routine',
          notes: r.notes || '',
          exercises: JSON.stringify(r.exercises || []),
          deleted: r.deleted ? 1 : 0,
          created_at: r.createdAt || serverTime,
          updated_at: r.updatedAt || serverTime
        });
      }
    }

    if (Array.isArray(changes.workouts)) {
      const upsertWorkout = db.prepare(`
        INSERT INTO workouts (
          id, name, routine_id, started_at, completed_at, duration_seconds,
          notes, exercises, total_volume, total_sets, deleted, updated_at
        ) VALUES (
          @id, @name, @routine_id, @started_at, @completed_at, @duration_seconds,
          @notes, @exercises, @total_volume, @total_sets, @deleted, @updated_at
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
          deleted = excluded.deleted,
          updated_at = excluded.updated_at
        WHERE excluded.updated_at >= workouts.updated_at
      `);
      for (const w of changes.workouts) {
        if (!w.id) continue;
        const { totalVolume, totalSets } = computeWorkoutTotals(w.exercises || []);
        upsertWorkout.run({
          id: w.id,
          name: w.name || 'Workout',
          routine_id: w.routineId || null,
          started_at: w.startedAt || serverTime,
          completed_at: w.completedAt || serverTime,
          duration_seconds: w.durationSeconds || 0,
          notes: w.notes || '',
          exercises: JSON.stringify(w.exercises || []),
          total_volume: totalVolume,
          total_sets: totalSets,
          deleted: w.deleted ? 1 : 0,
          updated_at: w.updatedAt || serverTime
        });
      }
    }

    if (changes.settings && typeof changes.settings === 'object') {
      const upsertSetting = db.prepare(`
        INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
        WHERE excluded.updated_at >= settings.updated_at
      `);
      for (const [k, v] of Object.entries(changes.settings)) {
        upsertSetting.run(k, JSON.stringify(v), serverTime);
      }
    }
  });

  applyChanges();

  const sinceNum = Number(since) || 0;
  const exercises = db
    .prepare('SELECT * FROM exercises WHERE updated_at > ?')
    .all(sinceNum)
    .map(parseExerciseRow);
  const routines = db
    .prepare('SELECT * FROM routines WHERE updated_at > ?')
    .all(sinceNum)
    .map(parseRoutineRow);
  const workouts = db
    .prepare('SELECT * FROM workouts WHERE updated_at > ?')
    .all(sinceNum)
    .map(parseWorkoutRow);
  const settingsRows = db.prepare('SELECT key, value FROM settings').all();
  const settings = {};
  for (const row of settingsRows) {
    settings[row.key] = JSON.parse(row.value);
  }

  res.json({
    serverTime,
    exercises,
    routines,
    workouts,
    settings
  });
});

export default router;
