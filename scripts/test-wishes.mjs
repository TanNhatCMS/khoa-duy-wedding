import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onRequestGet, onRequestPost } from '../functions/api/wishes.ts';

test('only approved wishes are requested for public display', async () => {
  const queries = [];
  const DB = { prepare(sql) { queries.push(sql); return { bind() { return this; }, first: async () => null, all: async () => ({ results: [{ id: '1', name: 'Lan', message: 'Chúc mừng!', createdAt: '2026-12-16T00:00:00Z' }] }) }; } };
  const response = await onRequestGet({ request: new Request('http://localhost/api/wishes'), env: { DB } });
  assert.equal(response.status, 200);
  assert.ok(queries.some((query) => /status = 'approved'/.test(query)));
  assert.equal((await response.json()).wishes.length, 1);
});

test('valid relevant wish is auto-approved after Turnstile validation', async () => {
  const originalFetch = globalThis.fetch;
  let query = '';
  let values = [];
  globalThis.fetch = async () => new Response(JSON.stringify({ success: true }), { status: 200 });
  try {
    const DB = { prepare(sql) { query = sql; return { bind(...args) { values = args; return this; }, first: async () => null, run: async () => ({ success: true }) }; } };
    const request = new Request('http://localhost/api/wishes', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: 'khoa_duy_visitor=test-visitor' }, body: JSON.stringify({ name: ' Lan ', message: ' Chúc Khoa và Duy hạnh phúc! ', token: 'test-token' }) });
    const AI = { run: async () => ({ response: '{"relevant":true,"spam":false,"sensitive":false,"needs_guard":false,"reason":"Lời chúc hợp lệ"}' }) };
    const response = await onRequestPost({ request, env: { DB, AI, TURNSTILE_SECRET_KEY: 'test-secret', CF_PAGES_BRANCH: 'local' } });
    assert.equal(response.status, 201);
    assert.match(query, /ai_status/);
    assert.deepEqual(values.slice(2, 4), ['Lan', 'Chúc Khoa và Duy hạnh phúc!']);
  } finally { globalThis.fetch = originalFetch; }
});

test('failed Turnstile validation prevents storing a wish', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ success: false }), { status: 200 });
  try {
    const DB = { prepare(sql) { return { bind() { return this; }, first: async () => null, run: async () => { throw new Error('Database should not be used'); } }; } };
    const request = new Request('http://localhost/api/wishes', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: 'khoa_duy_visitor=test-visitor' }, body: JSON.stringify({ name: 'Lan', message: 'Chúc mừng!', token: 'bad-token' }) });
    const response = await onRequestPost({ request, env: { DB, AI: { run: async () => ({ response: '' }) }, TURNSTILE_SECRET_KEY: 'test-secret', CF_PAGES_BRANCH: 'local' } });
    assert.equal(response.status, 400);
  } finally { globalThis.fetch = originalFetch; }
});
