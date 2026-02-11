import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API_URL = 'http://localhost:3001/tasks';
const CACHE_API_URL = 'http://localhost:3001/cache';

// Step 1 — Fetch all tasks (always hits DB, selectively caches in Redis)
export const fetchTasks = createAsyncThunk(
  'tasks/fetchTasks',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(API_URL);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to fetch tasks');
    }
  },
);

// Steps 2 & 3 — Fetch single task by ID (Redis hit or DB hit)
export const fetchTaskById = createAsyncThunk(
  'tasks/fetchTaskById',
  async (taskId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/${taskId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to fetch task');
    }
  },
);

export const clearCacheForTask = createAsyncThunk(
  'tasks/clearCacheForTask',
  async (taskId, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${CACHE_API_URL}/clear/${taskId}`);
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
    // Step 1 metadata
    allTasksMeta: null, // { source, dbDuration, timestamp }
    // Steps 2 & 3 — per-task lookup results
    lookups: [], // [{ task, source, duration, timestamp }]
    lookupLoading: false,
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearLookups: (state) => {
      state.lookups = [];
    },
  },
  extraReducers: (builder) => {
    // fetchTasks
    builder
      .addCase(fetchTasks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.loading = false;
        const { tasks, metadata } = action.payload;
        state.items = tasks;
        state.allTasksMeta = metadata;
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // fetchTaskById
    builder
      .addCase(fetchTaskById.pending, (state) => {
        state.lookupLoading = true;
      })
      .addCase(fetchTaskById.fulfilled, (state, action) => {
        state.lookupLoading = false;
        const { task, metadata } = action.payload;
        state.lookups.unshift({
          task,
          source: metadata.source,
          duration: metadata.duration,
          timestamp: metadata.timestamp,
        });
      })
      .addCase(fetchTaskById.rejected, (state, action) => {
        state.lookupLoading = false;
        state.error = action.payload;
      });

    // clearCacheForTask
    builder.addCase(clearCacheForTask.fulfilled, (state) => {
      // noop — just triggers cache invalidation on backend
    });
  },
});

export const { clearError, clearLookups } = tasksSlice.actions;
export default tasksSlice.reducer;

// Selectors
export const selectAllTasks = (state) => state.tasks.items;
export const selectTasksLoading = (state) => state.tasks.loading;
export const selectTasksError = (state) => state.tasks.error;
export const selectAllTasksMeta = (state) => state.tasks.allTasksMeta;
export const selectLookups = (state) => state.tasks.lookups;
export const selectLookupLoading = (state) => state.tasks.lookupLoading;