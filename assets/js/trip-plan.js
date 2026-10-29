(function (root) {
    "use strict";
    const copy = {
        ru: {
            title: "Твоя поездка в Японию", settings: "Поездка и расходы", plan: "Мой план", next: "Посмотреть и сохранить план", edit: "Изменить поездку", print: "Распечатать план / PDF", select: "Уточнить", city: "Основной город", route: "Идея маршрута", custom: "Соберу свой маршрут", recommended: "Маршрут предложен по твоим ответам. Можно выбрать другой или составить свой. Его справочная цена не прибавляется к расчёту ниже.", month: "Месяц из анкеты", days: "Дней в Японии", people: "Путешественников", start: "Первый день в Японии", end: "Последний день в Японии", dates: "Если точные даты пока неизвестны, считаем по длительности из анкеты. При выборе первого дня предложим последний — его можно изменить.", country: "Откуда летишь · страна / регион", origin: "Город вылета", arrival: "Аэропорт / город прилёта", arrivalNote: "Для Киото и Нары предложен прилёт в Осаку. Это не изменение города поездки; аэропорт можно поменять.", housing: "Жильё", style: "Уровень расходов", transport: "Передвижение", reserve: "Запас на человека, ¥", other: "Дополнительные расходы на человека, ¥", otherNote: "Виза, багаж или другие неучтённые расходы. Если их нет — укажи 0. Пустое поле означает «уточнить», а не ноль.", funds: "Доступный бюджет на человека, ¥", flightMode: "Как считать перелёт", flight: "Перелёт туда-обратно на человека, ¥", optional: "Настроить расходы подробнее", total: "Ориентир на всю поездку", partial: "Известная часть · расчёт неполный", unknown: "Уточнить", breakdown: "Из чего складывается сумма", person: "На человека", duration: "дн.", nights: "ночей", group: "чел.", shortfall: "До верхней границы ориентира не хватает", enough: "Указанный бюджет покрывает верхнюю границу ориентира.", available: "Доступно на всех", estimate: "Это справочная модель сайта, не актуальные предложения и не бронь. Перед оплатой проверь билеты, жильё и стоимость услуг на свои даты.", assumptions: "Жильё и еда оцениваются по основному городу: в других точках маршрута цены могут отличаться. Проживание — на человека за ночь, без скидок за общий номер или детей. Связь, страховка и запас считаются отдельно.", pending: "Нужно уточнить", invalid: "Исправь даты или число дней: поездка должна занимать от 1 до 60 дней, возвращение — не раньше приезда.", invalidField: "Исправь отмеченное поле перед сохранением.", itinerary: "План по дням", routeLink: "Открыть маршрут и советы", tasks: "Перед поездкой", saved: "Изменения пока в этом браузере. Сохрани план в кабинет, чтобы открыть его с другого устройства.", storage: "Не удалось сохранить черновик в браузере. Не закрывай страницу до сохранения в кабинет.", saveDone: "Поездка, расчёт и пять задач сохранены в кабинет.", summaryTitle: "Поездка, расходы и подготовка", missing: { flight: "перелёт", stay: "жильё", food: "еда", transport: "транспорт", activities: "места и билеты", extras: "связь и страховка", reserve: "запас", other: "дополнительные расходы" },
            labels: { flight: "Перелёт туда-обратно", stay: "Проживание", food: "Еда", transport: "Транспорт", activities: "Места и билеты", extras: "Связь и страховка", reserve: "Запас", other: "Дополнительные расходы" },
            warnings: { datesPending: "Точные даты ещё не выбраны: сумма рассчитана по числу дней, без календарной поправки на сезон.", peoplePending: "Укажи число путешественников — состав группы не определяем за тебя.", cityPending: "Выбери город для оценки проживания и еды.", durationMismatch: "Длительность идеи маршрута отличается от поездки. Все расходы рассчитаны на твои дни; план по дням нужно адаптировать.", cityMismatch: "Идея маршрута не включает выбранный город. Выбери другую идею или составь свой маршрут.", seasonMismatch: "Сезон идеи маршрута не совпадает с выбранным месяцем. Проверь её уместность или выбери другую." },
            housingOptions: { hostel: "Хостел / капсула", business: "Бизнес-отель", comfort: "Отель комфорт", free: "Есть бесплатное жильё" }, styleOptions: { economy: "Экономно", standard: "Обычно", comfort: "Комфортно" }, transportOptions: { onecity: "Один город", regional: "Соседние города", wide: "Дальние переезды" }, flightOptions: { estimate: "По справочной модели", manual: "Введу найденную стоимость", none: "Перелёт не нужен" },
            taskList: ["Проверить паспорт и условия въезда для своего гражданства", "Проверить и купить билеты на выбранные даты", "Подтвердить жильё на все ночи поездки", "Уточнить переезды и часы работы мест маршрута", "Подготовить страховку, связь и резерв денег"]
        },
        en: {
            title: "Your trip to Japan", settings: "Trip and costs", plan: "My plan", next: "Review and save my plan", edit: "Edit trip", print: "Print plan / PDF", select: "To confirm", city: "Main city", route: "Route idea", custom: "Build my own route", recommended: "This route is suggested from your answers. Choose another or build your own. Its catalogue price is not added to the breakdown below.", month: "Month from your answers", days: "Days in Japan", people: "Travelers", start: "First day in Japan", end: "Last day in Japan", dates: "Without exact dates, we use your chosen duration. Choosing the first day suggests a last day; you can change it.", country: "Departure country / region", origin: "Departure city", arrival: "Arrival airport / city", arrivalNote: "Osaka is suggested for Kyoto and Nara. Your destination city stays unchanged; you can change the airport.", housing: "Accommodation", style: "Spending level", transport: "Getting around", reserve: "Contingency per person, ¥", other: "Additional costs per person, ¥", otherNote: "Visa, luggage or other unlisted costs. Enter 0 if none apply. A blank field means unknown, not zero.", funds: "Available budget per person, ¥", flightMode: "Flight estimate", flight: "Return flight per person, ¥", optional: "Refine the cost assumptions", total: "Estimated whole-trip cost", partial: "Known costs · incomplete estimate", unknown: "To confirm", breakdown: "Cost breakdown", person: "Per person", duration: "days", nights: "nights", group: "people", shortfall: "Shortfall against the upper estimate", enough: "Your budget covers the upper estimate.", available: "Available for everyone", estimate: "These are site planning assumptions, not live offers or a booking. Confirm flights, accommodation and services for your dates before paying.", assumptions: "Accommodation and food use the main city's assumptions; prices elsewhere on the route may differ. Accommodation is per person per night, without shared-room or child discounts. Connectivity, insurance and contingency are separate.", pending: "Still to confirm", invalid: "Correct the dates or duration: 1–60 days, with the last day no earlier than arrival.", invalidField: "Correct the highlighted field before saving.", itinerary: "Day-by-day idea", routeLink: "Open route and tips", tasks: "Before departure", saved: "Changes are only in this browser. Save to your account to open the plan on another device.", storage: "The browser draft could not be saved. Keep this page open until you save to your account.", saveDone: "Trip, estimate and five tasks saved to your account.", summaryTitle: "Trip, costs and preparation", missing: { flight: "flights", stay: "accommodation", food: "food", transport: "transport", activities: "sights and tickets", extras: "connectivity and insurance", reserve: "contingency", other: "additional costs" },
            labels: { flight: "Return flights", stay: "Accommodation", food: "Food", transport: "Transport", activities: "Sights and tickets", extras: "Connectivity and insurance", reserve: "Contingency", other: "Additional costs" },
            warnings: { datesPending: "Exact dates are not selected. The estimate uses the number of days, without a calendar-based seasonal adjustment.", peoplePending: "Confirm the number of travelers; we do not infer your group size.", cityPending: "Choose a city to estimate accommodation and food.", durationMismatch: "The route idea has a different length. Costs cover all your days; adapt the day-by-day plan.", cityMismatch: "This route idea does not include your city. Choose another idea or build your own route.", seasonMismatch: "The route idea's season does not match your month. Check its suitability or choose another." },
            housingOptions: { hostel: "Hostel / capsule", business: "Business hotel", comfort: "Comfort hotel", free: "Free accommodation arranged" }, styleOptions: { economy: "Economy", standard: "Standard", comfort: "Comfort" }, transportOptions: { onecity: "One city", regional: "Nearby cities", wide: "Long-distance travel" }, flightOptions: { estimate: "Use planning assumptions", manual: "Enter a price I found", none: "No flights needed" },
            taskList: ["Check your passport and entry conditions for your nationality", "Check and book tickets for your dates", "Confirm accommodation for every night", "Check transfers and opening hours on your route", "Prepare insurance, connectivity and contingency funds"]
        },
        jp: {
            title: "日本旅行のプラン", settings: "日程と費用", plan: "マイプラン", next: "プランを確認して保存", edit: "旅行を変更", print: "プランを印刷・PDF保存", select: "要確認", city: "主な滞在都市", route: "ルート案", custom: "自分でルートを作る", recommended: "回答に基づくルート案です。別の案や自分のルートを選べます。カタログの料金を下の内訳に重ねて加算しません。", month: "回答した旅行月", days: "日本滞在日数", people: "人数", start: "日本滞在の初日", end: "日本滞在の最終日", dates: "日付が未定なら回答した日数で計算します。初日を選ぶと最終日の候補が入ります。変更できます。", country: "出発国・地域", origin: "出発都市", arrival: "到着空港・都市", arrivalNote: "京都・奈良には大阪到着を提案しています。旅行先の都市は変更されません。空港は変更できます。", housing: "宿泊", style: "支出の水準", transport: "移動範囲", reserve: "1人分の予備費・円", other: "1人分の追加費用・円", otherNote: "査証・荷物など未計上の費用。不要なら0を入力。空欄は不明であり、0円ではありません。", funds: "1人分の手元予算・円", flightMode: "航空券の計算方法", flight: "1人分の往復航空券・円", optional: "費用の条件を調整", total: "旅行全体の概算", partial: "判明分・未完成の試算", unknown: "要確認", breakdown: "費用の内訳", person: "1人あたり", duration: "日", nights: "泊", group: "人", shortfall: "概算上限に対する不足額", enough: "手元予算は概算の上限を満たしています。", available: "全員分の手元予算", estimate: "サイトの参考モデルであり、最新の販売価格や予約ではありません。支払い前に日程に合う航空券・宿泊・各サービスの料金を確認してください。", assumptions: "宿泊と食費は主な滞在都市の参考値で、他の訪問先の料金は異なる場合があります。宿泊は1人1泊で計算し、相部屋・子ども割引は含みません。通信・保険・予備費は別項目です。", pending: "確認が必要な項目", invalid: "日付と日数を修正してください。1〜60日間で、最終日は初日以降です。", invalidField: "保存前に強調された入力欄を修正してください。", itinerary: "日ごとのルート案", routeLink: "ルートとヒントを見る", tasks: "出発前の準備", saved: "変更はこのブラウザー内だけにあります。別の端末で開くにはアカウントに保存してください。", storage: "ブラウザーに下書きを保存できません。アカウント保存までページを閉じないでください。", saveDone: "旅行・概算・5つの準備項目をアカウントに保存しました。", summaryTitle: "旅行・費用・準備", missing: { flight: "航空券", stay: "宿泊", food: "食費", transport: "交通費", activities: "観光・チケット", extras: "通信・保険", reserve: "予備費", other: "追加費用" },
            labels: { flight: "往復航空券", stay: "宿泊", food: "食費", transport: "交通費", activities: "観光・チケット", extras: "通信・保険", reserve: "予備費", other: "追加費用" },
            warnings: { datesPending: "日付が未定のため日数のみで計算しています。暦に応じた季節係数は未適用です。", peoplePending: "旅行人数を入力してください。人数は自動推定しません。", cityPending: "宿泊費と食費の試算には都市を選んでください。", durationMismatch: "ルート案と滞在日数が異なります。費用は滞在全日数分です。日ごとの計画を調整してください。", cityMismatch: "このルート案には選択都市が含まれません。別の案を選ぶか自分で計画してください。", seasonMismatch: "ルート案の季節と旅行月が一致しません。適しているか確認するか、別の案を選んでください。" },
            housingOptions: { hostel: "ホステル・カプセル", business: "ビジネスホテル", comfort: "快適なホテル", free: "無料の宿泊先あり" }, styleOptions: { economy: "節約", standard: "通常", comfort: "ゆとり" }, transportOptions: { onecity: "1都市", regional: "近隣都市", wide: "長距離移動" }, flightOptions: { estimate: "参考モデルで試算", manual: "調べた料金を入力", none: "航空券は不要" },
            taskList: ["旅券と国籍に応じた入国条件を確認する", "日程に合う交通チケットを確認・予約する", "全泊分の宿泊を確認する", "ルートの移動手段と営業時間を確認する", "保険・通信・予備費を準備する"]
        }
    };
    const node = (tag, text, cls) => { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; if (cls) el.className = cls; return el; };
    const locale = lang => lang === "jp" ? "ja-JP" : lang === "en" ? "en-US" : "ru-RU";
    const money = (value, lang) => Number.isFinite(value) ? new Intl.NumberFormat(locale(lang), {style: "currency", currency: "JPY", maximumFractionDigits: 0}).format(value) : copy[lang].unknown;
    const range = (low, high, lang) => high === null ? copy[lang].unknown : low === high ? money(high, lang) : `${money(low, lang)} – ${money(high, lang)}`;
    function summary(host, data, lang) {
        const c = copy[lang]; host.replaceChildren(); host.classList.add("trip-estimate");
        host.append(node("p", data.complete ? c.total : c.partial, "trip-eyebrow"), node("strong", range(data.totalLow, data.total, lang), "trip-total"));
        host.append(node("p", `${data.days ?? "—"} ${c.duration} · ${data.nights ?? "—"} ${c.nights} · ${data.travelers ?? "—"} ${c.group}`));
        if (data.travelers > 1 && data.total !== null) host.append(node("p", `${c.person}: ${range(Math.round(data.totalLow / data.travelers), Math.round(data.total / data.travelers), lang)}`));
        const dl = node("dl", undefined, "trip-breakdown"); dl.setAttribute("aria-label", c.breakdown);
        for (const line of data.lines) { const row = node("div"); row.append(node("dt", c.labels[line.key]), node("dd", range(line.low, line.high, lang))); dl.append(row); }
        host.append(dl);
        if (data.funds !== null) host.append(node("p", `${c.available}: ${money(data.funds, lang)}`, "trip-funds"));
        if (data.gap !== null) host.append(node("p", data.gap ? `${c.shortfall}: ${money(data.gap, lang)}` : c.enough, "trip-note"));
        if (data.invalid.length) host.append(node("p", c.invalid, "trip-error"));
        if (data.missing.length) host.append(node("p", `${c.pending}: ${data.missing.map(key => c.missing[key]).join(", ")}.`, "trip-note"));
        const daysPending = {ru:'Укажи число дней или точные даты, когда определишься. Пока длительность неизвестна, итоговую стоимость поездки не рассчитываем.',en:'Enter a duration or exact dates when you decide. We do not calculate a whole-trip cost while the duration is unknown.',jp:'決まったら日数か日付を入力してください。日数が未定の間は旅行総費用を計算しません。'};
        for (const warning of data.warnings) host.append(node("p", warning === 'daysPending' ? daysPending[lang] : c.warnings[warning], "trip-note"));
        host.append(node("p", c.estimate, "trip-note"));
        const assumptions=node("details",undefined,"trip-assumptions");assumptions.append(node("summary",{ru:"Как считаем",en:"How we estimate",jp:"計算の前提"}[lang]),node("p",c.assumptions,"trip-note"));host.append(assumptions);
    }
    function tasks(lang) { return copy[lang].taskList.map((title, index) => ({category: "personal-route", itemKey: `personal-route:travel:trip:v1:${index + 1}`, title, completed: false, dueDate: null})); }
    function mount(result, answers, lang, onChange, busy, priorStep) {
        const c = copy[lang], model = root.JSGTripBudget, rates = root.JSGTripRates;
        let state = model.normalize(answers.tripPlan, answers), step = [0,1].includes(priorStep) ? priorStep : answers.tripPlan ? 1 : 0;
        const section = node("section", undefined, "trip-plan"); section.id = "trip-plan";
        const header = node("div", undefined, "trip-heading");
        const image = node("img"); image.width = 1200; image.height = 800; image.alt = ""; image.decoding = "async"; header.append(image);
        const intro = node("div"); intro.append(node("p", c.title, "trip-eyebrow")); const title = node("h2"); intro.append(title); const timing = node("p"); intro.append(timing); header.append(intro); section.append(header);
        const nav = node("nav", undefined, "trip-tabs"); nav.setAttribute("aria-label", c.title);
        const buttons = [c.settings, c.plan].map((label, index) => { const button = node("button", `${index + 1}. ${label}`); button.type = "button"; button.addEventListener("click", () => go(index)); nav.append(button); return button; }); section.append(nav);
        const form = node("form", undefined, "trip-form"); form.noValidate = true; form.addEventListener("submit", event => {event.preventDefault(); go(1);});
        const fields = node("fieldset"); fields.append(node("legend", c.settings)); const grid = node("div", undefined, "trip-fields"); fields.append(grid); form.append(fields); section.append(form);
        const controls = {};
        const options = values => Object.entries(values).map(([value, label]) => ({value, label}));
        const field = (key, label, type, choices, parent = grid) => {
            const wrap = node("label", undefined, "trip-field"); wrap.append(node("span", label));
            const input = document.createElement(type === "select" ? "select" : "input"); input.name = key; input.id = `journey-${key}`;
            if (type !== "select") { input.type = type; if (type === "number") {input.min = "0"; input.max = "50000000"; input.step = "1"; input.inputMode = "numeric";} }
            else for (const option of choices || []) { const el = node("option", option.label); el.value = option.value; input.append(el); }
            input.value = state[key] ?? ""; controls[key] = input; wrap.append(input); parent.append(wrap); return wrap;
        };
        const cityOptions = model.cities.map(value => ({value, label: root.JSGGuideCatalog.cityLabel(value, lang) || value}));
        field("city", c.city, "select", [{value:"",label:c.select}, ...cityOptions]);
        const routeField = field("routeId", c.route, "select", []); routeField.classList.add("trip-wide");
        const routeNote = node("p", c.recommended, "trip-note trip-wide"); grid.append(routeNote);
        field("start", c.start, "date"); field("end", c.end, "date");
        grid.append(node("p", c.dates, "trip-note trip-wide"));
        field("days", c.days, "number"); controls.days.min = "1"; controls.days.max = "60";
        field("travelers", c.people, "number"); controls.travelers.min = "1"; controls.travelers.max = "8";
        field("country", c.country, "select", [{value:"",label:c.select}, ...Object.entries(rates.origins).map(([value,v])=>({value,label:v.label[lang]}))]);
        field("origin", c.origin, "select", []);
        field("arrival", c.arrival, "select", [{value:"",label:c.select}, ...Object.entries(rates.arrivals).map(([value,v])=>({value,label:v.label[lang]}))]);
        field("housing", c.housing, "select", options(c.housingOptions));
        const arrivalNote = node("p", c.arrivalNote, "trip-note trip-wide"); grid.append(arrivalNote);
        const optional = node("details", undefined, "trip-options"); optional.append(node("summary", c.optional)); const more = node("div", undefined, "trip-fields"); optional.append(more); fields.append(optional);
        field("style", c.style, "select", options(c.styleOptions), more); field("transport", c.transport, "select", options(c.transportOptions), more);
        field("flightMode", c.flightMode, "select", options(c.flightOptions), more); const manual = field("flight", c.flight, "number", null, more);
        field("reserve", c.reserve, "number", null, more); field("funds", c.funds, "number", null, more); field("extra", c.other, "number", null, more);
        more.append(node("p", c.otherNote, "trip-note trip-wide"), node("p", c.assumptions, "trip-note trip-wide"));
        const next = node("button", c.next, "btn btn-primary"); next.type = "submit"; fields.append(next);
        const compact = root.JSGRouteLanguages.resultCopy[lang];
        const brief = node('div'); section.append(brief);
        const costDetails = node('details', undefined, 'result-details'); costDetails.append(node('summary', compact.costDetails)); section.append(costDetails);
        const estimate = node("div"); costDetails.append(estimate);
        const plan = node("div", undefined, "trip-itinerary"); section.append(plan);
        const print = node("button", c.print, "btn btn-secondary"); print.type = "button"; print.addEventListener("click", () => { if (!busy()) {document.body.classList.add("trip-summary-print");window.print();} }); section.append(print);
        const actions = result.querySelector(".route-result-actions"); section.append(actions);
        brief.after(actions);
        result.prepend(section);
        // The integrated plan replaces the legacy travel-only summary and catalogue.
        for (const element of result.children) if (element !== section) element.hidden = true;
        const saveFeedback = root.JSGRouteLanguages.routeSaveFeedback(result);
        function populate() {
            const fill = (select, values, current) => { select.replaceChildren(); for (const [value,label] of values) {const option = node("option", label);option.value=value;select.append(option);}select.value=current; };
            fill(controls.origin, [["",c.select],...Object.entries(rates.origins[state.country]?.cities || {}).map(([k,v])=>[k,v.label[lang]])],state.origin);
            const routes = root.JSGGuideCatalog.routes.filter(route => !state.city || route.cityIds.includes(state.city) || route.id === state.routeId);
            fill(controls.routeId, [["custom",c.custom],...routes.map(route=>[route.id,route.title[lang]])],state.routeId);
        }
        function valid() {
            const bad = [...form.elements].find(input=>input.tagName === "INPUT" && !input.disabled && input.value !== "" && !input.validity.valid);
            if (bad) {go(0, false); optional.open ||= optional.contains(bad);bad.focus();bad.reportValidity();saveFeedback.notice(c.invalidField);return false;}
            if (model.calculate(state).invalid.length) {go(0,false);controls.start.focus();saveFeedback.notice(c.invalid);return false;}
            return true;
        }
        function go(value, validate = true) { if (busy() || value === 1 && validate && !valid()) return; step=value; render(); if(validate){title.tabIndex=-1;title.focus({preventScroll:true});section.scrollIntoView({block:"start",behavior:"auto"});} }
        function render() {
            const data = model.calculate(state);
            const changedStep = section.dataset.tripStep !== String(step);
            title.textContent = root.JSGGuideCatalog.cityLabel(state.city,lang) || c.select;
            const dateText = value => model.day(value)!==null ? new Intl.DateTimeFormat(locale(lang)).format(new Date(`${value}T12:00:00`)) : state.month ? new Intl.DateTimeFormat(locale(lang),{year:"numeric",month:"long"}).format(new Date(`${state.month}-01T12:00:00`)) : c.select;
            timing.textContent = `${dateText(state.start)}${state.end ? ` → ${dateText(state.end)}` : ""} · ${data.days ?? "—"} ${c.duration}`;
            const imagePath = root.JSGRouteOverview?.cityImage(state.city); image.hidden = !imagePath; if (imagePath) image.src = imagePath;
            section.dataset.tripStep = String(step); form.hidden=step===1; plan.hidden=step===0; print.hidden=step===0; actions.hidden=step===0;
            brief.hidden = step === 0;
            if (changedStep) costDetails.open = step === 0;
            costDetails.querySelector(':scope > summary').hidden = step === 0;
            buttons.forEach((button,index)=>{button.setAttribute("aria-current",index===step?"step":"false");button.disabled=busy();}); fields.disabled=busy();
            controls.days.disabled=Boolean(model.dateRange(state.start,state.end));
            manual.hidden=state.flightMode!=="manual"; controls.flight.disabled=state.flightMode!=="manual";
            controls.country.disabled=controls.origin.disabled=state.flightMode!=="estimate"; controls.origin.disabled ||= !state.country;
            const unchosen = {ru:'Идея маршрута пока не выбрана. Можно посмотреть варианты и уточнить длительность позже; выбор идеи сам по себе не задаёт твои даты и расходы.',en:'No route idea is selected. Explore options and decide on the duration later; choosing an idea does not set your dates or costs.',jp:'ルート案は未選択です。案を見て日数は後で決められます。案を選んでも日付や費用は自動確定しません。'};
            routeNote.textContent = `${state.routeId === 'custom' ? unchosen[lang] : c.recommended} ${c.transport}: ${c.transportOptions[state.transport]}.`;
            arrivalNote.hidden=!["kyoto","nara"].includes(state.city);
            summary(estimate,data,lang);
            if (data.missing.length || data.warnings.includes("datesPending") || data.invalid.length) {
                const refinements = node("div",undefined,"trip-refinements");
                const targets = !data.days ? ['days'] : !state.travelers ? ["travelers"] : [...(!state.city ? ["city"] : []), ...(!state.start || !state.end || data.invalid.length ? ["start"] : []), ...data.missing.map(key=>key==="flight" ? state.flightMode==="manual" ? "flight" : !state.country ? "country" : !state.origin ? "origin" : "arrival" : key==="other" ? "extra" : key==="stay" || key==="food" ? "city" : key)];
                for(const key of new Set(targets)) {
                    if(!controls[key])continue;
                    const label=key==="extra" ? c.other : c[key] || c.select;
                    const button=node("button",label,"btn btn-secondary");button.type="button";button.dataset.tripRefine=key;button.disabled=busy();
                    button.addEventListener("click",()=>{if(busy())return;go(0,false);optional.open ||= optional.contains(controls[key]);controls[key].focus();controls[key].scrollIntoView({block:"center",behavior:"auto"});});
                    refinements.append(button);
                }
                estimate.append(refinements);
            }
            plan.replaceChildren();
            if (data.route) {
                plan.append(node("h3",data.route.title[lang]));
                const detail=node("details");detail.append(node("summary",c.itinerary));const list=node("ol");
                for (const item of data.route.plan[lang]) {const row=node("li");row.append(node("strong",item.day),node("p",item.text));list.append(row);}detail.append(list);plan.append(detail);
                const link=node("a",c.routeLink,"btn btn-secondary");link.href=`travel.html?route=${encodeURIComponent(data.route.id)}#readyRoutes`;plan.append(link);
            }
            const preparation = node('details'); preparation.append(node('summary', c.tasks));
            const list=node("ol");for(const task of c.taskList)list.append(node("li",task));preparation.append(list);plan.append(preparation);
            const nextRefine = estimate.querySelector('[data-trip-refine]');
            const savedLink = saveFeedback.snapshot().phase === 'saved' ? actions.querySelector('.route-login-link') : null;
            root.JSGRouteLanguages.summary(brief, {
                language: lang,
                paths: [{title: data.route?.title[lang] || c.custom, context: `${title.textContent} · ${timing.textContent}`}],
                costs: [{label: `${data.complete ? c.total : c.partial} · ${data.travelers ?? '—'} ${c.group}`, value: range(data.totalLow, data.total, lang)}],
                note: c.estimate,
                pending: [data.invalid.length ? c.invalid : '', ...data.warnings.map(key => key === 'daysPending' ? compact.duration : c.warnings[key]), ...data.missing.map(key => c.missing[key])].filter(Boolean),
                next: {label: nextRefine?.textContent || (savedLink ? compact.openAccount : compact.save), description: data.complete ? c.taskList[0] : compact.incomplete, run: () => (nextRefine || savedLink || actions.querySelector('[data-save-route]')).click()},
                busy: busy(),
            });
        }
        form.addEventListener("change", event => {
            if (busy() || !event.target.name) return;
            if (event.target.value !== "" && !event.target.validity.valid) {event.target.setAttribute("aria-invalid", "true");estimate.replaceChildren(node("p",c.invalidField,"trip-error"));saveFeedback.notice(c.invalidField);return;}
            event.target.removeAttribute("aria-invalid");
            const key=event.target.name; let nextState={...state,[key]:event.target.value};
            if (key==="country") nextState.origin="";
            if (key==="routeId") nextState.transport=model.suggestedTransport(nextState.routeId);
            if (key==="city") { nextState.routeId="custom"; delete nextState.arrival; }
            if (key==="start" && state.days && model.day(nextState.start)!==null && (!state.end || model.dateRange(state.start,state.end)===state.days)) nextState.end=new Date(model.day(nextState.start)+(state.days-1)*86400000).toISOString().slice(0,10);
            const days=model.dateRange(nextState.start,nextState.end);if(days && days<=60)nextState.days=days;
            state=model.normalize(nextState,answers); populate();
            for(const [name,input] of Object.entries(controls))input.value=state[name]??"";
            // Clear the previous save state before choosing the next action.
            onChange(state,c.saved,c.storage); render();
        });
        populate();render();
        return {state:()=>({...state}), update:render, go, valid, title:()=>`${root.JSGGuideCatalog.cityLabel(state.city,lang)||c.title} · ${model.calculate(state).days??"—"} ${c.duration}`, tasks:()=>tasks(lang)};
    }
    root.JSGTripPlan=Object.freeze({copy,summary,mount,tasks});
    root.addEventListener("afterprint",()=>document.body.classList.remove("trip-summary-print"));
})(window);
