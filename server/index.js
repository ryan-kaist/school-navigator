import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Import database (initializes on load)
import './db.js';

// Import route handlers
import mapsRouter from './routes/maps.js';
import nodesRouter from './routes/nodes.js';
import edgesRouter from './routes/edges.js';
import routeRouter from './routes/route.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ──────────────────────────────────────
app.use(cors());
app.use(express.json());

// Serve uploaded images statically
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// ── API Routes ─────────────────────────────────────
app.use('/api/maps', mapsRouter);
app.use('/api/maps', nodesRouter);
app.use('/api/maps', edgesRouter);
app.use('/api/maps', routeRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Error handler ──────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Start server ───────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('  🏫 School Navigator Server');
  console.log(`  ➜ Local: http://localhost:${PORT}`);
  console.log(`  ➜ API:   http://localhost:${PORT}/api/health`);
  console.log('');
});
