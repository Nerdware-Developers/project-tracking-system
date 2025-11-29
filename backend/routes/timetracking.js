import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get time logs for a task
router.get('/task/:taskId', authenticate, async (req, res) => {
  try {
    const [logs] = await pool.execute(`
      SELECT tl.*, u.name as user_name
      FROM time_logs tl
      JOIN users u ON tl.user_id = u.id
      WHERE tl.task_id = ?
      ORDER BY tl.created_at DESC
    `, [req.params.taskId]);
    res.json(logs);
  } catch (error) {
    console.error('Get time logs error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Start time tracking
router.post('/start', authenticate, async (req, res) => {
  try {
    const { task_id, description } = req.body;
    const startTime = new Date().toISOString();
    
    const [result] = await pool.execute(
      'INSERT INTO time_logs (task_id, user_id, start_time, description) VALUES (?, ?, ?, ?)',
      [task_id, req.user.id, startTime, description || null]
    );
    
    res.status(201).json({
      id: result.lastInsertRowid,
      task_id,
      user_id: req.user.id,
      start_time: startTime,
      description: description || null,
    });
  } catch (error) {
    console.error('Start time tracking error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Stop time tracking
router.put('/stop/:id', authenticate, async (req, res) => {
  try {
    const endTime = new Date();
    const [logs] = await pool.execute(
      'SELECT start_time FROM time_logs WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (logs.length === 0) {
      return res.status(404).json({ message: 'Time log not found' });
    }

    const startTime = new Date(logs[0].start_time);
    const duration = Math.floor((endTime - startTime) / 1000 / 60); // Duration in minutes

    await pool.execute(
      'UPDATE time_logs SET end_time = ?, duration = ? WHERE id = ?',
      [endTime.toISOString(), duration, req.params.id]
    );

    // Update task actual_time
    const [timeLog] = await pool.execute(
      'SELECT task_id FROM time_logs WHERE id = ?',
      [req.params.id]
    );
    
    if (timeLog.length > 0) {
      const [taskTimes] = await pool.execute(
        'SELECT SUM(duration) as total FROM time_logs WHERE task_id = ?',
        [timeLog[0].task_id]
      );
      const totalMinutes = taskTimes[0].total || 0;
      await pool.execute(
        'UPDATE tasks SET actual_time = ? WHERE id = ?',
        [totalMinutes, timeLog[0].task_id]
      );
    }

    res.json({ message: 'Time tracking stopped', duration });
  } catch (error) {
    console.error('Stop time tracking error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get active time log for user
router.get('/active', authenticate, async (req, res) => {
  try {
    const [logs] = await pool.execute(
      'SELECT * FROM time_logs WHERE user_id = ? AND end_time IS NULL ORDER BY start_time DESC LIMIT 1',
      [req.user.id]
    );
    res.json(logs[0] || null);
  } catch (error) {
    console.error('Get active time log error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

