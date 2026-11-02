import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { measureFrontend, pageEntries, gzipBudgets, staticChunks } from '../scripts/frontend-budget.js';

test('initial React payloads stay within page-specific compressed budgets', async t => {
  const { pages, manifest } = await measureFrontend();
  for (const [name, result] of Object.entries(pages)) {
    assert.ok(result.gzip <= gzipBudgets[name], `${name}: ${result.gzip} bytes gzip exceeds ${gzipBudgets[name]}`);
    t.diagnostic(`${name}: ${result.bytes} bytes, ${result.gzip} bytes gzip (including shared dependencies)`);
  }
  for (const chunk of Object.values(manifest)) {
    if (chunk.file.endsWith('.js')) assert.ok((await readFile(`dist/client/${chunk.file}`)).length < 500_000, `${chunk.file}: do not reintroduce an oversized bundle`);
  }
});

test('each page preloads its static dependencies, never optional pages or tools', async () => {
  const { manifest, pages } = await measureFrontend();
  for (const [page, entry] of Object.entries(pageEntries)) {
    const html = await readFile(`dist/pages/${page === 'home' ? 'index' : page}.html`, 'utf8');
    const dom = new JSDOM(html);
    try {
      const preloads = [...dom.window.document.querySelectorAll('link[rel="modulepreload"]')].map(link => link.getAttribute('href'));
      const expected = pages[page].files.filter(file => file !== manifest[entry].file).map(file => `/react-assets/${file}`);
      assert.deepEqual(new Set(preloads), new Set(expected), page);
      assert.equal(preloads.length, new Set(preloads).size, 'No duplicate preloads');
      assert.equal(dom.window.document.querySelector('script[type="module"]')?.getAttribute('src'), `/react-assets/${manifest[entry].file}`);
    } finally { dom.window.close(); }
  }
  for (const page of ['home', 'services', 'videos']) {
    const initial = staticChunks(manifest, pageEntries[page]);
    assert.ok(!initial.has(pageEntries.guide), `${page} must not download the guide`);
    assert.ok(!initial.has(pageEntries.map), `${page} must not download the map`);
  }
});

test('article UI and all 17 planning tools remain on-demand, not part of the guide initial graph', async () => {
  const { manifest } = await measureFrontend();
  const initial = staticChunks(manifest, pageEntries.guide);
  const dynamicModules = ['GuideArticle', 'BasicPlanningTools', 'AfterSchool', 'EverydayJapanese', 'WorkProblems', 'HspCalculator', 'ScholarshipTool', 'StudyFundingTool', 'RentalHelp', 'StudentWork', 'JlptCalendar', 'FamilyLife', 'ArrivalApps', 'IncomeAbroad', 'JapaneseLetters', 'PensionHelp'];
  for (const name of dynamicModules) {
    const key = `frontend/guide/${name}.tsx`;
    assert.ok(manifest[key]?.isDynamicEntry, `${name} must have an on-demand chunk`);
    assert.ok(!initial.has(key), `${name} must not be eager`);
  }
  for (const name of ['home', 'services', 'videos']) {
    const initial = staticChunks(manifest, pageEntries[name]);
    const css = [...initial].flatMap(key => manifest[key].css ?? []);
    assert.ok(!css.some(file => /guide-/.test(file)), `${name} must not load guide/tool styles`);
  }
});

test('everyday reference data is split from the guide UI and never loaded by unrelated pages', async () => {
  const { manifest } = await measureFrontend();
  const entry = Object.entries(manifest).find(([, chunk]) => /^assets\/everyday-guides-[^/]+\.js$/.test(chunk.file));
  assert.ok(entry, 'Everyday reference data needs its own cacheable chunk');
  const [key, chunk] = entry;
  const source = await readFile(`dist/client/${chunk.file}`, 'utf8');
  for (const id of ['commuter-passes', 'student-discounts', 'loyalty-points', 'bank-accounts-cards']) assert.ok(source.includes(id));
  assert.ok(staticChunks(manifest, pageEntries.guide).has(key), 'Full-text guide search still has the new data');
  for (const page of ['home', 'services', 'map', 'videos']) assert.ok(!staticChunks(manifest, pageEntries[page]).has(key), page);
});
