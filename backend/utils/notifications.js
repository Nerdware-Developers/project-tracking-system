import pool from '../config/database.js';
import { sendEmail } from '../config/email.js';

export const createNotification = async (userId, type, title, message, relatedId = null, relatedType = null, sendEmailNotification = true) => {
  try {
    // Create in-app notification
    const [result] = await pool.execute(
      'INSERT INTO notifications (user_id, type, title, message, related_id, related_type) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, type, title, message, relatedId, relatedType]
    );

    // Send email notification if enabled
    if (sendEmailNotification) {
      const [users] = await pool.execute(
        'SELECT email, name FROM users WHERE id = ?',
        [userId]
      );

      if (users.length > 0) {
        const user = users[0];
        
        // Check user settings for email notifications
        const [settings] = await pool.execute(
          'SELECT email_notifications FROM user_settings WHERE user_id = ?',
          [userId]
        );

        const emailEnabled = settings.length === 0 || settings[0].email_notifications === 1;

        if (emailEnabled) {
          const emailHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #0ea5e9;">${title}</h2>
              <p style="color: #333; line-height: 1.6;">${message}</p>
              ${relatedId && relatedType === 'task' ? `
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/tasks/${relatedId}" 
                   style="display: inline-block; margin-top: 20px; padding: 10px 20px; background-color: #0ea5e9; color: white; text-decoration: none; border-radius: 5px;">
                  View Task
                </a>
              ` : ''}
              ${relatedId && relatedType === 'project' ? `
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/projects/${relatedId}" 
                   style="display: inline-block; margin-top: 20px; padding: 10px 20px; background-color: #0ea5e9; color: white; text-decoration: none; border-radius: 5px;">
                  View Project
                </a>
              ` : ''}
            </div>
          `;

          await sendEmail(
            user.email,
            title,
            emailHtml,
            message
          );
        }
      }
    }

    return { id: result.lastInsertRowid, success: true };
  } catch (error) {
    console.error('Create notification error:', error);
    return { success: false, error: error.message };
  }
};

