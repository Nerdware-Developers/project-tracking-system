import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import crypto from 'crypto';

const router = express.Router();

// Get webhooks
router.get('/', authenticate, async (req, res) => {
  try {
    const { project_id } = req.query;
    let query = 'SELECT * FROM webhooks WHERE user_id = ?';
    const params = [req.user.id];

    if (project_id) {
      query += ' AND (project_id = ? OR project_id IS NULL)';
      params.push(project_id);
    }

    const [webhooks] = await pool.execute(query, params);
    res.json(webhooks);
  } catch (error) {
    console.error('Get webhooks error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create webhook
router.post('/', authenticate, async (req, res) => {
  try {
    const { project_id, url, events } = req.body;
    const secret = crypto.randomBytes(32).toString('hex');

    const [result] = await pool.execute(
      'INSERT INTO webhooks (project_id, user_id, url, events, secret) VALUES (?, ?, ?, ?, ?)',
      [project_id || null, req.user.id, url, JSON.stringify(events), secret]
    );

    res.status(201).json({
      id: result.lastInsertRowid,
      url,
      events,
      secret, // Only show once
    });
  } catch (error) {
    console.error('Create webhook error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete webhook
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.execute('DELETE FROM webhooks WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);
    res.json({ message: 'Webhook deleted' });
  } catch (error) {
    console.error('Delete webhook error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

