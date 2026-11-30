import test from 'node:test';
import assert from 'node:assert/strict';
import { AppError } from '../src/middleware/errorHandler.js';
import {
  requireJsonObject,
  validateOriginalUrl,
  validateAlias,
} from '../src/utils/validators.js';
import { serializeLink } from '../src/utils/serializer.js';

test('requireJsonObject accepts plain object and rejects undefined/null/array', () => {
  assert.deepEqual(requireJsonObject({ a: 1 }), { a: 1 });

  for (const invalid of [undefined, null, [], 'text', 42]) {
    assert.throws(
      () => requireJsonObject(invalid),
      (err) => err instanceof AppError && err.statusCode === 400 && err.code === 'VALIDATION_ERROR',
    );
  }
});

test('validateOriginalUrl accepts valid http/https URLs and trims whitespace', () => {
  assert.equal(
    validateOriginalUrl('  https://example.com/articles/express-5?ref=1  '),
    'https://example.com/articles/express-5?ref=1',
  );
  assert.equal(
    validateOriginalUrl('http://localhost:8080/health'),
    'http://localhost:8080/health',
  );
});

test('validateOriginalUrl rejects missing, malformed, oversized, and unsafe URLs', () => {
  const oversized = `https://example.com/${'a'.repeat(2040)}`;
  for (const invalid of [
    undefined,
    null,
    123,
    '',
    '   ',
    'not-a-url',
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'file:///etc/passwd',
    'ftp://example.com/file',
    oversized,
  ]) {
    assert.throws(
      () => validateOriginalUrl(invalid),
      (err) => err instanceof AppError && err.statusCode === 400 && err.code === 'VALIDATION_ERROR',
    );
  }
});

test('validateAlias returns null when omitted and validates format and reserved names', () => {
  assert.equal(validateAlias(undefined), null);
  assert.equal(validateAlias('my-link_1'), 'my-link_1');

  for (const invalid of [
    null,
    '',
    123,
    'ab',
    'a'.repeat(33),
    'bad space',
    'bad/slash',
    'api',
    'API',
    'api-docs',
    'health',
    'docs',
    'swagger',
    'favicon.ico',
  ]) {
    assert.throws(
      () => validateAlias(invalid),
      (err) => err instanceof AppError && err.statusCode === 400 && err.code === 'VALIDATION_ERROR',
    );
  }
});

test('serializeLink formats database row to Link API contract', () => {
  const row = {
    code: 'aB3xK9',
    original_url: 'https://example.com',
    clicks: 3,
    created_at: new Date('2026-11-30T12:00:00.000Z'),
    updated_at: new Date('2026-11-30T12:05:00.000Z'),
  };

  assert.deepEqual(serializeLink(row, 'http://localhost:8080'), {
    code: 'aB3xK9',
    originalUrl: 'https://example.com',
    shortUrl: 'http://localhost:8080/aB3xK9',
    clicks: 3,
    createdAt: '2026-11-30T12:00:00.000Z',
    updatedAt: '2026-11-30T12:05:00.000Z',
  });
});
