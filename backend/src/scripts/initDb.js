// Creates the users table: npm run db:init
const fs = require('fs');
const path = require('path');
const pool = require('../config/database');

async function initDb() {
  const sql = fs.readFileSync(
    path.join(__dirname, '../../../database/001_create_users.sql'),
    'utf8'
  );
  await pool.query(sql);
  console.log('Users table is ready');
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
