import fs from 'node:fs';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';
import { createHealthRouter } from './routes/health.js';
import { createLinksRouter } from './routes/links.js';
import { createRedirectRouter } from './routes/redirect.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp({
  db,
  checkDbHealth,
  baseUrl = 'http://localhost:8080',
  generateCode,
  openapiPath,
}) {
  const app = express();

  app.use(express.json());

  if (openapiPath) {
    const rawSpec = fs.readFileSync(openapiPath, 'utf8');
    const openapiDocument = YAML.parse(rawSpec);
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));
  }

  app.use('/health', createHealthRouter({ checkDbHealth }));

  if (db) {
    app.use('/api/links', createLinksRouter({ db, baseUrl, generateCode }));
    app.use('/', createRedirectRouter({ db }));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
