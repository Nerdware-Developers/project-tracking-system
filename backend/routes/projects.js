import express from 'express';
import { body, validationResult } from 'express-validator';
import pool from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get all projects
router.get('/', authenticate, async (req, res) => {
  try {
    const { archived } = req.query;
    const showArchived = archived === 'true';
    
    const [projects] = await pool.execute(`
      SELECT p.*, 
             u.name as created_by_name,
             COUNT(DISTINCT t.id) as task_count,
             COUNT(DISTINCT CASE WHEN t.status = 'done' THEN t.id END) as completed_tasks
      FROM projects p
      LEFT JOIN users u ON p.created_by = u.id
      LEFT JOIN tasks t ON p.id = t.project_id
      WHERE p.is_archived = ${showArchived ? 1 : 0}
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `);

    // Get team members for each project
    for (let project of projects) {
      const [members] = await pool.execute(`
        SELECT u.id, u.name, u.email, u.role, u.image
        FROM project_members pm
        JOIN users u ON pm.user_id = u.id
        WHERE pm.project_id = ?
      `, [project.id]);
      project.team_members = members;
    }

    res.json(projects);
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get project by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const [projects] = await pool.execute(`
      SELECT p.*, u.name as created_by_name
      FROM projects p
      LEFT JOIN users u ON p.created_by = u.id
      WHERE p.id = ?
    `, [req.params.id]);

    if (projects.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const project = projects[0];

    // Get team members
    const [members] = await pool.execute(`
      SELECT u.id, u.name, u.email, u.role, u.image
      FROM project_members pm
      JOIN users u ON pm.user_id = u.id
      WHERE pm.project_id = ?
    `, [project.id]);
    project.team_members = members;

    // Get tasks
    const [tasks] = await pool.execute(`
      SELECT t.*, u.name as assigned_to_name, u.image as assigned_to_image
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      WHERE t.project_id = ?
      ORDER BY t.created_at DESC
    `, [project.id]);
    project.tasks = tasks;

    res.json(project);
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create project
router.post('/', authenticate, [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('description').optional(),
  body('start_date').optional().custom((value) => {
    if (!value || value === '') return true;
    return /^\d{4}-\d{2}-\d{2}$/.test(value);
  }).withMessage('Start date must be a valid date (YYYY-MM-DD)'),
  body('end_date').optional().custom((value) => {
    if (!value || value === '') return true;
    return /^\d{4}-\d{2}-\d{2}$/.test(value);
  }).withMessage('End date must be a valid date (YYYY-MM-DD)'),
  body('status').isIn(['planning', 'active', 'on_hold', 'completed', 'cancelled']).optional()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, start_date, end_date, status, team_members } = req.body;
    
    // Convert empty strings to null
    const cleanStartDate = start_date && start_date.trim() !== '' ? start_date : null;
    const cleanEndDate = end_date && end_date.trim() !== '' ? end_date : null;

    const [result] = await pool.execute(
      'INSERT INTO projects (name, description, start_date, end_date, status, created_by) VALUES (?, ?, ?, ?, ?, ?)',
      [name, description || null, cleanStartDate, cleanEndDate, status || 'planning', req.user.id]
    );

    const projectId = result.insertId;

    // Add team members
    if (team_members && Array.isArray(team_members)) {
      for (const memberId of team_members) {
        await pool.execute(
          'INSERT INTO project_members (project_id, user_id) VALUES (?, ?)',
          [projectId, memberId]
        );
      }
    }

    // Add creator as team member
    await pool.execute(
      'INSERT INTO project_members (project_id, user_id) VALUES (?, ?)',
      [projectId, req.user.id]
    );

    // Log activity
    await pool.execute(
      'INSERT INTO activity_logs (user_id, project_id, action, description) VALUES (?, ?, ?, ?)',
      [req.user.id, projectId, 'project_created', `Created project "${name}"`]
    );

    const [projects] = await pool.execute(`
      SELECT p.*, u.name as created_by_name
      FROM projects p
      LEFT JOIN users u ON p.created_by = u.id
      WHERE p.id = ?
    `, [projectId]);

    res.status(201).json(projects[0]);
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update project
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { name, description, start_date, end_date, status, team_members, color } = req.body;
    const projectId = req.params.id;

    // Check permissions
    const [projects] = await pool.execute(
      'SELECT created_by FROM projects WHERE id = ?',
      [projectId]
    );

    if (projects.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const isCreator = projects[0].created_by === req.user.id;
    const isManager = req.user.role === 'manager' || req.user.role === 'admin';

    if (!isCreator && !isManager) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const updateFields = [];
    const values = [];

    if (name) {
      updateFields.push('name = ?');
      values.push(name);
    }
    if (description !== undefined) {
      updateFields.push('description = ?');
      values.push(description || null);
    }
    if (start_date !== undefined) {
      updateFields.push('start_date = ?');
      values.push(start_date && start_date.trim() !== '' ? start_date : null);
    }
    if (end_date !== undefined) {
      updateFields.push('end_date = ?');
      values.push(end_date && end_date.trim() !== '' ? end_date : null);
    }
    if (status) {
      updateFields.push('status = ?');
      values.push(status);
    }
    if (color !== undefined) {
      updateFields.push('color = ?');
      values.push(color || null);
    }

    if (updateFields.length > 0) {
      values.push(projectId);
      await pool.execute(
        `UPDATE projects SET ${updateFields.join(', ')} WHERE id = ?`,
        values
      );
    }

    // Update team members
    if (team_members && Array.isArray(team_members)) {
      await pool.execute('DELETE FROM project_members WHERE project_id = ?', [projectId]);
      for (const memberId of team_members) {
        await pool.execute(
          'INSERT INTO project_members (project_id, user_id) VALUES (?, ?)',
          [projectId, memberId]
        );
      }
    }

    // Log activity
    await pool.execute(
      'INSERT INTO activity_logs (user_id, project_id, action, description) VALUES (?, ?, ?, ?)',
      [req.user.id, projectId, 'project_updated', 'Updated project details']
    );

    const [updatedProjects] = await pool.execute(`
      SELECT p.*, u.name as created_by_name
      FROM projects p
      LEFT JOIN users u ON p.created_by = u.id
      WHERE p.id = ?
    `, [projectId]);

    res.json(updatedProjects[0]);
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete project
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const projectId = req.params.id;

    // Check if project exists and get creator
    const [projects] = await pool.execute(
      'SELECT created_by FROM projects WHERE id = ?',
      [projectId]
    );

    if (projects.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const isCreator = projects[0].created_by === req.user.id;
    const isAdmin = req.user.role === 'admin';
    const isManager = req.user.role === 'manager';

    // Allow deletion if user is creator, admin, or manager
    if (!isCreator && !isAdmin && !isManager) {
      return res.status(403).json({ message: 'Forbidden: You can only delete your own projects' });
    }

    await pool.execute('DELETE FROM projects WHERE id = ?', [projectId]);
    
    // Log activity
    await pool.execute(
      'INSERT INTO activity_logs (user_id, action, description) VALUES (?, ?, ?)',
      [req.user.id, 'project_deleted', `Deleted project with ID ${projectId}`]
    );

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Archive/Unarchive project
router.put('/:id/archive', authenticate, async (req, res) => {
  try {
    const { archived } = req.body;
    const projectId = req.params.id;

    // Check permissions
    const [projects] = await pool.execute(
      'SELECT created_by FROM projects WHERE id = ?',
      [projectId]
    );

    if (projects.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const isCreator = projects[0].created_by === req.user.id;
    const isAdmin = req.user.role === 'admin';
    const isManager = req.user.role === 'manager';

    if (!isCreator && !isAdmin && !isManager) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await pool.execute(
      'UPDATE projects SET is_archived = ? WHERE id = ?',
      [archived ? 1 : 0, projectId]
    );

    res.json({ message: `Project ${archived ? 'archived' : 'unarchived'} successfully` });
  } catch (error) {
    console.error('Archive project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

