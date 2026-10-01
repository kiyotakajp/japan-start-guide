/* A personal cash-planning scenario, not a visa decision or a salary forecast. */
(function (root) {
    "use strict";
    const money = value => root.JSGHousingData.money(value);
    const housingKeys = ["rent", "utilities", "management", "fees", "deposit"];
    const month = value => /^20\d{2}-(0[1-9]|1[0-2])$/.test(value || "") ? value : "";
    const integer = (value, min, max) => Number.isInteger(Number(value)) && Number(value) >= min && Number(value) <= max ? Number(value) : null;
    function normalize(input = {}, answers = {}) {
        input = input && typeof input === "object" ? input : {};
        const initial = !Object.hasOwn(input, "version");
        return {version: 1, city: root.JSGHousingData.cityKey(input.city ?? answers.city),
            regions: root.JSGRouteLanguages?.normalizeWorkRegions(input.regions) ?? {field:"undecided",specialty:"any"},
            start: month(input.start ?? answers.targetDate), months: integer(input.months === undefined && initial ? 3 : input.months, 1, 12),
            housing: ["apartment", "share", "employer"].includes(input.housing) ? input.housing : "apartment",
            housingMode: input.housingMode === "manual" || input.housing === "employer" ? "manual" : "reference",
            ...Object.fromEntries(housingKeys.map(key => [key, money(input[key])])),
            // Editable site assumptions for ONE adult, not official worker statistics.
            living: money(input.living === undefined && initial ? 45000 : input.living),
            transport: money(input.transport === undefined && initial ? 10000 : input.transport),
            reserve: money(input.reserve === undefined && initial ? 100000 : input.reserve),
            insurance: money(input.insurance), flight: money(input.flight), documents: money(input.documents),
            funds: money(input.funds === undefined && initial ? answers.budget : input.funds)};
    }
    function calculate(input, answers = {}) {
        const state = normalize(input, answers), info = root.JSGHousingData.get(state.city);
        const example = state.housingMode === "reference" ? info.examples.find(item => item.type === state.housing && item.applicable && item.high !== null) : null;
        const band = value => ({low: value, high: value});
        let housing = Object.fromEntries(housingKeys.map(key => [key, band(state[key])]));
        let sources = [];
        if (state.housingMode === "reference") {
            housing = Object.fromEntries(housingKeys.map(key => [key, band(null)]));
            if (example) {
                housing.rent = {low: example.low, high: example.high};
                const low = root.JSGHousingData.planning({type: state.housing, city: state.city, rent: example.low});
                const high = root.JSGHousingData.planning({type: state.housing, city: state.city, rent: example.high});
                for (const key of housingKeys.slice(1)) housing[key] = {low: low.costs[key].low, high: high.costs[key].high};
                sources = [{name: example.area, url: example.url, checked: example.checked}, ...high.sources];
            }
        }
        const lines = [];
        for (const key of ["rent", "utilities", "management", "living", "transport", "insurance", "fees", "deposit", "flight", "documents", "reserve"]) {
            const recurring = ["rent", "utilities", "management", "living", "transport", "insurance"].includes(key);
            const amount = housing[key] || band(state[key]);
            const factor = recurring ? state.months : 1;
            lines.push({key, recurring, low: amount.low === null || factor === null ? null : amount.low * factor, high: amount.high === null || factor === null ? null : amount.high * factor});
        }
        const missing = lines.filter(row => row.high === null).map(row => row.key);
        const total = lines.some(row => row.high !== null) ? lines.reduce((sum, row) => sum + (row.high ?? 0), 0) : null;
        const totalLow = total === null ? null : lines.reduce((sum, row) => sum + (row.low ?? 0), 0);
        const complete = !missing.length && Boolean(state.city && state.months);
        return {version: 1, state, lines, missing, complete, total, totalLow, sources, example,
            gap: complete && state.funds !== null ? Math.max(0, total - state.funds) : null};
    }
    root.JSGWorkBudget = Object.freeze({normalize, calculate, housingKeys});
})(globalThis);
