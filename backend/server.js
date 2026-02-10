const express = require('express');
const cors = require('cors');
const redisClient = require('./redisClient');
const TaskService = require('./taskService');
const { initializeDatabase } = require('./dbConfig');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const CACHE_KEY = 'tasks:all';
const CACHE_TTL = 300; 

async function invalidateCache() {
  try {
    await redisClient.del(CACHE_KEY);
    console.log('Cache invalidated');
  } catch (err) {
    console.error('Cache invalidation error:', err);
  }
}

app.get('/tasks', async (req, res) => {
  const startTime = Date.now();

  try {
    const cached = await redisClient.get(CACHE_KEY);

    if (cached) {
      const duration = Date.now() - startTime;
      console.log(`CACHE HIT - ${duration}ms`);

      return res.json({
        tasks: JSON.parse(cached),
        metadata: {
          source: 'cache',
          duration: duration,
          cached: true,
          timestamp: new Date().toISOString()
        }
      });
    }

    console.log('CACHE MISS - Querying database...');
    const tasks = await TaskService.getAllTasks(); // 2-second delay here!
    const duration = Date.now() - startTime;

    console.log(`SQL query completed in ${duration}ms`);

    await redisClient.setEx(CACHE_KEY, CACHE_TTL, JSON.stringify(tasks));
    console.log(`Cached for ${CACHE_TTL} seconds`);

    res.json({
      tasks: tasks,
      metadata: {
        source: 'database',
        duration: duration,
        cached: false,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

app.post('/tasks', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'Task text is required' });
    }
    const newTask = await TaskService.createTask(text.trim());
    await invalidateCache();
    res.status(201).json(newTask);
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

app.put('/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updatedTask = await TaskService.updateTask(id, req.body);
    await invalidateCache();
    res.json(updatedTask);
  } catch (error) {
    if (error.message === 'Task not found') {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.status(500).json({ error: 'Failed to update task' });
  }
});

app.delete('/tasks/:id', async (req, res) => {
  try {
    await TaskService.deleteTask(req.params.id);
    await invalidateCache();
    res.status(204).send();
  } catch (error) {
    if (error.message === 'Task not found') {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

app.post('/cache/clear', async (req, res) => {
  try {
    const result = await redisClient.del(CACHE_KEY);
    console.log('🗑️  Cache manually cleared');
    res.json({
      success: true,
      message: 'Cache cleared successfully',
      keysDeleted: result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear cache' });
  }
});

app.get('/health', async (req, res) => {
  try {
    await redisClient.ping();
    res.json({ status: 'healthy', redis: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'unhealthy', redis: 'disconnected' });
  }
});

async function startServer() {
  await initializeDatabase();

  app.listen(PORT, () => {
    console.log('');
    console.log('='.repeat(50));
    console.log('Task Manager Server - Optimized Version');
    console.log('='.repeat(50));
    console.log(`Server: http://localhost:${PORT}`);
    console.log(`Health: http://localhost:${PORT}/health`);
    console.log('='.repeat(50));
    console.log('');
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

process.on('SIGTERM', async () => {
  await redisClient.quit();
  process.exit(0);
});
