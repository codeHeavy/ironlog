import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.resolve(__dirname, '../../data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'ironlog.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS exercises (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT DEFAULT 'strength',
    equipment TEXT DEFAULT 'other',
    level TEXT DEFAULT 'beginner',
    mechanic TEXT DEFAULT '',
    force TEXT DEFAULT '',
    primary_muscles TEXT NOT NULL DEFAULT '[]',
    secondary_muscles TEXT NOT NULL DEFAULT '[]',
    instructions TEXT NOT NULL DEFAULT '[]',
    images TEXT NOT NULL DEFAULT '[]',
    is_custom INTEGER NOT NULL DEFAULT 0,
    deleted INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_exercises_name ON exercises(name);
  CREATE INDEX IF NOT EXISTS idx_exercises_updated ON exercises(updated_at);

  CREATE TABLE IF NOT EXISTS routines (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    exercises TEXT NOT NULL DEFAULT '[]',
    deleted INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_routines_updated ON routines(updated_at);

  CREATE TABLE IF NOT EXISTS workouts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    routine_id TEXT,
    started_at INTEGER NOT NULL,
    completed_at INTEGER NOT NULL,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    exercises TEXT NOT NULL DEFAULT '[]',
    total_volume REAL NOT NULL DEFAULT 0,
    total_sets INTEGER NOT NULL DEFAULT 0,
    deleted INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_workouts_started ON workouts(started_at);
  CREATE INDEX IF NOT EXISTS idx_workouts_updated ON workouts(updated_at);

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
`);

function migrateSchema() {
  const cols = db.prepare('PRAGMA table_info(exercises)').all().map((c) => c.name);
  if (!cols.includes('images')) {
    db.exec("ALTER TABLE exercises ADD COLUMN images TEXT NOT NULL DEFAULT '[]'");
  }
}

function getSeedFile() {
  const candidates = [
    path.join(DATA_DIR, 'exercises.json'),
    path.resolve(__dirname, '../../data/exercises.json'),
    path.resolve(__dirname, '../data/exercises.json')
  ];
  return candidates.find((p) => fs.existsSync(p));
}

function seedExercises() {
  const seedFile = getSeedFile();
  if (!seedFile) {
    console.warn('[db] exercises.json not found; skipping exercise seed');
    return;
  }

  const { count } = db.prepare('SELECT COUNT(*) as count FROM exercises WHERE is_custom = 0').get();
  const raw = JSON.parse(fs.readFileSync(seedFile, 'utf-8'));
  const now = Date.now();

  if (count > 0) {
    const missingImages = db
      .prepare("SELECT COUNT(*) as count FROM exercises WHERE is_custom = 0 AND (images IS NULL OR images = '[]')")
      .get().count;
    if (missingImages > 0) {
      const updateImg = db.prepare('UPDATE exercises SET images = @images, updated_at = @updated_at WHERE id = @id');
      const backfill = db.transaction((items) => {
        for (const ex of items) {
          const id = ex.id || ex.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
          updateImg.run({ id, images: JSON.stringify(ex.images || []), updated_at: now });
        }
      });
      backfill(raw);
      console.log(`[db] Backfilled images for ${raw.length} exercises`);
    }
    return;
  }

  const insert = db.prepare(`
    INSERT OR IGNORE INTO exercises (
      id, name, category, equipment, level, mechanic, force,
      primary_muscles, secondary_muscles, instructions, images, is_custom, deleted, updated_at
    ) VALUES (
      @id, @name, @category, @equipment, @level, @mechanic, @force,
      @primary_muscles, @secondary_muscles, @instructions, @images, 0, 0, @updated_at
    )
  `);

  const insertMany = db.transaction((items) => {
    for (const ex of items) {
      const id = ex.id || ex.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      insert.run({
        id,
        name: ex.name,
        category: ex.category || 'strength',
        equipment: ex.equipment || 'body only',
        level: ex.level || 'beginner',
        mechanic: ex.mechanic || '',
        force: ex.force || '',
        primary_muscles: JSON.stringify(ex.primaryMuscles || []),
        secondary_muscles: JSON.stringify(ex.secondaryMuscles || []),
        instructions: JSON.stringify(ex.instructions || []),
        images: JSON.stringify(ex.images || []),
        updated_at: now
      });
    }
  });

  insertMany(raw);
  console.log(`[db] Seeded ${raw.length} exercises from ${seedFile}`);
}

function getDefaultRoutinesFile() {
  const candidates = [
    path.join(DATA_DIR, 'default-routines.json'),
    path.resolve(__dirname, '../../data/default-routines.json'),
    path.resolve(__dirname, '../data/default-routines.json')
  ];
  return candidates.find((p) => fs.existsSync(p));
}

function seedDefaultRoutines() {
  const existing = db.prepare('SELECT id FROM routines WHERE deleted = 0').all().map((r) => r.id);
  const legacyStarters = new Set(['starter-push-day', 'starter-pull-day', 'starter-leg-day']);
  const onlyLegacyStarters =
    existing.length > 0 && existing.every((id) => legacyStarters.has(id));

  if (existing.length > 0 && !onlyLegacyStarters) return;

  const seedFile = getDefaultRoutinesFile();
  if (!seedFile) return;

  const { customExercises = [], routines = [] } = JSON.parse(fs.readFileSync(seedFile, 'utf-8'));
  const now = Date.now();

  const insertEx = db.prepare(`
    INSERT OR IGNORE INTO exercises (
      id, name, category, equipment, level, mechanic, force,
      primary_muscles, secondary_muscles, instructions, images, is_custom, deleted, updated_at
    ) VALUES (
      @id, @name, @category, @equipment, @level, @mechanic, @force,
      @primary_muscles, @secondary_muscles, @instructions, @images, 1, 0, @updated_at
    )
  `);

  const insertRoutine = db.prepare(`
    INSERT OR REPLACE INTO routines (id, name, notes, exercises, deleted, created_at, updated_at)
    VALUES (@id, @name, @notes, @exercises, 0, @created_at, @updated_at)
  `);

  const applySeed = db.transaction(() => {
    for (const ex of customExercises) {
      insertEx.run({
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
        images: JSON.stringify(ex.images || []),
        updated_at: now
      });
    }

    if (onlyLegacyStarters) {
      db.prepare(
        "UPDATE routines SET deleted = 1, updated_at = ? WHERE id IN ('starter-push-day', 'starter-pull-day', 'starter-leg-day')"
      ).run(now);
    }

    for (const r of routines) {
      insertRoutine.run({
        id: r.id,
        name: r.name,
        notes: r.notes || '',
        exercises: JSON.stringify(r.exercises || []),
        created_at: now,
        updated_at: now
      });
    }
  });

  applySeed();
  console.log(`[db] Seeded ${routines.length} default routines from ${seedFile}`);
}

function seedDefaultSettings() {
  const now = Date.now();
  const defaults = {
    unit: 'kg',
    defaultRestSeconds: 90,
    weeklyGoal: 4
  };
  const stmt = db.prepare('INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)');
  for (const [k, v] of Object.entries(defaults)) {
    stmt.run(k, JSON.stringify(v), now);
  }
}

migrateSchema();
seedExercises();
seedDefaultRoutines();
seedDefaultSettings();

export function parseExerciseRow(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    equipment: row.equipment,
    level: row.level,
    mechanic: row.mechanic,
    force: row.force,
    primaryMuscles: JSON.parse(row.primary_muscles || '[]'),
    secondaryMuscles: JSON.parse(row.secondary_muscles || '[]'),
    instructions: JSON.parse(row.instructions || '[]'),
    images: JSON.parse(row.images || '[]'),
    isCustom: Boolean(row.is_custom),
    deleted: Boolean(row.deleted),
    updatedAt: row.updated_at
  };
}

export function parseRoutineRow(row) {
  return {
    id: row.id,
    name: row.name,
    notes: row.notes,
    exercises: JSON.parse(row.exercises || '[]'),
    deleted: Boolean(row.deleted),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function parseWorkoutRow(row) {
  return {
    id: row.id,
    name: row.name,
    routineId: row.routine_id,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    durationSeconds: row.duration_seconds,
    notes: row.notes,
    exercises: JSON.parse(row.exercises || '[]'),
    totalVolume: row.total_volume,
    totalSets: row.total_sets,
    deleted: Boolean(row.deleted),
    updatedAt: row.updated_at
  };
}

export default db;
