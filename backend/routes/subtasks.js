import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get subtasks for a task
router.get('/task/:taskId', authenticate, async (req, res) => {
  try {
    const [subtasks] = await pool.execute(
      'SELECT * FROM task_subtasks WHERE task_id = ? ORDER BY created_at',
      [req.params.taskId]
    );
    res.json(subtasks);
  } catch (error) {
    console.error('Get subtasks error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create subtask
router.post('/', authenticate, async (req, res) => {
  try {
    const { task_id, title } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO task_subtasks (task_id, title) VALUES (?, ?)',
      [task_id, title]
    );
    res.status(201).json({ id: result.lastInsertRowid, task_id, title, completed: 0 });
  } catch (error) {
    console.error('Create subtask error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update subtask
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { title, completed } = req.body;
    const updateFields = [];
    const values = [];

    if (title !== undefined) {
      updateFields.push('title = ?');
      values.push(title);
    }
    if (completed !== undefined) {
      updateFields.push('completed = ?');
      values.push(completed ? 1 : 0);
    }

    if (updateFields.length > 0) {
      values.push(req.params.id);
      await pool.execute(
        `UPDATE task_subtasks SET ${updateFields.join(', ')} WHERE id = ?`,
        values
      );
    }

    const [subtasks] = await pool.execute(
      'SELECT * FROM task_subtasks WHERE id = ?',
      [req.params.id]
    );
    res.json(subtasks[0]);
  } catch (error) {
    console.error('Update subtask error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete subtask
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.execute('DELETE FROM task_subtasks WHERE id = ?', [req.params.id]);
    res.json({ message: 'Subtask deleted' });
  } catch (error) {
    console.error('Delete subtask error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

