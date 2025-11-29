import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get messages for a project
router.get('/project/:projectId', authenticate, async (req, res) => {
  try {
    const [messages] = await pool.execute(`
      SELECT tm.*, u.name as user_name, u.image as user_image
      FROM team_messages tm
      JOIN users u ON tm.user_id = u.id
      WHERE tm.project_id = ?
      ORDER BY tm.created_at ASC
    `, [req.params.projectId]);
    res.json(messages);
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Send message
router.post('/', authenticate, async (req, res) => {
  try {
    const { project_id, message } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO team_messages (project_id, user_id, message) VALUES (?, ?, ?)',
      [project_id, req.user.id, message]
    );
    
    const [messages] = await pool.execute(`
      SELECT tm.*, u.name as user_name, u.image as user_image
      FROM team_messages tm
      JOIN users u ON tm.user_id = u.id
      WHERE tm.id = ?
    `, [result.lastInsertRowid]);
    
    res.status(201).json(messages[0]);
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete message
router.delete('/:id', authenticate, async (req, res) => {
  try {
    // Check if user owns the message
    const [messages] = await pool.execute(
      'SELECT user_id FROM team_messages WHERE id = ?',
      [req.params.id]
    );

    if (messages.length === 0) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (messages[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await pool.execute('DELETE FROM team_messages WHERE id = ?', [req.params.id]);
    res.json({ message: 'Message deleted' });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

