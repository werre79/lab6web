import { Router } from 'express';

export function createHealthRouter({ checkDbHealth }) {
  const router = Router();

  router.get('/', async (req, res) => {
    const isHealthy = await checkDbHealth();
    if (!isHealthy) {
      return res.status(503).json({
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Database is unavailable',
        },
      });
    }

    return res.status(200).json({
      status: 'ok',
      database: 'connected',
    });
  });

  return router;
}
