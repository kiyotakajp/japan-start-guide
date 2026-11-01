// Frozen pre-migration normalizer, test-only; not application code.
(function normalize(value, answers, catalog, rules, root) {
        const { schools, cities, durations, numeric, referenceRent } = rules;
        const moneyKeys = ["tuition", "rent", "living", "flight", "setup", "funds"];
        const list = schools(catalog);
        const locations = [...new Set(list.flatMap(cities))];
        const city = locations.includes(value?.city) ? value.city : locations.find(x => x.toLowerCase() === answers.city) || "";
        const school = list.find(x => x.id === value?.school && cities(x).includes(city));
        const state = { version: 2, confirmed: Boolean(school && value?.confirmed === true), school: school?.id || "", city, months: durations.includes(Number(value?.months)) ? Number(value.months) : 12, start: value?.start === "" || /^20\d{2}-(0[1-9]|1[0-2])$/.test(value?.start) ? value.start : /^20\d{2}-(0[1-9]|1[0-2])$/.test(answers.targetDate) ? answers.targetDate : "", housing: ["dorm", "share", "apartment", "other"].includes(value?.housing) ? value.housing : "dorm", reserve: numeric(value?.reserve) !== null && Number(value.reserve) <= 100 ? Number(value.reserve) : 15 };
        for (const key of moneyKeys) state[key] = numeric(value?.[key]);
        const fixedDuration=root.JSGJourneyHousing?.duration(school);
        if(fixedDuration){if(value?.months&&Number(value.months)!==fixedDuration){state.tuition=null;state.feeMode="";}state.months=fixedDuration;}
        state.residenceCity = root.JSGHousingData?.cityKey(value?.residenceCity) || "";
        if (!value) { state.rent = referenceRent(city); state.living = 64000; state.funds = answers.budget; }
        // Unknown or stale school identifiers must not reuse another school's quote.
        if (!school) state.tuition = null;
        state.feeOption = root.JSGSchoolFees?.list(school?.name || "", city).some(x => x.id === value?.feeOption) ? value.feeOption : "";
        state.feeMode = ["manual", "official"].includes(value?.feeMode) ? value.feeMode : "";
        if(fixedDuration&&value?.months&&Number(value.months)!==fixedDuration){state.feeMode="";state.feeOption="";}
        if (root.JSGRouteBudget) state.budgetOptions = root.JSGRouteBudget.normalize(value?.budgetOptions);
        if (root.JSGHousingData) state.housingReference = root.JSGHousingData.reference(value?.housingReference, {...state,city:state.residenceCity||state.city});
        if (root.JSGStudyContinuation) state.continuation = root.JSGStudyContinuation.normalize(value?.continuation, state, answers.studyTarget);
        if (root.JSGRouteLanguages?.considersEnglish(answers) && state.continuation) state.continuation.enabled = false;
        return state;
    })
