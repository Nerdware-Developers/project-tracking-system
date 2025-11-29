import pool from '../config/database.js';
import { createNotification } from './notifications.js';

export const parseMentions = (text) => {
  const mentionRegex = /@(\w+)/g;
  const mentions = [];
  let match;

  while ((match = mentionRegex.exec(text)) !== null) {
    mentions.push(match[1]);
  }

  return mentions;
};

export const processMentions = async (text, mentionedByUserId, commentId = null, taskId = null) => {
  const mentions = parseMentions(text);

  if (mentions.length === 0) return [];

  // Find users by name or email
  const foundUsers = [];
  for (const mention of mentions) {
    const [users] = await pool.execute(
      'SELECT id, name, email FROM users WHERE name LIKE ? OR email LIKE ?',
      [`%${mention}%`, `%${mention}%`]
    );

    if (users.length > 0) {
      foundUsers.push(users[0]);
    }
  }

  // Create mentions and notifications
  const createdMentions = [];
  for (const user of foundUsers) {
    if (user.id === mentionedByUserId) continue; // Don't mention yourself

    // Create mention record
    const [result] = await pool.execute(
      'INSERT INTO mentions (comment_id, task_id, mentioned_user_id, mentioned_by_user_id) VALUES (?, ?, ?, ?)',
      [commentId, taskId, user.id, mentionedByUserId]
    );

    // Create notification
    await createNotification(
      user.id,
      'mention',
      'You were mentioned',
      `You were mentioned in a ${commentId ? 'comment' : 'task'}`,
      taskId || commentId,
      commentId ? 'comment' : 'task'
    );

    createdMentions.push({ id: result.lastInsertRowid, user });
  }

  return createdMentions;
};

