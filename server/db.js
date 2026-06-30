import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'school_nav.db'));

// Performance: WAL mode + foreign keys
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Schema Check & Migration Logic
// If tables exist but are missing new columns (like floor_level, nodes.type, edges.type, or nullable map_id in edges), drop and recreate.
let needRecreate = false;
try {
  const mapColumns = db.prepare("PRAGMA table_info(maps)").all();
  const hasFloorLevel = mapColumns.some(col => col.name === 'floor_level');
  
  const nodeColumns = db.prepare("PRAGMA table_info(nodes)").all();
  const hasNodeType = nodeColumns.some(col => col.name === 'type');

  const edgeColumns = db.prepare("PRAGMA table_info(edges)").all();
  const hasEdgeType = edgeColumns.some(col => col.name === 'type');
  const isMapIdNullable = edgeColumns.find(col => col.name === 'map_id')?.notnull === 0;

  if (mapColumns.length > 0 && (!hasFloorLevel || !hasNodeType || !hasEdgeType || !isMapIdNullable)) {
    needRecreate = true;
  }
} catch (e) {
  // Tables do not exist yet
}

if (needRecreate) {
  console.log('🔄 Old database schema detected. Recreating tables for multi-floor support...');
  db.pragma('foreign_keys = OFF');
  db.exec(`
    DROP TABLE IF EXISTS edges;
    DROP TABLE IF EXISTS nodes;
    DROP TABLE IF EXISTS maps;
  `);
  db.pragma('foreign_keys = ON');
}

// Create tables with updated schema
db.exec(`
  CREATE TABLE IF NOT EXISTS maps (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    floor_level INTEGER NOT NULL DEFAULT 1,
    image_filename TEXT NOT NULL,
    image_width INTEGER DEFAULT 0,
    image_height INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS nodes (
    id TEXT PRIMARY KEY,
    map_id TEXT NOT NULL,
    name TEXT NOT NULL,
    x REAL NOT NULL,
    y REAL NOT NULL,
    floor TEXT,
    type TEXT DEFAULT 'normal',
    description TEXT,
    FOREIGN KEY (map_id) REFERENCES maps(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS edges (
    id TEXT PRIMARY KEY,
    map_id TEXT,
    from_node TEXT NOT NULL,
    to_node TEXT NOT NULL,
    weight REAL DEFAULT 0,
    type TEXT DEFAULT 'walk',
    direction_hint TEXT,
    FOREIGN KEY (from_node) REFERENCES nodes(id) ON DELETE CASCADE,
    FOREIGN KEY (to_node) REFERENCES nodes(id) ON DELETE CASCADE
  );
`);

export default db;
