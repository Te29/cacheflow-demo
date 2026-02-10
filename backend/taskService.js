const { sql, getPool } = require('./dbConfig');

class TaskService {
  static async getAllTasks() {
    const pool = await getPool();
    const result = await pool.request().query(
      'SELECT id, text, completed, createdAt FROM Tasks ORDER BY createdAt DESC'
    );
    return result.recordset.map(row => ({
      ...row,
      completed: !!row.completed,
    }));
  }

  static async createTask(taskText) {
    const pool = await getPool();
    const result = await pool.request()
      .input('text', sql.NVarChar(500), taskText)
      .query(`
        INSERT INTO Tasks (text)
        OUTPUT INSERTED.id, INSERTED.text, INSERTED.completed, INSERTED.createdAt
        VALUES (@text)
      `);
    const row = result.recordset[0];
    return { ...row, completed: !!row.completed };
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
      OUTPUT INSERTED.id, INSERTED.text, INSERTED.completed, INSERTED.createdAt
      WHERE id = @id
    `);

    if (result.recordset.length === 0) throw new Error('Task not found');
    const row = result.recordset[0];
    return { ...row, completed: !!row.completed };
  }

  static async deleteTask(id) {
    const pool = await getPool();
    const result = await pool.request()
      .input('id', sql.UniqueIdentifier, id)
      .query('DELETE FROM Tasks WHERE id = @id');

    if (result.rowsAffected[0] === 0) throw new Error('Task not found');
    return true;
  }
}

module.exports = TaskService;
