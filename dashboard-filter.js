(function (root) {
  function timestamp(value) {
    const time = value instanceof Date ? value.getTime() : Date.parse(value);
    return Number.isFinite(time) ? time : 0;
  }

  function filterJobs(
    jobs,
    {
      view = 'inbox',
      minScore = 0,
      source = 'all',
      query = '',
      stageOf = () => 'new',
      scoreFor = () => 0,
    } = {},
  ) {
    const search = String(query).toLowerCase();
    return jobs
      .filter((job) => {
        const stage = stageOf(job);
        if (view === 'inbox' ? stage !== 'new' : view !== 'all' && stage !== view) return false;
        if (scoreFor(job) < minScore) return false;
        if (source !== 'all' && job.source !== source) return false;
        if (search && !`${job.title || ''} ${job.company || ''} ${job.location || ''}`.toLowerCase().includes(search)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => timestamp(b.first_seen) - timestamp(a.first_seen));
  }

  const api = { filterJobs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.window) root.window.CareerPilotFilter = api;
})(globalThis);
