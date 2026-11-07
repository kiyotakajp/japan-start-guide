(function (root) {
    "use strict";
    // All candidates come from the shared catalogue used by the guide pages.
    // Scores order candidates; they are not admission or visa probabilities.
    function moneyRange(text) {
        const matches = String(text || "").match(/(?:¥|–|〜|—)\s*([\d,]+)/g) || [];
        const values = matches.map(value => Number(value.replace(/[^\d]/g, ""))).filter(value => value > 0);
        return values.length ? [Math.min(...values), Math.max(...values)] : null;
    }
    // The college planning threshold is N3; each programme checks actual admission requirements.
    const needsLanguage = a => a.goal !== "travel" && !root.JSGRouteLanguages?.considersEnglish(a) &&
        (a.goal === "study" && a.studyTarget === "college" ? ["none", "n5", "n4"] :
            a.goal === "study" && a.studyTarget === "university" ? ["none", "n5", "n4", "n3"] :
                a.goal === "work" && a.workTarget === "ssw" ? ["none", "n5"] : ["none", "n5", "n4", "n3"]).includes(a.japanese);
    const languagePath = a => a.goal !== "travel" && a.languagePath !== "skip" &&
        (a.languagePath === "school" || a.goal === "study" && (a.studyTarget === "language" || needsLanguage(a)));
    const studyType = a => languagePath(a) ? "language" : a.goal !== "study" ? null :
        root.JSGRouteLanguages?.needsStudyChoice(a, false) ? null :
        ["language", "college", "university"].includes(a.studyTarget) ? a.studyTarget :
        ["bachelor", "master"].includes(a.education) ? "university" : "college";
    function match(answers, catalog) {
        if (answers.goal === "travel") {
            const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(answers.targetDate || "") ? Number(answers.targetDate.slice(5)) : null;
            const ranked = catalog.routes.map(route => {
                const range = moneyRange(route.budget.en);
                const city = answers.city === "any" || route.cityIds.includes(answers.city);
                const knownDays = Number.isInteger(answers.tripDays) && answers.tripDays > 0 && !answers.tripDaysUnknown;
                const days = knownDays ? route.days <= answers.tripDays : null;
                const budget = range && Number.isFinite(answers.budget) ? answers.budget >= range[1] : null;
                const interest = route.category === answers.travelStyle;
                const seasonal = Boolean(route.preferredMonths?.length);
                const season = seasonal && month !== null ? route.preferredMonths.includes(month) : null;
                return { kind: "route", id: route.id, title: route.title, days: route.days, cityIds: route.cityIds, range,
                    city, duration: days, budget, interest, season, seasonal, fits: city && days !== false && budget !== false && season !== false,
                    score: (city ? 60 : 0) + (days === true ? 40 : days === false ? -40 : 0) + (interest ? 30 : 0) + (budget === true ? 20 : budget === false ? -20 : 0) + (season === false ? -80 : 0) - (knownDays ? Math.abs(route.days - answers.tripDays) : 0),
                    href: `travel.html?route=${encodeURIComponent(route.id)}#readyRoutes` };
            }).sort((a, b) => Number(b.fits) - Number(a.fits) || b.score - a.score || a.id.localeCompare(b.id));
            const fitting = ranked.filter(item => item.fits);
            return { mode: "travel", alternatives: !fitting.length, items: (fitting.length ? fitting : ranked).slice(0, 3) };
        }
        // Keep the selected goal authoritative, even without work experience.
        const type = studyType(answers);
        if (!type) return { mode: ["work", "move"].includes(answers.goal) ? answers.goal : "unknown", items: [] };
        const ranked = (catalog.study[type]?.institutions || []).map((school, index) => {
            const locations = catalog.schoolCities(school);
            const campusCity = locations.find(city => city.toLowerCase() === answers.city) || "";
            const city = answers.city === "any" || Boolean(campusCity);
            // Do not compare weekly/term prices with a whole preparation budget.
            const reference = root.JSGTuitionEstimate?.get(school.name, campusCity, 12);
            const enriched = root.JSGInstitutionData?.get(school.name);
            // Faculty examples must not silently become the price of any degree.
            const range = enriched ? type === "language" && reference?.status === "estimate" ? [reference.low, reference.high] : null
                : /первый год/.test(school.cost) && !/недел|месяц/.test(school.cost) ? moneyRange(school.cost) : null;
            const budget = range && Number.isFinite(answers.budget) ? answers.budget >= range[1] : null;
            return { kind: "school", id: `${type}-${index}`, title: catalog.campusName(school, campusCity), schoolName: school.name, campusCity, cityText: campusCity || locations.join(" / "), type, range, city, budget,
                fits: city && budget !== false, score: (city ? 60 : 0) + (budget === true ? 10 : budget === false ? -20 : 0),
                href: `move.html?school=${type}-${index}#study`, official: school.url };
        }).sort((a, b) => Number(b.fits) - Number(a.fits) || b.score - a.score || a.title.localeCompare(b.title));
        const fitting = ranked.filter(item => item.fits);
        // A different city must be an explicit user choice, never a fallback school.
        return { mode: "study", alternatives: !fitting.length, items: (fitting.length ? fitting : ranked.filter(item => item.city)).slice(0, 3) };
    }
    root.JSGRouteMatcher = Object.freeze({ match, moneyRange, needsLanguage, languagePath, studyType });
})(globalThis);
