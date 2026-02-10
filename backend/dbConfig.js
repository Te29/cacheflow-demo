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
  // Connect to master first to ensure the database exists
  const masterConfig = {
    connectionString: `Driver={ODBC Driver 18 for SQL Server};Server=${server};Database=master;Trusted_Connection=Yes;TrustServerCertificate=Yes;`,
  };
  const masterPool = await sql.connect(masterConfig);
  await masterPool.request().query(`
    IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = '${database}')
    CREATE DATABASE [${database}]
  `);
  await masterPool.close();
  console.log(`Database '${database}' ready`);

  // Now connect to the actual database and create the table
  const pool = await getPool();
  await pool.request().query(`
    IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Tasks' AND xtype='U')
    CREATE TABLE Tasks (
      id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
      text NVARCHAR(500) NOT NULL,
      completed BIT NOT NULL DEFAULT 0,
      createdAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    )
  `);
  console.log('Tasks table ready');

  // Seed mock data if table is empty
  const result = await pool.request().query('SELECT COUNT(*) AS count FROM Tasks');
  if (result.recordset[0].count === 0) {
    await pool.request().query(`
      INSERT INTO Tasks (text) VALUES
        ('Learn Redux state management'),
        ('Implement Redis caching layer'),
        ('Build awesome CRM features')
    `);
    console.log('Seed data inserted');
  }
}

module.exports = { sql, getPool, initializeDatabase };
