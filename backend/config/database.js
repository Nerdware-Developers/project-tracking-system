import Database from 'better-sqlite3';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Use SQLite for easier setup (no server required)
const db = new Database(path.join(__dirname, '../database.sqlite'));

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create a pool-like interface for compatibility
const pool = {
  execute: async (query, params = []) => {
    try {
      const upperQuery = query.trim().toUpperCase();
      if (upperQuery.startsWith('SELECT') || upperQuery.startsWith('WITH')) {
        const stmt = db.prepare(query);
        const rows = stmt.all(params);
        return [rows];
      } else {
        const stmt = db.prepare(query);
        const result = stmt.run(params);
        return [{ 
          insertId: result.lastInsertRowid, 
          lastInsertRowid: result.lastInsertRowid,
          affectedRows: result.changes 
        }];
      }
    } catch (error) {
      throw error;
    }
  }
};

export default pool;
export { db };

