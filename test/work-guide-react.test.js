import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('work guide mounts real React through the shared result tree, not the retired DOM builder', async () => {
  const [legacy, view, shell, bridge] = await Promise.all([
    'assets/js/work-guide.js', 'frontend/route/WorkGuide.tsx', 'frontend/route/ResultShell.tsx', 'frontend/route/language-entry.tsx',
  ].map(file => readFile(file, 'utf8')));
  const mount = legacy.slice(legacy.indexOf('    function mount('), legacy.indexOf('    function entry('));
  assert.match(mount, /JSGRouteLanguages\.mountWorkGuide/);
  assert.doesNotMatch(mount, /createElement|\.append\(|\.textContent|innerHTML|addEventListener|explainResult|fieldBody/);
  assert.match(view, /export function WorkGuide/);
  assert.doesNotMatch(view, /dangerouslySetInnerHTML|createRoot|\.innerHTML/);
  assert.match(shell, /<WorkGuidePortals/);
  const entry = bridge.slice(bridge.indexOf('export function mountWorkGuide('), bridge.indexOf('function saveRoot('));
  assert.doesNotMatch(entry, /createRoot|\.render\(/);
  assert.match(entry, /cohort\.attachWorkGuide/);
  assert.match(legacy, /function entry\(/, 'the separate move landing entry stays compatible until that page is migrated');
});
