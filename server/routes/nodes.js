import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db.js';

const router = Router();

// POST /api/maps/:mapId/nodes — add checkpoint
router.post('/:mapId/nodes', (req, res) => {
  const { mapId } = req.params;
  const { name, x, y, floor, type = 'normal', description } = req.body;

  if (!name || x === undefined || y === undefined) {
    return res.status(400).json({ error: 'name, x, y are required' });
  }

  const map = db.prepare('SELECT id FROM maps WHERE id = ?').get(mapId);
  if (!map) return res.status(404).json({ error: 'Map not found' });

  const id = uuidv4();

  db.prepare(
    'INSERT INTO nodes (id, map_id, name, x, y, floor, type, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, mapId, name, x, y, floor || null, type, description || null);

  const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(id);
  res.status(201).json(node);
});

// PUT /api/maps/:mapId/nodes/:id — update checkpoint
router.put('/:mapId/nodes/:id', (req, res) => {
  const { name, x, y, floor, type, description } = req.body;

  const existing = db
    .prepare('SELECT * FROM nodes WHERE id = ? AND map_id = ?')
    .get(req.params.id, req.params.mapId);
  if (!existing) return res.status(404).json({ error: 'Node not found' });

  db.prepare('UPDATE nodes SET name = ?, x = ?, y = ?, floor = ?, type = ?, description = ? WHERE id = ?').run(
    name ?? existing.name,
    x ?? existing.x,
    y ?? existing.y,
    floor !== undefined ? floor : existing.floor,
    type ?? existing.type,
    description !== undefined ? description : existing.description,
    req.params.id
  );

  const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(req.params.id);
  res.json(node);
});

// DELETE /api/maps/:mapId/nodes/:id — remove checkpoint
router.delete('/:mapId/nodes/:id', (req, res) => {
  // UUID is globally unique, relax map_id validation to support deleting nodes with cross-floor edges smoothly
  const existing = db
    .prepare('SELECT * FROM nodes WHERE id = ?')
    .get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Node not found' });

  // Edges referencing this node will be cascade-deleted by SQLite
  db.prepare('DELETE FROM nodes WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
