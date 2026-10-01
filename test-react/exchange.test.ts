import test from 'node:test';
import assert from 'node:assert/strict';
import { createExchangeService, validateExchangeRows } from '../server/typed/exchange-rates';

test('rate validation accepts unknown input and rejects malformed provider data', () => {
  const now = Date.parse('2026-10-01');
  for (const input of [null, {}, [], [{ base: 'JPY', quote: '__proto__', rate: 2, date: '2026-10-01' }], [{ base: 'JPY', quote: 'USD', date: {}, rate: 1 }]]) assert.throws(() => validateExchangeRows(input, now));
  assert.deepEqual(validateExchangeRows([{ base: 'JPY', quote: 'USD', date: '2026-10-01', rate: 0.01 }], now), { USD: { rate: 0.01, date: '2026-10-01' } });
});

test('synchronous provider failure clears pending and allows recovery after cooldown', async () => {
  let now = Date.parse('2026-10-01'), calls = 0;
  const getRates = createExchangeService({ now: () => now, fetcher: () => {
    if (++calls === 1) throw new Error('test provider failure');
    return Promise.resolve({ ok: true, text: async () => JSON.stringify([{ base: 'JPY', quote: 'USD', date: '2026-10-01', rate: 0.01 }]) });
  } });
  await assert.rejects(getRates());
  await assert.rejects(getRates()); assert.equal(calls, 1);
  now += 61_000;
  assert.equal((await getRates()).rates.USD?.rate, 0.01); assert.equal(calls, 2);
});
