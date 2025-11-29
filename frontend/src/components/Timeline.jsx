import { format, parseISO, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';
import { Calendar } from 'lucide-react';

export default function Timeline({ tasks, project }) {
  const getTaskPosition = (task) => {
    if (!task.due_date || !project.start_date) return null;

    const start = parseISO(project.start_date);
    const end = project.end_date ? parseISO(project.end_date) : new Date();
    const due = parseISO(task.due_date);

    const totalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    const daysFromStart = Math.ceil((due - start) / (1000 * 60 * 60 * 24));

    return {
      left: (daysFromStart / totalDays) * 100,
      width: 100,
    };
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'done':
        return 'bg-green-500';
      case 'in-progress':
        return 'bg-blue-500';
      default:
        return 'bg-gray-400';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'border-red-500';
      case 'medium':
        return 'border-yellow-500';
      default:
        return 'border-green-500';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-6">Project Timeline</h2>
      
      {project.start_date && project.end_date ? (
        <div className="relative">
          {/* Timeline bar */}
          <div className="relative h-16 bg-gray-200 rounded-lg mb-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full h-2 bg-primary-200 rounded"></div>
            </div>
            {tasks.map((task) => {
              const position = getTaskPosition(task);
              if (!position) return null;
              return (
                <div
                  key={task.id}
                  className={`absolute top-1/2 transform -translate-y-1/2 h-8 w-8 rounded-full border-4 ${getPriorityColor(
                    task.priority
                  )} ${getStatusColor(task.status)}`}
                  style={{ left: `${position.left}%` }}
                  title={task.title}
                />
              );
            })}
          </div>

          {/* Date labels */}
          <div className="flex justify-between text-sm text-gray-600 mb-4">
            <span>{format(parseISO(project.start_date), 'MMM d, yyyy')}</span>
            <span>{format(parseISO(project.end_date), 'MMM d, yyyy')}</span>
          </div>

          {/* Task list */}
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg"
              >
                <div
                  className={`w-4 h-4 rounded-full ${getStatusColor(task.status)}`}
                ></div>
                <div className="flex-1">
                  <h4 className="font-medium text-gray-900">{task.title}</h4>
                  {task.due_date && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                      <Calendar size={14} />
                      <span>Due: {format(parseISO(task.due_date), 'MMM d, yyyy')}</span>
                    </div>
                  )}
                </div>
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
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-gray-500 text-center py-8">
          Please set start and end dates for the project to view timeline
        </p>
      )}
    </div>
  );
}

