(function (root) {
    "use strict";
    // Curated official fees, not scraped at runtime. See docs/SCHOOL_FEES.md.
    const checked = "2026-09-05";
    const sources = {
        isi: { url: "https://sm.isi-education.com/en/long/", from: "2027-04", until: "2029-03", scope: "study", checked },
        arc: { url: "https://japanese.arc-academy.net/en/wp-content/uploads/sites/3/2026/07/admission-procedure-202607-en.pdf", from: "2027-04", until: "2028-01", scope: "intake", checked },
        genki: { url: "https://www.genkijacs.com/Pricelist2026.pdf", from: "2026-01", until: "2026-12", scope: "intake", checked }
    };
    const options = [];
    function add(group, school, id, city, campus, program, schedules, extra = {}) {
        options.push({ group, school, id, city, campus, program, schedules, ...extra, source: sources[group] });
    }
    const isiSchool = "ISI Japanese Language School";
    const academic = { 24: [4], 21: [7], 18: [10], 15: [1] };
    for (const [id, city, campus, tuition, facility] of [
        ["isi-main", "Tokyo", "Shinjuku Main", 750000, 120000],
        ["isi-prime", "Tokyo", "Shinjuku Prime", 750000, 170000],
        ["isi-ikebukuro", "Tokyo", "Ikebukuro", 720000, 100000],
        ["isi-takadanobaba-academic", "Tokyo", "Takadanobaba", 720000, 100000],
        ["isi-kyoto", "Kyoto", "Kyoto", 720000, 100000],
        ["isi-osaka", "Osaka", "Osaka", 720000, 100000],
        ["isi-nagano", "Nagano", "Nagano", 640000, 70000]
    ]) add("isi", isiSchool, id, city, campus, "academic", city === "Nagano" ? { 24: [4], 18: [10] } : city === "Osaka" ? { 24: [4], 21: [7], 18: [10] } : academic, { tuition, facility });
    for (const [id, campus] of [["isi-shibuya-career", "Shibuya-Harajuku"], ["isi-takadanobaba-career", "Takadanobaba"]]) {
        add("isi", isiSchool, id, "Tokyo", campus, "career", { 12: [4, 7, 10], 24: [1, 4, 7, 10] }, { tuition: 760000, facility: 100000 });
    }
    const arcSchool = "ARC Tokyo Japanese Language School";
    // Book amounts are the school's published examples, not guaranteed book quotes.
    add("arc", arcSchool, "arc-tokyo", "Tokyo", "Tokyo", "academic", { 24: [4], 21: [7], 18: [10] }, { books: { 24: [38060, 39215], 21: [36080, 37235], 18: [30360, 31515] } });
    add("arc", arcSchool, "arc-shinjuku", "Tokyo", "Shinjuku", "academic", { 24: [4], 21: [7], 18: [10] }, { books: { 24: [43010, 53515], 21: [41030, 51535], 18: [35200, 45705] } });
    add("arc", arcSchool, "arc-kyoto", "Kyoto", "Kyoto", "academic", { 24: [4], 18: [10] }, { books: { 24: [43010, 43010], 18: [41030, 41030] } });
    add("arc", arcSchool, "arc-kyoto-culture", "Kyoto", "Kyoto", "culture", { 12: [1, 4, 7, 10], 24: [4, 10] }, { books: { 12: [21340, 21340], 24: [42680, 42680] } });
    add("genki", "GenkiJACS", "genki-fukuoka", "Fukuoka", "Fukuoka", "general", { 12: [4, 10], 18: [4, 10] });
    add("genki", "GenkiJACS", "genki-nagoya", "Nagoya", "I.C.Nagoya", "general", { 12: [1, 4, 7, 10], 18: [1, 4, 7, 10] });
    const list = (school, city) => options.filter(x => x.school === school && (!city || x.city === city));
    function quote(school, state) {
        const option = list(school, state.city).find(x => x.id === state.feeOption);
        if (!option) return { status: "unsupported" };
        const source = option.source;
        if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(state.start)) return { status: "date", option };
        const [year, month] = state.start.split("-").map(Number);
        const months = Number(state.months);
        if (!option.schedules[months]?.includes(month)) return { status: "schedule", option };
        const last = new Date(Date.UTC(year, month + months - 2, 1));
        const lastMonth = `${last.getUTCFullYear()}-${String(last.getUTCMonth() + 1).padStart(2, "0")}`;
        if (state.start < source.from || state.start > source.until || (source.scope === "study" && lastMonth > source.until)) return { status: "date", option };
        let parts;
        if (option.group === "isi") {
            parts = [["application", 40000], ["admission", 100000], ["tuition", option.tuition * months / 12], ["materials", 55000 * months / 12], ["facilities", option.facility * months / 12]];
        } else if (option.group === "arc") {
            const amounts = { 12: 816000, 18: 1224000, 21: 1428000, 24: 1632000 };
            parts = [["application", 30000], ["admission", 70000], ["tuition", amounts[months]], ["materials", option.books[months][1], option.books[months][0]]];
            if (option.program === "culture") parts.push(["activities", 10000 * months / 12]);
        } else {
            parts = [["package", months === 12 ? 1380000 : 1980000]];
        }
        const total = parts.reduce((sum, part) => sum + part[1], 0);
        const low = parts.reduce((sum, part) => sum + (part[2] ?? part[1]), 0);
        return { status: "available", option, parts, total, low, version: `${option.id}:${source.from}:${checked}`, estimatedMaterials: option.group === "arc", derived: option.group === "isi" && months !== 12 };
    }
    root.JSGSchoolFees = Object.freeze({ list, quote });
})(globalThis);
