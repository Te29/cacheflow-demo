const express = require('express');
const router = express.Router();
const TaskService = require('./taskService');

router.get('/', async (req, res) => {
  try {
    const { tasks, dbDuration } = await TaskService.getAllTasks();
    res.json({
      tasks,
      metadata: {
        source: 'database',
        dbDuration,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { task, source, duration } = await TaskService.getTaskById(
      req.params.id,
    );
    res.json({
      task,
      metadata: {
        source,
        duration,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    if (error.message === 'Task not found') {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.status(500).json({ error: 'Failed to fetch task' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'Task text is required' });
    }
    const newTask = await TaskService.createTask(text.trim());
    res.status(201).json(newTask);
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const updatedTask = await TaskService.updateTask(req.params.id, req.body);
    res.json(updatedTask);
  } catch (error) {
    if (error.message === 'Task not found') {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.status(500).json({ error: 'Failed to update task' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await TaskService.deleteTask(req.params.id);
    res.status(204).send();
  } catch (error) {
    if (error.message === 'Task not found') {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.status(400).json({ error: 'Failed to delete task' });
  }
});

module.exports = router;
