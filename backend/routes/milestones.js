import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get milestones for a project
router.get('/project/:projectId', authenticate, async (req, res) => {
  try {
    const [milestones] = await pool.execute(
      'SELECT * FROM project_milestones WHERE project_id = ? ORDER BY due_date, created_at',
      [req.params.projectId]
    );
    res.json(milestones);
  } catch (error) {
    console.error('Get milestones error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create milestone
router.post('/', authenticate, async (req, res) => {
  try {
    const { project_id, name, description, due_date } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO project_milestones (project_id, name, description, due_date) VALUES (?, ?, ?, ?)',
      [project_id, name, description || null, due_date || null]
    );
    res.status(201).json({
      id: result.lastInsertRowid,
      project_id,
      name,
      description,
      due_date,
      completed: 0,
    });
  } catch (error) {
    console.error('Create milestone error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update milestone
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { name, description, due_date, completed } = req.body;
    const updateFields = [];
    const values = [];

    if (name) {
      updateFields.push('name = ?');
      values.push(name);
    }
    if (description !== undefined) {
      updateFields.push('description = ?');
      values.push(description);
    }
    if (due_date !== undefined) {
      updateFields.push('due_date = ?');
      values.push(due_date);
    }
    if (completed !== undefined) {
      updateFields.push('completed = ?');
      updateFields.push('completed_at = ?');
      values.push(completed ? 1 : 0);
      values.push(completed ? new Date().toISOString() : null);
    }

    if (updateFields.length > 0) {
      values.push(req.params.id);
      await pool.execute(
        `UPDATE project_milestones SET ${updateFields.join(', ')} WHERE id = ?`,
        values
      );
    }

    const [milestones] = await pool.execute(
      'SELECT * FROM project_milestones WHERE id = ?',
      [req.params.id]
    );
    res.json(milestones[0]);
  } catch (error) {
    console.error('Update milestone error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete milestone
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.execute('DELETE FROM project_milestones WHERE id = ?', [req.params.id]);
    res.json({ message: 'Milestone deleted' });
  } catch (error) {
    console.error('Delete milestone error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

