import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { measureIslands, islandBudgets } from '../scripts/frontend-budget.js';

test('travel currency presentation is a bounded React entry, not the old DOM renderer or another calculator', async () => {
  const [bridge, component, html, model, runtime] = await Promise.all([
    'assets/js/travel-budget-ui.js', 'frontend/travel/BudgetCurrency.tsx', 'travel.html',
    'frontend/travel/budget-currency.ts', 'dist/client/assets/travel-view.js',
  ].map(file => readFile(file, 'utf8')));
  assert.match(bridge, /JSGTravelView\.mountBudgetCurrency/);
  assert.doesNotMatch(bridge, /createElement|\.textContent|replaceChildren|\.addEventListener|localStorage/);
  assert.match(component, /createPortal/); assert.doesNotMatch(component, /dangerouslySetInnerHTML|innerHTML/);
  assert.ok(html.indexOf('/react-assets/assets/travel-view.js') < html.indexOf('assets/js/travel-budget-ui.js'));
  assert.doesNotMatch(model, /JSGTripBudget|calculateTrip|localStorage|document\.|fetch\(/);
  for (const data of ['JSGGuideCatalog', 'HspCalculator', 'KCP International', 'JSGRouteLanguages']) assert.ok(!runtime.includes(data), data);
  const result = (await measureIslands()).travelCurrency, budget = islandBudgets.travelCurrency;
  assert.ok(result.bytes <= budget.bytes); assert.ok(result.gzip <= budget.gzip);
});
