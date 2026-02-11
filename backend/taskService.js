const { sql, getPool } = require('./mssqlConfig');
const redisClient = require('./redisClient');

const CACHE_KEY_TASK = (id) => `tasks:${id}`;
const CACHE_TTL = 300;

function formatTask(row) {
  return { ...row, completed: !!row.completed, useCache: !!row.useCache };
}

class TaskService {
  static async getAllTasks() {
    const dbStart = Date.now();
    const pool = await getPool();
    const result = await pool.request().query(
      'SELECT id, text, completed, useCache, createdAt FROM Tasks ORDER BY createdAt DESC'
    );
    const dbDuration = Date.now() - dbStart;

    const tasks = result.recordset.map((row) => {
      const task = formatTask(row);
      task.cachedInRedis = false;
      return task;
    });

    // Selectively cache only qualifying tasks
    for (const task of tasks) {
      if (task.useCache) {
        await redisClient.setEx(CACHE_KEY_TASK(task.id), CACHE_TTL, JSON.stringify(task));
        task.cachedInRedis = true;
      }
    }

    return { tasks, dbDuration };
  }

  static async getTaskById(id) {
    // Check Redis first
    const cacheStart = Date.now();
    const cached = await redisClient.get(CACHE_KEY_TASK(id));
    if (cached) {
      const cacheDuration = Date.now() - cacheStart;
      return { task: JSON.parse(cached), source: 'cache', duration: cacheDuration };
    }

    // Cache miss or non-cacheable — hit DB
    const dbStart = Date.now();
    const pool = await getPool();
    const result = await pool.request()
      .input('id', sql.UniqueIdentifier, id)
      .query('SELECT id, text, completed, useCache, createdAt FROM Tasks WHERE id = @id');
    const dbDuration = Date.now() - dbStart;

    if (result.recordset.length === 0) throw new Error('Task not found');
    const task = formatTask(result.recordset[0]);

    // Cache it if qualifying
    if (task.useCache) {
      await redisClient.setEx(CACHE_KEY_TASK(id), CACHE_TTL, JSON.stringify(task));
    }

    return { task, source: 'database', duration: dbDuration };
  }

  static async createTask(taskText) {
    const pool = await getPool();
    const result = await pool.request()
      .input('text', sql.NVarChar(500), taskText)
      .query(`
        INSERT INTO Tasks (text)
        OUTPUT INSERTED.id, INSERTED.text, INSERTED.completed, INSERTED.useCache, INSERTED.createdAt
        VALUES (@text)
      `);
    return formatTask(result.recordset[0]);
  }

  static async updateTask(id, updates) {
    const pool = await getPool();
    const setClauses = [];
    const request = pool.request().input('id', sql.UniqueIdentifier, id);

    if (updates.text !== undefined) {
      setClauses.push('text = @text');
      request.input('text', sql.NVarChar(500), updates.text);
    }
    if (updates.completed !== undefined) {
      setClauses.push('completed = @completed');
      request.input('completed', sql.Bit, updates.completed);
    }

    if (setClauses.length === 0) throw new Error('No valid fields to update');

    const result = await request.query(`
      UPDATE Tasks SET ${setClauses.join(', ')}
      OUTPUT INSERTED.id, INSERTED.text, INSERTED.completed, INSERTED.useCache, INSERTED.createdAt
      WHERE id = @id
    `);

    if (result.recordset.length === 0) throw new Error('Task not found');
    const task = formatTask(result.recordset[0]);

    // Invalidate this task's cache if it was cached
    await redisClient.del(CACHE_KEY_TASK(id));

    return task;
  }

  static async deleteTask(id) {
    // Invalidate cache before deleting
    await redisClient.del(CACHE_KEY_TASK(id));

    const pool = await getPool();
    const result = await pool.request()
      .input('id', sql.UniqueIdentifier, id)
      .query('DELETE FROM Tasks WHERE id = @id');

    if (result.rowsAffected[0] === 0) throw new Error('Task not found');
    return true;
  }
}

module.exports = TaskService;
