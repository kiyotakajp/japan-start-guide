(function (root) {
    "use strict";
    // Campus-scoped facts. A check date is not a guarantee for a future intake.
    const checked = "2026-09-06";
    const sources = {
        isi: "https://sm.isi-education.com/en/long/",
        arc: "https://japanese.arc-academy.net/en/wp-content/uploads/sites/3/2026/07/admission-procedure-202607-en.pdf",
        arcHousing: "https://arc.ac.jp/Kyoto/en/accommodation/",
        minsai: "https://kyotominsai.co.jp/s/2025A_202504-sakm.pdf",
        minsaiFaq: "https://kyotominsai.co.jp/long-term-program-faqs"
    };
    const fact = (source, ru, en, jp) => ({ source: sources[source], checked, text: { ru, en, jp } });
    const profiles = {
        "ISI Japanese Language School": {
            summary: fact("isi", "Академический японский: апрель — 24 мес., июль — 21, октябрь — 18, январь — 15.", "Academic Japanese: April 24 months, July 21, October 18, January 15.", "進学日本語：4月24か月、7月21か月、10月18か月、1月15か月。"),
            requirements: fact("isi", "Обычно 12 лет образования; есть исключения. N5/A1; для января — готовность перейти к N4. Возраст — до 55 лет на 01.04.2027. Условия и исключения уточни.", "Normally 12 years of education; exceptions exist. N5/A1; January requires readiness for N4. Under 55 on 1 April 2027. Confirm eligibility and exceptions.", "原則12年の教育（例外あり）、N5/A1。1月はN4へ進む力も必要。2027年4月1日時点で55歳未満。個別条件は要確認。"),
            deadline: fact("isi", "Наборы 2027/28: апрель — конец октября 2026; июль — февраля 2027; октябрь — мая 2027; январь 2028 — августа 2027. Приём может закрыться раньше, если места закончатся.", "2027/28 intakes: April deadline end-Oct 2026; July end-Feb 2027; October end-May 2027; January 2028 end-Aug 2027. May close when full.", "2027/28入学：4月は2026年10月末、7月は2027年2月末、10月は5月末、2028年1月は8月末締切。定員で早期終了。"),
            housing: fact("isi", "Общежитие, 04.2027–03.2028: ¥53 000/мес. в двухместной; ¥59 000–79 000 в одноместной. Первые 3 месяца со сборами: ¥249 000 / ¥267 000–327 000.", "Dorm, Apr 2027–Mar 2028: twin ¥53,000/month; single ¥59,000–79,000. First 3 months with fees: ¥249,000 / ¥267,000–327,000.", "寮（2027年4月〜2028年3月）：2人室月53,000円、1人室59,000〜79,000円。初回3か月・諸費用込249,000円／267,000〜327,000円。")
        },
        "ARC Tokyo Japanese Language School": {
            summary: fact("arc", "В расчёте: подготовка к поступлению — 24 или 18 мес.; язык и культура — 12 или 24 мес. Это программы кампуса Kyoto.", "Kyoto programmes in this calculator: academic preparation 24 or 18 months; language and culture 12 or 24 months.", "京都校の計算対象：進学準備24・18か月、日本語・文化12・24か月。"),
            requirements: fact("arc", "Для этих курсов: 12 лет образования или признанный эквивалент. Обычно A1/N5; академический курс 18 мес. — A2/N4. Отбор по документам и собеседованию.", "These courses require 12 years of education or a recognised equivalent. Usually A1/N5; the 18-month academic course requires A2/N4. Document screening and interview.", "対象コース：12年の教育または認められた同等資格。原則A1/N5、18か月進学はA2/N4。書類・面接選考。"),
            deadline: fact("arc", "Школа рекомендует подать заявление за 5–6 месяцев до начала. Точный крайний срок и наличие мест запроси у кампуса.", "Apply 5–6 months before enrolment according to the school. Ask the campus for the exact deadline and availability.", "出願目安は入学5〜6か月前。正確な締切と空き状況は京都校に確認。"),
            housing: fact("arcHousing", "Школа знакомит с партнёрскими квартирами, шэрхаусами, общежитиями и семьями. Единой месячной цены нет — нужен отдельный расчёт выбранного жилья.", "Partner apartments, share houses, dormitories and homestays are introduced. No single monthly price; request a quote for your chosen accommodation.", "提携のアパート、シェアハウス、寮、ホームステイを紹介。共通の月額料金はなく、希望物件の見積が必要。")
        },
        "Kyoto Minsai Japanese Language School": {
            summary: fact("minsai", "Справочник 2025: академические курсы 15–24 мес.; углублённый академический — 12 мес. с апреля, не для начинающих. Есть также культура и деловое общение.", "2025 guide: academic courses 15–24 months; advanced academic 12 months from April, not for beginners. Culture and business communication courses also listed.", "2025年資料：進学15〜24か月、上級進学は4月開始12か月（初級者向けではありません）。文化・ビジネス交流コースも掲載。"),
            requirements: fact("minsaiFaq", "Нужен экзамен A1/N5 или минимум 150 часов изучения. Для дальнейшего поступления — 12 лет образования. Уровень конкретного курса и пакет документов уточни отдельно.", "A1/N5 test or at least 150 study hours. Higher education progression requires 12 years of education. Confirm course-specific level and documents.", "A1/N5相当の試験または150時間以上の学習。進学には12年の教育。コース別レベル・必要書類は別途確認。"),
            deadline: fact("minsai", "В документе 2025: апрель — примерно до 20 октября; июль — 20 февраля; октябрь — 10 мая; январь — 10 сентября перед набором. Это не подтверждение нового набора.", "2025 guide: April intake around Oct 20; July Feb 20; October May 10; January Sep 10, before enrolment. Not confirmation for a new intake.", "2025年資料：4月入学は前年10月20日頃、7月は2月20日頃、10月は5月10日頃、1月は前年9月10日頃。新年度は要確認。"),
            housing: fact("minsaiFaq", "По FAQ: совместная комната примерно от ¥30 000/мес., отдельная — от ¥40 000. Как правило, выехать можно не раньше 6 месяцев. Стартовые сборы и наличие уточни.", "FAQ: shared rooms around ¥30,000/month upwards; single rooms from ¥40,000. Earliest move-out generally after 6 months. Confirm initial fees and availability.", "FAQ：相部屋は月約30,000円〜、個室40,000円〜。原則6か月経過後に退去可能。初期費用・空室は要確認。")
        }
    };
    const school = "Kyoto Minsai Japanese Language School";
    const referenceOptions = [
        { id: "minsai-reference-academic", school, city: "Kyoto", campus: "Kyoto", program: "academic", schedules: { 24: [4], 21: [7], 18: [10], 15: [1] } },
        { id: "minsai-reference-advanced", school, city: "Kyoto", campus: "Kyoto", program: "advanced", schedules: { 12: [4] } }
    ].map(option => ({ ...option, reference: true, source: { url: sources.minsai, checked, edition: "2025", scope: "reference" } }));
    function referenceQuote(name, state) {
        const option = referenceOptions.find(x => x.school === name && x.city === state.city && x.id === state.feeOption);
        if (!option) return { status: "unsupported" };
        if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(state.start)) return { status: "date", option };
        if (!option.schedules[Number(state.months)]?.includes(Number(state.start.slice(5)))) return { status: "schedule", option };
        // The school's 2025 table is a reference, never a current invoice.
        // Exclude national health insurance here: it belongs in non-rent living expenses.
        const months = Number(state.months);
        const publishedTotal = months === 12 ? 979500 : 987000 + ({ 15: 209850, 18: 417000, 21: 622350, 24: 828000 })[months];
        const healthInsurance = 18000 * months / 12;
        return { status: "reference", option, publishedTotal, healthInsurance, total: publishedTotal - healthInsurance, parts: [["package", publishedTotal - healthInsurance]] };
    }
    root.JSGSchoolProfiles = Object.freeze({
        get(name, city) {
            const original = city === "Kyoto" ? profiles[name] : null;
            const expanded = root.JSGInstitutionData?.get(name, city);
            return original || expanded ? { ...expanded, ...original } : null;
        },
        options(name, city) { return referenceOptions.filter(x => x.school === name && x.city === city); },
        firstYear(name, city) { return name === school && city === "Kyoto" ? { publishedTotal: 987000, healthInsurance: 18000 } : null; },
        quote: referenceQuote
    });
})(globalThis);
