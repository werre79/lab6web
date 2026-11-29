import express from 'express';
import { createHealthRouter } from './routes/health.js';

export function createApp({ checkDbHealth }) {
  const app = express();

  app.use(express.json());
  app.use('/health', createHealthRouter({ checkDbHealth }));

  return app;
}
