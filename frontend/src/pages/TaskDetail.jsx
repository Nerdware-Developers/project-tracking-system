import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { useSocket } from '../contexts/SocketContext';
import { useAuth } from '../contexts/AuthContext';
import TaskWatchers from '../components/TaskWatchers';
import {
  ArrowLeft,
  Upload,
  Send,
  User,
  Calendar,
  Flag,
  CheckCircle2,
  Clock,
  AlertCircle,
  Tag,
  ListChecks,
} from 'lucide-react';
import { format } from 'date-fns';

export default function TaskDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [showCommentForm, setShowCommentForm] = useState(false);
  const [tags, setTags] = useState([]);
  const [subtasks, setSubtasks] = useState([]);
  const [newTag, setNewTag] = useState('');
  const [newSubtask, setNewSubtask] = useState('');
  const { socket } = useSocket();

  useEffect(() => {
    fetchTask();
    if (socket) {
      socket.on('comment-added', () => {
        fetchTask();
      });
      return () => {
        socket.off('comment-added');
      };
    }
  }, [id, socket]);

  const fetchTask = async () => {
    try {
      const response = await api.get(`/tasks/${id}`);
      setTask(response.data);
    } catch (error) {
      console.error('Error fetching task:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await api.put(`/tasks/${id}`, { status: newStatus });
      fetchTask();
      if (socket && task) {
        socket.emit('task-status-update', {
          taskId: id,
          status: newStatus,
          projectId: task.project_id,
        });
      }
    } catch (error) {
      console.error('Error updating task status:', error);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;

    try {
      await api.post('/comments', {
        task_id: id,
        message: comment,
      });
      setComment('');
      setShowCommentForm(false);
      fetchTask();
      if (socket && task) {
        socket.emit('new-comment', {
          taskId: id,
          projectId: task.project_id,
        });
      }
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('attachments', file);

    try {
      await api.put(`/tasks/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      fetchTask();
    } catch (error) {
      console.error('Error uploading file:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!task) {
    return <div>Task not found</div>;
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-green-100 text-green-800';
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/tasks"
        className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft size={20} />
        Back to Tasks
      </Link>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-start justify-between mb-6">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">{task.title}</h1>
            {task.description && (
              <p className="text-gray-600 whitespace-pre-wrap">{task.description}</p>
            )}
          </div>
          <div className="flex items-center gap-3 ml-6">
            <span
              className={`px-3 py-1 rounded-full text-sm font-medium ${getPriorityColor(
                task.priority
              )}`}
            >
              {task.priority} priority
            </span>
            <select
              value={task.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="flex items-center gap-3">
            <User size={20} className="text-gray-500" />
            <div>
              <p className="text-sm text-gray-600">Assigned to</p>
              <p className="font-medium text-gray-900">
                {task.assigned_to_name || 'Unassigned'}
              </p>
            </div>
          </div>
          {task.due_date && (
            <div className="flex items-center gap-3">
              <Calendar size={20} className="text-gray-500" />
              <div>
                <p className="text-sm text-gray-600">Due date</p>
                <p className="font-medium text-gray-900">
                  {format(new Date(task.due_date), 'MMM d, yyyy')}
                </p>
              </div>
            </div>
          )}
          <div className="flex items-center gap-3">
            <Flag size={20} className="text-gray-500" />
            <div>
              <p className="text-sm text-gray-600">Project</p>
              <Link
                to={`/projects/${task.project_id}`}
                className="font-medium text-primary-600 hover:text-primary-700"
              >
                {task.project_name}
              </Link>
            </div>
          </div>
        </div>

        {/* Attachments */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Attachments</h2>
            <label className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 cursor-pointer transition-colors">
              <Upload size={18} />
              Upload File
              <input
                type="file"
                onChange={handleFileUpload}
                className="hidden"
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar"
              />
            </label>
          </div>
          {task.attachments && task.attachments.length > 0 ? (
            <div className="space-y-2">
              {task.attachments.map((attachment) => (
                <a
                  key={attachment.id}
                  href={`http://localhost:5000${attachment.filepath}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <span className="text-sm text-gray-900">{attachment.filename}</span>
                  <span className="text-xs text-gray-500 ml-auto">
                    {(attachment.file_size / 1024).toFixed(2)} KB
                  </span>
                </a>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No attachments</p>
          )}
        </div>

        {/* Comments */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Comments</h2>
            <button
              onClick={() => setShowCommentForm(!showCommentForm)}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              <Send size={18} />
              Add Comment
            </button>
          </div>

          {showCommentForm && (
            <form onSubmit={handleCommentSubmit} className="mb-6">
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write a comment... Use @username to mention someone"
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 mb-3"
            />
              <div className="flex gap-3">
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Post Comment
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCommentForm(false);
                    setComment('');
                  }}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="space-y-4">
            {task.comments && task.comments.length > 0 ? (
              task.comments.map((comment) => (
                <div key={comment.id} className="flex gap-4 p-4 border border-gray-200 rounded-lg">
                  <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-primary-600 font-semibold">
                      {comment.user_name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-medium text-gray-900">{comment.user_name}</span>
                      <span className="text-sm text-gray-500">
                        {format(new Date(comment.created_at), 'MMM d, yyyy h:mm a')}
                      </span>
                    </div>
                    <p className="text-gray-700 whitespace-pre-wrap">{comment.message}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-8">No comments yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

