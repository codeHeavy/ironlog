import crypto from 'node:crypto';
import db from '../db.js';
import { computeWorkoutTotals } from '../routes/workouts.js';

const LB_TO_KG = 1 / 2.2046226218;

export function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      // ignore CR
    } else if (ch === '\n') {
      row.push(field);
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((cell) => cell.trim() !== '')) rows.push(row);

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1).map((r) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] ?? '';
    });
    return obj;
  });
}

function inferMuscle(name) {
  const n = name.toLowerCase();
  if (/bicep|curl|21s/.test(n)) return 'biceps';
  if (/tricep|pushdown|skullcrusher|dip/.test(n)) return 'triceps';
  if (/lateral raise|shoulder|arnold|overhead press|rear delt|reverse fly|face pull|upright row/.test(n)) {
    return 'shoulders';
  }
  if (/bench|chest|fly|pec deck/.test(n)) return 'chest';
  if (/pulldown|row/.test(n)) return 'lats';
  if (/shrug/.test(n)) return 'traps';
  if (/back extension|hyperextension/.test(n)) return 'lower back';
  if (/leg curl/.test(n)) return 'hamstrings';
  if (/squat|leg press|leg extension/.test(n)) return 'quadriceps';
  if (/hip abduction|hip adduction|glute/.test(n)) return 'glutes';
  if (/calf/.test(n)) return 'calves';
  if (/leg raise|ab|crunch|sit-up|plank/.test(n)) return 'abdominals';
  if (/wrist/.test(n)) return 'forearms';
  return 'other';
}

function inferEquipment(name) {
  const n = name.toLowerCase();
  if (/cable|rope|pulley/.test(n)) return 'cable';
  if (/dumbbell/.test(n)) return 'dumbbell';
  if (/barbell|ez bar/.test(n)) return 'barbell';
  if (/smith|machine|pec deck|hack|pendulum|iso-lateral|iso lateral/.test(n)) return 'machine';
  return 'other';
}

