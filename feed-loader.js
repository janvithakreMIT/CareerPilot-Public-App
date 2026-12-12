(function (root) {
  const DEFAULT_FEED_URL =
    'https://raw.githubusercontent.com/janvithakreMIT/CareerPilot-Public-App/main/jobs.json';
  const LEGACY_API_URL = /onrender\.com|\/api\/jobs(?:[/?#]|$)/i;

  function normalizeFeedUrl(url) {
    const value = typeof url === 'string' ? url.trim() : '';
    return LEGACY_API_URL.test(value) ? '' : value;
  }

  function normalizeFeedConfig(config) {
    const settings = config && typeof config === 'object' && !Array.isArray(config) ? config : {};
    return { ...settings, url: normalizeFeedUrl(settings.url) };
  }

  function resolveFeedUrl(url) {
    return normalizeFeedUrl(url) || DEFAULT_FEED_URL;
  }

  async function fetchFeed(url = DEFAULT_FEED_URL, fetchImpl = root.fetch) {
    if (typeof fetchImpl !== 'function') throw new Error('Fetch is unavailable in this browser');
    const separator = url.includes('?') ? '&' : '?';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetchImpl(`${url}${separator}t=${Date.now()}`, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!data || !Array.isArray(data.jobs)) {
        throw new Error('Invalid jobs.json format');
      }
      return data;
    } finally {
      clearTimeout(timeout);
    }
  }

  const api = { DEFAULT_FEED_URL, fetchFeed, normalizeFeedConfig, resolveFeedUrl };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.window) root.window.CareerPilotFeed = api;
})(globalThis);
