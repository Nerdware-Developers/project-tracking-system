import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get watchers for a task
router.get('/task/:taskId', authenticate, async (req, res) => {
  try {
    const [watchers] = await pool.execute(`
      SELECT tw.*, u.name as user_name, u.email, u.image
      FROM task_watchers tw
      JOIN users u ON tw.user_id = u.id
      WHERE tw.task_id = ?
    `, [req.params.taskId]);
    res.json(watchers);
  } catch (error) {
    console.error('Get watchers error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add watcher to task
router.post('/', authenticate, async (req, res) => {
  try {
    const { task_id } = req.body;
    await pool.execute(
      'INSERT OR IGNORE INTO task_watchers (task_id, user_id) VALUES (?, ?)',
      [task_id, req.user.id]
    );
    res.json({ message: 'Watching task' });
  } catch (error) {
    console.error('Add watcher error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Remove watcher from task
router.delete('/task/:taskId', authenticate, async (req, res) => {
  try {
    await pool.execute(
      'DELETE FROM task_watchers WHERE task_id = ? AND user_id = ?',
      [req.params.taskId, req.user.id]
    );
    res.json({ message: 'Stopped watching task' });
  } catch (error) {
    console.error('Remove watcher error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

