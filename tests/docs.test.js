import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { createApp } from '../src/app.js';

test('GET /api-docs/ serves Swagger UI built from openapi.yaml', async () => {
  const openapiPath = path.resolve(process.cwd(), 'openapi.yaml');
  const app = createApp({
    checkDbHealth: async () => true,
    openapiPath,
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api-docs/`);
    const html = await res.text();
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /text\/html/);
    assert.match(html, /Swagger UI/i);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
