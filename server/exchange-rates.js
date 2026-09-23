// Reference rates only. No visitor amounts, account data or query URLs go upstream.
export const exchangeCurrencies = Object.freeze(["RUB", "USD", "EUR", "KZT", "UAH", "GBP", "CNY", "KRW"]);
const source = "https://frankfurter.dev/";
const day = 86_400_000;
export function validateExchangeRows(rows, now = Date.now()) {
    if (!Array.isArray(rows)) throw new Error("Invalid exchange response");
    const rates = {};
    for (const row of rows) {
        if (row?.base !== "JPY" || !exchangeCurrencies.includes(row.quote)) continue;
        const date = Date.parse(row.date);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(row.date) || !Number.isFinite(date) || new Date(date).toISOString().slice(0, 10) !== row.date
            || date > now + day || now - date > 30 * day || typeof row.rate !== "number" || !Number.isFinite(row.rate) || row.rate <= 0 || row.rate > 1e6) continue;
        rates[row.quote] = { rate: row.rate, date: row.date };
    }
    if (!Object.keys(rates).length) throw new Error("No usable exchange rates");
    return rates;
}
export function createExchangeService({ fetcher = globalThis.fetch, now = Date.now } = {}) {
    let cache, pending, retryAfter = 0;
    const response = (stale = false) => ({ ...cache, stale: stale || Object.values(cache.rates).some(r => now() - Date.parse(r.date) > 7 * day) });
    return async function getRates() {
        if (cache && now() - cache.fetchedAt < 6 * 60 * 60_000) return response();
        if (pending) return pending;
        if (now() < retryAfter) {
            if (cache && now() - cache.fetchedAt < 7 * day) return response(true);
            throw new Error("Exchange service temporarily unavailable");
        }
        pending = (async () => {
            try {
                const result = await fetcher(`https://api.frankfurter.dev/v2/rates?base=JPY&quotes=${exchangeCurrencies.join(",")}`, { signal: AbortSignal.timeout(8000), redirect: "error", headers: { Accept: "application/json" } });
                if (!result.ok) throw new Error("Exchange provider unavailable");
                const raw = await result.text();
                if (raw.length > 32_768) throw new Error("Exchange response too large");
                cache = { base: "JPY", rates: validateExchangeRows(JSON.parse(raw), now()), fetchedAt: now(), source };
                return response();
            } catch {
                retryAfter = now() + 60_000;
                if (cache && now() - cache.fetchedAt < 7 * day) return response(true);
                throw new Error("Exchange service temporarily unavailable");
            } finally { pending = null; }
        })();
        return pending;
    };
}
