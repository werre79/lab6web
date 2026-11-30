import { Router } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import { generateShortCode } from '../utils/codeGenerator.js';
import { serializeLink } from '../utils/serializer.js';
import {
  requireJsonObject,
  validateAlias,
  validateOriginalUrl,
} from '../utils/validators.js';

const MAX_CODE_ATTEMPTS = 5;
const INSERT_LINK_SQL =
  'INSERT INTO links (code, original_url) VALUES ($1, $2) RETURNING *';

async function insertLink({ db, originalUrl, customAlias, generateCode }) {
  if (customAlias !== null) {
    try {
      return await db.one(INSERT_LINK_SQL, [customAlias, originalUrl]);
    } catch (err) {
      if (err.code === '23505') {
        throw new AppError(409, 'CONFLICT', `Alias "${customAlias}" is already in use`);
      }
      throw err;
    }
  }

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const code = generateCode();
    try {
      return await db.one(INSERT_LINK_SQL, [code, originalUrl]);
    } catch (err) {
      if (err.code !== '23505') {
        throw err;
      }
    }
  }

  throw new AppError(500, 'INTERNAL_ERROR', 'Failed to generate a unique short code');
}

export function createLinksRouter({ db, baseUrl, generateCode = generateShortCode }) {
  const router = Router();

  router.post('/', async (req, res) => {
    const body = requireJsonObject(req.body);
    const validUrl = validateOriginalUrl(body.originalUrl);
    const customAlias = validateAlias(body.alias);

    const row = await insertLink({
      db,
      originalUrl: validUrl,
      customAlias,
      generateCode,
    });

    const link = serializeLink(row, baseUrl);
    return res.status(201).location(`/api/links/${link.code}`).json(link);
  });

  router.get('/', async (req, res) => {
    const rows = await db.any('SELECT * FROM links ORDER BY created_at DESC, id DESC');
    const items = rows.map((row) => serializeLink(row, baseUrl));
    return res.status(200).json({ items, total: items.length });
  });

  router.get('/:code', async (req, res) => {
    const { code } = req.params;
    const row = await db.oneOrNone('SELECT * FROM links WHERE code = $1', [code]);
    if (!row) {
      throw new AppError(404, 'NOT_FOUND', `Link with code "${code}" was not found`);
    }
    return res.status(200).json(serializeLink(row, baseUrl));
  });

  router.patch('/:code', async (req, res) => {
    const { code } = req.params;
    const body = requireJsonObject(req.body);
    const validUrl = validateOriginalUrl(body.originalUrl);

    const row = await db.oneOrNone(
      'UPDATE links SET original_url = $1, updated_at = NOW() WHERE code = $2 RETURNING *',
      [validUrl, code],
    );
    if (!row) {
      throw new AppError(404, 'NOT_FOUND', `Link with code "${code}" was not found`);
    }
    return res.status(200).json(serializeLink(row, baseUrl));
  });

  router.delete('/:code', async (req, res) => {
    const { code } = req.params;
    const deleted = await db.oneOrNone(
      'DELETE FROM links WHERE code = $1 RETURNING code',
      [code],
    );
    if (!deleted) {
      throw new AppError(404, 'NOT_FOUND', `Link with code "${code}" was not found`);
    }
    return res.status(204).send();
  });

  return router;
}
