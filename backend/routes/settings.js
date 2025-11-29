import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get user settings
router.get('/', authenticate, async (req, res) => {
  try {
    const [settings] = await pool.execute(
      'SELECT * FROM user_settings WHERE user_id = ?',
      [req.user.id]
    );

    if (settings.length === 0) {
      // Create default settings
      await pool.execute(
        'INSERT INTO user_settings (user_id) VALUES (?)',
        [req.user.id]
      );
      const [newSettings] = await pool.execute(
        'SELECT * FROM user_settings WHERE user_id = ?',
        [req.user.id]
      );
      return res.json(newSettings[0]);
    }

    res.json(settings[0]);
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user settings
router.put('/', authenticate, async (req, res) => {
  try {
    const { theme, email_notifications, notification_preferences } = req.body;
    
    const updateFields = [];
    const values = [];

    if (theme) {
      updateFields.push('theme = ?');
      values.push(theme);
    }
    if (email_notifications !== undefined) {
      updateFields.push('email_notifications = ?');
      values.push(email_notifications ? 1 : 0);
    }
    if (notification_preferences !== undefined) {
      updateFields.push('notification_preferences = ?');
      values.push(JSON.stringify(notification_preferences));
    }

    if (updateFields.length > 0) {
      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      values.push(req.user.id);
      await pool.execute(
        `UPDATE user_settings SET ${updateFields.join(', ')} WHERE user_id = ?`,
        values
      );
    }

    const [settings] = await pool.execute(
      'SELECT * FROM user_settings WHERE user_id = ?',
      [req.user.id]
    );
    res.json(settings[0]);
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

