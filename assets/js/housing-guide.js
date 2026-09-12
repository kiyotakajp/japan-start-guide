(function (root) {
    "use strict";
    const copy = {
        ru: {
            title: "Сколько стоит жильё?", intro: "Выбери формат — посмотри ориентир и где искать. На одного человека; не бронирование.", city: "Город", months: "Срок, месяцев", choose: "Выбери город", types: ["Общежитие", "Шэрхаус", "Квартира"], details: "Стоимость и поиск жилья", none: "Проверенного примера цены для этого варианта пока нет. Запроси расчёт у школы или оператора; ниже можно ввести свою сумму.", from: "от", monthly: "Аренда / месяц", period: "Только аренда за {n} мес.", utilities: "Коммунальные и интернет / месяц", fees: "Разовые сборы и обустройство", deposit: "Возвращаемый депозит", unknown: "Уточнить", checked: "Источник проверен", source: "Цена и условия у источника ↗", stats: "Общий статистический ориентир", statsNote: "Расходы иностранных студентов, JASSO 2023. Это региональная статистика по разным видам жилья, не текущая цена квартиры в выбранном городе.", statisticMissing: "Для этой территории отдельный показатель JASSO здесь не указан — среднее другого региона не подставляем.", homes: "Ориентиры LIFULL HOME’S для 1R и 1K в указанной зоне, преимущественно в пределах 10 минут от станции. Это две средние величины, не диапазон всех объявлений. Управление домом и другие платежи не включены.", wards: "Разброс средних по районам из CHINTAI для студий 1R; не минимальная и максимальная цена квартир. Базовая выборка — дома не старше 20 лет, без управления домом и парковки.", yahoo: "Средняя аренда студий 1R в объявлениях Yahoo! Real Estate. Дополнительные платежи уточняй в конкретном объявлении.", room: "Пример отдельной комнаты, не средняя цена города. На момент проверки комната занята. У BORDERLESS HOUSE есть ограничения: 18–35 лет, один проживающий, минимум месяц; проверь требования и наличие мест.", school: "Начальная ставка ISI, не цена общежитий всего города. Категория комнаты, сборы, коммунальные и срок договора уточняются у школы. Не гарантирует проживание на весь выбранный срок.", notSchool: "Это пример ISI, а не общежитие твоей выбранной школы. Автоматически применять его нельзя.", onlyLower: "Цена «от» не задаёт верхнюю границу бюджета. Ниже введи подходящую тебе сумму после проверки условий.", search: "Где искать", operator: "Оператор · выбери нужный район и проверь условия", portal: "Каталог объявлений · условия зависят от арендодателя", safety: "Площадки для поиска, не гарантия каждого объявления. Проверь адрес, договор, получателя платежа, приём иностранцев и условия возврата до оплаты.", schoolSite: "Спросить о жилье у выбранной школы ↗", estimate: "Уточнить платежи и посчитать", calculation: "Расчёт жилья", incomplete: "Учтённая часть, не полный бюджет", total: "Потребуется за весь срок", upfront: "Первый месяц + сборы + депозит", formula: "Первый месяц уже входит в общий срок. Депозит включён в необходимую сумму один раз; возможный возврат не вычитается. Платежи при выезде и продлении добавь в разовые сборы. Это условный график, не счёт арендодателя.", utilitiesNote: "Пустое поле означает неизвестную сумму, не ноль. Введи 0 только если платёж отсутствует или уже включён. Коммунальные не прибавляй повторно к расходам на жизнь.", apply: "Использовать аренду в маршруте", confirm: "Подтвердить замену аренды", cancel: "Отмена", change: "Аренда в маршруте: {old} → {new} в месяц. Изменится также тип жилья. Остальные расходы останутся прежними.", transfer: "Переносится только аренда. Коммунальные учти в расходах на жизнь, а сборы и депозит — в разовых расходах, без повторного добавления.", applied: "Аренда обновлена. Проверь остальные расходы и сохрани маршрут в аккаунт.", openRoute: "Открыть маршрут и уточнить бюджет", invalid: "Введи целые неотрицательные суммы и срок от 1 до 72 месяцев.", travel: "Для короткой поездки цены долгосрочной аренды не подходят. Сравни отель или апартаменты по полной цене за свои даты.", tripLink: "Рассчитать поездку", stale: "Прошло больше 90 дней после проверки. Перепроверь цену у источника перед использованием."
        },
        en: {
            title: "What does housing cost?", intro: "Choose a housing type to see a reference and where to search. For one person; not a booking.", city: "City", months: "Stay in months", choose: "Choose a city", types: ["Student housing", "Share house", "Apartment"], details: "Housing costs and search", none: "No verified price example for this option yet. Request a quote from the school or operator, or enter your own figures below.", from: "from", monthly: "Rent / month", period: "Rent only for {n} months", utilities: "Utilities and internet / month", fees: "One-off charges and setup", deposit: "Refundable deposit", unknown: "Confirm amount", checked: "Source checked", source: "Source prices and terms ↗", stats: "General statistical reference", statsNote: "International student housing expenses, JASSO 2023. Regional data across housing types, not a current apartment quote for your city.", statisticMissing: "No separate JASSO figure is listed here for this area. Another region's average is not substituted.", homes: "LIFULL HOME’S reference averages for 1R and 1K in the named area, primarily within a 10-minute station walk. Two averages, not the spread of all listings. Building management and other charges excluded.", wards: "Spread of CHINTAI ward averages for 1R studios, not the cheapest and most expensive listings. Default sample: buildings up to 20 years old; management and parking excluded.", yahoo: "Average advertised 1R studio rent on Yahoo! Real Estate. Check additional charges in each listing.", room: "One private-room example, not a city average. Occupied when checked. BORDERLESS HOUSE restricts applications to individuals aged 18–35 staying at least one month; check eligibility and availability.", school: "ISI starting rate, not a citywide dormitory average. Confirm room category, fees, utilities and contract length with the school. The entire planned stay is not guaranteed.", notSchool: "This ISI example is not accommodation from your selected school. It cannot be applied automatically.", onlyLower: "A starting rate is not an upper budget limit. Enter a suitable amount below after checking the terms.", search: "Where to search", operator: "Operator · choose an area and check conditions", portal: "Listing portal · landlord-specific conditions", safety: "Search resources, not a guarantee of any listing. Verify the address, contract, payment recipient, foreign-resident eligibility and refund terms before paying.", schoolSite: "Ask your selected school about housing ↗", estimate: "Adjust charges and calculate", calculation: "Housing estimate", incomplete: "Known subtotal, not a full budget", total: "Funds needed for the entire stay", upfront: "First month + charges + deposit", formula: "The first month is already part of the full stay. The deposit is counted once in required funds; a possible refund is not deducted. Add exit and renewal charges to one-off costs. This is a planning schedule, not the landlord's invoice.", utilitiesNote: "Blank means unknown, not zero. Enter 0 only if a charge does not apply or is already included. Do not add utilities twice to living costs.", apply: "Use rent in my route", confirm: "Confirm rent replacement", cancel: "Cancel", change: "Route rent: {old} → {new} per month. Housing type also changes. All other costs stay unchanged.", transfer: "Only rent is transferred. Account for utilities in living costs, and fees and deposits in one-off costs, without adding them twice.", applied: "Rent updated. Review other costs and save the route to your account.", openRoute: "Open route and refine budget", invalid: "Enter non-negative whole amounts and a stay from 1 to 72 months.", travel: "Long-term rental rates are not suitable for a short trip. Compare hotels or apartments by the full price for your dates.", tripLink: "Estimate a trip", stale: "More than 90 days since the source check. Recheck the source price before using it."
        },
        jp: {
            title: "住居はいくらかかる？", intro: "住居の種類を選んで目安と検索先を確認。1人分の参考情報であり、予約ではありません。", city: "都市", months: "滞在月数", choose: "都市を選択", types: ["学生寮", "シェアハウス", "アパート"], details: "住居の費用と探し方", none: "この条件の確認済み料金例はまだありません。学校・運営者に見積を依頼するか、下に自分の金額を入力してください。", from: "最低", monthly: "月額家賃", period: "{n}か月分の家賃のみ", utilities: "月額光熱費・インターネット", fees: "一時費用・生活準備", deposit: "返還可能な敷金", unknown: "要確認", checked: "情報確認日", source: "情報源で料金・条件を確認 ↗", stats: "一般的な統計の目安", statsNote: "JASSO 2023年の留学生住居費。複数の住居形態を含む地域統計であり、選択都市の現在の物件価格ではありません。", statisticMissing: "この地域の個別のJASSO数値は未掲載です。他地域の平均を代入しません。", homes: "LIFULL HOME’Sの対象地域の1R・1Kの参考平均。主に駅徒歩10分以内が基準です。2つの平均であり、全物件の最安・最高ではありません。管理費等は含みません。", wards: "CHINTAIの各区の1R平均の幅であり、物件の最安・最高ではありません。標準条件は築20年以内、管理費・駐車場代を除きます。", yahoo: "Yahoo!不動産掲載の1R平均家賃。追加費用は各物件で確認してください。", room: "個室1室の例で、市全体の平均ではありません。確認時は満室。BORDERLESS HOUSEの申込条件は18〜35歳の単身者、最低1か月です。条件と空室を再確認してください。", school: "ISIの最低表示料金で、市内全寮の平均ではありません。部屋区分、諸費用、光熱費、契約期間は学校に確認。予定全期間の入居は保証されません。", notSchool: "これはISIの例で、選択した学校の寮ではありません。自動適用できません。", onlyLower: "最低料金は予算の上限ではありません。条件確認後、下に適切な金額を入力してください。", search: "住居の検索先", operator: "運営者 · 地域と条件を確認", portal: "物件ポータル · 貸主ごとの条件", safety: "検索先の紹介であり、個別物件の保証ではありません。支払い前に住所、契約、振込先、外国籍入居条件、返金条件を確認してください。", schoolSite: "選択した学校に住居を相談 ↗", estimate: "費用を調整して計算", calculation: "住居費の試算", incomplete: "判明分の小計・全額ではありません", total: "全期間に必要な資金", upfront: "初月＋諸費用＋敷金", formula: "初月は全期間に含まれます。敷金は必要資金に1回だけ計上し、返金見込は差し引きません。退去・更新費は一時費用に追加してください。計画用で、貸主の請求書ではありません。", utilitiesNote: "空欄は未確認であり、0ではありません。費用がない・既に含まれる場合のみ0を入力。光熱費を生活費に二重加算しないでください。", apply: "ルートの家賃に使う", confirm: "家賃の置換を確定", cancel: "キャンセル", change: "ルートの月額家賃：{old} → {new}。住居種類も変更されます。他の費用は変わりません。", transfer: "家賃のみ転記します。光熱費は生活費、諸費用・敷金は一時費用に、重複なく計上してください。", applied: "家賃を更新しました。他の費用を確認し、ルートをアカウントに保存してください。", openRoute: "ルートで予算を調整", invalid: "0以上の整数と1〜72か月の期間を入力してください。", travel: "短期旅行には長期賃貸の料金を使わず、ホテルなどを旅行日程の総額で比較してください。", tripLink: "旅行費用を計算", stale: "確認から90日以上経過しています。利用前に情報源で料金を再確認してください。"
        }
    };
    Object.assign(copy.ru, { management: "Сборы за обслуживание дома / месяц", draftNote: "Вспомогательный расчёт не сохраняется в аккаунт целиком. В маршрут переносится только аренда; остальные расходы уточняются отдельно." });
    Object.assign(copy.en, { management: "Building management / month", draftNote: "This comparison calculation is not saved to your account in full. Only rent transfers to the route; other costs must be adjusted separately." });
    Object.assign(copy.jp, { management: "月額管理費・共益費", draftNote: "この比較試算全体はアカウントに保存されません。家賃のみルートへ転記し、その他の費用は別途調整してください。" });
    const types = ["dorm", "share", "apartment"];
    const placeNames = { Chiba: ["Тиба", "Chiba", "千葉"], Saitama: ["Сайтама", "Saitama", "埼玉"], Hyogo: ["Хёго", "Hyogo", "兵庫"], Shiga: ["Сига", "Shiga", "滋賀"], Kinki: ["Кинки (Кансай)", "Kinki (Kansai)", "近畿"], Kanto: ["Канто", "Kanto", "関東"], Chubu: ["Тюбу", "Chubu", "中部"], Kyushu: ["Кюсю", "Kyushu", "九州"], Tohoku: ["Тохоку", "Tohoku", "東北"], Hokkaido: ["Хоккайдо", "Hokkaido", "北海道"], Chugoku: ["Тюгоку", "Chugoku", "中国地方"] };
    const el = (tag, value, cls) => { const e = document.createElement(tag); if (value !== undefined) e.textContent = value; if (cls) e.className = cls; return e; };
    const link = (label, url) => { const a = el("a", label); a.href = url; if (url.startsWith("https:")) { a.target = "_blank"; a.rel = "noopener noreferrer"; } return a; };
    function mount(host, initial) {
        let context = initial, selected = types.includes(initial.housing) ? initial.housing : "apartment", city = root.JSGHousingData.cityKey(initial.city), draft = {}, applied = false;
        host.classList.add("housing-guide");
        const c = copy[initial.language] || copy.ru;
        const money = value => value === null ? c.unknown : new Intl.NumberFormat(initial.language === "jp" ? "ja-JP" : initial.language === "en" ? "en-US" : "ru-RU", { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(value);
        const range = item => item.high === null ? `${c.from} ${money(item.low)}` : item.low === item.high ? money(item.low) : `${money(item.low)} – ${money(item.high)}`;
        const local = values => values[initial.language === "jp" ? 2 : initial.language === "en" ? 1 : 0];
        function draw() {
            const data = root.JSGHousingData.get(city, context.school?.name), item = data.examples.find(value => value.type === selected);
            host.replaceChildren();
            host.append(el("h3", c.title), el("p", c.intro, "housing-muted"));
            if (context.travel) { host.append(el("p", c.travel), link(c.tripLink, "travel.html#tripBudgetCalculator")); return; }
            const controls = el("div", undefined, "housing-controls");
            const cityLabel = el("label", c.city), picker = el("select"); picker.dataset.housingCity = "";
            for (const value of ["", ...root.JSGHousingData.cities]) { const option = el("option", value ? (Object.hasOwn(placeNames, value) ? local(placeNames[value]) : root.JSGGuideCatalog?.cityLabel(value, initial.language) || value) : c.choose); option.value = value; option.selected = city === value; picker.append(option); }
            // A route's city is authoritative: changing it happens in the route editor.
            picker.disabled = Boolean(root.JSGHousingData.cityKey(context.city));
            picker.addEventListener("change", () => { city = picker.value; draft = {}; draw(); host.querySelector("[data-housing-city]").focus(); });
            cityLabel.append(picker); controls.append(cityLabel); host.append(controls);
            if (!city) return;
            const tabs = el("div", undefined, "housing-types"); tabs.setAttribute("role", "group"); tabs.setAttribute("aria-label", c.details);
            types.forEach((type, i) => { const button = el("button"); button.type = "button"; button.dataset.housingType = type; button.setAttribute("aria-pressed", String(type === selected)); const example = data.examples.find(value => value.type === type && value.applicable); button.append(el("strong", c.types[i]), el("span", example ? range(example) : c.unknown)); button.addEventListener("click", () => { selected = type; draft = {}; applied = false; draw(); host.querySelector(`[data-housing-type="${type}"]`).focus(); }); tabs.append(button); });
            host.append(tabs);
            const detail = el("section", undefined, "housing-example"); detail.append(el("h4", c.types[types.indexOf(selected)]));
            const stale = item && Date.now() - Date.parse(item.checked + "T00:00:00Z") > 90 * 86400000;
            if (item) {
                detail.append(el("p", local(item.area), "housing-muted"), el("strong", range(item), "housing-price"), el("small", c.monthly));
                if (item.high !== null && Number.isInteger(Number(context.months)) && Number(context.months) > 0) detail.append(el("p", `${c.period.replace("{n}", context.months)}: ${range({ ...item, low: item.low * context.months, high: item.high * context.months })}`));
                detail.append(el("p", c[item.method], "housing-muted"));
                if (!item.applicable) detail.append(el("p", c.notSchool, "housing-warning"));
                if (item.high === null) detail.append(el("p", c.onlyLower, "housing-warning"));
                if (stale) detail.append(el("p", c.stale, "housing-warning"));
                detail.append(link(c.source, item.url), el("small", `${c.checked}: ${item.checked}`));
            } else detail.append(el("p", c.none));
            const dl = el("dl", undefined, "housing-cost-lines");
            for (const [title, value] of [[c.utilities, item?.utilities ?? null], [c.management, null], [c.fees, null], [c.deposit, null]]) { const row = el("div"); row.append(el("dt", title), el("dd", money(value))); dl.append(row); }
            detail.append(dl);
            if (selected === "dorm" && /^https:\/\//.test(context.school?.url || "")) detail.append(link(c.schoolSite, context.school.url));
            const details = el("details", undefined, "housing-calculator"); details.append(el("summary", c.estimate));
            const fields = el("div", undefined, "housing-fields"), inputs = {};
            const defaults = { months: context.months || 12, rent: item?.applicable && !stale ? item.high ?? "" : "", utilities: item?.applicable && !stale ? item.utilities ?? "" : "", management: "", fees: "", deposit: "" };
            for (const key of ["months", "rent", "utilities", "management", "fees", "deposit"]) {
                const label = el("label", key === "rent" ? c.monthly : c[key]), input = el("input"); input.type = "number"; input.min = key === "months" ? "1" : "0"; input.max = key === "months" ? "72" : "100000000"; input.step = "1"; input.inputMode = "numeric"; input.dataset.housingInput = key; input.placeholder = c.unknown; input.value = draft[key] ?? defaults[key];
                if (key === "months" && context.months) input.readOnly = true;
                inputs[key] = input; label.append(input); fields.append(label);
            }
            details.append(fields, el("p", c.utilitiesNote, "housing-muted"), el("p", c.draftNote, "housing-muted"));
            const totals = el("div", undefined, "housing-totals"); totals.setAttribute("role", "status"); details.append(totals, el("p", c.formula, "housing-muted"));
            const actions = el("div", undefined, "housing-actions"), confirm = el("div", undefined, "housing-confirm"); confirm.hidden = true;
            const status = el("p", applied ? c.applied : ""); status.setAttribute("role", "status");
            function refresh() {
                const values = Object.fromEntries(Object.entries(inputs).map(([key, field]) => [key, field.value]));
                Object.assign(draft, values);
                const valid = Object.values(inputs).every(field => field.value === "" ? !field.validity.badInput : field.validity.valid);
                for (const field of Object.values(inputs)) field.setAttribute("aria-invalid", String(!field.validity.valid));
                const result = valid ? root.JSGHousingData.calculate(values) : null;
                totals.replaceChildren();
                if (!result) totals.append(el("p", c.invalid));
                else { totals.append(el("span", result.complete ? c.total : c.incomplete), el("strong", money(result.subtotal)), el("p", `${c.upfront}: ${money(result.upfront)}`)); }
                return valid ? root.JSGHousingData.money(values.rent) : null;
            }
            Object.values(inputs).forEach(input => input.addEventListener("input", () => { confirm.hidden = true; status.textContent = ""; refresh(); }));
            refresh();
            if (context.onApply && city === root.JSGHousingData.cityKey(context.city)) {
                const use = el("button", c.apply, "btn btn-secondary"); use.type = "button"; use.dataset.housingApply = "";
                use.addEventListener("click", () => {
                    const rent = refresh(); if (rent === null) { details.open = true; inputs.rent.focus(); return; }
                    confirm.replaceChildren(); confirm.hidden = false;
                    confirm.append(el("p", c.change.replace("{old}", money(root.JSGHousingData.money(context.rent))).replace("{new}", money(rent))));
                    const yes = el("button", c.confirm, "btn btn-primary"), no = el("button", c.cancel, "btn btn-secondary"); yes.type = no.type = "button";
                    yes.addEventListener("click", () => { applied = true; context.onApply({ housing: selected, rent, reference: item?.applicable && !stale ? { id: item.id, rent } : null }); confirm.hidden = true; status.textContent = c.applied; use.focus(); });
                    no.addEventListener("click", () => { confirm.hidden = true; use.focus(); }); confirm.append(yes, no); yes.focus();
                }); actions.append(use, el("small", c.transfer));
            } else if (context.routeUrl) actions.append(link(c.openRoute, context.routeUrl));
            detail.append(details, actions, confirm, status); host.append(detail);
            const sources = el("details", undefined, "housing-statistic"); sources.append(el("summary", c.stats));
            if (data.statistic) { const s = data.statistic, place = Object.hasOwn(placeNames, s.area) ? local(placeNames[s.area]) : root.JSGGuideCatalog?.cityLabel(s.area, initial.language) || s.area; sources.append(el("p", `${place} · ${money(s.amount)} / ${initial.language === "jp" ? "月" : initial.language === "en" ? "month" : "мес."}`), el("p", c.statsNote), link("JASSO · 2023 ↗", s.url), el("small", `${c.checked}: ${s.checked}`)); }
            else sources.append(el("p", c.statisticMissing)); host.append(sources);
            const search = el("details", undefined, "housing-search"); search.append(el("summary", c.search));
            const links = [...data.platforms]; if (item) links.unshift({ name: new URL(item.url).hostname.replace(/^www\./, ""), url: item.url, kind: item.method === "room" || item.method === "school" ? "operator" : "portal" });
            for (const platform of links) { const row = el("div", undefined, "housing-provider"); row.append(link(`${platform.name} ↗`, platform.url), el("small", c[platform.kind])); search.append(row); }
            if (!links.length) search.append(link("LIFULL HOME’S ↗", "https://www.homes.co.jp/chintai/"));
            search.append(el("p", c.safety, "housing-muted")); host.append(search);
        }
        draw();
        return { update(next) {
            const previous = context; context = { ...context, ...next };
            const typeChanged = next.housing !== undefined && next.housing !== previous.housing && next.housing !== selected;
            if (typeChanged && types.includes(next.housing)) selected = next.housing;
            if (next.city !== undefined && root.JSGHousingData.cityKey(next.city) !== city || next.school?.name !== undefined && next.school.name !== previous.school?.name || next.months !== undefined && next.months !== previous.months || typeChanged) {
                city = root.JSGHousingData.cityKey(context.city); draft = {}; draw();
            }
        } };
    }
    root.JSGHousingGuide = Object.freeze({ mount });
})(globalThis);
