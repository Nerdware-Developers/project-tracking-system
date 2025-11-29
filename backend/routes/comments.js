import express from 'express';
import { body, validationResult } from 'express-validator';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { processMentions } from '../utils/mentions.js';

const router = express.Router();

// Get comments for a task
router.get('/task/:taskId', authenticate, async (req, res) => {
  try {
    const [comments] = await pool.execute(`
      SELECT c.*, u.name as user_name, u.image as user_image
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.task_id = ?
      ORDER BY c.created_at ASC
    `, [req.params.taskId]);

    res.json(comments);
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create comment
router.post('/', authenticate, [
  body('task_id').isInt().withMessage('Task ID is required'),
  body('message').trim().notEmpty().withMessage('Message is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { task_id, message } = req.body;

    const [result] = await pool.execute(
      'INSERT INTO comments (task_id, user_id, message) VALUES (?, ?, ?)',
      [task_id, req.user.id, message]
    );

    const commentId = result.lastInsertRowid;

    // Process @mentions
    await processMentions(message, req.user.id, commentId, task_id);

    // Get task details for notification
    const [tasks] = await pool.execute(
      'SELECT assigned_to, project_id FROM tasks WHERE id = ?',
      [task_id]
    );

    // Create notification for task assignee (if not the commenter)
    if (tasks.length > 0 && tasks[0].assigned_to && tasks[0].assigned_to !== req.user.id) {
      const { createNotification } = await import('../utils/notifications.js');
      await createNotification(
        tasks[0].assigned_to,
        'comment_added',
        'New Comment',
        `${req.user.name} commented on your task`,
        task_id,
        'task'
      );
    }

    // Log activity
    await pool.execute(
      'INSERT INTO activity_logs (user_id, project_id, action, description) VALUES (?, ?, ?, ?)',
      [req.user.id, tasks[0]?.project_id, 'comment_added', 'Added a comment']
    );

    const [comments] = await pool.execute(`
      SELECT c.*, u.name as user_name, u.image as user_image
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `, [result.insertId]);

    res.status(201).json(comments[0]);
  } catch (error) {
    console.error('Create comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update comment
router.put('/:id', authenticate, [
  body('message').trim().notEmpty().withMessage('Message is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { message } = req.body;

    // Check if user owns the comment
    const [comments] = await pool.execute(
      'SELECT user_id FROM comments WHERE id = ?',
      [req.params.id]
    );

    if (comments.length === 0) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    if (comments[0].user_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await pool.execute(
      'UPDATE comments SET message = ? WHERE id = ?',
      [message, req.params.id]
    );

    const [updatedComments] = await pool.execute(`
      SELECT c.*, u.name as user_name, u.image as user_image
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `, [req.params.id]);

    res.json(updatedComments[0]);
  } catch (error) {
    console.error('Update comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete comment
router.delete('/:id', authenticate, async (req, res) => {
  try {
    // Check if user owns the comment or is admin
    const [comments] = await pool.execute(
      'SELECT user_id FROM comments WHERE id = ?',
      [req.params.id]
    );

    if (comments.length === 0) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    if (comments[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await pool.execute('DELETE FROM comments WHERE id = ?', [req.params.id]);
    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

