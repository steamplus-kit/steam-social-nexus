'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const testDir = __dirname;
const suites = [
  'self-contained-deps.test.js',
  ...fs.readdirSync(testDir)
    .filter((name) => name.endsWith('.test.js') && name !== 'self-contained-deps.test.js')
    .sort(),
];

let failed = 0;
for (const suite of suites) {
  const res = spawnSync(process.execPath, [path.join(testDir, suite)], {
    cwd: path.resolve(testDir, '..'),
    encoding: 'utf8',
  });
  const out = (res.stdout || '').trim();
  const lines = out ? out.split(/\r?\n/) : [];
  const tail = lines.slice(-1)[0] || '';
  if (res.status === 0) {
    console.log(`PASS ${suite} — ${tail}`);
  } else {
    failed++;
    console.error(`FAIL ${suite}`);
    if (out) console.error(out);
    if (res.stderr) console.error(res.stderr);
  }
}

console.log(`\n${suites.length - failed}/${suites.length} test suites passed`);
process.exit(failed ? 1 : 0);
