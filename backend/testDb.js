require('dotenv').config();
const { getPool, initializeDatabase, sql } = require('./dbConfig');

(async () => {
  try {
    console.log('1. Creating database & table if needed...');
    await initializeDatabase();
    console.log('   Done!\n');

    console.log('2. Testing connection...');
    const pool = await getPool();
    console.log('   Connected!\n');

    console.log('3. Running test query...');
    const result = await pool.request().query('SELECT 1 AS ok');
    console.log('   Query result:', result.recordset[0], '\n');

    console.log('All tests passed!');
    await pool.close();
    process.exit(0);
  } catch (err) {
    console.error('Connection failed:', err.message);
    process.exit(1);
  }
})();
