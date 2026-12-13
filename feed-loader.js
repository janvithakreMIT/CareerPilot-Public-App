(function (root) {
  const DEFAULT_FEED_URL =
    'https://raw.githubusercontent.com/janvithakreMIT/CareerPilot-Public-App/main/jobs.json';
  const LEGACY_API_URL = /onrender\.com|\/api\/jobs(?:[/?#]|$)/i;
  const PRIVATE_REPOSITORY_URL =
    /^\/janvithakremit\/careerpilot-hybrid(?:\/|$)/i;

  function normalizeFeedUrl(url) {
    const value = typeof url === 'string' ? url.trim() : '';
    if (!value || LEGACY_API_URL.test(value)) return DEFAULT_FEED_URL;

    let parsed;
    try {
      parsed = new URL(value);
    } catch (error) {
      return value;
    }

    let pathname = parsed.pathname;
    try {
      pathname = decodeURIComponent(pathname);
    } catch (error) {
      // Keep the parsed path; malformed escapes must not bypass the repository check.
    }
    if (
      ['raw.githubusercontent.com', 'github.com', 'www.github.com'].includes(parsed.hostname.toLowerCase()) &&
      PRIVATE_REPOSITORY_URL.test(pathname)
    ) {
      return DEFAULT_FEED_URL;
    }

    return value;
  }

  function normalizeFeedConfig(config) {
    const settings = config && typeof config === 'object' && !Array.isArray(config) ? config : {};
    return { ...settings, url: normalizeFeedUrl(settings.url) };
  }

  function resolveFeedUrl(url) {
    return normalizeFeedUrl(url);
  }

  async function fetchFeed(url = DEFAULT_FEED_URL, fetchImpl = root.fetch, callbacks = {}) {
    if (typeof fetchImpl !== 'function') throw new Error('Fetch is unavailable in this browser');
    const feedUrl = normalizeFeedUrl(url);
    const separator = feedUrl.includes('?') ? '&' : '?';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetchImpl(`${feedUrl}${separator}t=${Date.now()}`, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      callbacks.onResponse?.({
        status: response.status,
        ok: response.ok,
        contentType: response.headers?.get?.('content-type') || '',
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      callbacks.onParsed?.({
        rootType: Array.isArray(data) ? 'array' : data === null ? 'null' : typeof data,
        rootKeys: data && typeof data === 'object' && !Array.isArray(data) ? Object.keys(data) : [],
        jobsCount: Array.isArray(data?.jobs) ? data.jobs.length : null,
      });
      if (!data || !Array.isArray(data.jobs)) {
        throw new Error('Invalid jobs.json format: expected an object containing a jobs array');
      }
      return data;
    } finally {
      clearTimeout(timeout);
    }
  }

  function firstText(record, fields) {
    for (const field of fields) {
      const value = record[field];
      if (typeof value === 'string' && value.trim()) return value.trim();
      if (typeof value === 'number' && Number.isFinite(value)) return String(value);
    }
    return '';
  }

  function stableHash(value) {
    let hash = 0;
    for (const character of value) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
    return hash.toString(36);
  }

  function normalizeJobRecords(records) {
    if (!Array.isArray(records)) return { jobs: [], received: 0, skipped: 0 };

    const jobs = [];
    for (const [index, record] of records.entries()) {
      if (!record || typeof record !== 'object' || Array.isArray(record)) continue;

      const title = firstText(record, ['title', 'job_title', 'jobTitle', 'position']);
      if (!title) continue;

      const company = firstText(record, ['company', 'company_name', 'companyName', 'employer']);
      const location = firstText(record, ['location', 'job_location', 'jobLocation', 'workplace']);
      const applicationUrl = firstText(record, [
        'application_url', 'applicationUrl', 'apply_url', 'applyUrl', 'apply_link', 'url', 'link',
      ]);
      const jobUrl = firstText(record, ['url', 'job_url', 'jobUrl', 'link']) || applicationUrl;
      const suppliedId = firstText(record, ['id', 'job_id', 'jobId', 'slug']);
      const identity = applicationUrl || jobUrl || `${title}|${company}|${location}`;
      const id = suppliedId || `job-${stableHash(identity)}${applicationUrl || jobUrl ? '' : `-${index}`}`;
      const description = firstText(record, ['description', 'job_description', 'jobDescription', 'summary']);
      const postedAt = firstText(record, [
        'posted_at', 'postedAt', 'posted_date', 'postedDate', 'date_posted', 'published_at', 'publishedAt', 'posted',
      ]);
      const firstSeen = firstText(record, ['first_seen', 'firstSeen', 'created_at', 'createdAt']) || postedAt;
      const source = firstText(record, ['source', 'source_name', 'sourceName']) || 'unknown';

      jobs.push({
        ...record,
        id,
        title,
        company,
        location,
        description,
        source,
        url: jobUrl,
        application_url: applicationUrl,
        posted_at: postedAt,
        first_seen: firstSeen,
      });
    }

    return { jobs, received: records.length, skipped: records.length - jobs.length };
  }

  const api = {
    DEFAULT_FEED_URL,
    fetchFeed,
    normalizeFeedConfig,
    normalizeJobRecords,
    resolveFeedUrl,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.window) root.window.CareerPilotFeed = api;
})(globalThis);
