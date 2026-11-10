// Creates the database tables: npm run db:init
const fs = require('fs');
const path = require('path');
const pool = require('../config/database');

const MIGRATIONS = [
  '001_create_users.sql',
  '002_create_courses_and_enrollments.sql',
  '003_create_exams_and_submissions.sql',
];

// Any constant works; it only has to be the same for every caller
const MIGRATION_LOCK_ID = 727001;

async function initDb() {
  // Test files run in parallel and each calls initDb. The advisory lock makes
  // them take turns, so two CREATE TABLE IF NOT EXISTS never race.
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_ID]);
    for (const migration of MIGRATIONS) {
      const sql = fs.readFileSync(
        path.join(__dirname, '../../../database', migration),
        'utf8'
      );
      await client.query(sql);
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_ID]).catch(() => {});
    client.release();
  }

  console.log('Database tables are ready');
}

if (require.main === module) {
  initDb()
    .catch((err) => {
      console.error('DB init failed:', err.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}

module.exports = initDb;
