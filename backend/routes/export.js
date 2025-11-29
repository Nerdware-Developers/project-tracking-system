import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Export tasks to CSV
router.get('/tasks/csv', authenticate, async (req, res) => {
  try {
    const { project_id } = req.query;
    let query = `
      SELECT t.id, t.title, t.description, t.status, t.priority, t.due_date,
             p.name as project_name, u.name as assigned_to_name
      FROM tasks t
      LEFT JOIN projects p ON t.project_id = p.id
      LEFT JOIN users u ON t.assigned_to = u.id
      WHERE 1=1
    `;
    const params = [];

    if (project_id) {
      query += ' AND t.project_id = ?';
      params.push(project_id);
    }

    query += ' ORDER BY t.created_at DESC';

    const [tasks] = await pool.execute(query, params);

    // Convert to CSV
    const headers = ['ID', 'Title', 'Description', 'Status', 'Priority', 'Due Date', 'Project', 'Assigned To'];
    const rows = tasks.map((task) => [
      task.id,
      task.title,
      task.description || '',
      task.status,
      task.priority,
      task.due_date || '',
      task.project_name || '',
      task.assigned_to_name || '',
    ]);

    const csv = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=tasks.csv');
    res.send(csv);
  } catch (error) {
    console.error('Export CSV error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Export project report
router.get('/project/:id/report', authenticate, async (req, res) => {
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

    // Get tasks
    const [tasks] = await pool.execute(`
      SELECT t.*, u.name as assigned_to_name
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      WHERE t.project_id = ?
      ORDER BY t.created_at DESC
    `, [project.id]);

    // Get team members
    const [members] = await pool.execute(`
      SELECT u.id, u.name, u.email, u.role
      FROM project_members pm
      JOIN users u ON pm.user_id = u.id
      WHERE pm.project_id = ?
    `, [project.id]);

    const report = {
      project,
      tasks,
      team_members: members,
      summary: {
        total_tasks: tasks.length,
        completed_tasks: tasks.filter((t) => t.status === 'done').length,
        in_progress_tasks: tasks.filter((t) => t.status === 'in-progress').length,
        todo_tasks: tasks.filter((t) => t.status === 'todo').length,
      },
    };

    res.json(report);
  } catch (error) {
    console.error('Export report error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

