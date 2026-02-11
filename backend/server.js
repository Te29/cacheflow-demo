const express = require('express');
const cors = require('cors');
const redisClient = require('./redisClient');
const { initializeDatabase } = require('./mssqlConfig');
const taskRoutes = require('./taskRoutes');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.use('/tasks', taskRoutes);

app.post('/cache/clear/:id', async (req, res) => {
  try {
    const result = await redisClient.del(`tasks:${req.params.id}`);
    console.log('Cache manually cleared');
    res.json({
      success: true,
      message: 'Cache cleared successfully',
      keysDeleted: result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear cache' });
  }
});

app.get('/health', async (req, res) => {
  try {
    await redisClient.ping();
    res.json({ status: 'healthy', redis: 'connected' });
  } catch (error) {
    res.status(503).json({ status: 'unhealthy', redis: 'disconnected' });
  }
});

async function startServer() {
  await initializeDatabase();

  app.listen(PORT, () => {
    console.log('');
    console.log('='.repeat(50));
    console.log('CRM Demo Server');
    console.log('='.repeat(50));
    console.log(`Server: http://localhost:${PORT}`);
    console.log(`Health: http://localhost:${PORT}/health`);
    console.log('='.repeat(50));
    console.log('');
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

process.on('SIGTERM', async () => {
  await redisClient.quit();
  process.exit(0);
});
