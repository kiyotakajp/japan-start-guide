(function (root) {
    "use strict";
    const {
        studyDurations: durations, studyMoneyLimit: limit, studyLanguageStage: languageStage,
        studyNumeric: numeric, referenceStudyRent: referenceRent, studyDurationOptions, validStudyDuration
    } = root.JSGStudyBudgetModel;
    const durationOptions = school => studyDurationOptions(school, root);
    const validDuration = state => validStudyDuration(state, durationOptions);

    function schools(catalog) {
        return ["language", "college", "university"].flatMap(type => (catalog?.study?.[type]?.institutions || []).map((school, index) => ({ ...school, id: `${type}-${index}`, type })));
    }
    function cities(school) {
        // Districts and online study are not independent relocation destinations.
        const excluded = /^(Shinjuku|Waseda|Shibuya|Kamata|Hachioji|Online|другие города)$/i;
        return (school?.city || "").split("/").map(x => x.trim()).filter(x => x && !excluded.test(x));
    }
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
