(function (root) {
    "use strict";
    const durations = [6, 12, 15, 18, 21, 24, 36, 48, 60, 72];
    const languageStage = school => typeof school === "string" ? school.startsWith("language-") : school?.type === "language";
    const durationOptions = school => root.JSGJourneyHousing?.duration(school) ? [root.JSGJourneyHousing.duration(school)] : durations.filter(months => !languageStage(school) || months <= 24);
    const validDuration = state => Boolean(state && durationOptions(state.school).includes(Number(state.months)));

    const limit = 100000000;
    const referenceRent = city => city === "Tokyo" ? 57000 : 41000;
    function schools(catalog) {
        return ["language", "college", "university"].flatMap(type => (catalog?.study?.[type]?.institutions || []).map((school, index) => ({ ...school, id: `${type}-${index}`, type })));
    }
    function cities(school) {
        // Districts and online study are not independent relocation destinations.
        const excluded = /^(Shinjuku|Waseda|Shibuya|Kamata|Hachioji|Online|другие города)$/i;
        return (school?.city || "").split("/").map(x => x.trim()).filter(x => x && !excluded.test(x));
    }
    const numeric = value => ["number", "string"].includes(typeof value) && String(value).trim() !== "" && Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= limit ? Number(value) : null;
    function normalize(value, answers, catalog) {
        return root.JSGStudyBudgetModel.normalizeStudyPlan(value, answers, catalog, {
            schools, cities, durations, numeric, referenceRent,
            selectCity: (value, locations, answers) => locations.includes(value?.city) ? value.city : locations.find(x => x.toLowerCase() === answers.city) || "",
            feeMode: (value, school) => ["manual", "official"].includes(value?.feeMode) ? value.feeMode : ""
        }, root);
    }
    function calculate(state, now = new Date()) {
        return root.JSGStudyBudgetModel.calculateStudyBudget(state, now, { numeric, validDuration });
    }
    function mount(container, answers, lang, onChange) {
        const languagePreparation = root.JSGRouteMatcher?.languagePath(answers) || false;
        if (answers.goal !== "study" && !languagePreparation) return null;
        const { timing, c, choices } = root.JSGRouteLanguages.studyPlanText(lang);
        const catalog = root.JSGGuideCatalog;
        const schoolType = languagePreparation ? "language" : answers.languagePath === "skip" || ["college", "university"].includes(answers.studyTarget) ? root.JSGRouteMatcher?.studyType(answers) : null;
        const list = root.JSGRouteLanguages.studyFieldList(schools(catalog), schoolType, choices.school);
        let state = normalize(answers.studyPlan, answers, catalog);
        if (!list.some(school => school.id === state.school)) { state.school = ""; state.confirmed = false; state.tuition = null; state.feeOption = ""; }
        if (!state) return null;
        // City/status/recovery policy stays with the shared model host.
        const availableCities = [...new Set(list.flatMap(cities))].sort();
        function schoolData(available) {
            return {
                status: !state.school ? (state.city && !available.length ? choices.empty : choices.pending) : state.confirmed ? choices.confirmed : choices.review,
            };
        }
        const runtime = root.JSGRouteLanguages.mountStudyRuntime(container, state, answers, lang,
            { c, timing, choices, schoolType, list, availableCities, limit },
            { cities, languageStage, durationOptions, numeric, referenceRent, calculate, schoolData, changed, onChange });
        function changed(event) {
            const field = event.target;
            if (!field.name) return;
            const key = field.name;
            return runtime.change({ name: key, value: field.value });
        }
        return runtime.controller;
    }
    root.JSGStudyPlan = Object.freeze({ normalize, calculate, mount, schools, cities, durationOptions, validDuration });
})(globalThis);
