(function (root) {
    "use strict";
    // All candidates come from the shared catalogue used by the guide pages.
    // Scores order candidates; they are not admission or visa probabilities.
    function moneyRange(text) {
        const matches = String(text || "").match(/(?:¥|–|〜|—)\s*([\d,]+)/g) || [];
        const values = matches.map(value => Number(value.replace(/[^\d]/g, ""))).filter(value => value > 0);
        return values.length ? [Math.min(...values), Math.max(...values)] : null;
    }
    function match(answers, catalog) {
        if (answers.goal === "travel") {
            const ranked = catalog.routes.map(route => {
                const range = moneyRange(route.budget.en);
                const city = answers.city === "any" || route.cityIds.includes(answers.city);
                const days = route.days <= answers.tripDays;
                const budget = range ? answers.budget >= range[1] : null;
                const interest = route.category === answers.travelStyle;
                return { kind: "route", id: route.id, title: route.title, days: route.days, cityIds: route.cityIds, range,
                    city, duration: days, budget, interest, fits: city && days && budget === true,
                    score: (city ? 60 : 0) + (days ? 40 : -40) + (interest ? 30 : 0) + (budget ? 20 : -20) - Math.abs(route.days - answers.tripDays),
                    href: `travel.html?route=${encodeURIComponent(route.id)}#readyRoutes` };
            }).sort((a, b) => Number(b.fits) - Number(a.fits) || b.score - a.score || a.id.localeCompare(b.id));
            const fitting = ranked.filter(item => item.fits);
            return { mode: "travel", alternatives: !fitting.length, items: (fitting.length ? fitting : ranked).slice(0, 3) };
        }
        // Keep the selected goal authoritative, even without work experience.
        if (answers.goal === "work") return { mode: "work", items: [] };
        if (answers.goal === "move") return { mode: "move", items: [] };
        if (answers.goal !== "study") return { mode: "unknown", items: [] };
        const type = answers.japanese !== "n2" ? "language" : ["bachelor", "master"].includes(answers.education) ? "university" : "college";
        const ranked = (catalog.study[type]?.institutions || []).map((school, index) => {
            const locations = catalog.schoolCities(school);
            const campusCity = locations.find(city => city.toLowerCase() === answers.city) || "";
            const city = answers.city === "any" || Boolean(campusCity);
            // Do not compare weekly/term prices with a whole preparation budget.
            const range = /первый год/.test(school.cost) && !/недел|месяц/.test(school.cost) ? moneyRange(school.cost) : null;
            const budget = range ? answers.budget >= range[1] : null;
            return { kind: "school", id: `${type}-${index}`, title: catalog.campusName(school, campusCity), schoolName: school.name, campusCity, cityText: campusCity || locations.join(" / "), type, range, city, budget,
                fits: city && budget !== false, score: (city ? 60 : 0) + (budget === true ? 10 : budget === false ? -20 : 0),
                href: `move.html?school=${type}-${index}#study`, official: school.url };
        }).sort((a, b) => Number(b.fits) - Number(a.fits) || b.score - a.score || a.title.localeCompare(b.title));
        const fitting = ranked.filter(item => item.fits);
        // A different city must be an explicit user choice, never a fallback school.
        return { mode: "study", alternatives: !fitting.length, items: (fitting.length ? fitting : ranked.filter(item => item.city)).slice(0, 3) };
    }
    root.JSGRouteMatcher = Object.freeze({ match, moneyRange });
})(globalThis);
