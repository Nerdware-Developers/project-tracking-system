import express from 'express';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Generate 2FA secret
router.post('/setup', authenticate, async (req, res) => {
  try {
    const secret = speakeasy.generateSecret({
      name: `ProjectHub (${req.user.email})`,
    });

    // Store temporary secret (user needs to verify before enabling)
    const [users] = await pool.execute(
      'SELECT two_factor_secret FROM users WHERE id = ?',
      [req.user.id]
    );

    if (!users[0].two_factor_secret) {
      await pool.execute(
        'UPDATE users SET two_factor_secret = ? WHERE id = ?',
        [secret.base32, req.user.id]
      );
    }

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    res.json({
      secret: secret.base32,
      qrCode: qrCodeUrl,
    });
  } catch (error) {
    console.error('2FA setup error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Verify and enable 2FA
router.post('/verify', authenticate, async (req, res) => {
  try {
    const { token } = req.body;

    const [users] = await pool.execute(
      'SELECT two_factor_secret FROM users WHERE id = ?',
      [req.user.id]
    );

    if (!users[0].two_factor_secret) {
      return res.status(400).json({ message: '2FA not set up' });
    }

    const verified = speakeasy.totp.verify({
      secret: users[0].two_factor_secret,
      encoding: 'base32',
      token,
    });

    if (verified) {
      await pool.execute(
        'UPDATE users SET two_factor_enabled = 1 WHERE id = ?',
        [req.user.id]
      );
      res.json({ message: '2FA enabled successfully' });
    } else {
      res.status(400).json({ message: 'Invalid token' });
    }
  } catch (error) {
    console.error('2FA verify error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Disable 2FA
router.post('/disable', authenticate, async (req, res) => {
  try {
    await pool.execute(
      'UPDATE users SET two_factor_enabled = 0, two_factor_secret = NULL WHERE id = ?',
      [req.user.id]
    );
    res.json({ message: '2FA disabled' });
  } catch (error) {
    console.error('2FA disable error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

