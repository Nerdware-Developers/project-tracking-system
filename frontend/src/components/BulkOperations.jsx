import { useState } from 'react';
import api from '../services/api';
import { CheckSquare, X, Trash2, User, Flag } from 'lucide-react';

export default function BulkOperations({ selectedTasks, onClose, onSuccess }) {
  const [action, setAction] = useState('');
  const [actionData, setActionData] = useState({});
  const [loading, setLoading] = useState(false);

  const handleBulkAction = async () => {
    if (!action) return;

    setLoading(true);
    try {
      await api.post('/tasks/bulk', {
        task_ids: selectedTasks,
        action,
        data: actionData,
      });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Bulk operation error:', error);
      alert(error.response?.data?.message || 'Failed to perform bulk operation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Bulk Operations ({selectedTasks.length} tasks)
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Action
            </label>
            <div className="space-y-2">
              <button
                onClick={() => setAction('update_status')}
                className={`w-full flex items-center gap-3 p-3 border rounded-lg text-left transition-colors ${
                  action === 'update_status'
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <CheckSquare size={18} />
                <div>
                  <p className="font-medium">Change Status</p>
                  <p className="text-xs text-gray-500">Update status for all selected tasks</p>
                </div>
              </button>

              <button
                onClick={() => setAction('assign')}
                className={`w-full flex items-center gap-3 p-3 border rounded-lg text-left transition-colors ${
                  action === 'assign'
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <User size={18} />
                <div>
                  <p className="font-medium">Assign Tasks</p>
                  <p className="text-xs text-gray-500">Assign all tasks to a user</p>
                </div>
              </button>

              <button
                onClick={() => setAction('update_priority')}
                className={`w-full flex items-center gap-3 p-3 border rounded-lg text-left transition-colors ${
                  action === 'update_priority'
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <Flag size={18} />
                <div>
                  <p className="font-medium">Change Priority</p>
                  <p className="text-xs text-gray-500">Update priority for all tasks</p>
                </div>
              </button>

              <button
                onClick={() => setAction('delete')}
                className={`w-full flex items-center gap-3 p-3 border rounded-lg text-left transition-colors ${
                  action === 'delete'
                    ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                    : 'border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <Trash2 size={18} />
                <div>
                  <p className="font-medium">Delete Tasks</p>
                  <p className="text-xs text-gray-500">Permanently delete all selected tasks</p>
                </div>
              </button>
            </div>
          </div>

          {action === 'update_status' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                New Status
              </label>
              <select
                value={actionData.status || ''}
                onChange={(e) => setActionData({ ...actionData, status: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Select status...</option>
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
          )}

          {action === 'assign' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Assign To (User ID)
              </label>
              <input
                type="number"
                value={actionData.assigned_to || ''}
                onChange={(e) => setActionData({ ...actionData, assigned_to: parseInt(e.target.value) })}
                placeholder="Enter user ID"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          )}

          {action === 'update_priority' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                New Priority
              </label>
              <select
                value={actionData.priority || ''}
                onChange={(e) => setActionData({ ...actionData, priority: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Select priority...</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          )}

          {action === 'delete' && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-700 dark:text-red-400">
                ⚠️ This will permanently delete {selectedTasks.length} task(s). This action cannot be undone.
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              onClick={handleBulkAction}
              disabled={loading || !action || (action !== 'delete' && !actionData[Object.keys(actionData)[0]])}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                action === 'delete'
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-primary-600 text-white hover:bg-primary-700'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {loading ? 'Processing...' : action === 'delete' ? 'Delete Tasks' : 'Apply'}
            </button>
            <button
              onClick={onClose}
              className="flex-1 py-2 px-4 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

