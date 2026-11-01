// Frozen pre-migration calculation reference for parity tests only.
(function calculate(state, now, { numeric, validDuration }) {
        const moneyKeys = ["tuition", "rent", "living", "flight", "setup", "funds"];
        if (!validDuration(state) || (state.start !== "" && !/^20\d{2}-(0[1-9]|1[0-2])$/.test(state.start)) || numeric(state.reserve) === null || Number(state.reserve) > 100) return null;
        const missing = moneyKeys.filter(key => numeric(state[key]) === null);
        const amounts = Object.fromEntries(moneyKeys.map(key => [key, numeric(state[key])]));
        const monthly = (amounts.rent || 0) + (amounts.living || 0);
        const rentTotal = (amounts.rent || 0) * state.months;
        const livingTotal = (amounts.living || 0) * state.months;
        const subtotal = rentTotal + livingTotal + (amounts.tuition || 0) + (amounts.flight || 0) + (amounts.setup || 0);
        const contingency = Math.ceil(subtotal * Number(state.reserve) / 100);
        const total = subtotal + contingency;
        const gap = Math.max(0, total - (amounts.funds || 0));
        const dateKnown = Boolean(state.start);
        const [year, month] = state.start.split("-").map(Number);
        const monthsLeft = dateKnown ? Math.max(0, (year - now.getFullYear()) * 12 + month - 1 - now.getMonth()) : null;
        const end = dateKnown ? new Date(year, month - 1 + Number(state.months), 1) : null;
        return { missing, complete: !missing.length, monthly, rentTotal, livingTotal, subtotal, contingency, total, gap, dateKnown, monthsLeft, monthlySavings: monthsLeft ? Math.ceil(gap / monthsLeft) : null, end: dateKnown ? `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}` : null };
    })
