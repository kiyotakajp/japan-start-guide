// Reference rates only. No user amounts or account data are sent upstream.
export const exchangeCurrencies = Object.freeze(['RUB', 'USD', 'EUR', 'KZT', 'UAH', 'GBP', 'CNY', 'KRW'] as const);
export type Currency = typeof exchangeCurrencies[number];
interface ExchangeRate { rate: number; date: string }
type Rates = Partial<Record<Currency, ExchangeRate>>;
interface Cache { base: 'JPY'; rates: Rates; fetchedAt: number; source: string }
export interface ExchangeResponse extends Cache { stale: boolean }
interface Options {
  fetcher?: (url: string, init: RequestInit) => Promise<Pick<Response, 'ok' | 'text'>>;
  now?: () => number;
}
const source = 'https://frankfurter.dev/';
const day = 86_400_000;
const isCurrency = (value: unknown): value is Currency => exchangeCurrencies.some(currency => currency === value);
const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object';

export function validateExchangeRows(rows: unknown, now = Date.now()): Rates {
  if (!Array.isArray(rows)) throw new Error('Invalid exchange response');
  const rates: Rates = {};
  for (const row of rows as unknown[]) {
    if (!isRecord(row) || row.base !== 'JPY' || !isCurrency(row.quote) || typeof row.date !== 'string') continue;
    const date = Date.parse(row.date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.date) || !Number.isFinite(date) || new Date(date).toISOString().slice(0, 10) !== row.date
      || date > now + day || now - date > 30 * day || typeof row.rate !== 'number' || !Number.isFinite(row.rate) || row.rate <= 0 || row.rate > 1e6) continue;
    rates[row.quote] = { rate: row.rate, date: row.date };
  }
  if (!Object.keys(rates).length) throw new Error('No usable exchange rates');
  return rates;
}

export function createExchangeService({ fetcher = globalThis.fetch, now = Date.now }: Options = {}): () => Promise<ExchangeResponse> {
  let cache: Cache | undefined;
  let pending: Promise<ExchangeResponse> | null = null;
  let retryAfter = 0;
  const response = (value: Cache, stale = false): ExchangeResponse => ({ ...value, stale: stale || Object.values(value.rates).some(rate => now() - Date.parse(rate.date) > 7 * day) });
  return async function getRates() {
    if (cache && now() - cache.fetchedAt < 6 * 60 * 60_000) return response(cache);
    if (pending) return pending;
    if (now() < retryAfter) {
      if (cache && now() - cache.fetchedAt < 7 * day) return response(cache, true);
      throw new Error('Exchange service temporarily unavailable');
    }
    // Assign pending before calling the provider, including a synchronous failure.
    pending = Promise.resolve().then(async () => {
      try {
        const result = await fetcher(`https://api.frankfurter.dev/v2/rates?base=JPY&quotes=${exchangeCurrencies.join(',')}`, {
          signal: AbortSignal.timeout(8000), redirect: 'error', headers: { Accept: 'application/json' },
        });
        if (!result.ok) throw new Error('Exchange provider unavailable');
        const raw = await result.text();
        if (raw.length > 32_768) throw new Error('Exchange response too large');
        const parsed: unknown = JSON.parse(raw);
        cache = { base: 'JPY', rates: validateExchangeRows(parsed, now()), fetchedAt: now(), source };
        return response(cache);
      } catch {
        retryAfter = now() + 60_000;
        if (cache && now() - cache.fetchedAt < 7 * day) return response(cache, true);
        throw new Error('Exchange service temporarily unavailable');
      }
    }).finally(() => { pending = null; });
    return pending;
  };
}
