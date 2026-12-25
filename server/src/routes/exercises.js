import { Router } from 'express';
import crypto from 'node:crypto';
import db, { parseExerciseRow } from '../db.js';

const router = Router();

router.get('/', (req, res) => {
  const { q, muscle, equipment, custom } = req.query;
  let sql = 'SELECT * FROM exercises WHERE deleted = 0';
  const params = [];

  if (q) {
    sql += ' AND LOWER(name) LIKE ?';
    params.push(`%${String(q).toLowerCase()}%`);
  }
  if (muscle) {
    sql += ' AND LOWER(primary_muscles) LIKE ?';
    params.push(`%"${String(muscle).toLowerCase()}"%`);
  }
  if (equipment) {
    sql += ' AND LOWER(equipment) = ?';
    params.push(String(equipment).toLowerCase());
  }
  if (custom === 'true') {
    sql += ' AND is_custom = 1';
  }

  sql += ' ORDER BY is_custom DESC, name ASC';
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map(parseExerciseRow));
});

router.post('/', (req, res) => {
  const body = req.body || {};
  if (!body.name || !String(body.name).trim()) {
    return res.status(400).json({ error: 'Exercise name is required' });
  }
  const id = body.id || `custom-${crypto.randomUUID()}`;
  const now = body.updatedAt || Date.now();
  const stmt = db.prepare(`
    INSERT INTO exercises (
      id, name, category, equipment, level, mechanic, force,
      primary_muscles, secondary_muscles, instructions, is_custom, deleted, updated_at
    ) VALUES (
      @id, @name, @category, @equipment, @level, @mechanic, @force,
      @primary_muscles, @secondary_muscles, @instructions, 1, 0, @updated_at
    )
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      category = excluded.category,
      equipment = excluded.equipment,
      primary_muscles = excluded.primary_muscles,
      secondary_muscles = excluded.secondary_muscles,
      instructions = excluded.instructions,
      deleted = 0,
      updated_at = excluded.updated_at
  `);
  stmt.run({
    id,
    name: String(body.name).trim(),
    category: body.category || 'strength',
    equipment: body.equipment || 'other',
    level: body.level || 'intermediate',
    mechanic: body.mechanic || '',
    force: body.force || '',
    primary_muscles: JSON.stringify(body.primaryMuscles || ['other']),
    secondary_muscles: JSON.stringify(body.secondaryMuscles || []),
    instructions: JSON.stringify(body.instructions || []),
    updated_at: now
  });
  const saved = db.prepare('SELECT * FROM exercises WHERE id = ?').get(id);
  res.status(201).json(parseExerciseRow(saved));
});

router.delete('/:id', (req, res) => {
  const now = Date.now();
  db.prepare('UPDATE exercises SET deleted = 1, updated_at = ? WHERE id = ? AND is_custom = 1').run(
    now,
    req.params.id
  );
  res.json({ ok: true, id: req.params.id });
});

export default router;
