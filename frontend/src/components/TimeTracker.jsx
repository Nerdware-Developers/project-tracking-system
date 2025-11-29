import { useState, useEffect } from 'react';
import api from '../services/api';
import { Play, Square, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function TimeTracker({ taskId }) {
  const [activeLog, setActiveLog] = useState(null);
  const [timeLogs, setTimeLogs] = useState([]);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [description, setDescription] = useState('');

  useEffect(() => {
    fetchTimeLogs();
    fetchActiveLog();
  }, [taskId]);

  useEffect(() => {
    let interval;
    if (activeLog) {
      interval = setInterval(() => {
        const start = new Date(activeLog.start_time);
        const now = new Date();
        setElapsedTime(Math.floor((now - start) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeLog]);

  const fetchActiveLog = async () => {
    try {
      const response = await api.get('/time-tracking/active');
      setActiveLog(response.data);
    } catch (error) {
      console.error('Error fetching active log:', error);
    }
  };

  const fetchTimeLogs = async () => {
    try {
      const response = await api.get(`/time-tracking/task/${taskId}`);
      setTimeLogs(response.data);
    } catch (error) {
      console.error('Error fetching time logs:', error);
    }
  };

  const handleStart = async () => {
    try {
      const response = await api.post('/time-tracking/start', {
        task_id: taskId,
        description: description || null,
      });
      setActiveLog(response.data);
      setDescription('');
    } catch (error) {
      console.error('Error starting timer:', error);
    }
  };

  const handleStop = async () => {
    if (!activeLog) return;
    try {
      await api.put(`/time-tracking/stop/${activeLog.id}`);
      setActiveLog(null);
      setElapsedTime(0);
      fetchTimeLogs();
    } catch (error) {
      console.error('Error stopping timer:', error);
    }
  };

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const totalTime = timeLogs.reduce((sum, log) => sum + (log.duration || 0), 0);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
        <Clock size={18} />
        Time Tracking
      </h2>

      {activeLog ? (
        <div className="space-y-4">
          <div className="p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Currently Tracking
              </span>
              <button
                onClick={handleStop}
                className="flex items-center gap-2 px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
              >
                <Square size={14} />
                Stop
              </button>
            </div>
            <div className="text-2xl font-bold text-primary-600 dark:text-primary-400">
              {formatTime(elapsedTime)}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What are you working on? (optional)"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 mb-3"
            />
            <button
              onClick={handleStart}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              <Play size={18} />
              Start Timer
            </button>
          </div>
        </div>
      )}

      {timeLogs.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Time Logs
            </span>
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              Total: {formatTime(totalTime)}
            </span>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {timeLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700/50 rounded text-sm"
              >
                <div>
                  <p className="text-gray-900 dark:text-white">{log.user_name}</p>
                  {log.description && (
                    <p className="text-gray-600 dark:text-gray-400 text-xs">{log.description}</p>
                  )}
                  <p className="text-gray-500 dark:text-gray-500 text-xs">
                    {formatDistanceToNow(new Date(log.start_time), { addSuffix: true })}
                  </p>
                </div>
                <span className="font-medium text-gray-900 dark:text-white">
                  {log.duration ? formatTime(log.duration * 60) : 'In progress'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