function normalizeName(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function buildExerciseMatcher() {
  const all = db.prepare('SELECT id, name, primary_muscles FROM exercises WHERE deleted = 0').all();
  const byExact = new Map();
  const byNorm = new Map();
  for (const row of all) {
    const muscles = JSON.parse(row.primary_muscles || '[]');
    const entry = { id: row.id, name: row.name, primaryMuscle: muscles[0] || 'other' };
    byExact.set(row.name.toLowerCase(), entry);
    byNorm.set(normalizeName(row.name), entry);
  }

  const upsertCustom = db.prepare(`
    INSERT OR IGNORE INTO exercises (
      id, name, category, equipment, level, mechanic, force,
      primary_muscles, secondary_muscles, instructions, images, is_custom, deleted, updated_at
    ) VALUES (
      @id, @name, 'strength', @equipment, 'intermediate', '', '',
      @primary_muscles, '[]', '[]', '[]', 1, 0, @updated_at
    )
  `);

  const now = Date.now();
  let createdExercises = 0;

  return {
    match(title) {
      const clean = String(title || '').trim();
      const lower = clean.toLowerCase();
      if (byExact.has(lower)) return byExact.get(lower);

      const norm = normalizeName(clean);
      if (byNorm.has(norm)) {
        const matched = byNorm.get(norm);
        return { id: matched.id, name: clean, primaryMuscle: matched.primaryMuscle };
      }

      const slug = `custom-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
      const muscle = inferMuscle(clean);
      upsertCustom.run({
        id: slug,
        name: clean,
        equipment: inferEquipment(clean),
        primary_muscles: JSON.stringify([muscle]),
        updated_at: now
      });
      createdExercises += 1;
      const entry = { id: slug, name: clean, primaryMuscle: muscle };
      byExact.set(lower, entry);
      return entry;
    },
    getCreatedCount() {
      return createdExercises;
    }
  };
}

function parseTimestamp(str) {
  const ts = Date.parse(String(str || '').trim());
  return Number.isNaN(ts) ? Date.now() : ts;
}

export function importHevyCSV(csvText) {
  const rows = parseCSV(csvText);
  if (rows.length === 0) {
    return { workoutsImported: 0, setsImported: 0, exercisesCreated: 0 };
  }

  const hasLbs = Object.prototype.hasOwnProperty.call(rows[0], 'weight_lbs');
  const matcher = buildExerciseMatcher();
  const workoutMap = new Map();
  let setsImported = 0;

  for (const r of rows) {
    const title = (r.title || r.workout || 'Workout').trim();
    const startRaw = r.start_time || r.date || '';
    const endRaw = r.end_time || startRaw;
    const key = `${title}__${startRaw}`;

    if (!workoutMap.has(key)) {
      const startedAt = parseTimestamp(startRaw);
      const completedAt = Math.max(startedAt, parseTimestamp(endRaw));
      const hash = crypto.createHash('sha1').update(key).digest('hex').slice(0, 16);
      workoutMap.set(key, {
        id: `import-${hash}`,
        name: title,
        routineId: null,
        startedAt,
        completedAt,
        durationSeconds: Math.max(60, Math.round((completedAt - startedAt) / 1000)),
        notes: (r.description || '').trim(),
        exerciseList: [],
        exerciseIndex: new Map()
      });
    }

    const w = workoutMap.get(key);
    const exTitle = (r.exercise_title || r.exercise || '').trim();
    if (!exTitle) continue;

    const matched = matcher.match(exTitle);
    const exKey = `${exTitle}__${r.superset_id || ''}`;
    let exObj;
    if (w.exerciseIndex.has(exKey)) {
      exObj = w.exerciseIndex.get(exKey);
    } else {
      exObj = {
        uid: crypto.randomUUID(),
        exerciseId: matched.id,
        exerciseName: exTitle,
        primaryMuscle: matched.primaryMuscle,
        notes: (r.exercise_notes || '').trim(),
        sets: []
      };
      w.exerciseIndex.set(exKey, exObj);
      w.exerciseList.push(exObj);
    }

    const rawWeight = hasLbs ? r.weight_lbs : r.weight_kg ?? r['weight (kg)'] ?? r['weight (lbs)'];
    const numWeight = rawWeight !== '' && rawWeight !== undefined ? Number(rawWeight) : 0;
    const weightKg = Number.isNaN(numWeight)
      ? 0
      : hasLbs
      ? Math.round(numWeight * LB_TO_KG * 1000) / 1000
      : Math.round(numWeight * 1000) / 1000;
    const reps = Number(r.reps) || 0;
    const setType = ['normal', 'warmup', 'failure', 'drop'].includes((r.set_type || '').toLowerCase())
      ? r.set_type.toLowerCase()
      : 'normal';

    exObj.sets.push({
      id: crypto.randomUUID(),
      type: setType,
      weight: weightKg,
      reps,
      completed: true
    });
    setsImported += 1;
  }

  const now = Date.now();
  const upsertWorkout = db.prepare(`
    INSERT INTO workouts (
      id, name, routine_id, started_at, completed_at, duration_seconds,
      notes, exercises, total_volume, total_sets, deleted, updated_at
    ) VALUES (
      @id, @name, @routine_id, @started_at, @completed_at, @duration_seconds,
      @notes, @exercises, @total_volume, @total_sets, 0, @updated_at
    )
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      started_at = excluded.started_at,
      completed_at = excluded.completed_at,
      duration_seconds = excluded.duration_seconds,
      notes = excluded.notes,
      exercises = excluded.exercises,
      total_volume = excluded.total_volume,
      total_sets = excluded.total_sets,
      deleted = 0,
      updated_at = excluded.updated_at
  `);

  const writeAll = db.transaction(() => {
    for (const w of workoutMap.values()) {
      const { totalVolume, totalSets } = computeWorkoutTotals(w.exerciseList);
      upsertWorkout.run({
        id: w.id,
        name: w.name,
        routine_id: null,
        started_at: w.startedAt,
        completed_at: w.completedAt,
        duration_seconds: w.durationSeconds,
        notes: w.notes,
        exercises: JSON.stringify(w.exerciseList),
        total_volume: totalVolume,
        total_sets: totalSets,
        updated_at: now
      });
    }
  });

  writeAll();

  return {
    workoutsImported: workoutMap.size,
    setsImported,
    exercisesCreated: matcher.getCreatedCount()
  };
}

export function importIronLogJSON(payload) {
  const now = Date.now();
  let workoutsImported = 0;
  let routinesImported = 0;
  let exercisesImported = 0;

  const tx = db.transaction(() => {
    if (Array.isArray(payload.customExercises || payload.exercises)) {
      const stmt = db.prepare(`
        INSERT INTO exercises (
          id, name, category, equipment, level, mechanic, force,
          primary_muscles, secondary_muscles, instructions, images, is_custom, deleted, updated_at
        ) VALUES (
          @id, @name, @category, @equipment, @level, @mechanic, @force,
          @primary_muscles, @secondary_muscles, @instructions, @images, 1, 0, @updated_at
        )
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          primary_muscles = excluded.primary_muscles,
          deleted = 0,
          updated_at = excluded.updated_at
      `);
      for (const ex of payload.customExercises || payload.exercises) {
        if (!ex.id || !ex.name) continue;
        stmt.run({
          id: ex.id,
          name: ex.name,
          category: ex.category || 'strength',
          equipment: ex.equipment || 'other',
          level: ex.level || 'intermediate',
          mechanic: ex.mechanic || '',
          force: ex.force || '',
          primary_muscles: JSON.stringify(ex.primaryMuscles || ['other']),
          secondary_muscles: JSON.stringify(ex.secondaryMuscles || []),
          instructions: JSON.stringify(ex.instructions || []),
          images: JSON.stringify(ex.images || []),
          updated_at: now
        });
        exercisesImported += 1;
      }
    }

    if (Array.isArray(payload.routines)) {
      const stmt = db.prepare(`
        INSERT INTO routines (id, name, notes, exercises, deleted, created_at, updated_at)
        VALUES (@id, @name, @notes, @exercises, 0, @created_at, @updated_at)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          notes = excluded.notes,
          exercises = excluded.exercises,
          deleted = 0,
          updated_at = excluded.updated_at
      `);
      for (const r of payload.routines) {
        if (!r.id || !r.name) continue;
        stmt.run({
          id: r.id,
          name: r.name,
          notes: r.notes || '',
          exercises: JSON.stringify(r.exercises || []),
          created_at: r.createdAt || now,
          updated_at: now
        });
        routinesImported += 1;
      }
    }

    if (Array.isArray(payload.workouts)) {
      const stmt = db.prepare(`
        INSERT INTO workouts (
          id, name, routine_id, started_at, completed_at, duration_seconds,
          notes, exercises, total_volume, total_sets, deleted, updated_at
        ) VALUES (
          @id, @name, @routine_id, @started_at, @completed_at, @duration_seconds,
          @notes, @exercises, @total_volume, @total_sets, 0, @updated_at
        )
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          started_at = excluded.started_at,
          completed_at = excluded.completed_at,
          duration_seconds = excluded.duration_seconds,
          notes = excluded.notes,
          exercises = excluded.exercises,
          total_volume = excluded.total_volume,
          total_sets = excluded.total_sets,
          deleted = 0,
          updated_at = excluded.updated_at
      `);
      for (const w of payload.workouts) {
        if (!w.id) continue;
        const { totalVolume, totalSets } = computeWorkoutTotals(w.exercises || []);
        stmt.run({
          id: w.id,
          name: w.name || 'Workout',
          routine_id: w.routineId || null,
          started_at: w.startedAt || now,
          completed_at: w.completedAt || now,
          duration_seconds: w.durationSeconds || 0,
          notes: w.notes || '',
          exercises: JSON.stringify(w.exercises || []),
          total_volume: totalVolume,
          total_sets: totalSets,
          updated_at: now
        });
        workoutsImported += 1;
      }
    }
  });

  tx();
  return { workoutsImported, routinesImported, exercisesImported };
}
