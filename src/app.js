import express from 'express';
import { createHealthRouter } from './routes/health.js';
import { createLinksRouter } from './routes/links.js';
import { createRedirectRouter } from './routes/redirect.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp({ db, checkDbHealth, baseUrl = 'http://localhost:8080', generateCode }) {
  const app = express();

  app.use(express.json());
  app.use('/health', createHealthRouter({ checkDbHealth }));

  if (db) {
    app.use('/api/links', createLinksRouter({ db, baseUrl, generateCode }));
    app.use('/', createRedirectRouter({ db }));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
