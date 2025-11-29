import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import BulkOperations from '../components/BulkOperations';
import SavedFilters from '../components/SavedFilters';
import { Plus, Filter, CheckCircle2, Clock, AlertCircle, CheckSquare } from 'lucide-react';
import { format } from 'date-fns';

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [showBulkOps, setShowBulkOps] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    assigned_to: '',
  });
  const [users, setUsers] = useState([]);

  useEffect(() => {
    fetchTasks();
    fetchUsers();
  }, [filters]);

  const fetchTasks = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.priority) params.append('priority', filters.priority);
      if (filters.assigned_to) params.append('assigned_to', filters.assigned_to);

      const response = await api.get(`/tasks?${params.toString()}`);
      setTasks(response.data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'done':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'in-progress':
        return <Clock className="w-5 h-5 text-blue-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-500" />;
    }
  };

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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Tasks</h1>
          <p className="text-gray-600 mt-1">Manage all your tasks</p>
        </div>
        <div className="flex items-center gap-3">
          {selectedTasks.length > 0 && (
            <button
              onClick={() => setShowBulkOps(true)}
              className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
            >
              <CheckSquare size={20} />
              Bulk Actions ({selectedTasks.length})
            </button>
          )}
          <Link
            to="/projects"
            className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Plus size={20} />
            New Task
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center gap-4 flex-wrap">
          <Filter size={20} className="text-gray-600" />
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            <option value="">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="done">Done</option>
          </select>
          <select
            value={filters.priority}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <select
            value={filters.assigned_to}
            onChange={(e) => setFilters({ ...filters, assigned_to: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            <option value="">All Users</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => setFilters({ status: '', priority: '', assigned_to: '' })}
            className="px-4 py-2 text-gray-600 hover:text-gray-900"
          >
            Clear
          </button>
          <SavedFilters
            filterType="tasks"
            currentFilters={filters}
            onApplyFilter={(filterData) => setFilters(filterData)}
          />
        </div>
      </div>

      {/* Tasks List */}
      <div className="space-y-3">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="flex items-start gap-3 bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6"
          >
            <input
              type="checkbox"
              checked={selectedTasks.includes(task.id)}
              onChange={(e) => {
                if (e.target.checked) {
                  setSelectedTasks([...selectedTasks, task.id]);
                } else {
                  setSelectedTasks(selectedTasks.filter((id) => id !== task.id));
                }
              }}
              onClick={(e) => e.stopPropagation()}
              className="mt-1 w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <Link
              to={`/tasks/${task.id}`}
              className="flex-1"
            >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4 flex-1">
                {getStatusIcon(task.status)}
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{task.title}</h3>
                  {task.description && (
                    <p className="text-sm text-gray-600 mt-1 line-clamp-2">{task.description}</p>
                  )}
                  <div className="flex items-center gap-4 mt-3 text-sm text-gray-600">
                    {task.project_name && (
                      <span className="font-medium">{task.project_name}</span>
                    )}
                    {task.assigned_to_name && (
                      <span>Assigned to: {task.assigned_to_name}</span>
                    )}
                    {task.due_date && (
                      <span>Due: {format(new Date(task.due_date), 'MMM d, yyyy')}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 ml-4">
                <span
                  className={`px-3 py-1 text-xs rounded-full font-medium ${getPriorityColor(
                    task.priority
                  )}`}
                >
                  {task.priority}
                </span>
                <span
                  className={`px-3 py-1 text-xs rounded-full ${
                    task.status === 'done'
                      ? 'bg-green-100 text-green-800'
                      : task.status === 'in-progress'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {task.status}
                </span>
              </div>
            </div>
            </Link>
          </div>
        ))}
      </div>

      {showBulkOps && (
        <BulkOperations
          selectedTasks={selectedTasks}
          onClose={() => {
            setShowBulkOps(false);
            setSelectedTasks([]);
          }}
          onSuccess={() => {
            fetchTasks();
            setSelectedTasks([]);
          }}
        />
      )}

      {tasks.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <CheckCircle2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No tasks found. Create a task in a project!</p>
        </div>
      )}
    </div>
  );
}

