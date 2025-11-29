import express from 'express';
import { body, validationResult } from 'express-validator';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

// Get all tasks
router.get('/', authenticate, async (req, res) => {
  try {
    const { project_id, assigned_to, status } = req.query;
    let query = `
      SELECT t.*, 
             u.name as assigned_to_name, 
             u.image as assigned_to_image,
             p.name as project_name
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      LEFT JOIN projects p ON t.project_id = p.id
      WHERE 1=1
    `;
    const params = [];

    if (project_id) {
      query += ' AND t.project_id = ?';
      params.push(project_id);
    }
    if (assigned_to) {
      query += ' AND t.assigned_to = ?';
      params.push(assigned_to);
    }
    if (status) {
      query += ' AND t.status = ?';
      params.push(status);
    }

    query += ' ORDER BY t.created_at DESC';

    const [tasks] = await pool.execute(query, params);

    // Get attachments for each task
    for (let task of tasks) {
      const [attachments] = await pool.execute(
        'SELECT * FROM task_attachments WHERE task_id = ?',
        [task.id]
      );
      task.attachments = attachments;
    }

    res.json(tasks);
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get task by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const [tasks] = await pool.execute(`
      SELECT t.*, 
             u.name as assigned_to_name, 
             u.image as assigned_to_image,
             p.name as project_name
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      LEFT JOIN projects p ON t.project_id = p.id
      WHERE t.id = ?
    `, [req.params.id]);

    if (tasks.length === 0) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const task = tasks[0];

    // Get attachments
    const [attachments] = await pool.execute(
      'SELECT * FROM task_attachments WHERE task_id = ?',
      [task.id]
    );
    task.attachments = attachments;

    // Get comments
    const [comments] = await pool.execute(`
      SELECT c.*, u.name as user_name, u.image as user_image
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.task_id = ?
      ORDER BY c.created_at ASC
    `, [task.id]);
    task.comments = comments;

    res.json(task);
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create task
router.post('/', authenticate, upload.array('attachments', 10), [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('project_id').isInt().withMessage('Project ID is required'),
  body('priority').isIn(['low', 'medium', 'high']).optional(),
  body('status').isIn(['todo', 'in-progress', 'done']).optional()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, project_id, assigned_to, priority, due_date, status } = req.body;

    const [result] = await pool.execute(
      'INSERT INTO tasks (title, description, project_id, assigned_to, priority, due_date, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [title, description || null, project_id, assigned_to || null, priority || 'medium', due_date || null, status || 'todo']
    );

    const taskId = result.insertId;

    // Handle file uploads
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        await pool.execute(
          'INSERT INTO task_attachments (task_id, filename, filepath, file_size) VALUES (?, ?, ?, ?)',
          [taskId, file.originalname, `/uploads/${file.filename}`, file.size]
        );
      }
    }

    // Create notification if assigned
    if (assigned_to) {
      const { createNotification } = await import('../utils/notifications.js');
      await createNotification(
        assigned_to,
        'task_assigned',
        'New Task Assigned',
        `You have been assigned to task: ${title}`,
        taskId,
        'task'
      );
    }

    // Log activity
    await pool.execute(
      'INSERT INTO activity_logs (user_id, project_id, action, description) VALUES (?, ?, ?, ?)',
      [req.user.id, project_id, 'task_created', `Created task "${title}"`]
    );

    const [tasks] = await pool.execute(`
      SELECT t.*, 
             u.name as assigned_to_name, 
             u.image as assigned_to_image,
             p.name as project_name
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      LEFT JOIN projects p ON t.project_id = p.id
      WHERE t.id = ?
    `, [taskId]);

    res.status(201).json(tasks[0]);
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update task
router.put('/:id', authenticate, upload.array('attachments', 10), async (req, res) => {
  try {
    const { title, description, assigned_to, priority, due_date, status } = req.body;
    const taskId = req.params.id;

    const updateFields = [];
    const values = [];

    if (title) {
      updateFields.push('title = ?');
      values.push(title);
    }
    if (description !== undefined) {
      updateFields.push('description = ?');
      values.push(description);
    }
    if (assigned_to !== undefined) {
      updateFields.push('assigned_to = ?');
      values.push(assigned_to);
    }
    if (priority) {
      updateFields.push('priority = ?');
      values.push(priority);
    }
    if (due_date !== undefined) {
      updateFields.push('due_date = ?');
      values.push(due_date);
    }
    if (status) {
      updateFields.push('status = ?');
      values.push(status);
    }

    if (updateFields.length > 0) {
      values.push(taskId);
      await pool.execute(
        `UPDATE tasks SET ${updateFields.join(', ')} WHERE id = ?`,
        values
      );
    }

    // Handle new file uploads
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        await pool.execute(
          'INSERT INTO task_attachments (task_id, filename, filepath, file_size) VALUES (?, ?, ?, ?)',
          [taskId, file.originalname, `/uploads/${file.filename}`, file.size]
        );
      }
    }

    // Create notifications for status changes or reassignments
    if (assigned_to) {
      const [oldTask] = await pool.execute('SELECT assigned_to FROM tasks WHERE id = ?', [taskId]);
      if (oldTask[0].assigned_to !== parseInt(assigned_to)) {
        const { createNotification } = await import('../utils/notifications.js');
        await createNotification(
          assigned_to,
          'task_assigned',
          'Task Reassigned',
          `You have been assigned to task: ${title || 'Task'}`,
          taskId,
          'task'
        );
      }
    }

    // Log activity
    const [task] = await pool.execute('SELECT project_id FROM tasks WHERE id = ?', [taskId]);
    await pool.execute(
      'INSERT INTO activity_logs (user_id, project_id, action, description) VALUES (?, ?, ?, ?)',
      [req.user.id, task[0].project_id, 'task_updated', 'Updated task']
    );

    const [tasks] = await pool.execute(`
      SELECT t.*, 
             u.name as assigned_to_name, 
             u.image as assigned_to_image,
             p.name as project_name
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      LEFT JOIN projects p ON t.project_id = p.id
      WHERE t.id = ?
    `, [taskId]);

    res.json(tasks[0]);
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete task
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.execute('DELETE FROM tasks WHERE id = ?', [req.params.id]);
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Bulk operations
router.post('/bulk', authenticate, async (req, res) => {
  try {
    const { task_ids, action, data } = req.body;

    if (!task_ids || !Array.isArray(task_ids) || task_ids.length === 0) {
      return res.status(400).json({ message: 'Task IDs required' });
    }

    const placeholders = task_ids.map(() => '?').join(',');

    switch (action) {
      case 'delete':
        await pool.execute(`DELETE FROM tasks WHERE id IN (${placeholders})`, task_ids);
        res.json({ message: `${task_ids.length} tasks deleted` });
        break;

      case 'update_status':
        if (!data || !data.status) {
          return res.status(400).json({ message: 'Status required' });
        }
        await pool.execute(
          `UPDATE tasks SET status = ? WHERE id IN (${placeholders})`,
          [data.status, ...task_ids]
        );
        res.json({ message: `${task_ids.length} tasks updated` });
        break;

      case 'assign':
        if (!data || !data.assigned_to) {
          return res.status(400).json({ message: 'User ID required' });
        }
        await pool.execute(
          `UPDATE tasks SET assigned_to = ? WHERE id IN (${placeholders})`,
          [data.assigned_to, ...task_ids]
        );
        res.json({ message: `${task_ids.length} tasks assigned` });
        break;

      case 'update_priority':
        if (!data || !data.priority) {
          return res.status(400).json({ message: 'Priority required' });
        }
        await pool.execute(
          `UPDATE tasks SET priority = ? WHERE id IN (${placeholders})`,
          [data.priority, ...task_ids]
        );
        res.json({ message: `${task_ids.length} tasks updated` });
        break;

      default:
        return res.status(400).json({ message: 'Invalid action' });
    }
  } catch (error) {
    console.error('Bulk operation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

