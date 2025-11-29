import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import projectRoutes from './routes/projects.js';
import taskRoutes from './routes/tasks.js';
import commentRoutes from './routes/comments.js';
import notificationRoutes from './routes/notifications.js';
import activityRoutes from './routes/activities.js';
import searchRoutes from './routes/search.js';
import tagRoutes from './routes/tags.js';
import subtaskRoutes from './routes/subtasks.js';
import timeTrackingRoutes from './routes/timetracking.js';
import templateRoutes from './routes/templates.js';
import favoriteRoutes from './routes/favorites.js';
import milestoneRoutes from './routes/milestones.js';
import messageRoutes from './routes/messages.js';
import settingsRoutes from './routes/settings.js';
import exportRoutes from './routes/export.js';
import twoFactorRoutes from './routes/twofactor.js';
import emailRoutes from './routes/email.js';
import keyboardShortcutsRoutes from './routes/keyboard-shortcuts.js';
import watchersRoutes from './routes/watchers.js';
import customFieldsRoutes from './routes/custom-fields.js';
import savedFiltersRoutes from './routes/saved-filters.js';
import webhooksRoutes from './routes/webhooks.js';
import taskTemplatesRoutes from './routes/task-templates.js';
import analyticsRoutes from './routes/analytics.js';
import { initializeSocket } from './socket/socket.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Initialize Socket.IO
initializeSocket(io);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/subtasks', subtaskRoutes);
app.use('/api/time-tracking', timeTrackingRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/milestones', milestoneRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/2fa', twoFactorRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/keyboard-shortcuts', keyboardShortcutsRoutes);
app.use('/api/watchers', watchersRoutes);
app.use('/api/custom-fields', customFieldsRoutes);
app.use('/api/saved-filters', savedFiltersRoutes);
app.use('/api/webhooks', webhooksRoutes);
app.use('/api/task-templates', taskTemplatesRoutes);
app.use('/api/analytics', analyticsRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

