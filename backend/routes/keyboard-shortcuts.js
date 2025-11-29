import express from 'express';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get keyboard shortcuts help
router.get('/', authenticate, (req, res) => {
  const shortcuts = {
    global: [
      { key: 'Ctrl/Cmd + K', action: 'Open command palette / Search' },
      { key: 'Ctrl/Cmd + /', action: 'Show keyboard shortcuts' },
      { key: 'G then D', action: 'Go to Dashboard' },
      { key: 'G then P', action: 'Go to Projects' },
      { key: 'G then T', action: 'Go to Tasks' },
      { key: 'G then C', action: 'Go to Calendar' },
      { key: 'N', action: 'New task (when in project)' },
      { key: 'P', action: 'New project' },
      { key: '?', action: 'Show help' },
    ],
    task: [
      { key: 'E', action: 'Edit task' },
      { key: 'D', action: 'Delete task' },
      { key: 'A', action: 'Assign task' },
      { key: 'C', action: 'Add comment' },
      { key: 'S', action: 'Change status' },
    ],
    navigation: [
      { key: 'Esc', action: 'Close modal / Cancel' },
      { key: 'Enter', action: 'Submit form' },
      { key: 'Arrow keys', action: 'Navigate lists' },
    ],
  };

  res.json(shortcuts);
});

export default router;

