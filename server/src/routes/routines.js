import { Router } from 'express';
import crypto from 'node:crypto';
import db, { parseRoutineRow } from '../db.js';

const router = Router();

router.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM routines WHERE deleted = 0 ORDER BY updated_at DESC').all();
  res.json(rows.map(parseRoutineRow));
});

router.post('/', (req, res) => {
  const body = req.body || {};
  if (!body.name || !String(body.name).trim()) {
    return res.status(400).json({ error: 'Routine name is required' });
  }
  const id = body.id || crypto.randomUUID();
  const now = body.updatedAt || Date.now();
  const createdAt = body.createdAt || now;
  db.prepare(`
    INSERT INTO routines (id, name, notes, exercises, deleted, created_at, updated_at)
    VALUES (@id, @name, @notes, @exercises, 0, @created_at, @updated_at)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      notes = excluded.notes,
      exercises = excluded.exercises,
      deleted = 0,
      updated_at = excluded.updated_at
  `).run({
    id,
    name: String(body.name).trim(),
    notes: body.notes || '',
    exercises: JSON.stringify(body.exercises || []),
    created_at: createdAt,
    updated_at: now
  });
  const saved = db.prepare('SELECT * FROM routines WHERE id = ?').get(id);
  res.status(201).json(parseRoutineRow(saved));
});

router.put('/:id', (req, res) => {
  const body = req.body || {};
  const now = body.updatedAt || Date.now();
  db.prepare(`
    UPDATE routines
    SET name = @name, notes = @notes, exercises = @exercises, updated_at = @updated_at
    WHERE id = @id
  `).run({
    id: req.params.id,
    name: String(body.name || 'Untitled Routine').trim(),
    notes: body.notes || '',
    exercises: JSON.stringify(body.exercises || []),
    updated_at: now
  });
  const saved = db.prepare('SELECT * FROM routines WHERE id = ?').get(req.params.id);
  if (!saved) return res.status(404).json({ error: 'Routine not found' });
  res.json(parseRoutineRow(saved));
});

router.delete('/:id', (req, res) => {
  const now = Date.now();
  db.prepare('UPDATE routines SET deleted = 1, updated_at = ? WHERE id = ?').run(now, req.params.id);
  res.json({ ok: true, id: req.params.id });
});

export default router;
