import { useState } from 'react';
import { useDrag, useDrop } from 'react-dnd';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import api from '../services/api';
import { useSocket } from '../contexts/SocketContext';
import { Plus } from 'lucide-react';

const TaskCard = ({ task, onStatusChange }) => {
  const [{ isDragging }, drag] = useDrag({
    type: 'task',
    item: { id: task.id, status: task.status },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'border-l-red-500';
      case 'medium':
        return 'border-l-yellow-500';
      default:
        return 'border-l-green-500';
    }
  };

  return (
    <div
      ref={drag}
      className={`bg-white p-3 rounded-lg shadow-sm border-l-4 mb-3 cursor-move hover:shadow-md transition-shadow ${
        isDragging ? 'opacity-50' : ''
      } ${getPriorityColor(task.priority)}`}
    >
      <h4 className="font-medium text-gray-900 text-sm mb-1">{task.title}</h4>
      {task.assigned_to_name && (
        <p className="text-xs text-gray-600">@{task.assigned_to_name}</p>
      )}
      {task.due_date && (
        <p className="text-xs text-gray-500 mt-1">
          Due: {new Date(task.due_date).toLocaleDateString()}
        </p>
      )}
    </div>
  );
};

const TaskColumn = ({ status, tasks, onDrop, onStatusChange }) => {
  const [{ isOver }, drop] = useDrop({
    accept: 'task',
    drop: (item) => {
      if (item.status !== status) {
        onDrop(item.id, status);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  const statusLabels = {
    todo: 'To Do',
    'in-progress': 'In Progress',
    done: 'Done',
  };

  return (
    <div
      ref={drop}
      className={`flex-1 bg-gray-50 rounded-lg p-4 min-h-[400px] ${
        isOver ? 'bg-gray-100' : ''
      }`}
    >
      <h3 className="font-semibold text-gray-700 mb-4">
        {statusLabels[status]} ({tasks.length})
      </h3>
      <div>
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onStatusChange={onStatusChange} />
        ))}
      </div>
    </div>
  );
};

export default function KanbanBoard({ tasks, projectId }) {
  const [localTasks, setLocalTasks] = useState(tasks);
  const { socket } = useSocket();

  const handleDrop = async (taskId, newStatus) => {
    try {
      await api.put(`/tasks/${taskId}`, { status: newStatus });
      
      setLocalTasks((prevTasks) =>
        prevTasks.map((task) =>
          task.id === taskId ? { ...task, status: newStatus } : task
        )
      );

      if (socket) {
        socket.emit('task-status-update', {
          taskId,
          status: newStatus,
          projectId,
        });
      }
    } catch (error) {
      console.error('Error updating task status:', error);
    }
  };

  const columns = ['todo', 'in-progress', 'done'];
  const tasksByStatus = columns.reduce((acc, status) => {
    acc[status] = localTasks.filter((task) => task.status === status);
    return acc;
  }, {});

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex gap-4">
          {columns.map((status) => (
            <TaskColumn
              key={status}
              status={status}
              tasks={tasksByStatus[status] || []}
              onDrop={handleDrop}
            />
          ))}
        </div>
      </div>
    </DndProvider>
  );
}

