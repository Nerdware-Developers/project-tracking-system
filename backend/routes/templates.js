import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get all templates
router.get('/', authenticate, async (req, res) => {
  try {
    const [templates] = await pool.execute(`
      SELECT pt.*, u.name as created_by_name
      FROM project_templates pt
      LEFT JOIN users u ON pt.created_by = u.id
      WHERE pt.is_public = 1 OR pt.created_by = ?
      ORDER BY pt.created_at DESC
    `, [req.user.id]);
    res.json(templates);
  } catch (error) {
    console.error('Get templates error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create template
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, description, template_data, is_public } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO project_templates (name, description, template_data, created_by, is_public) VALUES (?, ?, ?, ?, ?)',
      [name, description || null, JSON.stringify(template_data), req.user.id, is_public ? 1 : 0]
    );
    res.status(201).json({ id: result.lastInsertRowid, name, description, template_data, is_public });
  } catch (error) {
    console.error('Create template error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Use template to create project
router.post('/:id/use', authenticate, async (req, res) => {
  try {
    const [templates] = await pool.execute(
      'SELECT * FROM project_templates WHERE id = ? AND (is_public = 1 OR created_by = ?)',
      [req.params.id, req.user.id]
    );

    if (templates.length === 0) {
      return res.status(404).json({ message: 'Template not found' });
    }

    const template = templates[0];
    const templateData = JSON.parse(template.template_data);

    // Create project from template
    const [projectResult] = await pool.execute(
      'INSERT INTO projects (name, description, start_date, end_date, status, created_by) VALUES (?, ?, ?, ?, ?, ?)',
      [
        templateData.name || 'New Project',
        templateData.description || null,
        templateData.start_date || null,
        templateData.end_date || null,
        templateData.status || 'planning',
        req.user.id
      ]
    );
    const projectId = projectResult.lastInsertRowid;

    // Add team members if specified
    if (templateData.team_members && Array.isArray(templateData.team_members)) {
      for (const memberId of templateData.team_members) {
        await pool.execute(
          'INSERT INTO project_members (project_id, user_id) VALUES (?, ?)',
          [projectId, memberId]
        );
      }
    }

    // Add creator as member
    await pool.execute(
      'INSERT INTO project_members (project_id, user_id) VALUES (?, ?)',
      [projectId, req.user.id]
    );

    // Create tasks from template
    if (templateData.tasks && Array.isArray(templateData.tasks)) {
      for (const task of templateData.tasks) {
        const [taskResult] = await pool.execute(
          'INSERT INTO tasks (project_id, title, description, assigned_to, priority, due_date, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            projectId,
            task.title,
            task.description || null,
            task.assigned_to || null,
            task.priority || 'medium',
            task.due_date || null,
            task.status || 'todo'
          ]
        );
      }
    }

    res.status(201).json({ message: 'Project created from template', project_id: projectId });
  } catch (error) {
    console.error('Use template error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete template
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.execute(
      'DELETE FROM project_templates WHERE id = ? AND created_by = ?',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Template deleted' });
  } catch (error) {
    console.error('Delete template error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

