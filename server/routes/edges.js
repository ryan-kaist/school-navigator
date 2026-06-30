import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db.js';

const router = Router();

// POST /api/maps/:mapId/edges — connect two checkpoints
router.post('/:mapId/edges', (req, res) => {
  const { mapId } = req.params;
  const { from_node, to_node, type = 'walk', direction_hint } = req.body;

  if (!from_node || !to_node) {
    return res.status(400).json({ error: 'from_node and to_node are required' });
  }

  if (from_node === to_node) {
    return res.status(400).json({ error: 'Cannot connect a node to itself' });
  }

  // Verify both nodes exist in DB
  const nodeFrom = db.prepare('SELECT * FROM nodes WHERE id = ?').get(from_node);
  const nodeTo = db.prepare('SELECT * FROM nodes WHERE id = ?').get(to_node);

  if (!nodeFrom || !nodeTo) {
    return res.status(404).json({ error: 'One or both nodes not found in database' });
  }

  // Check duplicate edge (globally, since edges are node-to-node)
  const existingEdge = db
    .prepare(
      `SELECT id FROM edges WHERE (from_node = ? AND to_node = ?) OR (from_node = ? AND to_node = ?)`
    )
    .get(from_node, to_node, to_node, from_node);

  if (existingEdge) {
    return res.status(409).json({ error: 'Edge already exists between these nodes' });
  }

  const isInterFloor = nodeFrom.map_id !== nodeTo.map_id;
  let weight = 0;
  let finalEdgeType = type;

  if (isInterFloor) {
    // For inter-floor connections, assign a virtual weight (e.g. 0.15 for walking up/down)
    weight = 0.15;
    // Set default inter-floor type if it was 'walk'
    if (finalEdgeType === 'walk') {
      finalEdgeType = nodeFrom.type === 'elevator' || nodeTo.type === 'elevator' ? 'elevator' : 'stairs';
    }
  } else {
    // Calculate weight as Euclidean distance between nodes (using relative coords)
    weight = Math.sqrt(Math.pow(nodeTo.x - nodeFrom.x, 2) + Math.pow(nodeTo.y - nodeFrom.y, 2));
  }

  const id = uuidv4();
  const finalMapId = isInterFloor ? null : nodeFrom.map_id;

  db.prepare(
    'INSERT INTO edges (id, map_id, from_node, to_node, weight, type, direction_hint) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, finalMapId, from_node, to_node, weight, finalEdgeType, direction_hint || null);

  const edge = db.prepare('SELECT * FROM edges WHERE id = ?').get(id);
  res.status(201).json(edge);
});

// PUT /api/maps/:mapId/edges/:id — update edge
router.put('/:mapId/edges/:id', (req, res) => {
  const { direction_hint, type } = req.body;

  const existing = db
    .prepare('SELECT * FROM edges WHERE id = ?')
    .get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Edge not found' });

  db.prepare('UPDATE edges SET direction_hint = ?, type = ? WHERE id = ?').run(
    direction_hint !== undefined ? direction_hint : existing.direction_hint,
    type ?? existing.type,
    req.params.id
  );

  const edge = db.prepare('SELECT * FROM edges WHERE id = ?').get(req.params.id);
  res.json(edge);
});

// DELETE /api/maps/:mapId/edges/:id — remove edge
router.delete('/:mapId/edges/:id', (req, res) => {
  const existing = db
    .prepare('SELECT * FROM edges WHERE id = ?')
    .get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Edge not found' });

  db.prepare('DELETE FROM edges WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
