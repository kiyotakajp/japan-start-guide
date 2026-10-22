/* Two sequential stages; no automatic admission, annual-fee extrapolation or duplicate flight. */
(function (root) {
    "use strict";
    const number = v => ["number", "string"].includes(typeof v) && String(v).trim() !== "" && Number.isSafeInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 100000000 ? Number(v) : null;
    const month = v => typeof v === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(v);
    const index = value => Number(value.slice(0, 4)) * 12 + Number(value.slice(5)) - 1;
    const format = value => `${Math.floor(value / 12)}-${String(value % 12 + 1).padStart(2, "0")}`;
    const fields = ["fullTuition", "laterAnnual", "rent", "living", "transition"];
    const sources = { university: "https://www.studyinjapan.go.jp/en/planning/learn-about-schools/universities/", college: "https://www.studyinjapan.go.jp/en/planning/learn-about-schools/vocational-schools/" };
    const copy = {
        ru: { title: "После языковой школы — следующий этап", enable: "Добавить колледж или университет", intro: "Собери два этапа в один план. Второй выбор не меняет твою языковую школу.", type: "Куда дальше?", college: "Колледж", university: "Университет", city: "Город второго этапа", school: "Учебное заведение", choose: "Выбери вариант", empty: "В этом городе нет вариантов этого типа в каталоге. Можно выбрать другой город.", months: "Срок второго этапа", unit: "мес.", start: "Планируемое начало второго этапа", suggest: "Подставить ближайший апрель после школы", calendarNote: "Апрель — календарный ориентир, не подтверждённый набор. Доступны и другие месяцы: у некоторых университетов есть осенний набор. Срок программы и фактический выпуск уточни отдельно.", first: "1. Языковая школа", second: "2. Дальнейшее обучение", pause: "Пауза между этапами", total: "Ориентир на весь путь с резервом", partial: "Известная часть расходов — не весь бюджет", overlap: "Этапы пересекаются. Измени даты или уточни окончание курса: общий итог пока не складываем.", incomplete: "Выбери учебное заведение и дату второго этапа, чтобы собрать весь путь.", gapNote: "На паузу заложена жизнь по месячному бюджету первого этапа. Это сценарий расходов, не подтверждение права оставаться в Японии. Уточни условия пребывания и возможного выезда отдельно.", fees: "Учёба второго этапа", firstYear: "Справочная цена первого года", fullTuition: "Полная учёба и обязательные сборы за второй этап, ¥", laterAnnual: "Твой ориентир на каждый следующий год, ¥", rent: "Аренда на втором этапе / месяц, ¥", living: "Жизнь без аренды / месяц, ¥", transition: "Экзамены, подача и переход между этапами, ¥", costs: "Уточнить расходы второго этапа", feeNote: "Приоритет — введённая полная сумма. Иначе берём первый год из каталога, а для оставшихся лет нужен твой годовой ориентир. Первый год автоматически не умножается: вступительные и последующие платежи различаются. Дополнительные сборы, экзамены, переезд и возможные поездки внеси в расходы перехода; 0 — если их нет.", scenario: "Следующие годы рассчитаны по твоему условному годовому бюджету, не по тарифу школы.", unknown: "Нужно уточнить", missing: "Ещё не учтено", later: "Учёба после первого года", saved: "Второй этап изменён. Сохрани маршрут в кабинет.", storage: "Не удалось сохранить черновик в браузере. Сохрани маршрут в кабинет.", planNote: "Расчёт на одного человека. Перелёт и обустройство первого этапа не добавляются повторно. Резерв применяется к каждому периоду один раз. Выбранный срок не подтверждает доступность программы.", requirements: "Требования и следующие действия", universityAdvice: "Для программы на японском готовься к N2–N1 и проверь EJU / вступительные экзамены. Для англоязычных программ требования другие. Окончание языковой школы не гарантирует поступление.", collegeAdvice: "N3 — промежуточный ориентир подготовки, не универсальный допуск. Проверь N2–N1 или другие принимаемые подтверждения языка, образование и экзамены выбранного курса.", actions: ["Во время языковой школы запроси требования и дедлайн следующей программы.", "Подготовь экзамены, документы и финансирование до окончания школы.", "Согласуй выпуск, следующий набор и условия на время паузы с обоими учебными заведениями."], official: "Официальные требования ↗", source: "Тарифы выбранного учебного заведения ↗", checked: "Источник проверен", pending: "Сначала выбери языковую школу.", firstMissing: "Первый этап: уточни недостающие расходы выше", gapMissing: "Расходы на паузу", path: "Весь учебный путь", next: "Следующее учебное заведение", finish: "Конец второго периода", invalid: "Исправь суммы и даты. Поля допускают целые неотрицательные значения.", sampleNote: "Аренда и жизнь — изменяемые стартовые ориентиры JASSO 2023, не тариф общежития. Резерв берётся из первого этапа.", monthBoundary: "Даты обозначают границы периодов: январь + 24 месяца = январь через два года. Фактические даты выпуска и зачисления подтверждают школы." },
        en: { title: "After language school — the next stage", enable: "Add a college or university", intro: "Combine two stages into one plan without changing your language school.", type: "What comes next?", college: "Vocational college", university: "University", city: "Second-stage city", school: "Institution", choose: "Choose an option", empty: "No institutions of this type in this city in our catalogue. You can choose another city.", months: "Second-stage duration", unit: "months", start: "Planned second-stage start", suggest: "Use the next April after language school", calendarNote: "April is a calendar suggestion, not a confirmed intake. Other months are allowed; some universities have autumn entry. Confirm programme length and actual graduation separately.", first: "1. Language school", second: "2. Further study", pause: "Gap between stages", total: "Estimated whole path including reserve", partial: "Known costs only — not the full budget", overlap: "Stages overlap. Adjust dates or confirm graduation; no combined total is shown yet.", incomplete: "Choose the second institution and start date to combine the path.", gapNote: "The gap uses the first stage's monthly living budget. This is a cost scenario, not permission to remain in Japan. Confirm residence arrangements and any necessary departure separately.", fees: "Second-stage study fees", firstYear: "Reference first-year fees", fullTuition: "Full second-stage tuition and mandatory fees, ¥", laterAnnual: "Your budget for each later year, ¥", rent: "Second-stage monthly rent, ¥", living: "Monthly living costs excluding rent, ¥", transition: "Exams, applications and transition costs, ¥", costs: "Refine second-stage costs", feeNote: "A full amount you enter takes priority. Otherwise, the catalogue's first year is used and later years need your annual estimate. Year one is not automatically multiplied: admission and later payments differ. Include extra fees, exams, moving and any additional trips in transition costs; enter 0 if none.", scenario: "Later years use your hypothetical annual budget, not school fees.", unknown: "Confirm amount", missing: "Not yet included", later: "Study after the first year", saved: "Second stage changed. Save the route to your account.", storage: "Browser draft could not be saved. Save the route to your account.", planNote: "For one person. First-stage flights and setup are not added again. Reserve is applied once to each period. Your chosen duration does not confirm programme availability.", requirements: "Requirements and next actions", universityAdvice: "For Japanese-taught study, prepare for N2–N1 and check EJU / entrance exams. English-taught programmes differ. Language-school completion does not guarantee admission.", collegeAdvice: "N3 is a preparation milestone, not universal eligibility. Check N2–N1 or other accepted evidence, education and entrance exams for your chosen programme.", actions: ["During language school, request the next programme's requirements and deadline.", "Prepare exams, documents and funding before graduation.", "Confirm graduation, the next intake and gap arrangements with both institutions."], official: "Official admission guidance ↗", source: "Selected institution's fees ↗", checked: "Source checked", pending: "Choose a language school first.", firstMissing: "First stage: complete the missing costs above", gapMissing: "Gap living costs", path: "Whole study path", next: "Next institution", finish: "End of second period", invalid: "Correct amounts and dates. Enter non-negative whole numbers.", sampleNote: "Rent and living costs are editable JASSO 2023 starting estimates, not dormitory quotes. Reserve follows the first stage.", monthBoundary: "Dates are period boundaries: January plus 24 months is January two years later. Schools confirm actual graduation and admission dates." },
        jp: { title: "日本語学校の後の進路", enable: "専門学校・大学を追加", intro: "日本語学校の選択を変えず、2つの段階を1つの計画にまとめます。", type: "次の進路", college: "専門学校", university: "大学", city: "次の段階の都市", school: "教育機関", choose: "選択してください", empty: "この都市・種類の学校はカタログにありません。別の都市を選択できます。", months: "次の段階の期間", unit: "か月", start: "次の段階の開始予定月", suggest: "日本語学校後の直近4月を設定", calendarNote: "4月は日程の目安であり、募集の確認ではありません。他の月も選べます。秋入学の大学もあります。修業期間と実際の修了日は要確認。", first: "1. 日本語学校", second: "2. 進学", pause: "段階間の空白期間", total: "予備費込みの全ルート概算", partial: "判明している費用のみ・総予算ではありません", overlap: "期間が重複しています。日付または修了日を確認してください。総額はまだ合算しません。", incomplete: "次の学校と開始月を選択してください。", gapNote: "空白期間は第1段階の月額生活費で計算します。費用の想定であり、日本に滞在できる保証ではありません。在留・出国の必要性は別途確認してください。", fees: "第2段階の学費", firstYear: "初年度の参考学費", fullTuition: "第2段階全体の学費・必須費用（円）", laterAnnual: "次年度以降の各年の予算（円）", rent: "第2段階の月額家賃（円）", living: "家賃以外の月額生活費（円）", transition: "試験・出願・移行費用（円）", costs: "次の段階の費用を調整", feeNote: "入力した総学費を優先します。それ以外は資料の初年度額を使い、次年度以降は自分の年間予算が必要です。入学金・次年度額は異なるため初年度を自動で年数倍しません。追加費用・試験・引越し・追加渡航は移行費用へ。不要なら0を入力。", scenario: "次年度以降は学校の料金ではなく、入力した仮の年間予算による計算です。", unknown: "要確認", missing: "未計上", later: "2年目以降の学費", saved: "次の段階を変更しました。アカウントに保存してください。", storage: "ブラウザに保存できません。アカウントに保存してください。", planNote: "1人分です。第1段階の航空券・初期費用は重複加算しません。各期間に予備費を1回適用。選択期間は開講を保証しません。", requirements: "出願条件と次の行動", universityAdvice: "日本語課程はN2～N1を目標に、EJU・入試を確認。英語課程は条件が異なります。日本語学校修了は入学を保証しません。", collegeAdvice: "N3は準備の目安で、共通の入学資格ではありません。希望課程のN2～N1や代替証明、学歴・試験を確認してください。", actions: ["日本語学校在学中に次の課程の条件と締切を問い合わせる。", "修了前に試験・書類・資金を準備する。", "修了日・次の入学時期・空白期間の対応を両校に確認する。"], official: "公式の出願案内 ↗", source: "希望校の学費 ↗", checked: "出典確認日", pending: "まず日本語学校を選択してください。", firstMissing: "第1段階の未入力費用を確認してください", gapMissing: "空白期間の生活費", path: "留学ルート全体", next: "次の教育機関", finish: "第2段階の終了月", invalid: "金額・日付を確認し、0以上の整数を入力してください。", sampleNote: "家賃・生活費はJASSO 2023の編集可能な目安で、寮の見積ではありません。予備費率は第1段階に合わせます。", monthBoundary: "日付は期間の境目です。1月＋24か月は2年後の1月。実際の修了・入学日は学校に確認してください。" }
    };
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
    const escape = value => String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
    const contactCopy = {
        ru: { site: "Официальный сайт", note: "Сумма в расчёте примерная. Точную стоимость обучения, дополнительные сборы и условия поступления уточняйте напрямую у выбранного колледжа или университета." },
        en: { site: "Official website", note: "The amount in the plan is an estimate. Confirm tuition, additional fees and admission requirements directly with your chosen college or university." },
        jp: { site: "公式サイト", note: "表示金額は概算です。正確な学費・追加費用・入学条件は、選択した専門学校・大学へ直接確認してください。" }
    };
    function mount(section, first, language, notify, profile = {}) {
        const c = copy[language] || copy.ru;
        const compact = Boolean(root.JSGJourneyNext && root.JSGJourneyHousing), contact = contactCopy[language] || contactCopy.ru;
        const state = first.continuation = normalize(first.continuation, first);
        const host = document.createElement("section"); host.className = "study-continuation"; host.id = "study-continuation";
        const option = (value, label) => `<option value="${escape(value)}">${escape(label)}</option>`;
        const select = (name, values) => `<label>${escape(c[name])}<select name="continuation-${name}">${values.map(([v, text]) => option(v, text)).join("")}</select></label>`;
        const input = key => `<label>${escape(c[key])}<input name="continuation-${key}" type="number" min="0" max="100000000" step="1" inputmode="numeric" value="${state[key] ?? ""}" placeholder="${escape(c.unknown)}"></label>`;
        host.innerHTML = `<h3>${escape(c.title)}</h3><fieldset class="continuation-toggle"><label><input type="checkbox" name="continuation-enabled"${state.enabled ? " checked" : ""}> ${escape(c.enable)}</label></fieldset><div data-continuation-content><p>${escape(c.intro)}</p><fieldset><div class="study-fields">${select("type", [["college", c.college], ["university", c.university]])}${select("city", [])}<div class="study-wide">${select("school", [])}</div>${select("months", [12, 24, 36, 48, 60, 72].map(n => [n, `${n} ${c.unit}`]))}<label>${escape(c.start)}<input name="continuation-start" type="month" min="2000-01" max="2099-12" value="${escape(state.start)}"></label></div><button type="button" class="btn btn-secondary" data-continuation-april>${escape(c.suggest)}</button><p>${escape(c.calendarNote)}</p><p data-continuation-empty></p><details class="continuation-costs"><summary>${escape(c.costs)}</summary><p>${escape(c.feeNote)}</p><div class="study-fields">${fields.map(input).join("")}</div><p>${escape(c.sampleNote)}</p></details></fieldset><div class="continuation-result" aria-live="polite"></div><div class="continuation-requirements"></div></div>`;
        (section.querySelector(".school-inquiry") || section.querySelector(".study-budget")).after(host);
        if (compact) {
            // Retain old amounts for saved plans and model compatibility, but do
            // not expose or validate these removed manual controls in this flow.
            host.querySelector(".continuation-costs").hidden = true;
            host.querySelectorAll(".continuation-costs input").forEach(input => { input.disabled = true; });
            host.querySelector(".continuation-requirements").classList.add("continuation-contact");
        }
        const el = key => host.querySelector(`[name="continuation-${key}"]`);
        const education = document.createElement("div"); education.dataset.continuationEducation = "";
        host.querySelector(".continuation-toggle").after(education);
        const admission = () => ({ ...profile, goal: "study", studyTarget: state.type, educationBasis: state.admissionBasis || profile.educationBasis });
        const blocked = () => Boolean(root.JSGRouteLanguages?.educationState?.(admission()).blocked);
        for (const key of ["type", "months"]) el(key).value = state[key];
        function options() {
            const list = schools(state.type), cities = [...new Set(list.flatMap(root.JSGStudyPlan.cities))].sort();
            el("city").innerHTML = option("", c.choose) + cities.map(city => option(city, city)).join(""); el("city").value = state.city;
            const local = list.filter(s => root.JSGStudyPlan.cities(s).includes(state.city));
            el("school").innerHTML = option("", c.choose) + local.map(s => option(s.id, root.JSGGuideCatalog.campusName(s, state.city))).join(""); el("school").value = state.school;
            el("school").disabled = !local.length;
            host.querySelector("[data-continuation-empty]").textContent = state.city && !local.length ? c.empty : "";
        }
        const currency = value => value === null ? c.unknown : new Intl.NumberFormat(language === "jp" ? "ja-JP" : language === "en" ? "en-US" : "ru-RU", { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(value);
        const range = (low, high) => low === high ? currency(high) : `${currency(low)} – ${currency(high)}`;
        function update() {
            if(root.JSGJourneyHousing){
                const fixed=state.type==="university"?48:24;state.months=fixed;
                el("months").innerHTML=option(fixed,`${fixed} ${c.unit}`);el("months").value=fixed;
                if(state.startMode==="auto"){state.start=suggestedStart(first);el("start").value=state.start;}
            }
            host.hidden = !eligible(first);
            if (profile.education === "school9" && root.JSGRouteLanguages?.educationNotice) {
                root.JSGRouteLanguages.educationNotice(education, admission(), language, action => {
                    if (action !== "review") return;
                    state.admissionBasis = root.JSGRouteLanguages.educationState(admission()).token;
                    update(); notify({ ...first }, c.saved, c.storage);
                });
                if (blocked()) state.enabled = false;
                el("enabled").disabled = blocked(); el("enabled").checked = state.enabled;
            }
            host.querySelector("[data-continuation-content]").hidden = !state.enabled;
            if (host.hidden || !state.enabled) return;
            const target = host.querySelector(".continuation-result"), facts = host.querySelector(".continuation-requirements");
            const budget = calculate(first), school = schools(state.type).find(s => s.id === state.school);
            const invalid = [...host.querySelectorAll("input")].filter(input => !input.disabled && input.value !== "" && !input.validity.valid);
            for (const field of host.querySelectorAll("input")) field.setAttribute("aria-invalid", String(invalid.includes(field)));
            target.hidden = compact;
            if (compact) {
                facts.replaceChildren();facts.hidden = !school;
                if (school) {
                    let url;try { const parsed = new URL(school.url);if (parsed.protocol === "https:") url = parsed.href; } catch {}
                    if (url) {
                        const link = document.createElement("a");link.href = url;link.target = "_blank";link.rel = "noopener noreferrer";
                        link.textContent = `${contact.site}: ${root.JSGGuideCatalog.campusName(school, state.city)} ↗`;facts.append(link);
                    }
                    const note = document.createElement("p");note.textContent = contact.note;facts.append(note);
                }
            } else facts.innerHTML = `<details><summary>${escape(c.requirements)}</summary><p>${escape(state.type === "college" ? c.collegeAdvice : c.universityAdvice)}</p><ol>${c.actions.map(action => `<li>${escape(action)}</li>`).join("")}</ol><a href="${sources[state.type]}" target="_blank" rel="noopener noreferrer">${escape(c.official)}</a></details>${school ? root.JSGInstitutionData.detailsHtml(school.name, state.city, language) : ""}`;
            if (invalid.length || !budget || budget.status !== "ready") { target.hidden = false;target.textContent = invalid.length ? c.invalid : budget?.status === "overlap" ? c.overlap : budget?.status === "invalid" ? c.invalid : budget?.status === "dates" ? ({ ru: "Предварительный бюджет первого этапа доступен. Выбери месяц начала языковой школы, чтобы рассчитать паузу и общий путь.", en: "The first-stage preliminary budget is available. Choose the language-school start month to calculate the gap and combined path.", jp: "第1段階の概算は確認できます。日本語学校の開始月を選ぶと、進学までの期間と全体予算を計算できます。" })[language] : c.incomplete; return; }
            const ref = budget.reference, record = root.JSGInstitutionData.get(school.name, state.city);
            if(root.JSGJourneyHousing){target.textContent=`${state.start} → ${budget.end} · ${state.months} ${c.unit}. ${root.JSGJourneyHousing.copy[language].fixed}`;return;}
            const missing = [...(!budget.firstBudget.complete ? [c.firstMissing] : []), ...budget.missing.map(key => c[key]), ...(budget.gapCost === null ? [c.gapMissing] : [])];
            target.innerHTML = `<ol class="continuation-timeline"><li><strong>${escape(c.first)}</strong><span>${escape(first.start)} → ${escape(budget.firstBudget.end)}</span><b>${escape(range(budget.firstBudget.totalLow, budget.firstBudget.total))}</b></li><li><strong>${escape(c.pause)} · ${budget.gapMonths} ${escape(c.unit)}</strong><span>${escape(currency(budget.gapCost))}</span></li><li><strong>${escape(c.second)} · ${escape(budget.name)}</strong><span>${escape(state.start)} → ${escape(budget.end)}</span><b>${escape(range(budget.secondLow, budget.second))}</b></li></ol><div class="continuation-total"><span>${escape(budget.complete ? c.total : c.partial)}</span><strong>${escape(range(budget.totalLow, budget.total))}</strong></div>${missing.length ? `<p class="study-missing">${escape(c.missing)}: ${escape(missing.join(" · "))}</p>` : ""}<p>${escape(c.monthBoundary)}</p>${budget.gapMonths ? `<p>${escape(c.gapNote)}</p>` : ""}<details><summary>${escape(c.fees)}</summary><p>${escape(c.firstYear)}: ${escape(ref.status === "estimate" ? range(ref.low, ref.high) : c.unknown)}</p>${budget.hypothetical ? `<p>${escape(c.scenario)}</p>` : ""}<p>${escape(c.feeNote)}</p>${record ? `<a href="${escape(record.source.url)}" target="_blank" rel="noopener noreferrer">${escape(c.source)}</a><small>${escape(c.checked)}: ${escape(record.source.checked)} · ${escape(record.source.edition)}</small>` : ""}</details><p>${escape(c.planNote)}</p>`;
        }
        function changed(event) {
            const field = event.target, key = field.name?.replace(/^continuation-/, "");
            if (!key || field.disabled) return;
            if (key === "enabled" && field.checked && blocked()) { field.checked = false; update(); return; }
            if (key === "enabled") { state.enabled = field.checked; if (state.enabled && !state.start) { state.start = suggestedStart(first); el("start").value = state.start; } }
            else state[key] = fields.includes(key) || key === "months" ? number(field.value) : field.value;
            if(root.JSGJourneyHousing&&key==="start")state.startMode=field.value?"manual":"auto";
            if(root.JSGJourneyHousing&&key==="transition")state.transitionScope="exams";
            if (["type", "city", "school", "months", "start"].includes(key)) { state.fullTuition = null; state.laterAnnual = null; el("fullTuition").value = ""; el("laterAnnual").value = ""; }
            if (["type", "city"].includes(key)) { state.school = ""; state.transition = null; el("transition").value = ""; }
            if (key === "school") { state.transition = null; el("transition").value = ""; }
            if (key === "type") { state.months = state.type === "university" ? 48 : 24; el("months").value = state.months; if (!schools(state.type).some(s => root.JSGStudyPlan.cities(s).includes(state.city))) state.city = ""; }
            if (key === "city") { state.rent = state.city === "Tokyo" ? 57000 : 41000; el("rent").value = state.rent; }
            if (["type", "city"].includes(key)) options();
            update(); notify({ ...first }, c.saved, c.storage);
        }
        host.addEventListener("change", changed);
        host.addEventListener("input", event => { if (event.target.type === "number" || event.target.type === "month") changed(event); });
        host.querySelector("[data-continuation-april]").addEventListener("click", () => { el("start").value = suggestedStart(first); changed({ target: el("start") });if(root.JSGJourneyHousing){state.startMode="auto";notify({...first},c.saved,c.storage);} });
        options(); update();
        return { update };
    }
    root.JSGStudyContinuation = Object.freeze({ normalize, calculate, eligible, suggestedStart, mount, copy });
})(globalThis);
