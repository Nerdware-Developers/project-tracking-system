import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get project health score
router.get('/project/:id/health', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // Get project data
    const [projects] = await pool.execute(
      'SELECT * FROM projects WHERE id = ?',
      [id]
    );

    if (projects.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const project = projects[0];

    // Get tasks
    const [tasks] = await pool.execute(
      'SELECT * FROM tasks WHERE project_id = ?',
      [id]
    );

    // Calculate health score
    let score = 100;
    const issues = [];

    // Check overdue tasks
    const now = new Date();
    const overdueTasks = tasks.filter(
      (t) => t.due_date && new Date(t.due_date) < now && t.status !== 'done'
    );
    if (overdueTasks.length > 0) {
      score -= overdueTasks.length * 5;
      issues.push(`${overdueTasks.length} overdue task(s)`);
    }

    // Check completion rate
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'done').length;
    const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 100;
    if (completionRate < 50) {
      score -= 20;
      issues.push('Low completion rate');
    }

    // Check upcoming deadlines (within 3 days)
    const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const upcomingDeadlines = tasks.filter(
      (t) =>
        t.due_date &&
        new Date(t.due_date) <= threeDaysFromNow &&
        new Date(t.due_date) > now &&
        t.status !== 'done'
    );
    if (upcomingDeadlines.length > 5) {
      score -= 10;
      issues.push('Many upcoming deadlines');
    }

    // Check project deadline
    if (project.end_date) {
      const daysUntilDeadline = Math.ceil(
        (new Date(project.end_date) - now) / (1000 * 60 * 60 * 24)
      );
      if (daysUntilDeadline < 0) {
        score -= 30;
        issues.push('Project deadline passed');
      } else if (daysUntilDeadline < 7 && completionRate < 80) {
        score -= 15;
        issues.push('Project deadline approaching');
      }
    }

    // Check unassigned tasks
    const unassignedTasks = tasks.filter((t) => !t.assigned_to && t.status !== 'done');
    if (unassignedTasks.length > totalTasks * 0.2) {
      score -= 10;
      issues.push('Many unassigned tasks');
    }

    score = Math.max(0, Math.min(100, score));

    let status = 'healthy';
    if (score < 50) status = 'critical';
    else if (score < 70) status = 'warning';
    else if (score < 90) status = 'good';

    res.json({
      score,
      status,
      issues,
      metrics: {
        total_tasks: totalTasks,
        completed_tasks: completedTasks,
        completion_rate: completionRate,
        overdue_tasks: overdueTasks.length,
        upcoming_deadlines: upcomingDeadlines.length,
        unassigned_tasks: unassignedTasks.length,
      },
    });
  } catch (error) {
    console.error('Get project health error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get team workload
router.get('/team/workload', authenticate, async (req, res) => {
  try {
    const [workload] = await pool.execute(`
      SELECT 
        u.id,
        u.name,
        u.email,
        COUNT(DISTINCT t.id) as total_tasks,
        COUNT(DISTINCT CASE WHEN t.status = 'done' THEN t.id END) as completed_tasks,
        COUNT(DISTINCT CASE WHEN t.status = 'in-progress' THEN t.id END) as in_progress_tasks,
        COUNT(DISTINCT CASE WHEN t.due_date < datetime('now') AND t.status != 'done' THEN t.id END) as overdue_tasks,
        SUM(t.estimated_time) as total_estimated_time,
        SUM(t.actual_time) as total_actual_time
      FROM users u
      LEFT JOIN tasks t ON u.id = t.assigned_to
      WHERE u.role != 'admin' OR t.id IS NOT NULL
      GROUP BY u.id, u.name, u.email
      ORDER BY total_tasks DESC
    `);

    res.json(workload);
  } catch (error) {
    console.error('Get team workload error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get burndown data
router.get('/project/:id/burndown', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const [projects] = await pool.execute(
      'SELECT start_date, end_date FROM projects WHERE id = ?',
      [id]
    );

    if (projects.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const project = projects[0];
    if (!project.start_date || !project.end_date) {
      return res.json({ message: 'Project needs start and end dates for burndown chart' });
    }

    // Get tasks completed over time
    const [tasks] = await pool.execute(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as total,
        SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) as completed
      FROM tasks
      WHERE project_id = ?
      GROUP BY DATE(created_at)
      ORDER BY date
    `, [id]);

    res.json({
      start_date: project.start_date,
      end_date: project.end_date,
      data: tasks,
    });
  } catch (error) {
    console.error('Get burndown error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

