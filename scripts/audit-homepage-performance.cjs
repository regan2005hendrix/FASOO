const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function publicUrl(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.vercel.app') ||
      url.username || url.password || url.port || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Only HTTPS Vercel homepage URLs without credentials or query parameters are allowed');
  }
  return url.href;
}

const targets = {
  baseline: publicUrl(process.env.PERF_BASELINE_URL),
  preview: publicUrl(process.env.PERF_PREVIEW_URL),
};
const output = path.resolve('performance-results');
fs.mkdirSync(output, { recursive: true });
const runs = [];
const metricIds = ['first-contentful-paint', 'largest-contentful-paint',
  'total-blocking-time', 'cumulative-layout-shift', 'speed-index'];

// Sequential, interleaved fresh-browser runs. Never benchmark beside a build.
for (const device of ['mobile', 'desktop']) {
  for (let trial = 1; trial <= 3; trial++) {
    const order = trial % 2 ? ['baseline', 'preview'] : ['preview', 'baseline'];
    for (const target of order) {
      const report = path.join(output, `${device}-${target}-${trial}.json`);
      const args = ['--yes', 'lighthouse@13.6.0', targets[target],
        '--only-categories=performance', '--output=json', `--output-path=${report}`,
        '--chrome-path=/usr/bin/google-chrome',
        '--chrome-flags=--headless=new --no-sandbox', '--quiet'];
      if (device === 'desktop') args.push('--preset=desktop');
      const result = spawnSync('npx', args, { stdio: 'inherit', timeout: 180000 });
      if (result.error || result.status !== 0) throw new Error(`Lighthouse failed: ${device}/${target}/${trial}`);
      const data = JSON.parse(fs.readFileSync(report, 'utf8'));
      if (data.runtimeError || data.categories.performance.score === null) {
        throw new Error(`Invalid Lighthouse result: ${device}/${target}/${trial}`);
      }
      const row = { device, target, trial,
        score: Math.round(data.categories.performance.score * 100),
        benchmark: data.environment.benchmarkIndex,
        metrics: Object.fromEntries(metricIds.map(id => [id, data.audits[id].numericValue])),
      };
      runs.push(row);
      console.log('PERFORMANCE_RUN ' + JSON.stringify(row));
    }
  }
}

const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const summary = [];
for (const device of ['mobile', 'desktop']) {
  for (const target of ['baseline', 'preview']) {
    const group = runs.filter(row => row.device === device && row.target === target);
    summary.push({ device, target, medianScore: median(group.map(row => row.score)),
      scores: group.map(row => row.score),
      medianMetrics: Object.fromEntries(metricIds.map(id => [id, median(group.map(row => row.metrics[id]))])),
    });
  }
}
const targetMet = summary.filter(row => row.target === 'preview').every(row => row.medianScore >= 97);
fs.writeFileSync(path.join(output, 'summary.json'), JSON.stringify({ targets, targetMet, summary, runs }, null, 2));
console.log('PERFORMANCE_SUMMARY ' + JSON.stringify({ targetMet, summary }));
if (process.env.GITHUB_STEP_SUMMARY) {
  const table = ['## Homepage performance', '', '| Device | Target | Scores | Median |', '| --- | --- | --- | --- |',
    ...summary.map(row => `| ${row.device} | ${row.target} | ${row.scores.join(', ')} | ${row.medianScore} |`),
    '', `97+ on both preview medians: **${targetMet ? 'PASS' : 'NOT MET'}**`, ''].join('\n');
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, table);
}
if (!targetMet) process.exitCode = 1;
