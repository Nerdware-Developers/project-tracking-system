import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { useSocket } from '../contexts/SocketContext';
import {
  ArrowLeft,
  Users,
  Calendar,
  CheckSquare,
  MessageSquare,
  Clock,
  GanttChart,
  Plus,
  Activity,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import { format } from 'date-fns';
import KanbanBoard from '../components/KanbanBoard';
import Timeline from '../components/Timeline';

export default function ProjectDetail() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [users, setUsers] = useState([]);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assigned_to: '',
    priority: 'medium',
    due_date: '',
    status: 'todo',
  });
  const { socket, joinProject, leaveProject } = useSocket();

  useEffect(() => {
    fetchProject();
    fetchUsers();
    fetchHealthScore();
    if (socket) {
      joinProject(id);
    }
    return () => {
      if (socket) {
        leaveProject(id);
      }
    };
  }, [id, socket]);

  const fetchHealthScore = async () => {
    try {
      const response = await api.get(`/analytics/project/${id}/health`);
      setHealthScore(response.data);
    } catch (error) {
      console.error('Error fetching health score:', error);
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

  useEffect(() => {
    if (socket) {
      socket.on('task-updated', (data) => {
        fetchProject();
      });
      socket.on('comment-added', (data) => {
        fetchProject();
      });
      return () => {
        socket.off('task-updated');
        socket.off('comment-added');
      };
    }
  }, [socket]);

  const fetchProject = async () => {
    try {
      const response = await api.get(`/projects/${id}`);
      setProject(response.data);
    } catch (error) {
      console.error('Error fetching project:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tasks', {
        ...taskForm,
        project_id: id,
        assigned_to: taskForm.assigned_to || null,
      });
      setShowTaskModal(false);
      setTaskForm({
        title: '',
        description: '',
        assigned_to: '',
        priority: 'medium',
        due_date: '',
        status: 'todo',
      });
      fetchProject();
      if (socket) {
        socket.emit('task-status-update', {
          taskId: 'new',
          status: 'todo',
          projectId: id,
        });
      }
    } catch (error) {
      console.error('Error creating task:', error);
      alert('Failed to create task');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!project) {
    return <div>Project not found</div>;
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: CheckSquare },
    { id: 'kanban', label: 'Kanban', icon: GanttChart },
    { id: 'timeline', label: 'Timeline', icon: Clock },
    { id: 'team', label: 'Team', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <Link
        to="/projects"
        className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft size={20} />
        Back to Projects
      </Link>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
            {project.description && (
              <p className="text-gray-600 mt-2">{project.description}</p>
            )}
          </div>
          <span
            className={`px-3 py-1 rounded-full text-sm font-medium ${
              project.status === 'active'
                ? 'bg-green-100 text-green-800'
                : project.status === 'completed'
                ? 'bg-blue-100 text-blue-800'
                : 'bg-gray-100 text-gray-800'
            }`}
          >
            {project.status.replace('_', ' ')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 mb-6">
          <div className="flex flex-wrap gap-4 text-sm text-gray-600">
            {project.start_date && (
              <div className="flex items-center gap-2">
                <Calendar size={16} />
                <span>Start: {format(new Date(project.start_date), 'MMM d, yyyy')}</span>
              </div>
            )}
            {project.end_date && (
              <div className="flex items-center gap-2">
                <Calendar size={16} />
                <span>End: {format(new Date(project.end_date), 'MMM d, yyyy')}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Users size={16} />
              <span>{project.team_members?.length || 0} team members</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckSquare size={16} />
              <span>{project.tasks?.length || 0} tasks</span>
            </div>
          </div>
          {healthScore && (
            <div className="ml-auto flex items-center gap-2 px-4 py-2 rounded-lg" style={{
              backgroundColor: 
                healthScore.status === 'healthy' ? '#dcfce7' :
                healthScore.status === 'good' ? '#dbeafe' :
                healthScore.status === 'warning' ? '#fef3c7' : '#fee2e2',
              color:
                healthScore.status === 'healthy' ? '#166534' :
                healthScore.status === 'good' ? '#1e40af' :
                healthScore.status === 'warning' ? '#92400e' : '#991b1b',
            }}>
              {healthScore.status === 'critical' && <AlertTriangle size={18} />}
              {healthScore.status === 'warning' && <TrendingUp size={18} />}
              <span className="font-semibold">Health: {healthScore.score}/100</span>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon size={18} />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Tasks</h2>
                <button
                  onClick={() => setShowTaskModal(true)}
                  className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
                >
                  <Plus size={18} />
                  Add Task
                </button>
              </div>
              <div className="space-y-3">
                {project.tasks && project.tasks.length > 0 ? (
                  project.tasks.map((task) => (
                    <Link
                      key={task.id}
                      to={`/tasks/${task.id}`}
                      className="block p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">{task.title}</h3>
                          {task.description && (
                            <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                              {task.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3 ml-4">
                          <span
                            className={`px-2 py-1 text-xs rounded-full ${
                              task.priority === 'high'
                                ? 'bg-red-100 text-red-800'
                                : task.priority === 'medium'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-green-100 text-green-800'
                            }`}
                          >
                            {task.priority}
                          </span>
                          <span
                            className={`px-2 py-1 text-xs rounded-full ${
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
                      {task.assigned_to_name && (
                        <div className="mt-2 text-sm text-gray-600">
                          Assigned to: {task.assigned_to_name}
                        </div>
                      )}
                    </Link>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-8">No tasks yet</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'kanban' && (
          <KanbanBoard tasks={project.tasks || []} projectId={project.id} />
        )}

        {activeTab === 'timeline' && (
          <Timeline tasks={project.tasks || []} project={project} />
        )}

        {activeTab === 'team' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Team Members</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {project.team_members && project.team_members.length > 0 ? (
                project.team_members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg"
                  >
                    <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center">
                      <span className="text-primary-600 font-semibold">
                        {member.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{member.name}</p>
                      <p className="text-sm text-gray-600 capitalize">
                        {member.role.replace('_', ' ')}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500">No team members</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Create Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">Create New Task</h2>
            </div>
            <form onSubmit={handleCreateTask} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="Task title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={taskForm.description}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, description: e.target.value })
                  }
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="Task description"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Assign To
                  </label>
                  <select
                    value={taskForm.assigned_to}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, assigned_to: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Unassigned</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Priority
                  </label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, priority: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Due Date
                </label>
                <input
                  type="datetime-local"
                  value={taskForm.due_date}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, due_date: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-primary-600 text-white py-2 px-4 rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Create Task
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowTaskModal(false);
                    setTaskForm({
                      title: '',
                      description: '',
                      assigned_to: '',
                      priority: 'medium',
                      due_date: '',
                      status: 'todo',
                    });
                  }}
                  className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

