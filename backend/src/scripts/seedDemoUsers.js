// Development only: npm run db:seed
const bcrypt = require('bcrypt');
const pool = require('../config/database');

const DEMO_PASSWORD = 'password';

const demoUsers = [
  { name: 'Demo Student', email: 'student@demo.com', role: 'student' },
  { name: 'Demo Teacher', email: 'teacher@demo.com', role: 'teacher' },
  { name: 'Demo Admin', email: 'admin@demo.com', role: 'admin' },
];

async function seed() {
  if (process.env.NODE_ENV !== 'development') {
    throw new Error('Refusing to seed demo users unless NODE_ENV is development');
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const user of demoUsers) {
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      [user.name, user.email, passwordHash, user.role]
    );
  }
  console.log('Demo users seeded');
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
