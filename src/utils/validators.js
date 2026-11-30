import { AppError } from '../middleware/errorHandler.js';

export const RESERVED_CODES = new Set([
  'api',
  'api-docs',
  'health',
  'docs',
  'swagger',
  'favicon.ico',
]);

export const ALIAS_REGEX = /^[A-Za-z0-9_-]{3,32}$/;
export const MAX_URL_LENGTH = 2048;

export function requireJsonObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Request body must be a JSON object with Content-Type: application/json',
    );
  }
  return body;
}

export function validateOriginalUrl(value) {
  if (typeof value !== 'string') {
    throw new AppError(400, 'VALIDATION_ERROR', 'originalUrl is required and must be a string');
  }

  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `originalUrl must be a non-empty URL up to ${MAX_URL_LENGTH} characters`,
    );
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new AppError(400, 'VALIDATION_ERROR', 'originalUrl must be a valid URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'originalUrl must use http or https protocol',
      ['Only http: and https: protocols are allowed'],
    );
  }

  if (!parsed.hostname) {
    throw new AppError(400, 'VALIDATION_ERROR', 'originalUrl must include a valid hostname');
  }

  return trimmed;
}

export function validateAlias(value) {
  if (value === undefined) {
    return null;
  }

  if (typeof value !== 'string' || !ALIAS_REGEX.test(value)) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'alias must be 3-32 characters of letters, digits, "-" or "_"',
    );
  }

  if (RESERVED_CODES.has(value.toLowerCase())) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `alias "${value}" is reserved and cannot be used`,
    );
  }

  return value;
}
