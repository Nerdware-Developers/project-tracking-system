import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get activity logs
router.get('/', authenticate, async (req, res) => {
  try {
    const { project_id, user_id, limit = 50 } = req.query;
    let query = `
      SELECT al.*, 
             u.name as user_name, 
             u.image as user_image,
             p.name as project_name
      FROM activity_logs al
      JOIN users u ON al.user_id = u.id
      LEFT JOIN projects p ON al.project_id = p.id
      WHERE 1=1
    `;
    const params = [];

    if (project_id) {
      query += ' AND al.project_id = ?';
      params.push(project_id);
    }
    if (user_id) {
      query += ' AND al.user_id = ?';
      params.push(user_id);
    }

    query += ' ORDER BY al.created_at DESC LIMIT ?';
    params.push(parseInt(limit));

    const [activities] = await pool.execute(query, params);
    res.json(activities);
  } catch (error) {
    console.error('Get activities error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

