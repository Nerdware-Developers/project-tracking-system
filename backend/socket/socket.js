import pool from '../config/database.js';

export const initializeSocket = (io) => {
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Join project room
    socket.on('join-project', (projectId) => {
      socket.join(`project-${projectId}`);
      console.log(`User ${socket.id} joined project ${projectId}`);
    });

    // Leave project room
    socket.on('leave-project', (projectId) => {
      socket.leave(`project-${projectId}`);
      console.log(`User ${socket.id} left project ${projectId}`);
    });

    // Handle task status updates
    socket.on('task-status-update', async (data) => {
      try {
        const { taskId, status, projectId } = data;
        
        // Broadcast to all users in the project room
        io.to(`project-${projectId}`).emit('task-updated', {
          taskId,
          status,
          timestamp: new Date()
        });
      } catch (error) {
        console.error('Socket error:', error);
      }
    });

    // Handle new comments
    socket.on('new-comment', async (data) => {
      try {
        const { taskId, projectId, comment } = data;
        
        // Broadcast to all users in the project room
        io.to(`project-${projectId}`).emit('comment-added', {
          taskId,
          comment,
          timestamp: new Date()
        });
      } catch (error) {
        console.error('Socket error:', error);
      }
    });

    // Handle notifications
    socket.on('notification', async (data) => {
      try {
        const { userId, notification } = data;
        
        // Send to specific user
        io.to(`user-${userId}`).emit('new-notification', notification);
      } catch (error) {
        console.error('Socket error:', error);
      }
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });
};

