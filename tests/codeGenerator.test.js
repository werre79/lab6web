import test from 'node:test';
import assert from 'node:assert/strict';
import { generateShortCode } from '../src/utils/codeGenerator.js';

test('generateShortCode returns 6-char Base62 code by default', () => {
  const code = generateShortCode();
  assert.match(code, /^[A-Za-z0-9]{6}$/);
});

test('generateShortCode supports custom length and produces varied codes', () => {
  const samples = new Set(Array.from({ length: 50 }, () => generateShortCode(8)));
  for (const code of samples) {
    assert.match(code, /^[A-Za-z0-9]{8}$/);
  }
  assert.ok(samples.size > 40);
});
