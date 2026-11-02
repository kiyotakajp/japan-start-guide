import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
test('journey navigation belongs to the existing result tree, not a nested legacy renderer', async () => {
    const [bridge, shell, binding, component, html] = await Promise.all([
        'assets/js/journey-next.js', 'frontend/route/ResultShell.tsx', 'frontend/route/result-shell-binding.tsx',
        'frontend/route/JourneyNavigation.tsx', 'personal-route.html',
    ].map(read));
    assert.match(bridge, /mountJourneyNavigation/);
    assert.doesNotMatch(bridge, /timeline\.replaceChildren|highlightCurrent|data-next-route/);
    assert.match(shell, /<JourneyNavigation/);
    assert.match(binding, /journeyNavigationSchema\.parse/);
    assert.doesNotMatch(component, /createRoot|innerHTML|dangerouslySetInnerHTML/);
    assert.match(component, /<SidebarSaveControls/);
    assert.match(html, /journey-next\.js\?v=[^" ]+&amp;view=react-v1/);
});
