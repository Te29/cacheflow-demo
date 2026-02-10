import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API_URL = 'http://localhost:3001/tasks';
const CACHE_API_URL = 'http://localhost:3001/cache';

export const fetchTasks = createAsyncThunk(
  'tasks/fetchTasks',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(API_URL);
      return response.data; // { tasks, metadata }
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to fetch tasks');
    }
  },
);

export const addTask = createAsyncThunk(
  'tasks/addTask',
  async (taskText, { rejectWithValue }) => {
    try {
      const response = await axios.post(API_URL, { text: taskText });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to add task');
    }
  },
);

export const toggleTask = createAsyncThunk(
  'tasks/toggleTask',
  async (task, { rejectWithValue }) => {
    try {
      const response = await axios.put(`${API_URL}/${task.id}`, {
        ...task,
        completed: !task.completed,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to update task');
    }
  },
);

export const deleteTask = createAsyncThunk(
  'tasks/deleteTask',
  async (taskId, { rejectWithValue }) => {
    try {
      await axios.delete(`${API_URL}/${taskId}`);
      return taskId;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to delete task');
    }
  },
);

export const clearCache = createAsyncThunk(
  'tasks/clearCache',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${CACHE_API_URL}/clear`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to clear cache');
    }
  },
);

const tasksSlice = createSlice({
  name: 'tasks',
  initialState: {
    items: [],
    loading: false,
    error: null,
    performanceMetrics: {
      lastFetchDuration: null,
      lastFetchSource: null,
      lastFetchTimestamp: null,
      fetchHistory: [],
    },
    cacheStatus: {
      isCached: false,
      lastCleared: null,
    },
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.loading = false;
        const { tasks, metadata } = action.payload;
        state.items = tasks;

        // Store performance metrics
        state.performanceMetrics.lastFetchDuration = metadata.duration;
        state.performanceMetrics.lastFetchSource = metadata.source;
        state.performanceMetrics.lastFetchTimestamp = metadata.timestamp;

        state.performanceMetrics.fetchHistory.unshift({
          duration: metadata.duration,
          source: metadata.source,
          timestamp: metadata.timestamp,
          taskCount: tasks.length,
        });
        if (state.performanceMetrics.fetchHistory.length > 10) {
          state.performanceMetrics.fetchHistory.pop();
        }

        state.cacheStatus.isCached = metadata.cached;
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    builder.addCase(addTask.fulfilled, (state, action) => {
      state.items.push(action.payload);
      state.cacheStatus.isCached = false;
    });

    builder.addCase(toggleTask.fulfilled, (state, action) => {
      const index = state.items.findIndex(
        (task) => task.id === action.payload.id,
      );
      if (index !== -1) state.items[index] = action.payload;
      state.cacheStatus.isCached = false;
    });

    builder.addCase(deleteTask.fulfilled, (state, action) => {
      state.items = state.items.filter((task) => task.id !== action.payload);
      state.cacheStatus.isCached = false;
    });

    builder.addCase(clearCache.fulfilled, (state) => {
      state.cacheStatus.isCached = false;
      state.cacheStatus.lastCleared = new Date().toISOString();
    });
  },
});

export const { clearError } = tasksSlice.actions;
export default tasksSlice.reducer;

// Selectors
export const selectAllTasks = (state) => state.tasks.items;
export const selectTasksLoading = (state) => state.tasks.loading;
export const selectTasksError = (state) => state.tasks.error;
export const selectActiveTasks = (state) =>
  state.tasks.items.filter((task) => !task.completed);
export const selectCompletedTasks = (state) =>
  state.tasks.items.filter((task) => task.completed);
export const selectPerformanceMetrics = (state) =>
  state.tasks.performanceMetrics;
export const selectCacheStatus = (state) => state.tasks.cacheStatus;
export const selectLastFetchDuration = (state) =>
  state.tasks.performanceMetrics.lastFetchDuration;
export const selectLastFetchSource = (state) =>
  state.tasks.performanceMetrics.lastFetchSource;
export const selectFetchHistory = (state) =>
  state.tasks.performanceMetrics.fetchHistory;
