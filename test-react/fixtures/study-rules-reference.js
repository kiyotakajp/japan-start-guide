// Frozen pre-migration input rules; tests only, never application code.
(function(root) {
    const durations = [6, 12, 15, 18, 21, 24, 36, 48, 60, 72];
    const languageStage = school => typeof school === "string" ? school.startsWith("language-") : school?.type === "language";
    const durationOptions = school => root.JSGJourneyHousing?.duration(school) ? [root.JSGJourneyHousing.duration(school)] : durations.filter(months => !languageStage(school) || months <= 24);
    const validDuration = state => Boolean(state && durationOptions(state.school).includes(Number(state.months)));
    const limit = 100000000;
    const referenceRent = city => city === "Tokyo" ? 57000 : 41000;
    const numeric = value => ["number", "string"].includes(typeof value) && String(value).trim() !== "" && Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= limit ? Number(value) : null;
    return { durations, languageStage, durationOptions, validDuration, numeric, referenceRent, validStart: value => /^20\d{2}-(0[1-9]|1[0-2])$/.test(value) };
})
