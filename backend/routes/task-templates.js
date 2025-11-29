import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get task templates
router.get('/', authenticate, async (req, res) => {
  try {
    const [templates] = await pool.execute(`
      SELECT tt.*, u.name as created_by_name
      FROM task_templates tt
      LEFT JOIN users u ON tt.created_by = u.id
      WHERE tt.is_public = 1 OR tt.created_by = ?
      ORDER BY tt.created_at DESC
    `, [req.user.id]);
    res.json(templates);
  } catch (error) {
    console.error('Get task templates error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create task template
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, description, template_data, is_public } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO task_templates (name, description, template_data, created_by, is_public) VALUES (?, ?, ?, ?, ?)',
      [name, description || null, JSON.stringify(template_data), req.user.id, is_public ? 1 : 0]
    );
    res.status(201).json({ id: result.lastInsertRowid, name, description, template_data, is_public });
  } catch (error) {
    console.error('Create task template error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Use template to create task
router.post('/:id/use', authenticate, async (req, res) => {
  try {
    const { project_id } = req.body;
    const [templates] = await pool.execute(
      'SELECT * FROM task_templates WHERE id = ? AND (is_public = 1 OR created_by = ?)',
      [req.params.id, req.user.id]
    );

    if (templates.length === 0) {
      return res.status(404).json({ message: 'Template not found' });
    }

    const template = templates[0];
    const templateData = JSON.parse(template.template_data);

    // Create task from template
    const [taskResult] = await pool.execute(
      'INSERT INTO tasks (project_id, title, description, assigned_to, priority, due_date, status, estimated_time, story_points) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        project_id,
        templateData.title || 'New Task',
        templateData.description || null,
        templateData.assigned_to || null,
        templateData.priority || 'medium',
        templateData.due_date || null,
        templateData.status || 'todo',
        templateData.estimated_time || null,
        templateData.story_points || null,
      ]
    );

    res.status(201).json({ message: 'Task created from template', task_id: taskResult.lastInsertRowid });
  } catch (error) {
    console.error('Use task template error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete template
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.execute(
      'DELETE FROM task_templates WHERE id = ? AND created_by = ?',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Template deleted' });
  } catch (error) {
    console.error('Delete task template error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

