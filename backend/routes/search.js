import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Global search
router.get('/', authenticate, async (req, res) => {
  try {
    const { q, type } = req.query;
    
    if (!q || q.trim().length === 0) {
      return res.json({ projects: [], tasks: [], users: [] });
    }

    const searchTerm = `%${q}%`;

    const results = {
      projects: [],
      tasks: [],
      users: [],
    };

    // Search projects
    if (!type || type === 'projects') {
      const [projects] = await pool.execute(`
        SELECT p.*, u.name as created_by_name
        FROM projects p
        LEFT JOIN users u ON p.created_by = u.id
        WHERE (p.name LIKE ? OR p.description LIKE ?) AND p.is_archived = 0
        ORDER BY p.created_at DESC
        LIMIT 10
      `, [searchTerm, searchTerm]);
      results.projects = projects;
    }

    // Search tasks
    if (!type || type === 'tasks') {
      const [tasks] = await pool.execute(`
        SELECT t.*, p.name as project_name, u.name as assigned_to_name
        FROM tasks t
        LEFT JOIN projects p ON t.project_id = p.id
        LEFT JOIN users u ON t.assigned_to = u.id
        WHERE (t.title LIKE ? OR t.description LIKE ?) AND p.is_archived = 0
        ORDER BY t.created_at DESC
        LIMIT 20
      `, [searchTerm, searchTerm]);
      results.tasks = tasks;
    }

    // Search users
    if (!type || type === 'users') {
      const [users] = await pool.execute(`
        SELECT id, name, email, role, image
        FROM users
        WHERE name LIKE ? OR email LIKE ?
        ORDER BY name
        LIMIT 10
      `, [searchTerm, searchTerm]);
      results.users = users;
    }

    res.json(results);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

