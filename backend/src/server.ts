import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';

async function start() {
  try {
    await connectDB();
  } catch (err) {
    console.error('[Startup] Database connection failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  }

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`SpendSmart backend listening on port ${env.PORT}`);
  });
}

start();
