#!/usr/bin/env node
/* CI gate (run by GitHub Actions on every push and pull request, and locally with `npm run ci`):
   1. every JavaScript file — and every inline <script> in the HTML pages — must parse;
   2. the 148-message accuracy benchmark must not drop below today's measured floor;
   3. the automated checks (test/run.js) run after this script, from package.json.
   Zero dependencies: Node's own `node --check` and the engine itself. */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), os = require('os');
const root = path.join(__dirname, '..');
let failed = 0; const fail = m => { failed++; console.error('  ✗ ' + m); };

// 1 · syntax
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/^(node_modules|\.git|data)$/.test(f.name)) walk(p); } else if (/\.(js|mjs|cjs)$/.test(f.name)) files.push(p); } })(root);
for (const f of files) { try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) { fail('syntax: ' + path.relative(root, f) + '\n' + String(e.stderr || e.message).split('\n').slice(0, 4).join('\n')); } }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'br-ci-')); let inline = 0;
for (const f of fs.readdirSync(path.join(root, 'public')).filter(n => n.endsWith('.html'))) {
  const html = fs.readFileSync(path.join(root, 'public', f), 'utf8'), re = /<script(?![^>]*\bsrc=)(?![^>]*type="(?:importmap|application\/ld\+json|application\/json)")[^>]*>([\s\S]*?)<\/script>/gi; let m, k = 0;
  while ((m = re.exec(html))) { if (!m[1].trim()) continue; const t = path.join(tmp, f + '.' + (k++) + (/type="module"/.test(m[0]) ? '.mjs' : '.js')); fs.writeFileSync(t, m[1]); inline++; try { execFileSync(process.execPath, ['--check', t], { stdio: 'pipe' }); } catch (e) { fail('syntax: inline script ' + k + ' in public/' + f + '\n' + String(e.stderr || e.message).split('\n').slice(0, 4).join('\n')); } }
}
console.log('  ✓ syntax: ' + files.length + ' JavaScript files and ' + inline + ' inline scripts parse');

// 2 · accuracy floor (the numbers published in the README and the Test lab)
const E = require(path.join(root, 'public/assets/js/engine.js')); const b = E.benchmark();
const FLOOR = { vagueF1: 98, missingRecall: 95, statedFound: 98, conflictRecall: 100 };
for (const k in FLOOR) { if (!(b[k] >= FLOOR[k])) fail('benchmark: ' + k + ' is ' + b[k] + ', floor is ' + FLOOR[k]); }
if (b.conflictFalseAlarms !== 0) fail('benchmark: ' + b.conflictFalseAlarms + ' false contradiction alarm(s); must be 0');
console.log('  ✓ benchmark on ' + E.CORPUS.length + ' labelled messages: vague F1 ' + b.vagueF1 + '% · missing found ' + b.missingRecall + '% · stated found ' + b.statedFound + '% · contradictions ' + b.conflictRecall + '% · false alarms ' + b.conflictFalseAlarms);

if (failed) { console.error('\n' + failed + ' CI check(s) failed'); process.exit(1); }
console.log('  ✓ CI gate passed');
