const { PORT, DB } = require('./src/config/env'); // loads .env first
const { testConnection } = require('./src/config/db');
const app = require('./src/app');

async function start() {
  try {
    await testConnection();
    console.log(`[db] Connected to MySQL database "${DB.database}" at ${DB.host}:${DB.port}`);
  } catch (err) {
    console.error(`[db] Could not connect to MySQL: ${err.code || err.message}`);
    console.error('[db] Check that MySQL is running, that DB_* values in .env are correct,');
    console.error('[db] and that you have run: npm run db:init');
    process.exit(1);
  }

  app.listen(PORT, () => console.log(`[server] NirmanSetu API running on http://localhost:${PORT}/api`));
}

process.on('unhandledRejection', (err) => console.error('[unhandledRejection]', err));

start();
