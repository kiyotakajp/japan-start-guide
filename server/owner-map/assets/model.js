(function (root) {
    "use strict";
    // Reference points orient the user around a CITY/AREA, never a school building.
    // Region-only catalogue entries (Kanagawa, Shiga, Aichi, Oita) are not invented
    // campuses in the nearest city. Existing explicit city entries remain intact.
    const cities = [
        ["sapporo", "Sapporo", 43.0618, 141.3545, "north", "Саппоро", "札幌", 1],
        ["sendai", "Sendai", 38.2682, 140.8694, "north", "Сендай", "仙台", 1],
        ["tokyo", "Tokyo", 35.6812, 139.7671, "kanto", "Токио", "東京", 1],
        ["yokohama", "Yokohama", 35.4437, 139.6380, "kanto", "Йокогама", "横浜", 0],
        ["tsukuba", "Tsukuba", 36.0835, 140.0764, "kanto", "Цукуба", "つくば", 0],
        ["nagano", "Nagano", 36.6486, 138.1948, "chubu", "Нагано", "長野", 0],
        ["kanazawa", "Kanazawa", 36.5613, 136.6562, "chubu", "Канадзава", "金沢", 0],
        ["nagoya", "Nagoya", 35.1815, 136.9066, "chubu", "Нагоя", "名古屋", 1],
        ["okazaki", "Okazaki", 34.9541, 137.1744, "chubu", "Окадзаки", "岡崎", 0],
        ["kyoto", "Kyoto", 35.0116, 135.7681, "kansai", "Киото", "京都", 1],
        ["osaka", "Osaka", 34.6937, 135.5023, "kansai", "Осака", "大阪", 1],
        ["kobe", "Kobe", 34.6901, 135.1955, "kansai", "Кобе", "神戸", 0],
        ["nara", "Nara", 34.6851, 135.8050, "kansai", "Нара", "奈良", 0],
        ["hiroshima", "Hiroshima", 34.3853, 132.4553, "west", "Хиросима", "広島", 0],
        ["higashihiroshima", "Higashihiroshima", 34.4260, 132.7433, "west", "Хигасихиросима", "東広島", 0],
        ["fukuoka", "Fukuoka", 33.5902, 130.4017, "south", "Фукуока", "福岡", 1],
        ["beppu", "Beppu", 33.2846, 131.4912, "south", "Беппу", "別府", 0],
        ["kumamoto", "Kumamoto", 32.8031, 130.7079, "south", "Кумамото", "熊本", 0],
        ["kagoshima", "Kagoshima", 31.5966, 130.5571, "south", "Кагосима", "鹿児島", 0],
        ["okinawa", "Okinawa", 26.2124, 127.6809, "south", "Окинава · регион", "沖縄・地域", 1]
    ].map(([id, key, lat, lng, region, ru, jp, major]) => ({ id, key, lat, lng, region, ru, en: id === "okinawa" ? "Okinawa · region" : key, jp, major: !!major, area: id === "okinawa" }));
    const paths = ["all", "language", "language-university", "language-college", "study-work", "university", "college"];
    const fields = {
        it: /\bit\b|computer|software|information|информ|программ|情報/i,
        engineering: /engineer|инжен|robot|робот|工学/i,
        business: /business|econom|management|бизнес|эконом|управ|経営|経済/i,
        science: /science|biology|chemistry|наук|биолог|хими|理学/i,
        international: /international|global|международ|国際/i,
        design: /design|illustration|cg\b|дизайн|иллюстр|デザイン/i,
        game: /game|anime|manga|animation|игр|аниме|манга|ゲーム/i,
        tourism: /tourism|hotel|hospitality|туризм|отел|гостини|観光|ホテル/i
    };
    const types = ["language", "university", "college"];
    const defaults = Object.freeze({ path: "all", teaching: "any", region: "any", fields: [], japanese: "unknown" });
    function normalize(value = {}) {
        return {
            path: paths.includes(value.path) ? value.path : "all",
            teaching: ["japanese", "english", "both"].includes(value.teaching) ? value.teaching : "any",
            region: ["north", "kanto", "chubu", "kansai", "west", "south"].includes(value.region) ? value.region : "any",
            fields: [...new Set((Array.isArray(value.fields) ? value.fields : []).filter(f => Object.hasOwn(fields, f)))],
            japanese: ["none", "n5", "n3", "n2"].includes(value.japanese) ? value.japanese : "unknown"
        };
    }
    function teachingChoices(value) {
        return value === "both" ? ["japanese", "english"] : ["japanese", "english"].includes(value) ? [value] : [];
    }
    function toggleTeaching(value, choice) {
        if (!["japanese", "english"].includes(choice)) return normalize({ teaching: value }).teaching;
        const selected = new Set(teachingChoices(value));
        if (selected.has(choice)) selected.delete(choice); else selected.add(choice);
        return selected.size === 2 ? "both" : [...selected][0] || "any";
    }
    function hasJapanese(item) {
        // Use the catalogue's explicit Japanese-track descriptions, not the
        // absence of an English example. Unspecified faculty languages stay unknown.
        return item.type === "language" || /Обучение на японском|Японская программа|японский и английский треки/.test(item.school.level || "") ||
            (item.type === "college" && /N2\/N1/.test(item.school.level || ""));
    }
    function schools(catalog = root.JSGGuideCatalog) {
        return types.flatMap(type => (catalog.study[type]?.institutions || []).map((school, i) => ({ id: `${type}-${i}`, type, school, cities: catalog.schoolCities(school) })));
    }
    function stages(state) {
        if (state.path === "language-university") return [["language"], ["university"]];
        if (state.path === "language-college") return [["language"], ["college"]];
        // Employment is a future goal, not a location-level claim about vacancies.
        if (state.path === "study-work") return [["language"], ["university", "college"]];
        return [types.includes(state.path) ? [state.path] : types];
    }
    function matchCity(city, input, items = schools(), programmes = root.JSGEnglishPrograms?.programmes || []) {
        const state = normalize(input), required = stages(state), chain = required.length > 1;
        const available = items.filter(item => item.cities.includes(city.key));
        const filtered = available.map(item => {
            const languageFirst = item.type === "language" && chain;
            let english = [];
            if (state.teaching !== "any" && !languageFirst) {
                const selected = teachingChoices(state.teaching);
                if (selected.includes("english")) english = programmes.filter(p => p.schoolId === item.id && p.cities.includes(city.key) &&
                    (!state.fields.length || state.fields.some(f => p.fields.includes(f))));
                const japanese = selected.includes("japanese") && hasJapanese(item) && (!state.fields.length ||
                    (item.type !== "language" && state.fields.some(f => fields[f].test(item.school.direction || ""))));
                if (!english.length && !japanese) return null;
            } else if (state.fields.length && !languageFirst) {
                if (item.type === "language" || !state.fields.some(f => fields[f].test(item.school.direction || ""))) return null;
            }
            return { ...item, english };
        }).filter(Boolean);
        const stageItems = required.map(stage => filtered.filter(item => stage.includes(item.type)));
        const failures = [];
        if (state.region !== "any" && state.region !== city.region) failures.push("region");
        if (!available.length) failures.push("no-data");
        else required.forEach((stage, i) => {
            if (!stageItems[i].length) failures.push(stage.length === 1 ? `missing-${stage[0]}` : "missing-study");
        });
        return { city, available, stageItems, failures, matches: failures.length === 0,
            counts: Object.fromEntries(types.map(type => [type, filtered.filter(item => item.type === type).length])),
            allCounts: Object.fromEntries(types.map(type => [type, available.filter(item => item.type === type).length])) };
    }
    function explore(input, items = schools(), programmes = root.JSGEnglishPrograms?.programmes || []) {
        return cities.map(city => matchCity(city, input, items, programmes));
    }
    function fee(item, city) {
        // Never borrow the institution's generic faculty fee for an English course.
        if (item.english?.length) return null;
        const estimate = root.JSGTuitionEstimate?.get(item.school.name, city.key, 12) || root.JSGInstitutionData?.estimate(item.school.name, city.key, 12);
        return estimate?.status === "estimate" && Number.isFinite(estimate.low) && Number.isFinite(estimate.high) ? estimate : null;
    }
    function routeUrl(city, state) {
        const params = new URLSearchParams({ mapCity: city.id, mapPath: normalize(state).path });
        return `/personal-route.html?${params}`;
    }
    const api = Object.freeze({ cities, paths, fields, types, defaults, normalize, teachingChoices, toggleTeaching, schools, stages, matchCity, explore, fee, routeUrl });
    root.JSGOpportunityMap = api;
})(globalThis);
