import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get user's saved filters
router.get('/', authenticate, async (req, res) => {
  try {
    const { filter_type } = req.query;
    let query = 'SELECT * FROM saved_filters WHERE user_id = ?';
    const params = [req.user.id];

    if (filter_type) {
      query += ' AND filter_type = ?';
      params.push(filter_type);
    }

    query += ' ORDER BY created_at DESC';

    const [filters] = await pool.execute(query, params);
    res.json(filters);
  } catch (error) {
    console.error('Get saved filters error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create saved filter
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, filter_type, filter_data } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO saved_filters (user_id, name, filter_type, filter_data) VALUES (?, ?, ?, ?)',
      [req.user.id, name, filter_type, JSON.stringify(filter_data)]
    );
    res.status(201).json({ id: result.lastInsertRowid, name, filter_type, filter_data });
  } catch (error) {
    console.error('Create saved filter error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete saved filter
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.execute('DELETE FROM saved_filters WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);
    res.json({ message: 'Filter deleted' });
  } catch (error) {
    console.error('Delete saved filter error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

