import { Router } from 'express';
import db, { parseExerciseRow, parseRoutineRow, parseWorkoutRow } from '../db.js';
import { importHevyCSV, importIronLogJSON } from '../lib/importer.js';

const router = Router();
const KG_TO_LB = 2.2046226218;

function formatHevyDate(ts) {
  const d = new Date(ts);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = d.getDate();
  const mon = months[d.getMonth()];
  const yr = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day} ${mon} ${yr}, ${hh}:${mm}`;
}

function csvEsc(val) {
  const s = String(val ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

router.post('/import-csv', (req, res) => {
  const csv = typeof req.body === 'string' ? req.body : req.body?.csv;
  if (!csv || !String(csv).trim()) {
    return res.status(400).json({ error: 'CSV content is required' });
  }
  const result = importHevyCSV(String(csv));
  res.json({ ok: true, ...result });
});

router.post('/import-json', (req, res) => {
  const payload = req.body;
  if (!payload || typeof payload !== 'object') {
    return res.status(400).json({ error: 'Valid JSON backup is required' });
  }
  const result = importIronLogJSON(payload);
  res.json({ ok: true, ...result });
});

router.get('/export-csv', (req, res) => {
  const unit = req.query.unit === 'lbs' ? 'lbs' : 'kg';
  const weightCol = unit === 'lbs' ? 'weight_lbs' : 'weight_kg';
  const workouts = db
    .prepare('SELECT * FROM workouts WHERE deleted = 0 ORDER BY started_at DESC')
    .all()
    .map(parseWorkoutRow);

  const lines = [
    `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","${weightCol}","reps","distance_miles","duration_seconds","rpe"`
  ];

  for (const w of workouts) {
    const startStr = formatHevyDate(w.startedAt);
    const endStr = formatHevyDate(w.completedAt || w.startedAt);
    for (const ex of w.exercises || []) {
      const done = (ex.sets || []).filter((s) => s.completed);
      done.forEach((s, idx) => {
        const rawW = Number(s.weight) || 0;
        const outW =
          rawW === 0
            ? ''
            : unit === 'lbs'
            ? Math.round(rawW * KG_TO_LB * 10) / 10
            : Math.round(rawW * 10) / 10;
        lines.push(
          [
            csvEsc(w.name),
            csvEsc(startStr),
            csvEsc(endStr),
            csvEsc(w.notes || ''),
            csvEsc(ex.exerciseName),
            '',
            csvEsc(ex.notes || ''),
            idx,
            csvEsc(s.type || 'normal'),
            outW,
            s.reps ?? '',
            '',
            '',
            ''
          ].join(',')
        );
      });
    }
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="ironlog-export-${new Date().toISOString().slice(0, 10)}.csv"`
  );
  res.send(lines.join('\n'));
});

router.get('/export-json', (_req, res) => {
  const workouts = db
    .prepare('SELECT * FROM workouts WHERE deleted = 0 ORDER BY started_at DESC')
    .all()
    .map(parseWorkoutRow);
  const routines = db
    .prepare('SELECT * FROM routines WHERE deleted = 0 ORDER BY updated_at DESC')
    .all()
    .map(parseRoutineRow);
  const customExercises = db
    .prepare('SELECT * FROM exercises WHERE deleted = 0 AND is_custom = 1 ORDER BY name ASC')
    .all()
    .map(parseExerciseRow);

  res.setHeader('Content-Type', 'application/json');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="ironlog-backup-${new Date().toISOString().slice(0, 10)}.json"`
  );
  res.json({
    exportedAt: new Date().toISOString(),
    workouts,
    routines,
    customExercises
  });
});

export default router;
