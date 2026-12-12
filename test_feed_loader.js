const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_FEED_URL,
  fetchFeed,
  normalizeFeedConfig,
  normalizeJobRecords,
  resolveFeedUrl,
} = require('./feed-loader.js');

test('uses the public feed by default and migrates saved legacy backend URLs', () => {
  assert.equal(resolveFeedUrl(''), DEFAULT_FEED_URL);
  assert.equal(resolveFeedUrl('https://careerpilot-api.onrender.com'), DEFAULT_FEED_URL);
  assert.equal(resolveFeedUrl('https://api.example.test/api/jobs'), DEFAULT_FEED_URL);

  const migrated = normalizeFeedConfig({
    url: 'https://careerpilot-api.onrender.com/api/jobs',
    communityUrl: 'https://t.me/example',
  });
  assert.equal(migrated.url, '');
  assert.equal(migrated.communityUrl, 'https://t.me/example');

  const customFeed = 'https://feeds.example.test/jobs.json';
  assert.equal(resolveFeedUrl(customFeed), customFeed);
  assert.equal(normalizeFeedConfig({ url: ` ${customFeed} ` }).url, customFeed);
});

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
    /Invalid jobs\.json format: expected an object containing a jobs array/,
  );
  await assert.rejects(
    fetchFeed(DEFAULT_FEED_URL, async () => ({
      ok: true,
      json: async () => { throw new SyntaxError('Unexpected token'); },
    })),
    /Unexpected token/,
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

test('reports browser response status and parsed feed structure without exposing records', async () => {
  const observations = {};
  const data = await fetchFeed(DEFAULT_FEED_URL, async () => ({
    ok: true,
    status: 200,
    headers: { get: () => 'text/plain; charset=utf-8' },
    json: async () => ({ updated: '2026-12-12T10:00:00Z', jobs: [{ title: 'Public role' }] }),
  }), {
    onResponse: response => { observations.response = response; },
    onParsed: structure => { observations.structure = structure; },
  });

  assert.equal(observations.response.status, 200);
  assert.equal(observations.response.contentType, 'text/plain; charset=utf-8');
  assert.deepEqual(observations.structure, {
    rootType: 'object',
    rootKeys: ['updated', 'jobs'],
    jobsCount: 1,
  });
  assert.equal(data.jobs.length, 1);
});

test('normalizes the exact published feed schema and retains valid listings', () => {
  const published = require('./jobs.json');
  assert.equal(typeof published, 'object');
  assert.ok(Array.isArray(published.jobs));

  const result = normalizeJobRecords(published.jobs);
  assert.equal(result.received, published.jobs.length);
  assert.equal(result.skipped, 0);
  assert.equal(result.jobs.length, published.jobs.length);
  assert.ok(result.jobs[0].id);
  assert.ok(result.jobs[0].title);
  assert.ok(result.jobs[0].company);
  assert.ok(result.jobs[0].location);
  assert.ok(result.jobs[0].application_url);
  assert.ok(result.jobs[0].description);
});

test('normalizes common aliases, permits listings without optional links, and skips malformed rows individually', () => {
  const result = normalizeJobRecords([
    null,
    'not a record',
    { job_id: 17, job_title: 'Data Analyst', company_name: 'Acme', job_location: 'Remote' },
    { slug: 'role-2', position: 'Product Analyst', employer: 'Example Corp', apply_url: 'https://jobs.example.test/2' },
    { id: 'missing-title', company: 'No title' },
  ]);

  assert.equal(result.received, 5);
  assert.equal(result.skipped, 3);
  assert.equal(result.jobs.length, 2);
  assert.equal(result.jobs[0].id, '17');
  assert.equal(result.jobs[0].title, 'Data Analyst');
  assert.equal(result.jobs[0].company, 'Acme');
  assert.equal(result.jobs[0].application_url, '');
  assert.ok(result.jobs[0].id);
  assert.equal(result.jobs[1].title, 'Product Analyst');
  assert.equal(result.jobs[1].application_url, 'https://jobs.example.test/2');
});
