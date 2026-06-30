import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import db from '../db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = Router();

// ── Multer config for image uploads ────────────────
const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `map_${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const allowed = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  },
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
});

// GET /api/maps — list all maps
router.get('/', (_req, res) => {
  const maps = db.prepare('SELECT * FROM maps ORDER BY floor_level ASC, name ASC').all();
  res.json(maps);
});

// GET /api/maps/:id — get map with nodes and edges
router.get('/:id', (req, res, next) => {
  // Skip if this looks like a sub-route (has more path segments handled elsewhere)
  if (['route'].some((r) => req.params.id === r)) return next();

  const map = db.prepare('SELECT * FROM maps WHERE id = ?').get(req.params.id);
  if (!map) return res.status(404).json({ error: 'Map not found' });

  const nodes = db.prepare('SELECT * FROM nodes WHERE map_id = ?').all(req.params.id);
  
  // Get all edges within this map OR connected to any node in this map (inter-floor edges)
  const edges = db.prepare(`
    SELECT DISTINCT * FROM edges 
    WHERE map_id = ? 
       OR from_node IN (SELECT id FROM nodes WHERE map_id = ?) 
       OR to_node IN (SELECT id FROM nodes WHERE map_id = ?)
  `).all(req.params.id, req.params.id, req.params.id);

  res.json({ ...map, nodes, edges });
});

// POST /api/maps — create map with image upload
router.post('/', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Image file is required' });

  const id = uuidv4();
  const { name = '새 지도', floor_level = 1, image_width = 0, image_height = 0 } = req.body;

  db.prepare(
    'INSERT INTO maps (id, name, floor_level, image_filename, image_width, image_height) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, name, Number(floor_level), req.file.filename, Number(image_width), Number(image_height));

  const map = db.prepare('SELECT * FROM maps WHERE id = ?').get(id);
  res.status(201).json(map);
});

// PUT /api/maps/:id — update map metadata
router.put('/:id', (req, res) => {
  const { name, floor_level } = req.body;
  const map = db.prepare('SELECT * FROM maps WHERE id = ?').get(req.params.id);
  if (!map) return res.status(404).json({ error: 'Map not found' });

  db.prepare(`
    UPDATE maps 
    SET name = ?, floor_level = ?, updated_at = datetime('now') 
    WHERE id = ?
  `).run(
    name !== undefined ? name : map.name,
    floor_level !== undefined ? Number(floor_level) : map.floor_level,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM maps WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// DELETE /api/maps/:id — delete map and its image
router.delete('/:id', (req, res) => {
  const map = db.prepare('SELECT * FROM maps WHERE id = ?').get(req.params.id);
  if (!map) return res.status(404).json({ error: 'Map not found' });

  // Remove image file
  const imagePath = path.join(__dirname, '..', 'uploads', map.image_filename);
  if (fs.existsSync(imagePath)) {
    fs.unlinkSync(imagePath);
  }

  db.prepare('DELETE FROM maps WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
