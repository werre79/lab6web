import { Router } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import { RESERVED_CODES } from '../utils/validators.js';

export function createRedirectRouter({ db }) {
  const router = Router();

  router.get('/:code', async (req, res, next) => {
    const { code } = req.params;
    if (RESERVED_CODES.has(code.toLowerCase())) {
      return next();
    }

    const row = await db.oneOrNone(
      'UPDATE links SET clicks = clicks + 1 WHERE code = $1 RETURNING original_url',
      [code],
    );
    if (!row) {
      throw new AppError(404, 'NOT_FOUND', `Link with code "${code}" was not found`);
    }

    return res.redirect(302, row.original_url);
  });

  return router;
}
