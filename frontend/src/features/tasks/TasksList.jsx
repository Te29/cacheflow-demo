import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchTasks,
  addTask,
  toggleTask,
  deleteTask,
  clearCache,
  selectAllTasks,
  selectTasksLoading,
  selectTasksError,
  selectActiveTasks,
  selectCompletedTasks,
  selectCacheStatus,
} from './taskSlice';
import PerformanceMonitor from './PerformanceMonitor';
import './tasksList.css';

function TasksList() {
  const dispatch = useDispatch();
  const tasks = useSelector(selectAllTasks);
  const activeTasks = useSelector(selectActiveTasks);
  const completedTasks = useSelector(selectCompletedTasks);
  const loading = useSelector(selectTasksLoading);
  const error = useSelector(selectTasksError);
  const cacheStatus = useSelector(selectCacheStatus);

  const [newTaskText, setNewTaskText] = useState('');

  // Load tasks on mount
  useEffect(() => {
    dispatch(fetchTasks());
  }, [dispatch]);

  const handleAddTask = (e) => {
    e.preventDefault();
    if (newTaskText.trim()) {
      dispatch(addTask(newTaskText.trim()));
      setNewTaskText('');
    }
  };

  const handleToggle = (task) => {
    dispatch(toggleTask(task));
  };

  const handleDelete = (taskId) => {
    dispatch(deleteTask(taskId));
  };

  const handleRefresh = () => {
    dispatch(fetchTasks());
  };

  const handleClearCache = () => {
    if (
      window.confirm(
        'Clear the Redis cache? Next fetch will be slow (from database).',
      )
    ) {
      dispatch(clearCache()).then(() => {
        // Show success message
        alert(
          '✅ Cache cleared! Click "Refresh Tasks" to see the slow database query.',
        );
      });
    }
  };

  return (
    <div className="tasks-container">
      <div className="header">
        <h1>📝 Task Manager</h1>
        <p className="subtitle">Redux State Management + Redis Caching Demo</p>
      </div>

      {/* Action Buttons Row */}
      <div className="action-buttons">
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="refresh-button"
          title="Fetch tasks from backend"
        >
          {loading ? '⏳ Loading...' : '🔄 Refresh Tasks'}
        </button>

        <button
          onClick={handleClearCache}
          disabled={loading}
          className="clear-cache-button"
          title="Clear Redis cache to demonstrate slow query"
        >
          🗑️ Clear Cache
        </button>
      </div>

      {/* Performance Monitor - The star of the show! */}
      <PerformanceMonitor />

      {/* Add Task Form */}
      <form onSubmit={handleAddTask} className="add-task-form">
        <input
          type="text"
          value={newTaskText}
          onChange={(e) => setNewTaskText(e.target.value)}
          placeholder="Enter a new task..."
          className="task-input"
          disabled={loading}
        />
        <button type="submit" disabled={loading} className="add-button">
          ➕ Add Task
        </button>
      </form>

      {/* Error Display */}
      {error && <div className="error-message">⚠️ Error: {error}</div>}

      {/* Task Stats */}
      <div className="task-stats">
        <div className="stat-item">
          <span className="stat-label">Total</span>
          <span className="stat-value">{tasks.length}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Active</span>
          <span className="stat-value active">{activeTasks.length}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Completed</span>
          <span className="stat-value completed">{completedTasks.length}</span>
        </div>
      </div>

      {/* Tasks List */}
      <div className="tasks-list">
        {tasks.length === 0 && !loading && (
          <p className="empty-state">
            No tasks yet. Add one above or click "Refresh Tasks" to load! ☝️
          </p>
        )}

        {tasks.map((task) => (
          <div
            key={task.id}
            className={`task-item ${task.completed ? 'completed' : ''}`}
          >
            <input
              type="checkbox"
              checked={task.completed}
              onChange={() => handleToggle(task)}
              className="task-checkbox"
            />
            <span className="task-text">{task.text}</span>
            <button
              onClick={() => handleDelete(task.id)}
              className="delete-button"
              title="Delete task"
            >
              🗑️
            </button>
          </div>
        ))}
      </div>

      {/* Cache Status Footer */}
      <div className="cache-status-footer">
        <div className="cache-info">
          <span
            className={`cache-indicator ${cacheStatus.isCached ? 'active' : 'inactive'}`}
          >
            ●
          </span>
          <span className="cache-label">
            {cacheStatus.isCached ? 'Cache Active' : 'Cache Empty'}
          </span>
          {cacheStatus.lastCleared && (
            <span className="last-cleared">
              Last cleared:{' '}
              {new Date(cacheStatus.lastCleared).toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      {/* Debug Info */}
      <div className="debug-info">
        <details>
          <summary>🐛 Redux State (Developer View)</summary>
          <pre>
            {JSON.stringify(
              {
                tasks,
                loading,
                error,
                cacheStatus,
                taskCount: tasks.length,
                activeCount: activeTasks.length,
                completedCount: completedTasks.length,
              },
              null,
              2,
            )}
          </pre>
        </details>
      </div>
    </div>
  );
}

export default TasksList;
