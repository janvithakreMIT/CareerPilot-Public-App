const test = require('node:test');
const assert = require('node:assert/strict');
const { DEFAULT_FEED_URL, fetchFeed } = require('./feed-loader.js');

test('fetches the public feed without cache and accepts an empty jobs array', async () => {
  assert.equal(
    DEFAULT_FEED_URL,
    'https://raw.githubusercontent.com/janvithakreMIT/CareerPilot-Public-App/main/jobs.json',
  );
  let request;
  const data = await fetchFeed(undefined, async (url, options) => {
    request = { url, options };
    return { ok: true, json: async () => ({ updated: '2026-12-12T10:00:00Z', jobs: [] }) };
  });

  assert.equal(new URL(request.url).origin, 'https://raw.githubusercontent.com');
  assert.equal(new URL(request.url).pathname, '/janvithakreMIT/CareerPilot-Public-App/main/jobs.json');
  assert.equal(request.options.cache, 'no-store');
  assert.equal(request.options.headers.Accept, 'application/json');
  assert.deepEqual(data.jobs, []);
});

test('reports HTTP and invalid-feed errors to the dashboard caller', async () => {
  await assert.rejects(
    fetchFeed(DEFAULT_FEED_URL, async () => ({ ok: false, status: 503 })),
    /HTTP 503/,
  );
  await assert.rejects(
    fetchFeed(DEFAULT_FEED_URL, async () => ({ ok: true, json: async () => ({ jobs: {} }) })),
    /Invalid jobs\.json format/,
  );
});

test('preserves network errors for the dashboard error state', async () => {
  await assert.rejects(
    fetchFeed(DEFAULT_FEED_URL, async () => {
      throw new TypeError('Network unavailable');
    }),
    /Network unavailable/,
  );
});
