(function (root) {
    "use strict";
    const durations = [6, 12, 15, 18, 21, 24, 36, 48, 60, 72];
    const languageStage = school => typeof school === "string" ? school.startsWith("language-") : school?.type === "language";
    const durationOptions = school => root.JSGJourneyHousing?.duration(school) ? [root.JSGJourneyHousing.duration(school)] : durations.filter(months => !languageStage(school) || months <= 24);
    const validDuration = state => Boolean(state && durationOptions(state.school).includes(Number(state.months)));
    const moneyKeys = ["tuition", "rent", "living", "flight", "setup", "funds"];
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
    }
    function calculate(state, now = new Date()) {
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
        const shell = root.JSGRouteLanguages.mountStudyPlanShell(container, {
            language: lang, copy: c, housing: state.housing,
            residence: answers.goal === "study" && root.JSGJourneyPlan && !root.JSGJourneyHousing ? {
                label: root.JSGJourneyPlan.copy[lang].home, follow: root.JSGJourneyPlan.copy[lang].follow, value: state.residenceCity,
                options: root.JSGHousingData.cities.map(city => ({ value: city, label: catalog.cityLabel(city, lang) }))
            } : null
        });
        const { section, form, receipt: quickReceipt, calendar: academicCalendar, housingHost } = shell;
        const presentation = root.JSGRouteLanguages.createStudyPresentation(state, c, limit, () => displayName(currentSchool()));
        root.JSGRouteLanguages.renderStudyTimeline(section.querySelector(".study-timeline"), presentation.timeline);
        const studyMoney = root.JSGRouteLanguages.mountStudyMoneyFields(form, presentation.money);
        const fields = root.JSGRouteLanguages.createStudyFields(state, { schoolType, copy: c, choices, timing }, {
            schools: list, cities, availableCities: () => availableCities,
            campusName: (school, city) => catalog.campusName(school, city),
            schoolLabel: name => root.JSGSchoolFeesUI?.schoolLabel(name, lang),
            campusUrl: (school, city) => catalog.campusUrl(school, city),
            languageStage, durationOptions, fixedDescription: () => root.JSGJourneyHousing?.copy[lang]?.fixed
        });
        const timingData = () => fields.timing();
        const currentSchool = fields.currentSchool, displayName = fields.displayName;
        const studyTiming = root.JSGRouteLanguages.mountStudyTiming(form, timingData(), { onLater: () => actions.deferArrival() });
        // City is independent; retain a saved city without silently substituting a campus.
        const availableCities = [...new Set(list.flatMap(cities))].sort();
        function schoolData() {
            const available = fields.available();
            return { ...fields.school(available),
                status: !state.school ? (state.city && !available.length ? choices.empty : choices.pending) : state.confirmed ? choices.confirmed : choices.review,
            };
        }
        const studySchool = root.JSGRouteLanguages.mountStudySchool(form, schoolData(), { onConfirm: () => actions.confirmSchool() });
        const inquiry = root.JSGSchoolInquiry?.mount(section, () => state, answers, lang);
        const continuation = root.JSGRouteLanguages?.considersEnglish(answers) ? null : root.JSGStudyContinuation?.mount(section, state, lang, onChange, answers);
        const budgetControls = root.JSGRouteBudget?.controls(form, state, lang);
        shell.placeHousing();
        const housingGuide = root.JSGHousingGuide?.mount(housingHost, {
            city: state.residenceCity||state.city, months: state.months, housing: state.housing, rent: state.rent, school: state.residenceCity&&state.residenceCity!==state.city?null:currentSchool(), language: lang,
            onApply: value => actions.applyHousing(value)
        });
        const currentBudget = () => root.JSGRouteBudget ? root.JSGRouteBudget.calculate(state, currentSchool()) : calculate(state);
        const tariff = root.JSGSchoolFeesUI?.mount(form, state, () => state.school ? currentSchool().name : "", lang, () => {
            update();
            onChange({ ...state }, c.changed, c.storage);
        });
        function schoolLink() { shell.schoolLink(fields.link()); }
        function update() { return view.update(); }
        function changed(event) {
            const field = event.target;
            if (!field.name) return;
            const key = field.name;
            return edits.change({ name: key, value: field.value });
        }
        const edits = root.JSGRouteLanguages.mountStudyEdits(form, state, {
            numeric, referenceRent, schoolCities: () => cities(currentSchool()), budgetChange: field => budgetControls?.change(field),
            resetFees: () => budgetControls?.resetFees(), tariffChange: key => tariff?.change(key), schoolLink, update,
            notify: next => onChange(next, c.changed, c.storage)
        }, changed);
        const actions = root.JSGRouteLanguages.mountStudyActions(form, state, {
            numeric, schoolCities: id => { const school = list.find(school => school.id === id && school.id); return school ? cities(school) : null; },
            reference: (value, context) => root.JSGHousingData.reference(value, context),
            noticeCity: () => studySchool.notice(choices.city), update,
            notify: next => onChange(next, c.changed, c.storage)
        }, field => changed({ target: field }));
        const view = root.JSGRouteLanguages.mountStudyView(form, state, { language: lang, copy: c, pending: choices.pending }, {
            fixedDuration: () => root.JSGJourneyHousing?.duration(state.school),
            timing: () => studyTiming.update(timingData()), school: () => studySchool.update(schoolData()),
            housing: () => housingGuide?.update({ city: state.residenceCity||state.city, months: state.months, housing: state.housing, rent: state.rent, school: state.residenceCity&&state.residenceCity!==state.city?null:currentSchool() }),
            inquiry: () => inquiry?.update(), continuation: () => continuation?.update(),
            calendar: () => root.JSGRoutePath?.renderCalendar(academicCalendar, answers, state, lang, months => actions.setDuration(months)),
            hasReceipt: () => Boolean(root.JSGTuitionEstimate),
            receipt: () => root.JSGTuitionEstimate.receipt(quickReceipt, currentSchool(), state.city, state.months, lang, state),
            moneyRefresh: () => studyMoney.refresh(), displayName: () => displayName(currentSchool()),
            budget: () => { const value = currentBudget(); return value ? { kind: root.JSGRouteBudget ? "unified" : "legacy", value } : null; },
            unified: (target, budget, context) => root.JSGRouteBudget.render(target, budget, lang, context)
        });
        root.JSGRouteLanguages?.guideLinks?.(section, lang, "study");
        schoolLink();
        update();
        return { state: () => ({ ...state }), selected: presentation.selected, title: presentation.title, tasks: presentation.tasks, selectSchool: id => actions.selectSchool(id), label: c.choose };
    }
    root.JSGStudyPlan = Object.freeze({ normalize, calculate, mount, schools, cities, durationOptions, validDuration });
})(globalThis);
