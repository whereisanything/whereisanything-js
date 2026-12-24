import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient, toGeoJSON, WhereIsError } from '../src/index.js';

const reply = (body, status = 200, headers = {}) => async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers });

test('sends the question, the options and the key', async () => {
  let seen;
  const client = createClient({ apiKey: 'k', fetch: async (url, init) => { seen = { url, init }; return new Response('{"found":false,"results":[]}'); } });
  await client.whereIs("Lac d'Annecy & co", { country: 'fr', geometry: false });
  assert.equal(seen.url.searchParams.get('q'), "Lac d'Annecy & co");
  assert.equal(seen.url.searchParams.get('country'), 'fr');
  assert.equal(seen.url.searchParams.get('geometry'), '0');
  assert.equal(seen.init.headers.Authorization, 'Bearer k');
});

test('a limit becomes an error that says how long to wait', async () => {
  const client = createClient({ fetch: reply({ error: 'Too many' }, 429, { 'Retry-After': '30' }) });
  await assert.rejects(client.whereIs('x'), (e) => e instanceof WhereIsError && e.status === 429 && e.retryAfter === 30 && e.message === 'Too many');
});

test('an error page and a broken answer are errors too', async () => {
  await assert.rejects(createClient({ fetch: reply('<html>', 502) }).whereIs('x'), { status: 502 });
  await assert.rejects(createClient({ fetch: reply('<html>') }).whereIs('x'), WhereIsError);
  await assert.rejects(createClient().whereIs('  '), TypeError);
});

const never = (_, { signal }) => new Promise((_, no) => {
  const fail = () => no(signal.reason);
  if (signal.aborted) fail(); else signal.addEventListener('abort', fail);
});

test('stops after the timeout, and when the caller cancels', async () => {
  await assert.rejects(createClient({ timeout: 10, fetch: never }).whereIs('x'), /No answer after/);
  const stop = new AbortController();
  const waiting = createClient({ fetch: never }).whereIs('x', { signal: stop.signal });
  stop.abort();
  await assert.rejects(waiting, { name: 'AbortError' });
});

test('makes GeoJSON, with a point where there is no shape', () => {
  const out = toGeoJSON({ results: [{ name: 'a', lat: 1, lon: 2 }, { name: 'b', lat: 1, lon: 2, geometry: { type: 'LineString', coordinates: [[0, 0], [1, 1]] } }] });
  assert.deepEqual(out.features[0].geometry, { type: 'Point', coordinates: [2, 1] });
  assert.equal(out.features[1].geometry.type, 'LineString');
  assert.equal('geometry' in out.features[1].properties, false);
});
