(function (root) {
    "use strict";
    const durations = [12, 15, 18, 21, 24];
    function get(name, city, months) {
        months = Number(months);
        if (!durations.includes(months)) return { status: "unknown", items: [] };
        const items = [];
        for (const option of root.JSGSchoolFees.list(name, city)) {
            if (option.group === "isi" && months === 12) {
                // Published first-year rates, NOT proof of a standalone one-year course.
                const total = 40000 + 100000 + option.tuition + 55000 + option.facility;
                items.push({ low: total, high: total, source: option.source, kind: "firstYear", program: option.program, campus: option.campus });
                continue;
            }
            // Reuse the exact fee model at a documented intake. This lookup does not
            // assess a user's future arrival date and never writes an official quote.
            let found;
            for (let year = Number(option.source.from.slice(0, 4)); year <= Number(option.source.until.slice(0, 4)) && !found; year++) {
                for (const month of option.schedules[months] || []) {
                    const quote = root.JSGSchoolFees.quote(name, { city, months, feeOption: option.id, start: `${year}-${String(month).padStart(2, "0")}` });
                    if (quote.status === "available") { found = quote; break; }
                }
            }
            if (found) items.push({ low: found.low, high: found.total, source: option.source, kind: "course", program: option.program, campus: option.campus });
        }
        if (name === "Kyoto Minsai Japanese Language School" && city === "Kyoto") {
            const option = root.JSGSchoolProfiles.options(name, city).find(x => x.program === "academic");
            if (option && months === 12) {
                const quote = root.JSGSchoolProfiles.firstYear(name, city);
                items.push({ low: quote.publishedTotal, high: quote.publishedTotal, source: option.source, kind: "firstYear", program: "academic", campus: city, insurance: true });
            } else if (option?.schedules[months]) {
                const start = `2025-${String(option.schedules[months][0]).padStart(2, "0")}`;
                const quote = root.JSGSchoolProfiles.quote(name, { city, months, start, feeOption: option.id });
                if (quote.status === "reference") items.push({ low: quote.publishedTotal, high: quote.publishedTotal, source: option.source, kind: "course", program: option.program, campus: city, insurance: true });
            }
        }
        if (!items.length) return { status: "unknown", items };
        return { status: "estimate", low: Math.min(...items.map(x => x.low)), high: Math.max(...items.map(x => x.high)), firstYear: items.some(x => x.kind === "firstYear"), insurance: items.some(x => x.insurance), items };
    }
    const copy = {
        ru: { title: "Сколько стоит учёба?", intro: "Выбери город, школу и срок — примерная стоимость появится сразу. Анкета и регистрация не нужны.", city: "Город", school: "Школа", chooseCity: "Выбери город", chooseSchool: "Выбери школу", duration: "Сколько месяцев?", months: "мес.", ready: "Выбери школу, чтобы увидеть стоимость.", price: "Учёба и учебные сборы за", firstYear: "Первые 12 месяцев учёбы и учебные сборы", caution: "Ориентировочная сумма. Цены и условия могут меняться — уточни актуальную стоимость на сайте школы перед подачей и оплатой.", source: "Уточнить тарифы на сайте школы ↗", unknown: "Для этой школы и срока пока нет надёжной суммы. Не будем подставлять чужие цены: уточни стоимость напрямую.", website: "Открыть сайт школы ↗", period: "Это стоимость первых 12 месяцев, а не подтверждение отдельного годового курса. Полная программа может длиться дольше; уточни условия завершения и оплаты.", range: "Диапазон зависит от кампуса, программы и материалов. Он не означает, что любой курс доступен на любой месяц начала.", excludes: "Жильё, еда, перелёт и обустройство не включены. Учебные сборы берём из опубликованных таблиц; дополнительные услуги и комиссии уточни.", insurance: "Здесь включена госмедстраховка из таблицы Minsai. В подробном сравнении она относится к расходам на жизнь — не учитывай её дважды.", checked: "Источник проверен", edition: "Справочник", coverage: "Тарифный период", reference: "Справочная цена: актуальность для нового набора не подтверждена.", more: "Составить подробный маршрут", schoolFees: "Таблица школы", noProgramme: "Подходящий набор и требования нужно подтвердить отдельно." },
        en: { title: "How much does study cost?", intro: "Choose a city, school and duration for an instant estimate. No questionnaire or registration needed.", city: "City", school: "School", chooseCity: "Choose a city", chooseSchool: "Choose a school", duration: "How many months?", months: "months", ready: "Choose a school to see the cost.", price: "Study and school fees for", firstYear: "First 12 months of study and school fees", caution: "An estimate only. Prices and conditions can change — confirm current fees on the school's website before applying or paying.", source: "Check fees on the school website ↗", unknown: "No reliable amount is documented for this school and duration. We won't substitute another school's price: ask the school directly.", website: "Open school website ↗", period: "This is the first 12 months' cost, not confirmation of a standalone one-year course. The full programme may be longer; confirm completion and payment terms.", range: "The range depends on campus, programme and materials. It does not confirm that every course is available in every intake month.", excludes: "Housing, food, flights and setup are excluded. School fees use published tables; confirm extra services and charges.", insurance: "Includes national health insurance listed in Minsai's table. Detailed comparison places it in living costs: do not count it twice.", checked: "Source checked", edition: "Guide", coverage: "Fee period", reference: "Reference fees: validity for a new intake is not confirmed.", more: "Build a detailed route", schoolFees: "School fee table", noProgramme: "Confirm a suitable intake and admission requirements separately." },
        jp: { title: "留学の学費はいくら？", intro: "都市・学校・期間を選ぶと概算をすぐ表示。アンケート・登録は不要です。", city: "都市", school: "学校", chooseCity: "都市を選択", chooseSchool: "学校を選択", duration: "何か月？", months: "か月", ready: "学校を選ぶと費用を表示します。", price: "学費・諸費用：", firstYear: "最初の12か月の学費・諸費用", caution: "概算です。料金・条件は変わる場合があります。出願・支払前に学校公式サイトで最新料金を確認してください。", source: "学校公式サイトで料金を確認 ↗", unknown: "この学校・期間の確かな金額は未掲載です。他校の料金を代用せず、学校に直接確認してください。", website: "学校公式サイトを開く ↗", period: "最初の12か月の費用であり、独立した1年コースの存在を保証しません。コース全体はより長い場合があります。修了・支払条件を確認してください。", range: "キャンパス・コース・教材によって金額が異なります。すべての入学月に各コースが開講されるという意味ではありません。", excludes: "住居・食費・航空券・生活準備は別途。学費は公表資料に基づき、追加サービス・手数料は要確認。", insurance: "民際の表の国民健康保険料を含みます。詳細比較では生活費に分類します。二重計上しないでください。", checked: "出典確認日", edition: "資料", coverage: "料金対象期間", reference: "参考料金です。新年度への適用は未確認。", more: "詳しいルートを作る", schoolFees: "学校の料金表", noProgramme: "対応する入学時期と出願条件は別途確認してください。" }
    };
    const node = (tag, text, className) => { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; if (className) el.className = className; return el; };
    function receipt(host, school, city, months, language) {
        const c = copy[language] || copy.ru;
        host.replaceChildren(); host.classList.add("tuition-receipt");
        if (!school) { host.append(node("p", c.ready)); return; }
        const estimate = get(school.name, city, months);
        const name = root.JSGGuideCatalog.campusName(school, city);
        const money = value => new Intl.NumberFormat(language === "jp" ? "ja-JP" : language === "en" ? "en-US" : "ru-RU", { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(value);
        host.append(node("h3", name));
        if (estimate.status !== "estimate") {
            host.append(node("p", c.unknown));
            const link = node("a", c.website); link.href = root.JSGGuideCatalog.campusUrl(school, city); link.target = "_blank"; link.rel = "noopener noreferrer"; host.append(link); return;
        }
        host.append(node("p", estimate.firstYear ? c.firstYear : `${c.price} ${months} ${c.months}`));
        host.append(node("strong", `≈ ${estimate.low === estimate.high ? money(estimate.high) : `${money(estimate.low)} – ${money(estimate.high)}`}`, "tuition-amount"));
        host.append(node("p", c.caution, "tuition-caution"));
        for (const source of [...new Map(estimate.items.map(item => [item.source.url, item.source])).values()]) {
            const link = node("a", c.source, "tuition-source"); link.href = source.url; link.target = "_blank"; link.rel = "noopener noreferrer";
            host.append(link, node("small", `${c.checked}: ${source.checked} · ${source.edition ? `${c.edition} ${source.edition}` : `${c.coverage}: ${source.from} → ${source.until}`}`));
            if (source.edition) host.append(node("p", c.reference));
        }
        if (estimate.firstYear) host.append(node("p", c.period, "tuition-important"));
        if (estimate.low !== estimate.high) host.append(node("p", c.range));
        host.append(node("p", c.excludes));
        if (estimate.insurance) host.append(node("p", c.insurance));
        host.append(node("p", c.noProgramme));
    }
    function mount() {
        const host = document.getElementById("quickTuition"); if (!host) return;
        const catalog = root.JSGGuideCatalog;
        const schools = root.JSGStudyPlan.schools(catalog).filter(x => x.type === "language");
        const cities = [...new Set(schools.flatMap(x => catalog.schoolCities(x)))].sort();
        let city = "", schoolId = "", months = 12;
        const query = new URLSearchParams(root.location.search);
        let requestedSchool = schools.find(x => x.id === query.get("quickSchool"));
        if (cities.includes(query.get("quickCity"))) city = query.get("quickCity");
        if (schools.some(x => x.id === query.get("quickSchool") && catalog.schoolCities(x).includes(city))) schoolId = query.get("quickSchool");
        if (city) requestedSchool = null;
        if (durations.includes(Number(query.get("quickMonths")))) months = Number(query.get("quickMonths"));
        function render() {
            const focus = host.contains(document.activeElement) ? document.activeElement.id : "";
            const language = root.appI18n?.getLanguage?.() || "ru";
            const c = copy[language] || copy.ru;
            host.replaceChildren();
            const title = node("h2", c.title); title.id = "quickTuitionTitle"; host.setAttribute("aria-labelledby", title.id);
            host.append(title, node("p", c.intro));
            const fields = node("div", undefined, "quick-tuition-fields");
            const cityLabel = node("label", c.city); const citySelect = document.createElement("select"); citySelect.id = "quick-city";
            citySelect.append(new Option(c.chooseCity,"")); for (const value of cities) citySelect.append(new Option(value,value)); citySelect.value = city;
            citySelect.addEventListener("change", () => { city = citySelect.value; schoolId = requestedSchool && catalog.schoolCities(requestedSchool).includes(city) ? requestedSchool.id : ""; requestedSchool = null; render(); }); cityLabel.append(citySelect);
            const schoolLabel = node("label", c.school); const schoolSelect = document.createElement("select"); schoolSelect.id = "quick-school";
            schoolSelect.append(new Option(c.chooseSchool,""));
            for (const school of schools.filter(x => catalog.schoolCities(x).includes(city))) schoolSelect.append(new Option(catalog.campusName(school,city),school.id));
            schoolSelect.value = schoolId; schoolSelect.disabled = !city;
            schoolSelect.addEventListener("change", () => { schoolId = schoolSelect.value; render(); }); schoolLabel.append(schoolSelect); fields.append(cityLabel,schoolLabel); host.append(fields);
            const duration = node("fieldset", undefined, "quick-tuition-durations"); duration.append(node("legend",c.duration));
            for (const value of durations) {
                const button = node("button",`${value} ${c.months}`); button.type = "button"; button.id = `quick-months-${value}`; button.setAttribute("aria-pressed",String(months === value));
                button.addEventListener("click",() => { months = value; render(); }); duration.append(button);
            }
            host.append(duration);
            const result = node("div"); result.id = "quickTuitionResult"; result.setAttribute("aria-live","polite"); result.setAttribute("aria-atomic","true");
            receipt(result,schools.find(x => x.id === schoolId),city,months,language); host.append(result);
            const more = node("a",c.more); more.href = "#routeApp"; host.append(more);
            if (focus) document.getElementById(focus)?.focus({ preventScroll:true });
        }
        render(); root.addEventListener("languageChanged",render);
    }
    root.JSGTuitionEstimate = Object.freeze({ get, receipt, mount });
    if (typeof document !== "undefined") {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",mount,{ once:true }); else mount();
    }
})(globalThis);
