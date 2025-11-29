import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get user's favorite projects
router.get('/', authenticate, async (req, res) => {
  try {
    const [favorites] = await pool.execute(`
      SELECT p.*, u.name as created_by_name
      FROM project_favorites pf
      JOIN projects p ON pf.project_id = p.id
      LEFT JOIN users u ON p.created_by = u.id
      WHERE pf.user_id = ? AND p.is_archived = 0
      ORDER BY pf.created_at DESC
    `, [req.user.id]);
    res.json(favorites);
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add to favorites
router.post('/:projectId', authenticate, async (req, res) => {
  try {
    await pool.execute(
      'INSERT OR IGNORE INTO project_favorites (user_id, project_id) VALUES (?, ?)',
      [req.user.id, req.params.projectId]
    );
    res.json({ message: 'Added to favorites' });
  } catch (error) {
    console.error('Add favorite error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Remove from favorites
router.delete('/:projectId', authenticate, async (req, res) => {
  try {
    await pool.execute(
      'DELETE FROM project_favorites WHERE user_id = ? AND project_id = ?',
      [req.user.id, req.params.projectId]
    );
    res.json({ message: 'Removed from favorites' });
  } catch (error) {
    console.error('Remove favorite error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

