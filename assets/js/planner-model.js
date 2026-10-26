/* Shared, side-effect-free calculations for the account and its tests. */
(function (root) {
    const amount = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;
    const day = (value) => value ? String(value).slice(0, 10) : "";
    const dayNumber = (value) => Date.parse(`${day(value)}T00:00:00Z`);

    function goal(plan, today) {
        const target = Math.max(0, amount(plan?.targetAmount));
        const saved = Math.max(0, amount(plan?.savedTotal));
        const remaining = Math.max(0, target - saved);
        const days = plan?.targetDate ? Math.round((dayNumber(plan.targetDate) - dayNumber(today)) / 86400000) : null;
        let months = null;
        if (days !== null && days >= 0) {
            const from = new Date(dayNumber(today));
            const to = new Date(dayNumber(plan.targetDate));
            const calendarMonths = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth();
            const lastDay = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() + 1, 0)).getUTCDate();
            const anniversary = Math.min(from.getUTCDate(), lastDay);
            months = Math.max(1, calendarMonths + (to.getUTCDate() > anniversary ? 1 : 0));
        }
        const unit = plan?.currency === "JPY" ? 1 : 100;
        return { target, saved, remaining, days, months,
            progress: target > 0 ? Math.min(100, Math.floor(saved / target * 100)) : 0,
            monthly: months && target > 0 ? Math.ceil(remaining / months * unit) / unit : null };
    }

    function tasks(items, filter, today) {
        return items.filter((item) => filter === "done" ? item.completed
            : filter === "open" ? !item.completed
            : filter === "overdue" ? !item.completed && item.dueDate && day(item.dueDate) < today : true)
            .slice().sort((a, b) => Number(a.completed) - Number(b.completed)
                || (day(a.dueDate) || "9999").localeCompare(day(b.dueDate) || "9999")
                || String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
    }

    function entries(items, type = "all", search = "") {
        const term = search.trim().toLocaleLowerCase();
        return items.filter((item) => (type === "all" || item.entryType === type)
            && `${item.category} ${item.note || ""}`.toLocaleLowerCase().includes(term));
    }

    function saved(items, type = "all", search = "") {
        const groups = { schools: ["school", "study"], places: ["city", "place", "route"], services: ["service"], videos: ["video"] };
        const term = search.trim().toLocaleLowerCase();
        const isGuide = item => item.itemType === "study" && (item.itemKey === "tool:hsp" || /^guide:(admission|coe|jlpt|eju|arrival|daily-life|job-search|resume|job-offer|money-from-russia|visa-basics|visa-study-travel|visa-work|visa-family|visa-talent-business|visa-permanent|visa-documents|visa-renewal|visa-resident-rules|salary|tax-calendar|insurance-pension|attendance|changing-jobs|leaving-japan|commuter-passes|student-discounts|loyalty-points|bank-accounts-cards)$/.test(item.itemKey));
        return items.filter((item) => (type === "all" || (type === "guides" ? isGuide(item) : groups[type]?.includes(item.itemType) && !isGuide(item)))
            && `${item.title} ${typeof item.metadata?.city === "string" ? item.metadata.city : ""} ${typeof item.personalNote === "string" ? item.personalNote : ""}`.toLocaleLowerCase().includes(term));
    }

    function safeLink(value) {
        if (typeof value !== "string") return null;
        try {
            const url = new URL(value);
            return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
        } catch { return null; }
    }

    function csv(rows) {
        return "\uFEFF" + rows.map((row) => row.map((value) => {
            let text = String(value ?? "");
            // Prevent spreadsheet formulas, including formulas hidden behind whitespace.
            if (/^[\s\uFEFF]*[=+@-]/u.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
            return '"' + text.replaceAll('"', '""') + '"';
        }).join(",")).join("\r\n");
    }

    root.JSGPlanner = Object.freeze({ goal, tasks, entries, saved, safeLink, csv, day });
})(globalThis);
