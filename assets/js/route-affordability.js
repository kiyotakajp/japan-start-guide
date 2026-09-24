/* Optional counterfactuals. No writes until an explicit confirmation; no invented fees. */
(function (root) {
    "use strict";
    const clone = value => JSON.parse(JSON.stringify(value));
    const moneyValue = value => typeof value === "number" && Number.isFinite(value) && value >= 0;
    const copy = {
        ru: {
            title: "Как сделать план доступнее?", intro: "Сравни варианты без изменения маршрута. Срок учёбы и её тип остаются прежними.",
            scope: "Сравнивается первый учебный этап, не весь дальнейший путь. Меньшая цена не означает, что программа подойдёт или есть свободные места.",
            same: "Остаться в своём городе", city: "Рассмотреть другой город", later: "Дать себе больше времени",
            tuition: "Учёба за выбранный срок", rent: "Аренда за выбранный срок", combined: "Учёба + аренда за выбранный срок", monthly: "Откладывать в месяц",
            before: "Сейчас", after: "В этом варианте", difference: "Разница по этим расходам", lower: "Меньше откладывать в месяц", period: "мес.",
            school: "Школа", location: "Город", housing: "Жильё", start: "Месяц приезда", rentMonth: "Аренда / месяц", unknown: "Уточнить",
            inspect: "Посмотреть изменения", confirm: "Применить к черновику", cancel: "Оставить как есть", review: "Что изменится в плане",
            local: "Изменится только черновик. Сохранённый маршрут в кабинете обновится лишь после нажатия «Сохранить в кабинет».",
            feeNote: "Сопоставлены только учебные суммы из каталога. Дополнительные сборы и условия поступления уточни у школы; они могут уменьшить разницу.",
            cityNote: "Жильё — средняя аренда по региону из JASSO 2023, не цена квартиры в этом городе. Перелёт, обустройство и сборы новой школы потребуют нового расчёта.",
            housingNote: "Сравнивается только аренда. Коммунальные, интернет, депозит, транспорт и разовые сборы могут отличаться. Наличие жилья не подтверждено.",
            laterNote: "Это не скидка: расчёт накоплений использует прежний бюджет без роста цен. Новый набор и тарифы нужно подтвердить; после переноса стоимость пересчитается.",
            resets: "Связанные с прежними условиями суммы будут очищены, а не перенесены как подтверждённые.",
            resetList: "Уточнить заново", flight: "перелёт", setup: "документы и обустройство", extras: "дополнительные сборы школы", transition: "расходы перехода ко второму этапу",
            firstYear: "Есть тариф первого года: он не подтверждает наличие отдельного курса на 12 месяцев. Срок программы уточни у школы.",
            retained: "Расходы на жизнь, твои средства, резерв и длительность не меняем. Проверь их применимость к новым условиям.",
            source: "Источник и условия", statistic: "Средняя аренда: {area}, {year} год", checked: "Источник проверен", reference: "Справочный тариф · набор и цену уточнить",
            emptySame: "Более дешёвого сопоставимого варианта в этом городе пока нет в наших данных.", emptyCity: "Не хватает сопоставимых тарифов или твоей суммы аренды для предложения другого города.",
            emptyLater: "Для расчёта накоплений нужны полный бюджет, твои средства и будущая дата. Если есть второй учебный этап, даты лучше менять вместе.",
            empty: "Пока недостаточно данных для подходящего варианта. Уточни расходы в своём плане — подсказки обновятся.",
            changed: "План изменился. Посмотри обновлённые варианты ещё раз.", applied: "Вариант применён к черновику. Проверь обновлённые суммы и сохрани маршрут, когда будешь готов.",
            types: { dorm: "Общежитие", share: "Шэрхаус", apartment: "Квартира", other: "Тип жилья ещё уточняется" }
        },
        en: {
            title: "How can I make this plan more affordable?", intro: "Compare options without changing your route. Study duration and institution type stay the same.",
            scope: "This compares the first study stage, not your entire future journey. Lower fees do not confirm suitability or available places.",
            same: "Stay in your city", city: "Consider another city", later: "Give yourself more time",
            tuition: "Study fees for your stay", rent: "Rent for your stay", combined: "Study fees + rent for your stay", monthly: "Save per month",
            before: "Current plan", after: "This option", difference: "Difference in these costs", lower: "Less to save per month", period: "months",
            school: "School", location: "City", housing: "Housing", start: "Arrival month", rentMonth: "Monthly rent", unknown: "Confirm amount",
            inspect: "Review changes", confirm: "Apply to draft", cancel: "Keep my current plan", review: "What will change",
            local: "Only your draft changes. The route in your account updates only when you choose Save to account.",
            feeNote: "Only catalogue study fees are compared. Confirm extra charges and admission conditions; they may reduce the difference.",
            cityNote: "Rent uses the JASSO 2023 regional average, not a quote for this city. Flights, setup and the new school's extra fees need recalculation.",
            housingNote: "Only rent is compared. Utilities, internet, deposits, transport and one-off charges may differ. Availability is not confirmed.",
            laterNote: "This is not a discount: savings use your current budget without inflation. Confirm the new intake and fees; moving the date recalculates tuition.",
            resets: "Amounts tied to the old conditions will be cleared, not carried over as confirmed costs.",
            resetList: "Confirm again", flight: "flights", setup: "documents and setup", extras: "extra school fees", transition: "transition to the second stage",
            firstYear: "A first-year fee is involved; it does not confirm a standalone 12-month course. Check the full programme length.",
            retained: "Living costs, available funds, contingency and duration stay unchanged. Check that they still fit the new conditions.",
            source: "Source and conditions", statistic: "Average rent: {area}, {year}", checked: "Source checked", reference: "Reference fees · confirm intake and price",
            emptySame: "Our data has no cheaper comparable option in this city yet.", emptyCity: "Comparable fees or your current rent are missing, so another city cannot be suggested reliably.",
            emptyLater: "This needs complete costs, available funds and a future date. If you have a second study stage, adjust both dates together.",
            empty: "There is not enough information for a suitable option yet. Refine your costs to update the suggestions.",
            changed: "Your plan changed. Review the updated options again.", applied: "Applied to your draft. Review the new amounts and save your route when ready.",
            types: { dorm: "Dormitory", share: "Share house", apartment: "Apartment", other: "Housing type to confirm" }
        },
        jp: {
            title: "予算に近づける方法は？", intro: "元のルートを変えずに候補を比較できます。留学期間と学校の種類は変えません。",
            scope: "最初の留学段階を比較します。その後の進路全体ではありません。安い料金でも、適性や空き状況は保証されません。",
            same: "同じ都市に滞在", city: "別の都市を検討", later: "準備期間を長くする",
            tuition: "選択期間の学費", rent: "選択期間の家賃", combined: "選択期間の学費＋家賃", monthly: "毎月の貯蓄目標",
            before: "現在", after: "この候補", difference: "比較した費用の差", lower: "毎月の貯蓄目標の減少", period: "か月",
            school: "学校", location: "都市", housing: "住居", start: "来日予定月", rentMonth: "月額家賃", unknown: "要確認",
            inspect: "変更内容を見る", confirm: "下書きに適用", cancel: "今のプランを維持", review: "変更される内容",
            local: "下書きのみ変更します。アカウント内のルートは、保存ボタンを押すまで更新されません。",
            feeNote: "カタログの学費のみを比較しています。追加費用・入学条件は学校に確認してください。費用差が小さくなる場合があります。",
            cityNote: "家賃はJASSO 2023年調査の地域平均で、この都市の物件価格ではありません。航空券・初期費用・新しい学校の追加費用は再確認が必要です。",
            housingNote: "家賃のみの比較です。光熱費・通信費・敷金・交通費・初期費用は異なる場合があります。空室は未確認です。",
            laterNote: "値引きではありません。貯蓄額は現在の予算を使い、物価上昇を含みません。新しい入学時期と学費は要確認です。日程変更後に学費を再計算します。",
            resets: "以前の条件に紐づく金額は、確認済みとして引き継がず未入力に戻します。",
            resetList: "再確認が必要", flight: "航空券", setup: "書類・初期費用", extras: "学校の追加費用", transition: "第2段階への移行費用",
            firstYear: "初年度料金を含みます。独立した12か月コースの存在は保証しません。プログラム全期間は学校に確認してください。",
            retained: "生活費・手元資金・予備費・期間は変更しません。新しい条件でも適切か確認してください。",
            source: "出典・条件", statistic: "平均家賃：{area}、{year}年", checked: "出典確認日", reference: "参考料金・入学時期と料金は要確認",
            emptySame: "この都市では、比較可能でより安い候補がまだありません。", emptyCity: "比較可能な学費または現在の家賃が不足しているため、別都市を提案できません。",
            emptyLater: "費用総額・手元資金・将来の日程が必要です。次の留学段階がある場合は両方の日程を調整してください。",
            empty: "候補の提案に必要な情報が不足しています。費用を入力すると提案を更新します。",
            changed: "プランが変更されました。新しい候補を確認してください。", applied: "下書きに適用しました。新しい金額を確認してからルートを保存してください。",
            types: { dorm: "寮", share: "シェアハウス", apartment: "アパート", other: "住居タイプ未定" }
        }
    };
    function feeState(state, school, city) {
        const options = root.JSGSchoolFees.list(school.name, city);
        const next = { ...clone(state), school: school.id, city, confirmed: true, tuition: null, feeMode: "official", feeVersion: "" };
        next.feeOption = options.find(option => root.JSGSchoolFees.quote(school.name, { ...next, feeOption: option.id }).status === "available")?.id || options[0]?.id || "";
        const quote = root.JSGSchoolFees.quote(school.name, next);
        if (quote.status === "available") { next.tuition = quote.total; next.feeVersion = quote.version; }
        next.budgetOptions = { ...next.budgetOptions, extras: null };
        return next;
    }
    function model(state, now = new Date()) {
        const list = root.JSGStudyPlan.schools(root.JSGGuideCatalog);
        const school = list.find(item => item.id === state?.school && root.JSGStudyPlan.cities(item).includes(state.city));
        const baseline = school && state.confirmed ? root.JSGRouteBudget.calculate(state, school, now) : null;
        if (!baseline) return { candidates: [], reasons: ["empty"], ready: false };
        const candidates = [], same = [], elsewhere = [];
        const fee = baseline.tuition, validFee = moneyValue(fee.low) && moneyValue(fee.high);
        const candidate = (kind, next, metric, before, after, extra) => {
            // Disjoint ranges only: do not call overlapping or unknown prices a saving.
            const low = before.low - after.high, high = before.high - after.low;
            if (!moneyValue(low) || low <= 0 || !moneyValue(high)) return null;
            return { kind, next, metric, before, after, low, high, ...extra };
        };
        for (const item of list.filter(item => item.type === school.type)) {
            for (const city of root.JSGStudyPlan.cities(item)) {
                if (item.id === school.id && city === state.city) continue;
                const next = feeState(state, item, city), quote = root.JSGRouteBudget.calculate(next, item, now)?.tuition;
                if (!validFee || !quote || !moneyValue(quote.low) || !moneyValue(quote.high)) continue;
                const source = quote.sources;
                if (city === state.city) {
                    next.housingReference = null;
                    // A room offered by the old school is not a quote from the new one.
                    if (state.housing === "dorm") next.rent = null;
                    const value = candidate("same", next, "tuition", fee, quote, { change: "school", sources: source, reference: quote.status !== "official" });
                    if (value) same.push(value);
                } else {
                    const statistic = root.JSGHousingData?.get(city).statistic;
                    if (!statistic || !moneyValue(state.rent)) continue;
                    next.rent = statistic.amount; next.housing = "other"; next.housingReference = null;
                    next.flight = null; next.setup = null;
                    if (next.continuation?.enabled) next.continuation.transition = null;
                    const before = { low: fee.low + state.rent * state.months, high: fee.high + state.rent * state.months };
                    const after = { low: quote.low + next.rent * state.months, high: quote.high + next.rent * state.months };
                    const value = candidate("city", next, "combined", before, after, { change: "city", sources: [...source, statistic], statistic, reference: quote.status !== "official" });
                    if (value) elsewhere.push(value);
                }
            }
        }
        if (moneyValue(state.rent)) {
            for (const item of root.JSGHousingData?.get(state.city, school.name).examples || []) {
                if (!item.applicable || !moneyValue(item.high) || item.high >= state.rent) continue;
                const next = clone(state); next.rent = item.high; next.housing = item.type; next.setup = null;
                next.housingReference = root.JSGHousingData.reference({ id: item.id, rent: next.rent }, next);
                const value = candidate("same", next, "rent", { low: state.rent * state.months, high: state.rent * state.months }, { low: item.high * state.months, high: item.high * state.months }, { change: "housing", sources: [item], housingExample: item });
                if (value) same.push(value);
            }
        }
        const best = values => values.sort((a, b) => b.low - a.low || a.next.school.localeCompare(b.next.school))[0];
        if (same.length) candidates.push(best(same));
        if (elsewhere.length) candidates.push(best(elsewhere));
        // Twelve months preserves the month of intake. It does not promise an intake.
        const later = clone(state), year = Number(state.start.slice(0, 4)) + 1;
        if (baseline.complete && baseline.monthsLeft > 0 && baseline.gap > 0 && !state.continuation?.enabled && year <= 2099) {
            later.start = `${year}${state.start.slice(4)}`;
            const next = feeState(later, school, state.city);
            const after = Math.ceil(baseline.gap / (baseline.monthsLeft + 12));
            const value = candidate("later", next, "monthly", { low: baseline.monthlySavings, high: baseline.monthlySavings }, { low: after, high: after }, { change: "start", sources: [] });
            if (value) candidates.push(value);
        }
        return { candidates, ready: true, reasons: [!same.length && "emptySame", !elsewhere.length && "emptyCity", !candidates.some(item => item.kind === "later") && "emptyLater"].filter(Boolean) };
    }
    const node = (tag, text, cls) => { const element = document.createElement(tag); if (text !== undefined) element.textContent = text; if (cls) element.className = cls; return element; };
    function mount(getState, language, apply, busy = () => false) {
        const c = copy[language] || copy.ru;
        const section = node("section", undefined, "route-affordability");
        const toggle = node("button", c.title, "afford-toggle"); toggle.type = "button"; toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-controls", "afford-options");
        const panel = node("div", undefined, "afford-panel"); panel.id = "afford-options"; panel.hidden = true;
        section.append(toggle, panel);
        const locale = language === "jp" ? "ja-JP" : language === "en" ? "en-US" : "ru-RU";
        const money = value => moneyValue(value) ? new Intl.NumberFormat(locale, { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(value) : c.unknown;
        const range = pair => pair.low === pair.high ? money(pair.high) : `${money(pair.low)} – ${money(pair.high)}`;
        const city = value => root.JSGGuideCatalog.cityLabel(value, language) || value;
        const schoolName = state => { const school = root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(item => item.id === state.school); return school ? root.JSGGuideCatalog.campusName(school, state.city) : c.unknown; };
        const month = value => new Intl.DateTimeFormat(locale, { year: "numeric", month: "long" }).format(new Date(`${value}-01T12:00:00`));
        let signature = "", review = null;
        function render() {
            const current = getState(), result = model(current);
            signature = JSON.stringify(current); review = null;
            panel.replaceChildren(node("p", c.intro, "afford-intro"), node("p", c.scope, "afford-note"));
            const grid = node("div", undefined, "afford-grid"); panel.append(grid);
            for (const item of result.candidates) {
                const card = node("article", undefined, "afford-card"); card.dataset.affordKind = item.kind;
                card.append(node("span", c[item.kind], "afford-kicker"));
                const name = item.kind === "later" ? month(item.next.start) : item.change === "housing" ? c.types[item.next.housing] : schoolName(item.next);
                card.append(node("h3", name), node("p", `${city(item.next.city)} · ${item.next.months} ${c.period}`, "afford-place"));
                card.append(node("p", c[item.metric], "afford-metric"));
                const amounts = node("dl", undefined, "afford-amounts");
                for (const [key, amount] of [["before", item.before], ["after", item.after]]) { const row = node("div"), value = node("dd"); value.append(node("span", range(amount))); row.append(node("dt", c[key]), value); amounts.append(row); }
                card.append(amounts, node("p", `${c[item.kind === "later" ? "lower" : "difference"]}: ${range(item)}`, "afford-saving"));
                const note = item.kind === "later" ? "laterNote" : item.kind === "city" ? "cityNote" : item.change === "housing" ? "housingNote" : "feeNote";
                card.append(node("p", c[note], "afford-note"));
                const details = node("details", undefined, "afford-sources"); details.append(node("summary", c.source));
                if (item.reference) details.append(node("p", c.reference));
                if (item.metric !== "rent" && item.kind !== "later") {
                    const selectedSchool = root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(school => school.id === item.next.school);
                    if (root.JSGTuitionEstimate.get(selectedSchool.name, item.next.city, item.next.months).firstYear) card.append(node("p", c.firstYear, "afford-note"));
                }
                if (item.statistic) details.append(node("p", c.statistic.replace("{area}", language === "jp" ? item.statistic.ja : item.statistic.area).replace("{year}", item.statistic.year)));
                if (item.housingExample) details.append(node("p", item.housingExample.area[language === "jp" ? 2 : language === "en" ? 1 : 0]));
                for (const source of item.sources) {
                    if (!/^https:\/\//.test(source.url)) continue;
                    const link = node("a", c.source); link.href = source.url; link.target = "_blank"; link.rel = "noopener noreferrer"; details.append(link);
                    if (source.checked) details.append(node("small", `${c.checked}: ${source.checked}`));
                }
                if (item.sources.length) card.append(details);
                const button = node("button", c.inspect, "btn btn-secondary afford-review"); button.type = "button"; button.disabled = busy();
                button.addEventListener("click", () => {
                    if (busy()) return;
                    if (signature !== JSON.stringify(getState())) { render(); return; }
                    review?.remove();
                    review = node("section", undefined, "afford-confirm"); review.tabIndex = -1; review.setAttribute("aria-label", c.review);
                    review.append(node("h3", c.review));
                    const changes = node("dl", undefined, "afford-changes");
                    const fields = [["school", schoolName], ["location", s => city(s.city)], ["housing", s => c.types[s.housing]], ["start", s => month(s.start)], ["rentMonth", s => money(s.rent)]];
                    for (const [key, format] of fields) {
                        const from = format(current), to = format(item.next); if (from === to) continue;
                        const row = node("div"); row.append(node("dt", c[key]), node("dd", `${from} → ${to}`)); changes.append(row);
                    }
                    const resetFields = ["flight", "setup"].filter(key => item.next[key] === null && current[key] !== null).map(key => c[key]);
                    if (item.next.rent === null && current.rent !== null) resetFields.push(c.rentMonth);
                    if (item.next.budgetOptions?.extras === null && current.budgetOptions?.extras != null) resetFields.push(c.extras);
                    if (item.next.continuation?.enabled && item.next.continuation.transition === null && current.continuation?.transition != null) resetFields.push(c.transition);
                    review.append(changes, node("p", c[note]), node("p", c.resets));
                    if (resetFields.length) review.append(node("p", `${c.resetList}: ${resetFields.join(" · ")}.`));
                    review.append(node("p", c.retained), node("p", c.local, "afford-note"));
                    const actions = node("div", undefined, "afford-actions"), confirm = node("button", c.confirm, "btn btn-primary"), cancel = node("button", c.cancel, "btn btn-secondary");
                    confirm.type = cancel.type = "button";
                    confirm.addEventListener("click", () => {
                        if (busy()) return;
                        if (signature !== JSON.stringify(getState())) { render(); panel.prepend(node("p", c.changed)); return; }
                        // Rebuild from source-controlled data rather than trusting rendered amounts.
                        const fresh = model(getState()).candidates.find(value => value.kind === item.kind && JSON.stringify(value.next) === JSON.stringify(item.next));
                        if (!fresh) { render(); return; }
                        apply(clone(fresh.next), c.applied);
                    });
                    cancel.addEventListener("click", () => { review.remove(); review = null; button.focus(); });
                    review.addEventListener("keydown", event => { if (event.key === "Escape") { event.preventDefault(); cancel.click(); } });
                    actions.append(confirm, cancel); review.append(actions); panel.append(review); review.focus(); review.scrollIntoView({ block: "nearest", behavior: "auto" });
                });
                card.append(button); grid.append(card);
            }
            if (!result.candidates.length) panel.append(node("p", c.empty));
            if (result.reasons.length) { const notes = node("ul", undefined, "afford-empty"); for (const key of result.reasons.filter(key => key !== "empty")) notes.append(node("li", c[key])); panel.append(notes); }
        }
        toggle.addEventListener("click", () => { if (busy()) return; panel.hidden = !panel.hidden; toggle.setAttribute("aria-expanded", String(!panel.hidden)); if (!panel.hidden) render(); });
        return { section, update() { section.hidden = !getState()?.confirmed; if (!panel.hidden && signature !== JSON.stringify(getState())) render(); for (const button of section.querySelectorAll("button")) button.disabled = busy(); } };
    }
    root.JSGRouteAffordability = Object.freeze({ model, mount });
})(globalThis);
