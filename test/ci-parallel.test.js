import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const workflow = (await readFile(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8')).replace(/\r/g, '');
const regression = workflow.split('  regression:\n')[1]?.split('\n  verify:')[0];
const aggregate = workflow.split('\n  verify:\n')[1];
const packageScripts = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).scripts;

test('CI runs both full regression commands on separate runners without weakening checks', () => {
    assert.match(regression, /timeout-minutes: 20/);
    assert.match(regression, /fail-fast: false/);
    const groups = [...regression.matchAll(/- suite: ([^\n]+)\n\s+label: ([^\n]+)(?:\n\s+shard: ([^\n]+))?/g)].map(([,suite,label,shard]) => ({suite,label,shard:shard || null}));
    assert.deepEqual(groups, [{suite:'application',label:'application 1/2',shard:'1/2'},{suite:'application',label:'application 2/2',shard:'2/2'},{suite:'react',label:'react 1/2',shard:'1/2'},{suite:'react',label:'react 2/2',shard:'2/2'}]);
    assert.doesNotMatch(regression, /\bexclude:|test-skip-pattern/);
    assert.match(regression, /name: Run application tests\s+if: matrix\.suite == 'application'\s+run: node --test --test-concurrency=2 --test-shard=\$\{\{ matrix\.shard \}\} test\/\*\.test\.js\n/);
    assert.equal(packageScripts.test, 'node --test --test-concurrency=2 test/*.test.js');
    assert.match(regression, /name: Run React tests\s+if: matrix\.suite == 'react'\s+run: node --import tsx --test --test-concurrency=2 --test-shard=\$\{\{ matrix\.shard \}\} test-react\/\*\.test\.ts test-react\/\*\.test\.tsx\n/);
    assert.equal(packageScripts['test:react'], 'tsx --test test-react/*.test.ts test-react/*.test.tsx');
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
