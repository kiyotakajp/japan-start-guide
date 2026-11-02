// Frozen original continuation model; test-only.
(function(root){
    const number = v => ["number", "string"].includes(typeof v) && String(v).trim() !== "" && Number.isSafeInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 100000000 ? Number(v) : null;
    const month = v => typeof v === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(v);
    const index = value => Number(value.slice(0, 4)) * 12 + Number(value.slice(5)) - 1;
    const format = value => `${Math.floor(value / 12)}-${String(value % 12 + 1).padStart(2, "0")}`;
    const fields = ["fullTuition", "laterAnnual", "rent", "living", "transition"];
    const schools = type => root.JSGStudyPlan.schools(root.JSGGuideCatalog).filter(s => s.type === type);
    function eligible(first) { return Boolean(first?.confirmed && schools("language").some(s => s.id === first.school && root.JSGStudyPlan.cities(s).includes(first.city))); }
    function normalize(value, first = {}, defaultType = "college") {
        const type = (value?.type || defaultType) === "university" ? "university" : "college";
        const list = schools(type), locations = [...new Set(list.flatMap(root.JSGStudyPlan.cities))];
        const city = locations.includes(value?.city) ? value.city : locations.includes(first.city) ? first.city : "";
        const school = list.find(s => s.id === value?.school && root.JSGStudyPlan.cities(s).includes(city));
        const state = { version: 1, enabled: value?.enabled === true, type, city, school: school?.id || "", months: [12, 24, 36, 48, 60, 72].includes(Number(value?.months)) ? Number(value.months) : type === "university" ? 48 : 24, start: month(value?.start) ? value.start : "" };
        if(root.JSGJourneyHousing){
            state.months=type==="university"?48:24;
            state.startMode=value?.startMode==="manual"||value?.startMode!=="auto"&&month(value?.start)&&value.start!==suggestedStart(first)?"manual":"auto";
            if(state.startMode==="auto")state.start=suggestedStart(first);
        }
        if (value?.admissionBasis === `admission:school9:${type}`) state.admissionBasis = value.admissionBasis;
        for (const key of fields) state[key] = number(value?.[key]);
        if(value?.transitionScope==="exams")state.transitionScope="exams";
        if(root.JSGJourneyHousing&&value?.months&&Number(value.months)!==state.months){state.fullTuition=null;state.laterAnnual=null;}
        if (!value) { state.rent = city === "Tokyo" ? 57000 : 41000; state.living = 64000; }
        if (!school) { state.fullTuition = null; state.laterAnnual = null; }
        return state;
    }
    function suggestedStart(first) {
        const end = root.JSGStudyPlan.calculate(first)?.end;
        if (!month(end)) return "";
        const year = Number(end.slice(0, 4)) + (Number(end.slice(5)) > 4 ? 1 : 0);
        return year <= 2099 ? `${year}-04` : "";
    }
    function calculate(first, now) {
        if (!eligible(first) || !first.continuation?.enabled) return null;
        const state = normalize(first.continuation, first);
        const languageSchool = schools("language").find(s => s.id === first.school);
        const firstBudget = root.JSGRouteBudget.calculate(first, languageSchool, now);
        if (!firstBudget) return { status: "invalid", complete: false, total: null };
        const school = schools(state.type).find(s => s.id === state.school);
        if (!school || !month(state.start)) return { status: "choose", complete: false, total: null, firstBudget };
        if (!firstBudget.dateKnown) return { status: "dates", complete: false, total: null, firstBudget };
        const gapMonths = index(state.start) - index(firstBudget.end);
        const end = format(index(state.start) + state.months);
        if (gapMonths < 0 || !month(end)) return { status: gapMonths < 0 ? "overlap" : "invalid", complete: false, total: null, firstBudget, gapMonths, end };
        const reference = root.JSGInstitutionData.estimate(school.name, state.city, 12);
        const hasReference = reference.status === "estimate";
        const missing = [];
        let tuitionLow = state.fullTuition, tuitionHigh = state.fullTuition;
        if (state.fullTuition === null) {
            tuitionLow = hasReference ? reference.low : 0; tuitionHigh = hasReference ? reference.high : 0;
            if (!hasReference) missing.push("firstYear");
            if (state.months > 12) {
                if (state.laterAnnual === null) missing.push("later");
                else { tuitionLow += state.laterAnnual * (state.months / 12 - 1); tuitionHigh += state.laterAnnual * (state.months / 12 - 1); }
            }
        }
        for (const key of ["rent", "living", "transition"]) if (state[key] === null) missing.push(key);
        const monthly = state.rent === null || state.living === null ? null : state.rent + state.living;
        const life = ((state.rent || 0) + (state.living || 0)) * state.months;
        const subtotalLow = tuitionLow + life + (state.transition || 0), subtotal = tuitionHigh + life + (state.transition || 0);
        const reserve = v => Math.ceil(v * Number(first.reserve) / 100);
        const secondLow = subtotalLow + reserve(subtotalLow), second = subtotal + reserve(subtotal);
        const gapKnown = gapMonths === 0 || firstBudget.monthly !== null;
        const gapBase = gapKnown ? (firstBudget.monthly || 0) * gapMonths : 0;
        const gapCost = gapKnown ? gapBase + reserve(gapBase) : null;
        const totalLow = firstBudget.totalLow + secondLow + (gapCost || 0), total = firstBudget.total + second + (gapCost || 0);
        const complete = firstBudget.complete && !missing.length && gapKnown;
        const funds = number(first.funds);
        return { version: 1, status: "ready", complete, missing, state, schoolId: school.id, name: root.JSGGuideCatalog.campusName(school, state.city), firstBudget, secondLow, second, tuitionLow, tuitionHigh, reference, monthly, life, gapMonths, gapCost, end, totalLow, total, gap: complete && funds !== null ? Math.max(0, total - funds) : null, hypothetical: state.fullTuition === null && state.months > 12 && state.laterAnnual !== null };
    }
return {eligible,normalize,suggestedStart,calculate,number,month,index,format,schools};
})
