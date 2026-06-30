import { Router } from 'express';
import db from '../db.js';
import { findShortestPath } from '../lib/pathfinder.js';

const router = Router();

// GET /api/maps/:mapId/route?from=nodeId&to=nodeId — find shortest path
router.get('/:mapId/route', (req, res) => {
  const { mapId } = req.params;
  const { from, to } = req.query;

  if (!from || !to) {
    return res.status(400).json({ error: '"from" and "to" query parameters are required' });
  }

  if (from === to) {
    return res.json({ path: [], totalDistance: 0, steps: [], message: '이미 목적지에 도착해 있습니다!' });
  }

  const nodes = db.prepare('SELECT * FROM nodes').all();
  const edges = db.prepare('SELECT * FROM edges').all();

  if (nodes.length === 0) {
    return res.status(404).json({ error: 'No checkpoints found in database' });
  }

  // Verify start and end nodes exist
  const startNode = nodes.find((n) => n.id === from);
  const endNode = nodes.find((n) => n.id === to);

  if (!startNode) return res.status(404).json({ error: 'Start checkpoint not found' });
  if (!endNode) return res.status(404).json({ error: 'Destination checkpoint not found' });

  const result = findShortestPath(nodes, edges, from, to);

  if (!result) {
    return res.status(404).json({
      error: '경로를 찾을 수 없습니다. 두 장소 사이에 연결된 경로가 없습니다.',
    });
  }

  res.json(result);
});

export default router;
