import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get tags for a task
router.get('/task/:taskId', authenticate, async (req, res) => {
  try {
    const [tags] = await pool.execute(
      'SELECT * FROM task_tags WHERE task_id = ?',
      [req.params.taskId]
    );
    res.json(tags);
  } catch (error) {
    console.error('Get tags error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add tag to task
router.post('/', authenticate, async (req, res) => {
  try {
    const { task_id, tag, color } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO task_tags (task_id, tag, color) VALUES (?, ?, ?)',
      [task_id, tag, color || '#0ea5e9']
    );
    res.status(201).json({ id: result.lastInsertRowid, task_id, tag, color: color || '#0ea5e9' });
  } catch (error) {
    console.error('Add tag error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Remove tag from task
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.execute('DELETE FROM task_tags WHERE id = ?', [req.params.id]);
    res.json({ message: 'Tag removed' });
  } catch (error) {
    console.error('Remove tag error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all unique tags
router.get('/all', authenticate, async (req, res) => {
  try {
    const [tags] = await pool.execute(
      'SELECT DISTINCT tag, color FROM task_tags ORDER BY tag'
    );
    res.json(tags);
  } catch (error) {
    console.error('Get all tags error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

