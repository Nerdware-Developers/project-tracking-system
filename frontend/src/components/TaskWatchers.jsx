import { useState, useEffect } from 'react';
import api from '../services/api';
import { Eye, EyeOff, UserPlus } from 'lucide-react';

export default function TaskWatchers({ taskId, currentUserId }) {
  const [watchers, setWatchers] = useState([]);
  const [isWatching, setIsWatching] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchWatchers();
  }, [taskId]);

  const fetchWatchers = async () => {
    try {
      const response = await api.get(`/watchers/task/${taskId}`);
      setWatchers(response.data);
      setIsWatching(response.data.some((w) => w.user_id === currentUserId));
    } catch (error) {
      console.error('Error fetching watchers:', error);
    }
  };

  const toggleWatch = async () => {
    setLoading(true);
    try {
      if (isWatching) {
        await api.delete(`/watchers/task/${taskId}`);
        setIsWatching(false);
        setWatchers((prev) => prev.filter((w) => w.user_id !== currentUserId));
      } else {
        await api.post('/watchers', { task_id: taskId });
        setIsWatching(true);
        // Refetch to get updated list
        fetchWatchers();
      }
    } catch (error) {
      console.error('Error toggling watch:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={toggleWatch}
        disabled={loading}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
          isWatching
            ? 'bg-primary-100 text-primary-700 hover:bg-primary-200'
            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
        }`}
        title={isWatching ? 'Stop watching' : 'Watch this task'}
      >
        {isWatching ? <EyeOff size={16} /> : <Eye size={16} />}
        <span>{isWatching ? 'Watching' : 'Watch'}</span>
      </button>
      {watchers.length > 0 && (
        <div className="flex items-center gap-1">
          {watchers.slice(0, 3).map((watcher) => (
            <div
              key={watcher.id}
              className="w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center text-xs font-semibold text-primary-600"
              title={watcher.user_name}
            >
              {watcher.user_name.charAt(0).toUpperCase()}
            </div>
          ))}
          {watchers.length > 3 && (
            <span className="text-xs text-gray-500">+{watchers.length - 3}</span>
          )}
        </div>
      )}
    </div>
  );
}

