const path = require('path');
const r = require('./.tmp-unit.json');
const root = process.cwd();
for (const t of r.testResults) {
  const failed = t.assertionResults.filter((a) => a.status === 'failed');
  if (!failed.length) continue;
  console.log('== ' + path.relative(root, t.name));
  for (const a of failed) console.log('   - ' + a.fullName);
}
