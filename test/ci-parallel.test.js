import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const workflow = (await readFile(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8')).replace(/\r/g, '');
const regression = workflow.split('  regression:\n')[1]?.split('\n  verify:')[0];
const aggregate = workflow.split('\n  verify:\n')[1];

test('CI runs both full regression commands on separate runners without weakening checks', () => {
    assert.match(regression, /timeout-minutes: 20/);
    assert.match(regression, /fail-fast: false/);
    assert.match(regression, /suite: \[application, react\]/);
    assert.match(regression, /name: Run application tests\s+if: matrix\.suite == 'application'\s+run: pnpm test\n/);
    assert.match(regression, /name: Run React tests\s+if: matrix\.suite == 'react'\s+run: pnpm test:react\n/);
    for (const command of ['pnpm install --frozen-lockfile', 'pnpm audit --audit-level=moderate', 'pnpm build', 'pnpm check:js', 'pnpm check:bundle']) assert.ok(regression.includes(command), command);
    assert.doesNotMatch(workflow, /continue-on-error|NODE_OPTIONS|test-name-pattern/);
    assert.match(workflow, /permissions:\s+contents: read/);
    assert.match(workflow, /persist-credentials: false/);
});

test('the stable required check runs even on failure and requires both suites to succeed', () => {
    assert.match(aggregate, /name: Build and tests \(Node 22\)/);
    assert.match(aggregate, /needs: regression\s+if: always\(\)/);
    assert.match(aggregate, /REGRESSION_RESULT: \$\{\{ needs\.regression\.result \}\}/);
    assert.match(aggregate, /run: test "\$REGRESSION_RESULT" = success/);
});
