require('dotenv').config();
const sql = require('mssql/msnodesqlv8');

const server = process.env.DB_SERVER || 'localhost';
const database = process.env.DB_NAME || 'CRM_Demo';

const config = {
  connectionString: `Driver={ODBC Driver 18 for SQL Server};Server=${server};Database=${database};Trusted_Connection=Yes;TrustServerCertificate=Yes;`,
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

let pool;

async function getPool() {
  if (!pool) {
    pool = await sql.connect(config);
    console.log('Connected to MS SQL Server');
  }
  return pool;
}

async function initializeDatabase() {
  const masterConfig = {
    connectionString: `Driver={ODBC Driver 18 for SQL Server};Server=${server};Database=master;Trusted_Connection=Yes;TrustServerCertificate=Yes;`,
  };
  const masterPool = await sql.connect(masterConfig);
  await masterPool.request().query(`
    IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = '${database}')
    CREATE DATABASE [${database}]
  `);
  await masterPool.close();
  console.log(`Database '${database}' ready`);

  const pool = await getPool();
  await pool.request().query(`
    IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Tasks' AND xtype='U')
    CREATE TABLE Tasks (
      id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
      text NVARCHAR(500) NOT NULL,
      completed BIT NOT NULL DEFAULT 0,
      useCache BIT NOT NULL DEFAULT 0,
      createdAt DATETIME NOT NULL DEFAULT GETDATE())
    `);

  // Add useCache column if missing (for existing tables)
  await pool.request().query(`
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Tasks') AND name = 'useCache')
    ALTER TABLE Tasks ADD useCache BIT NOT NULL DEFAULT 0
    `);
  console.log('Tasks table ready');

  // Reset and seed demo data on every startup
  await pool.request().query('DELETE FROM Tasks');
  await pool.request().query(`
      INSERT INTO Tasks (text, useCache) VALUES
      ('Complex report: aggregate monthly sales data (Redis cached)', 1),
      ('Frequent lookup: get current user profile (Redis cached)', 1),
      ('Rare admin task: update system config (direct SQL)', 0)
      `);
  console.log('Demo seed data inserted');
}

module.exports = {
  sql,
  getPool,
  initializeDatabase,
};
