import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { sendEmail } from '../config/email.js';

const router = express.Router();

// Test email connection
router.post('/test', authenticate, async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ message: 'Email address required' });
    }

    const result = await sendEmail(
      email,
      'Test Email from ProjectHub',
      '<h2>Test Email</h2><p>This is a test email from your ProjectHub system. If you received this, your email configuration is working correctly!</p>',
      'Test Email - This is a test email from your ProjectHub system.'
    );

    if (result.success) {
      res.json({ message: 'Test email sent successfully!', messageId: result.messageId });
    } else {
      res.status(500).json({ message: result.message || 'Failed to send email', error: result.error });
    }
  } catch (error) {
    console.error('Test email error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get email configuration status
router.get('/status', authenticate, async (req, res) => {
  const isConfigured = !!(process.env.SMTP_USER && process.env.SMTP_PASS);
  res.json({
    configured: isConfigured,
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || '587',
    user: isConfigured ? process.env.SMTP_USER.replace(/(.{2})(.*)(@.*)/, '$1***$3') : null,
  });
});

export default router;

