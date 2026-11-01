// Frozen pre-migration unified calculation; test-only, not application code.
(function(root) {
    const source = "https://www.studyinjapan.go.jp/en/life/cost-of-living/";
    const defaults = Object.freeze({ food: 32000, utilities: 8000, transport: 4000, health: 3000, personal: 17000 });
    const number = value => ["string", "number"].includes(typeof value) && String(value).trim() !== "" && Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 100000000 ? Number(value) : null;
    function normalize(value) {
        return { version: 1, startupMonths: [1, 3, 6].includes(Number(value?.startupMonths)) ? Number(value.startupMonths) : 3,
            extras: number(value?.extras), livingParts: value?.livingParts && typeof value.livingParts === "object" ? Object.fromEntries(Object.keys(defaults).map(key => [key, number(value.livingParts[key])])) : null };
    }
    function tuition(state, school) {
        if (!school) return { low: null, high: null, status: "unknown", sources: [] };
        const entered = number(state.tuition);
        if (entered !== null && state.feeMode !== "official") return { low: entered, high: entered, status: "manual", sources: [] };
        const quote = root.JSGSchoolFees?.quote(school.name, state);
        if (state.feeMode === "official" && quote?.status === "available") return { low: quote.low, high: quote.total, status: "official", sources: [quote.option.source] };
        const reference = root.JSGTuitionEstimate?.get(school.name, state.city, state.months);
        if (reference?.status !== "estimate" || reference.firstYear && Number(state.months) !== 12) return { low: null, high: null, status: "unknown", sources: [] };
        // Minsai's published package contains NHI; our living-cost allowance already includes it.
        const insurance = reference.insurance ? 18000 * Number(state.months) / 12 : 0;
        return { low: Math.max(0, reference.low - insurance), high: Math.max(0, reference.high - insurance), status: "reference", insurance: Boolean(insurance), sources: [...new Map(reference.items.map(item => [item.source.url, item.source])).values()] };
    }
    function calculate(state, school, now) {
        const base = root.JSGStudyPlan.calculate(state, now);
        if (!base) return null;
        const options = normalize(state.budgetOptions), fee = tuition(state, school);
        const months = Number(state.months), startupMonths = Math.min(months, options.startupMonths);
        const lines = [];
        const add = (key, amount, monthly = false, status = "scenario", high = amount) => lines.push({ key, low: amount === null ? null : amount * (monthly ? months : 1), high: high === null ? null : high * (monthly ? months : 1), startupLow: amount === null ? null : amount * (monthly ? startupMonths : 1), startupHigh: high === null ? null : high * (monthly ? startupMonths : 1), monthly: monthly ? amount : null, status });
        add("tuition", fee.low, false, fee.status, fee.high);
        // A manually entered full quote already includes mandatory fees. References need an explicit check.
        const extras = options.extras ?? (fee.status === "manual" ? 0 : null);
        add("extras", extras, false, extras === null ? "unknown" : "manual");
        add("rent", number(state.rent), true);
        if (options.livingParts) for (const key of Object.keys(defaults)) add(key, options.livingParts[key], true);
        else add("living", number(state.living), true);
        add("flight", number(state.flight), false, "manual"); add("setup", number(state.setup), false, "manual");
        const missing = lines.filter(line => line.low === null).map(line => line.key);
        const sum = key => lines.reduce((total, line) => total + (line[key] ?? 0), 0);
        const low = sum("low"), high = sum("high"), startupLow = sum("startupLow"), startupHigh = sum("startupHigh");
        const reserve = amount => Math.ceil(amount * Number(state.reserve) / 100);
        const totalLow = low + reserve(low), total = high + reserve(high);
        const funds = number(state.funds), complete = missing.length === 0;
        const gap = complete && funds !== null ? Math.max(0, total - funds) : null;
        const monthlyLines = lines.filter(line => ["rent", "living", ...Object.keys(defaults)].includes(line.key));
        return { ...base, version: 1, missing, complete, totalLow, total, subtotal: high, contingency: reserve(high), contingencyLow: reserve(low), startupLow: startupLow + reserve(startupLow), startup: startupHigh + reserve(startupHigh), startupMonths, monthly: monthlyLines.some(line => line.monthly === null) ? null : monthlyLines.reduce((sum, line) => sum + line.monthly, 0), gap, monthlySavings: gap !== null && base.monthsLeft ? Math.ceil(gap / base.monthsLeft) : null, lines, tuition: fee, source };
    }
    return { normalize, tuition, calculate, defaults, amount: number, source };
})
