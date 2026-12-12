const test = require('node:test');
const assert = require('node:assert/strict');
const { filterJobs } = require('./dashboard-filter.js');

test('shows published jobs by default even when local profile scores are below 60', () => {
  const jobs = Array.from({ length: 76 }, (_, index) => ({
    id: `job-${index}`,
    title: `Role ${index}`,
    company: 'Company',
    location: 'Remote',
    first_seen: new Date(Date.UTC(2026, 11, 12, 0, index)),
  }));
  const visible = filterJobs(jobs, {
    scoreFor: (job) => 24 + Number(job.id.split('-')[1]) % 9,
  });

  assert.equal(visible.length, 76);
  assert.equal(visible[0].id, 'job-75');
});

test('retains explicit fit, stage, source, and search filters', () => {
  const jobs = [
    { id: 'strong', title: 'Product Manager', company: 'A', location: 'Remote', source: 'greenhouse', first_seen: new Date(2) },
    { id: 'weak', title: 'Data Analyst', company: 'B', location: 'Pune', source: 'lever', first_seen: new Date(1) },
  ];
  const visible = filterJobs(jobs, {
    view: 'inbox',
    minScore: 60,
    source: 'greenhouse',
    query: 'product',
    scoreFor: (job) => job.id === 'strong' ? 80 : 30,
    stageOf: (job) => job.id === 'strong' ? 'new' : 'applied',
  });

  assert.deepEqual(visible.map((job) => job.id), ['strong']);
});
