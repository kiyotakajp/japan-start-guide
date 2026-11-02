import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('native impact dialog restores automatic margins after the site reset', async () => {
    const css = await readFile(new URL('../assets/css/route-impact.css', import.meta.url), 'utf8');
    const rule = css.match(/\.route-impact-dialog\s*\{([^}]+)\}/)?.[1];
    assert.match(rule, /\bmargin:\s*auto\s*;/);
    assert.match(rule, /max-height:\s*min\(88dvh,\s*900px\)/);
    assert.match(css, /\.route-impact-content\s*\{[^}]*overflow:\s*auto/);
});
