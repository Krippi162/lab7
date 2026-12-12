// Точка входу: читає .env, аргументи командного рядка і запускає сервер.
require('dotenv').config({ quiet: true });

const { parseArgs } = require('./config');
const { createApp } = require('./app');
const { pool } = require('./db');

const { host, port, cacheDir } = parseArgs();

async function main() {
  // Перевіряємо з'єднання з БД до старту, щоб одразу побачити помилку конфігурації
  await pool.query('SELECT 1');
  console.log('Connected to PostgreSQL');

  const app = createApp({ cacheDir });
  app.listen(port, host, () => {
    console.log(`Server is running at http://${host}:${port}`);
    console.log(`Photos directory: ${cacheDir}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
