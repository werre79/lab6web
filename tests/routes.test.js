import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';

function createFakeDb(initialRows = []) {
  const store = new Map(initialRows.map((row) => [row.code, { ...row }]));
  let nextId = initialRows.length + 1;

  return {
    store,
    async one(sql, params) {
      if (sql.includes('INSERT INTO links')) {
        const [code, originalUrl] = params;
        if (store.has(code)) {
          const err = new Error('duplicate key value violates unique constraint');
          err.code = '23505';
          throw err;
        }
        const now = new Date();
        const row = {
          id: nextId++,
          code,
          original_url: originalUrl,
          clicks: 0,
          created_at: now,
          updated_at: now,
        };
        store.set(code, row);
        return row;
      }
      throw new Error(`Unexpected db.one SQL: ${sql}`);
    },
    async any(sql) {
      if (sql.includes('SELECT * FROM links ORDER BY')) {
        return Array.from(store.values()).reverse();
      }
      throw new Error(`Unexpected db.any SQL: ${sql}`);
    },
    async oneOrNone(sql, params) {
      const [arg1, arg2] = params;
      if (sql.includes('SELECT * FROM links WHERE code')) {
        return store.get(arg1) ?? null;
      }
      if (sql.includes('UPDATE links SET original_url')) {
        const existing = store.get(arg2);
        if (!existing) return null;
        existing.original_url = arg1;
        existing.updated_at = new Date();
        return existing;
      }
      if (sql.includes('DELETE FROM links WHERE code')) {
        const existing = store.get(arg1);
        if (!existing) return null;
        store.delete(arg1);
        return { code: existing.code };
      }
      if (sql.includes('UPDATE links SET clicks = clicks + 1')) {
        const existing = store.get(arg1);
        if (!existing) return null;
        existing.clicks += 1;
        return { original_url: existing.original_url };
      }
      throw new Error(`Unexpected db.oneOrNone SQL: ${sql}`);
    },
  };
}

async function withServer(app, fn) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('POST /api/links creates link with auto-code, retries 23505 collision, and returns 201 + Location', async () => {
  const db = createFakeDb([
    {
      id: 1,
      code: 'taken1',
      original_url: 'https://existing.example',
      clicks: 0,
      created_at: new Date(),
      updated_at: new Date(),
    },
  ]);
  const codes = ['taken1', 'fresh2'];
  const app = createApp({
    db,
    checkDbHealth: async () => true,
    baseUrl: 'http://localhost:8080',
    generateCode: () => codes.shift(),
  });

  await withServer(app, async (base) => {
    const res = await fetch(`${base}/api/links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originalUrl: 'https://example.com/docs' }),
    });
    const body = await res.json();
    assert.equal(res.status, 201);
    assert.equal(res.headers.get('location'), '/api/links/fresh2');
    assert.equal(body.code, 'fresh2');
    assert.equal(body.shortUrl, 'http://localhost:8080/fresh2');
    assert.equal(body.clicks, 0);
  });
});

test('POST /api/links returns 400 on missing Content-Type, malformed JSON, and 409 on duplicate alias', async () => {
  const db = createFakeDb();
  const app = createApp({
    db,
    checkDbHealth: async () => true,
    baseUrl: 'http://localhost:8080',
  });

  await withServer(app, async (base) => {
    // Missing Content-Type -> req.body undefined in Express 5 -> 400
    const noCt = await fetch(`${base}/api/links`, {
      method: 'POST',
      body: JSON.stringify({ originalUrl: 'https://example.com' }),
    });
    assert.equal(noCt.status, 400);
    assert.equal((await noCt.json()).error.code, 'VALIDATION_ERROR');

    // Malformed JSON -> SyntaxError -> 400 JSON
    const badJson = await fetch(`${base}/api/links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"originalUrl":',
    });
    assert.equal(badJson.status, 400);
    assert.equal((await badJson.json()).error.code, 'VALIDATION_ERROR');

    // Create custom alias, then collide -> 409
    const first = await fetch(`${base}/api/links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originalUrl: 'https://example.com', alias: 'my-alias' }),
    });
    assert.equal(first.status, 201);

    const dup = await fetch(`${base}/api/links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originalUrl: 'https://other.example', alias: 'my-alias' }),
    });
    assert.equal(dup.status, 409);
    assert.equal((await dup.json()).error.code, 'CONFLICT');
  });
});

test('GET, PATCH, DELETE /api/links and GET /:code redirect + 404 behave per spec', async () => {
  const db = createFakeDb([
    {
      id: 1,
      code: 'abc123',
      original_url: 'https://example.com/v1',
      clicks: 0,
      created_at: new Date('2026-11-30T10:00:00Z'),
      updated_at: new Date('2026-11-30T10:00:00Z'),
    },
  ]);
  const app = createApp({
    db,
    checkDbHealth: async () => true,
    baseUrl: 'http://localhost:8080',
  });

  await withServer(app, async (base) => {
    const listRes = await fetch(`${base}/api/links`);
    assert.equal(listRes.status, 200);
    assert.equal((await listRes.json()).total, 1);

    const redir = await fetch(`${base}/abc123`, { redirect: 'manual' });
    assert.equal(redir.status, 302);
    assert.equal(redir.headers.get('location'), 'https://example.com/v1');

    const getRes = await fetch(`${base}/api/links/abc123`);
    assert.equal(getRes.status, 200);
    assert.equal((await getRes.json()).clicks, 1);

    const patchRes = await fetch(`${base}/api/links/abc123`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originalUrl: 'https://example.com/v2' }),
    });
    assert.equal(patchRes.status, 200);
    assert.equal((await patchRes.json()).originalUrl, 'https://example.com/v2');

    const delRes = await fetch(`${base}/api/links/abc123`, { method: 'DELETE' });
    assert.equal(delRes.status, 204);
    assert.equal(await delRes.text(), '');

    const missingGet = await fetch(`${base}/api/links/abc123`);
    assert.equal(missingGet.status, 404);

    const missingRedir = await fetch(`${base}/abc123`, { redirect: 'manual' });
    assert.equal(missingRedir.status, 404);

    const reserved = await fetch(`${base}/api`, { redirect: 'manual' });
    assert.equal(reserved.status, 404);
  });
});
