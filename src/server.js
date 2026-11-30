import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { config } from './config/env.js';
import { db, pgp, checkDbHealth } from './db/index.js';
import { createApp } from './app.js';

const openapiPath = fileURLToPath(new URL('../openapi.yaml', import.meta.url));

const app = createApp({
  db,
  checkDbHealth,
  baseUrl: config.baseUrl,
  openapiPath,
});

const server = app.listen(config.port, () => {
  console.log(`Server listening on ${config.baseUrl} (port ${config.port})`);
  console.log(`Swagger UI available at ${config.baseUrl}/api-docs`);
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down...`);
  server.close(async () => {
    await pgp.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
