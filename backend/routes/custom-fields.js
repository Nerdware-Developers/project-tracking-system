import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get custom fields for entity
router.get('/:entityType/:entityId', authenticate, async (req, res) => {
  try {
    const { entityType, entityId } = req.params;
    const [fields] = await pool.execute(
      'SELECT * FROM custom_fields WHERE entity_type = ? AND entity_id = ?',
      [entityType, entityId]
    );
    res.json(fields);
  } catch (error) {
    console.error('Get custom fields error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create/Update custom field
router.post('/', authenticate, async (req, res) => {
  try {
    const { entity_type, entity_id, field_name, field_type, field_value } = req.body;

    // Check if field exists
    const [existing] = await pool.execute(
      'SELECT id FROM custom_fields WHERE entity_type = ? AND entity_id = ? AND field_name = ?',
      [entity_type, entity_id, field_name]
    );

    if (existing.length > 0) {
      // Update existing
      await pool.execute(
        'UPDATE custom_fields SET field_value = ? WHERE id = ?',
        [field_value, existing[0].id]
      );
      res.json({ id: existing[0].id, message: 'Field updated' });
    } else {
      // Create new
      const [result] = await pool.execute(
        'INSERT INTO custom_fields (entity_type, entity_id, field_name, field_type, field_value) VALUES (?, ?, ?, ?, ?)',
        [entity_type, entity_id, field_name, field_type, field_value]
      );
      res.status(201).json({ id: result.lastInsertRowid, message: 'Field created' });
    }
  } catch (error) {
    console.error('Create custom field error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete custom field
router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.execute('DELETE FROM custom_fields WHERE id = ?', [req.params.id]);
    res.json({ message: 'Field deleted' });
  } catch (error) {
    console.error('Delete custom field error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

