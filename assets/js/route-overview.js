/* A presentation of existing calculations, not a second financial model. */
(function (root) {
    "use strict";
    const copy = {
        ru: { title: "Твой план на одной странице", where: "Куда и зачем", when: "Когда", money: "Сколько подготовить", start: "К приезду · часть бюджета", total: "На весь путь", partial: "Пока известна только часть расходов", available: "Твой доступный бюджет · не стоимость поездки", unknown: "Не рассчитано", clarify: "Что ещё уточнить", next: "Что сделать сейчас", request: "Запросить условия школы", expenses: "Уточнить недостающие расходы", second: "Уточнить второй этап", dates: "Исправить даты", school: "Выбрать школу", print: "Распечатать сводку / PDF", details: "Подробный расчёт первого этапа", continuation: "Второй этап: выбор и расчёт", source: "Тарифы и наборы нужно подтвердить у учебных заведений. Расчёт — ориентир, не счёт и не гарантия поступления.", startupNote: "В стартовой сумме учтены известные расходы на учёбу первого этапа, перелёт, обустройство и первые {n} мес. жизни. Она уже входит в общий бюджет.", gap: "Пауза между этапами", gapNote: "Расходы на паузу включены, если месячная сумма известна. Условия пребывания уточни отдельно.", month: "мес.", days: "дн.", stage1: "Первый этап", stage2: "Второй этап", overlap: "Даты этапов пересекаются: общий итог пока недоступен.", chooseSecond: "Второй этап ещё не выбран полностью.", invalid: "Исправь некорректные даты или суммы перед использованием расчёта.", estimates: "Часть учебных цен справочная или задана тобой: запроси актуальный полный счёт.", generic: "Здесь сохранены твои пожелания. Полная стоимость этого сценария пока не рассчитана.", genericNext: "Открыть ближайший шаг", study: "Учёба", work: "Работа", move: "Переезд", travel: "Путешествие", any: "Город ещё не выбран", pending: "Не выбрано", items: { tuition: "учёба", extras: "дополнительные сборы школы", rent: "аренда", living: "жизнь без аренды", flight: "перелёт", setup: "обустройство", food: "еда", utilities: "коммунальные расходы", transport: "транспорт", health: "страхование и медицина", personal: "личные расходы", firstYear: "учёба в первый год", later: "учёба следующих лет", transition: "переход между этапами" } },
        en: { title: "Your plan at a glance", where: "Where and why", when: "When", money: "Money to prepare", start: "Before arrival · part of total", total: "For the whole path", partial: "Only some costs are known", available: "Your available budget · not the trip cost", unknown: "Not calculated", clarify: "What to confirm", next: "What to do now", request: "Ask the school for details", expenses: "Complete missing costs", second: "Review the second stage", dates: "Correct dates", school: "Choose a school", print: "Print summary / PDF", details: "Detailed first-stage budget", continuation: "Second stage: choices and costs", source: "Confirm fees and intakes with the institutions. This is a planning estimate, not an invoice or an admission guarantee.", startupNote: "The starting amount includes known first-stage study fees, flights, setup and the first {n} months of living costs. It is already part of the total.", gap: "Gap between stages", gapNote: "Gap costs are included when monthly costs are known. Confirm residence arrangements separately.", month: "months", days: "days", stage1: "First stage", stage2: "Second stage", overlap: "Stages overlap: the combined total is not available yet.", chooseSecond: "The second stage is not fully selected.", invalid: "Correct invalid dates or amounts before using the estimate.", estimates: "Some study fees are references or your own estimates: request a current full invoice.", generic: "These are your saved preferences. The full cost of this scenario has not been calculated.", genericNext: "Open the next step", study: "Study", work: "Work", move: "Move", travel: "Travel", any: "City not chosen yet", pending: "Not selected", items: { tuition: "study fees", extras: "extra school fees", rent: "rent", living: "living costs excluding rent", flight: "flights", setup: "setup", food: "food", utilities: "utilities", transport: "transport", health: "insurance and medical care", personal: "personal costs", firstYear: "first-year study fees", later: "later-year study fees", transition: "transition costs" } },
        jp: { title: "留学・渡航プランの概要", where: "目的と行き先", when: "日程", money: "準備する資金", start: "来日前・総予算の一部", total: "全ルートの予算", partial: "一部の費用のみ判明", available: "手元予算・旅行費用ではありません", unknown: "未計算", clarify: "確認が必要なこと", next: "今すること", request: "学校に条件を問い合わせる", expenses: "未入力の費用を確認", second: "第2段階を確認", dates: "日程を修正", school: "学校を選ぶ", print: "概要を印刷・PDF保存", details: "第1段階の費用詳細", continuation: "第2段階の選択と費用", source: "費用・入学時期を各校に確認してください。計画用の概算であり、請求書や入学保証ではありません。", startupNote: "判明している第1段階の学費・航空券・初期費用と最初の{n}か月の生活費を含みます。総予算に含まれます。", gap: "段階間の空白期間", gapNote: "月額生活費が判明している場合は空白期間の費用を計上。在留条件は別途確認してください。", month: "か月", days: "日", stage1: "第1段階", stage2: "第2段階", overlap: "期間が重複しているため総額は未計算です。", chooseSecond: "第2段階の選択が未完了です。", invalid: "概算を使う前に日付・金額の誤りを修正してください。", estimates: "一部の学費は参考額・入力した想定額です。最新の総費用を学校に確認してください。", generic: "保存した希望条件です。このプランの総費用はまだ計算していません。", genericNext: "次のステップを開く", study: "留学", work: "仕事", move: "移住", travel: "旅行", any: "都市未選択", pending: "未選択", items: { tuition: "学費", extras: "学校の追加費用", rent: "家賃", living: "家賃以外の生活費", flight: "航空券", setup: "初期費用", food: "食費", utilities: "光熱費", transport: "交通費", health: "保険・医療費", personal: "個人支出", firstYear: "初年度学費", later: "次年度以降の学費", transition: "移行費用" } }
    };
    const dateCopy = {
        ru: { preliminary: "Предварительный план · без даты", note: "Бюджет можно оценить уже сейчас. Месяц приезда добавишь позже — тогда появятся дата окончания, учебный календарь и расчёт накоплений в месяц.", later: "Указать дату — необязательно", path: "Для расчёта паузы и общего пути нужна дата начала первого этапа." },
        en: { preliminary: "Preliminary plan · no date yet", note: "You can estimate the budget now. Add your arrival month later to see the end date, study calendar and monthly savings target.", later: "Add a date — optional", path: "The first-stage start date is needed to calculate the gap and combined path." },
        jp: { preliminary: "日程未定の概算プラン", note: "予算は今から確認できます。来日予定月を追加すると、修了月・学習カレンダー・毎月の貯蓄目標を表示します。", later: "日程を追加（任意）", path: "段階間の期間と全体予算を計算するには、第1段階の開始月が必要です。" }
    };
    function model(state, answers = {}) {
        if (!state) return { goal: answers.goal, generic: true, total: null, complete: false, action: "genericNext", issues: [] };
        const first = root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s => s.id === state.school);
        const journey=root.JSGJourneyPlan?.calculate({...answers,studyPlan:state});
        const budget = journey?.budget || (first && state.confirmed ? root.JSGRouteBudget.calculate(state, first) : null);
        const path = journey?.path || root.JSGStudyContinuation?.calculate(state);
        const issues = (budget?.missing || []).map(key => ({ stage: 1, key }));
        if (path?.status === "ready") for (const key of path.missing) issues.push({ stage: 2, key });
        if (path?.status === "ready" && path.gapCost === null) issues.push({ key: "gap" });
        let action = "request";
        if (!first || !state.confirmed) action = "school";
        else if (!budget || path?.status === "dates") action = "dates";
        else if (path && path.status !== "ready") action = "second";
        else if (budget.missing.some(key => ["tuition", "extras"].includes(key))) action = "request";
        else if (budget.missing.length) action = "expenses";
        else if (path?.missing?.length) action = "second";
        else if (!budget.dateKnown) action = "dates";
        if(journey?.missing.length&&!["school","dates","second"].includes(action))action="journey";
        return { goal: answers.goal || "study", first, budget, path, issues, action, journey, total: journey?journey.total:path ? path.total : budget?.total ?? null, totalLow: journey?journey.totalLow:path ? path.totalLow ?? null : budget?.totalLow ?? null, complete: journey?journey.complete:path ? path.complete : budget?.complete || false };
    }
    const node = (tag, text, cls) => { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; if (cls) el.className = cls; return el; };
    const clarity={
        ru:{start:"К приезду · известная часть",partial:"Расчёт неполный: учтены только известные расходы. Недостающие суммы — в «Что ещё уточнить».",estimate:"Ориентировочный бюджет. Тарифы и наборы нужно подтвердить у учебных заведений."},
        en:{start:"Before arrival · known costs",partial:"This estimate is incomplete: only known costs are included. See What to confirm for missing amounts.",estimate:"Estimated budget. Confirm fees and intakes with the institutions."},
        jp:{start:"来日前・判明している費用",partial:"未完成の試算です。判明している費用のみ計上しています。未入力の項目は「確認が必要なこと」で確認できます。",estimate:"概算予算です。学費・入学時期は各校に確認してください。"}
    };
    const insuranceNote = {
        ru: "Почему учебная сумма отличается от таблицы Minsai: включённая в тариф госмедстраховка учтена в расходах на жизнь, а не повторно в учёбе. Это не скидка на тариф школы.",
        en: "Why study fees differ from Minsai’s table: the national health insurance included in the package belongs to living costs, not a second charge under tuition. This is not a school discount.",
        jp: "Minsaiの料金表と学費欄が異なる理由：料金に含まれる国民健康保険は生活費に計上し、学費に重複計上していません。学校の割引ではありません。"
    };
    const visual = {
        ru: { stages: "Этапы твоего пути", stage: "Этап", language: "Языковая школа", university: "Университет", college: "Колледж", intention: "План, не трудоустройство", edit: "Изменить этап", breakdown: "Из чего складывается бюджет", shares: "Доли показаны по верхней границе известных расходов. Неизвестные суммы в диаграмму не входят.", known: "известная часть", unknown: "Уточнить сумму", categories: { tuition: "Учёба и сборы", rent: "Жильё", living: "Повседневная жизнь", arrival: "Дорога и обустройство", gap: "Пауза между этапами · с запасом", reserve: "Запас на учебные этапы" } },
        en: { stages: "Stages of your journey", stage: "Stage", language: "Language school", university: "University", college: "Vocational college", intention: "A plan, not a job offer", edit: "Edit stage", breakdown: "Your budget breakdown", shares: "Shares use the upper end of known costs. Unknown amounts are not included in the chart.", known: "known portion", unknown: "Confirm amount", categories: { tuition: "Study and school fees", rent: "Housing", living: "Everyday living", arrival: "Travel and setup", gap: "Gap between stages · with contingency", reserve: "Study-stage contingency" } },
        jp: { stages: "マイルートの各段階", stage: "段階", language: "日本語学校", university: "大学", college: "専門学校", intention: "就職先確定ではなく希望です", edit: "この段階を変更", breakdown: "予算の内訳", shares: "判明している費用の上限額に基づく割合です。不明な金額はグラフに含まれません。", known: "判明している分", unknown: "金額を確認", categories: { tuition: "学費・学校諸費用", rent: "住居費", living: "日常の生活費", arrival: "渡航・生活準備", gap: "段階間の期間・予備費込み", reserve: "学習期間の予備費" } }
    };
    // A grouping of the existing budget outputs. It never changes the estimate,
    // applies another contingency, or treats an unknown amount as a confirmed zero.
    function breakdown(data) {
        if (!data.budget || data.path && data.path.status !== "ready") return [];
        const groups = new Map();
        const add = (key, low, high, missing = false) => {
            const group = groups.get(key) || { key, low: 0, high: 0, missing: false, known: false };
            group.missing ||= missing || low === null || high === null;
            if (Number.isFinite(low) && Number.isFinite(high)) { group.low += low; group.high += high; group.known = true; }
            groups.set(key, group);
        };
        for (const line of data.budget.lines) {
            const key = ["tuition", "extras"].includes(line.key) ? "tuition" : line.key === "rent" ? "rent" : ["flight", "setup"].includes(line.key) ? "arrival" : "living";
            add(key, line.low, line.high);
        }
        const path = data.path;
        if (path) {
            add("tuition", path.tuitionLow, path.tuitionHigh, path.missing.some(key => ["firstYear", "later"].includes(key)));
            for (const key of ["rent", "living"]) {
                const value = path.state[key] === null ? null : path.state[key] * path.state.months;
                add(key, value, value);
            }
            add("arrival", path.state.transition, path.state.transition);
            if (path.gapMonths) add("gap", path.gapCost, path.gapCost);
        }
        // Reserve is already contained in the returned totals. Read its remainder,
        // rather than recomputing the percentage and potentially rounding twice.
        const secondReserve = path ? path.second - path.tuitionHigh - path.life - (path.state.transition ?? 0) : 0;
        const secondReserveLow = path ? path.secondLow - path.tuitionLow - path.life - (path.state.transition ?? 0) : 0;
        add("reserve", data.budget.contingencyLow + secondReserveLow, data.budget.contingency + secondReserve, !data.complete);
        if(data.journey){for(const line of data.journey.lines)add(line.group,line.low,line.high);add("reserve",data.journey.reserve,data.journey.reserve,!data.journey.complete);}
        return [...groups.values()];
    }
    const cityImages = new Set(["tokyo", "kyoto", "osaka", "fukuoka", "sapporo", "okinawa", "nara", "kanazawa", "hiroshima", "hakone"]);
    function cityImage(city) {
        const key = String(city || "").toLowerCase();
        return cityImages.has(key) ? `assets/images/travel/${key}-card.webp` : null;
    }
    function mount(result, controller, language, answers = {}, busy = () => false, applyAlternative) {
        const c = copy[language] || copy.ru;
        const j = root.JSGJourneyPlan?.copy[language];
        const v = visual[language] || visual.ru;
        const section = node("section", undefined, "route-overview"); section.id = "route-overview"; section.setAttribute("aria-labelledby", "route-overview-heading");
        const title = node("h2", c.title); title.id = "route-overview-heading"; title.tabIndex = -1; section.append(title);
        const content = node("div", undefined, "overview-content"); section.append(content);
        const brief = root.JSGRouteLanguages?.summary ? node('div') : null;
        const compact = root.JSGRouteLanguages?.resultCopy[language];
        let detail;
        if (brief) {
            detail = node('details', undefined, 'result-details'); detail.append(node('summary', compact.details), content);
            section.append(brief, detail);
        }
        const actions = node("div", undefined, "overview-actions");
        const next = node("button", "", controller ? "btn btn-secondary" : "btn btn-primary"); next.type = "button"; next.dataset.overviewNext = "";
        const print = node("button", c.print, "btn btn-secondary"); print.type = "button"; print.dataset.overviewPrint = "";
        actions.append(next, print); (detail || section).append(actions);
        const stage = result.querySelector(".study-plan");
        (stage || result).prepend(section);
        const money = value => typeof value !== "number" || !Number.isFinite(value) ? c.unknown : new Intl.NumberFormat(language === "jp" ? "ja-JP" : language === "en" ? "en-US" : "ru-RU", { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(value);
        const amount = (low, high) => high === null || high === undefined ? c.unknown : low === null || low === undefined || low === high ? money(high) : `${money(low)} – ${money(high)}`;
        const date = value => /^20\d{2}-(0[1-9]|1[0-2])$/.test(value) ? new Intl.DateTimeFormat(language === "jp" ? "ja-JP" : language === "en" ? "en-US" : "ru-RU", { month: "short", year: "numeric" }).format(new Date(`${value}-01T12:00:00`)) : c.pending;
        let data;
        const affordability = controller && applyAlternative ? root.JSGRouteAffordability?.mount(() => controller.state(), language, applyAlternative, busy) : null;
        function reveal(target) {
            if (!target) return;
            for (let parent = target; parent && parent !== result; parent = parent.parentElement) if (parent.tagName === "DETAILS") parent.open = true;
            const focus = target.matches("input, select, textarea, button, a, summary") ? target : target.querySelector("summary, input:not([disabled]), select:not([disabled]), button:not([disabled]), a");
            (focus || target).focus(); target.scrollIntoView({ block: "start", behavior: "auto" });
        }
        next.addEventListener("click", () => {
            if (busy()) return;
            if (data.action === "school") { root.JSGRouteFlow.go(0); reveal(result.querySelector("#study-school")); }
            else if (data.action === "dates") { root.JSGRouteFlow.go(1); reveal(result.querySelector("#study-start")); }
            else if (data.action === "journey") {root.JSGRouteFlow.goPage("housing");reveal(result.querySelector('.journey-auto-housing, .journey-home:not([hidden])'));}
            else if (data.action === "second") {if(j)root.JSGRouteFlow.goPage(root.JSGJourneyNext?"study":data.path?.status==='ready'?"housing":"study");reveal(result.querySelector(root.JSGJourneyNext?'[name="continuation-school"]':data.path?.status === "overlap" || data.path?.status === "invalid" ? '[name="continuation-start"]' : data.path?.status === "choose" ? '[name="continuation-school"]' : '.continuation-costs'));}
            else if (data.action === "expenses") {if(j)root.JSGRouteFlow.goPage(root.JSGJourneyNext?"plan":"housing");reveal(result.querySelector(`[name="${data.budget.missing[0]}"], [name="budget-${data.budget.missing[0]}"]`) || result.querySelector("[data-flow-expenses]"));}
            else if (data.action === "request") reveal(result.querySelector(".school-inquiry"));
            else if (result.querySelector('[data-study-choice], [data-language-programmes]')) reveal(result.querySelector('[data-study-choice] button, [data-language-programmes] a'));
            else result.querySelector(".route-next a")?.click();
        });
        print.addEventListener("click", () => {
            if (busy()) return;
            document.body.classList.add("route-summary-print");
            try { root.print(); } catch { document.body.classList.remove("route-summary-print"); }
        });
        function update(latestAnswers) {
            if(latestAnswers?.goal)answers=latestAnswers;
            const state = controller?.state(); data = model(state, answers);
            section.hidden = Boolean(controller && !controller.selected());
            const preliminary = data.budget && !data.budget.dateKnown;
            const actionText = data.action==="journey"?j.review:preliminary && data.action === "dates" ? dateCopy[language].later : data.generic ? (result.querySelector('[data-study-choice], [data-language-programmes]') ? compact?.explore : result.querySelector(".route-next a span")?.textContent) || c.genericNext : c[data.action];
            next.disabled = print.disabled = busy(); next.textContent = actionText;
            const fragment = document.createDocumentFragment();
            const purpose = node("p", c[data.goal] || c.study, "overview-purpose"); fragment.append(purpose);
            const legs = node("ol", undefined, "overview-legs");
            const paths = [], compactCosts = [];
            legs.setAttribute("aria-label", v.stages);
            const leg = ({name, city, start, end, months, url, type, edit, career, school}) => {
                const row = node("li", undefined, career ? "overview-leg overview-career" : "overview-leg");
                const number = node("span", String(legs.children.length + 1).padStart(2, "0"), "overview-station"); number.setAttribute("aria-hidden", "true"); row.append(number);
                const card = node("div", undefined, "overview-leg-card"); row.append(card);
                const imagePath = cityImage(city);
                if (imagePath) {
                    const image = node("img", undefined, "overview-city-image"); image.src = imagePath; image.alt = ""; image.width = 1200; image.height = 800; image.loading = "lazy"; image.decoding = "async";
                    card.append(image);
                }
                const body = node("div", undefined, "overview-leg-body"); card.append(body);
                body.append(node("span", `${v.stage} ${legs.children.length + 1} · ${v[type] || c[type] || c.study}`, "overview-leg-type"));
                body.append(node("h3", name), node("p", root.JSGGuideCatalog?.cityLabel(city, language) || city || c.any, "overview-city"));
                const dates = node("p", undefined, "overview-dates");
                if (career) {
                    if (career.sector) body.append(node("p", career.sector, "overview-sector"));
                    const careerCopy = root.JSGStudyCareer.copy[language];
                    dates.textContent = data.journey?.work ? `${j.budgetPeriod}: ${date(data.journey.work.start)} → ${date(data.journey.work.end)} · ${data.journey.work.months} ${c.month}` : `${careerCopy.after}: ${career.end ? date(career.end) : careerCopy.unknownDate}`;
                    body.append(dates, node("p", v.intention, "overview-intention"));
                    const timing = node("details", undefined, "overview-career-timing"); timing.append(node("summary", c.when), node("p", careerCopy.timing)); body.append(timing);
                } else {
                    const time = value => { const el = node("time", date(value)); if (/^20\d{2}-(0[1-9]|1[0-2])$/.test(value)) el.dateTime = value; return el; };
                    dates.append(time(start)); if (end) dates.append(" → ", time(end));
                    body.append(dates); if (months) body.append(node("p", `${months} ${c.month}`, "overview-duration"));
                }
                const links = node("div", undefined, "overview-leg-links");
                if (edit) {
                    const button = node("button", v.edit, "overview-edit"); button.type = "button"; button.dataset.overviewEdit = edit;
                    button.setAttribute("aria-label", `${v.edit}: ${name}`); button.disabled = busy();
                    button.addEventListener("click", () => {
                        if (busy()) return;
                        if (edit === "first") { root.JSGRouteFlow.go(0); reveal(result.querySelector("#study-school")); }
                        else {if(j)root.JSGRouteFlow.goPage(edit==="second"?"study":"work");reveal(result.querySelector(edit === "second" ? '[name="continuation-school"]' : ".study-career"));}
                    }); links.append(button);
                }
                if (url && /^https:\/\//.test(url)) { const link = node("a", language === "ru" ? "Сайт учебного заведения ↗" : language === "jp" ? "学校公式サイト ↗" : "Institution website ↗"); link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer"; links.append(link); }
                if (links.childNodes.length) body.append(links);
                const media = school && root.JSGSchoolMedia?.get(school.name, city);
                paths.push({ title: name, context: [root.JSGGuideCatalog?.cityLabel(city, language) || city || c.any, dates.textContent, months ? `${months} ${c.month}` : ''].filter(Boolean).join(' · '),
                    city: root.JSGGuideCatalog?.cityLabel(city, language) || city || c.any, dates: dates.textContent, duration: months ? `${months} ${c.month}` : '', type,
                    media: media ? { ...media, alt: language === 'ru' ? media.alt : `${school.name} · ${city}` } : imagePath ? { src: imagePath, alt: '' } : undefined });
                legs.append(row); return row;
            };
            if (data.first) {
                leg({name: root.JSGGuideCatalog.campusName(data.first, state.city), city: state.city, start: state.start, end: data.budget?.end, months: state.months, url: root.JSGGuideCatalog.campusUrl(data.first, state.city), type: data.first.type, edit: "first", school: data.first});
                if (data.path) {
                    const second = root.JSGStudyContinuation.normalize(state.continuation, state);
                    const school = root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s => s.id === second.school);
                    leg({name: school ? root.JSGGuideCatalog.campusName(school, second.city) : c.chooseSecond, city: second.city, start: second.start, end: data.path.end, months: second.months, url: school ? root.JSGGuideCatalog.campusUrl(school, second.city) : null, type: second.type, edit: "second", school});
                }
            } else {
                leg({name: result.querySelector(".route-result-head h2")?.textContent || c[data.goal], city: answers.city === "any" ? c.any : answers.city, start: answers.targetDate, type: data.goal});
                if (answers.goal === "travel" && Number.isInteger(answers.tripDays)) fragment.append(node("p", `${answers.tripDays} ${c.days}`));
            }
            const career=root.JSGStudyCareer?.summary(state,answers,language);
            if(career) {
                const profession=root.JSGRouteLanguages?.workLabel(career.career.regions,language);
                leg({name: profession?`${career.path} · ${profession}`:career.path, city: career.career.city === "any" ? career.city : career.career.city, type: "work", edit: "career", career});
            }
            legs.dataset.count = String(legs.children.length);
            fragment.append(legs);
            if (preliminary) fragment.append(node("strong", dateCopy[language].preliminary, "overview-note"), node("p", dateCopy[language].note, "overview-note"));
            const costs = node("dl", undefined, "overview-money");
            const cost = (label, value) => { const cell = node("div"); cell.append(node("dt", label), node("dd", value)); costs.append(cell); compactCosts.push({label, value}); };
            if (data.generic) { cost(c.total, c.unknown); if (answers.budget !== null && Number.isFinite(answers.budget)) cost(c.available, money(answers.budget)); }
            else { cost(data.budget&&!data.budget.complete?clarity[language].start:c.start, amount(data.budget?.startupLow, data.budget?.startup)); cost(data.complete ? data.journey?j.total:career?root.JSGStudyCareer.copy[language].studyMoney:c.total : c.partial, amount(data.totalLow, data.total)); }
            if(data.journey?.fundingGap!==null&&data.journey?.fundingGap!==undefined)cost({ru:"Осталось накопить на весь путь",en:"Still to save for the whole path",jp:"全ルートの追加貯蓄額"}[language],money(data.journey.fundingGap));
            fragment.append(costs);
            if (data.budget?.tuition.status === "unknown") {
                const missingTuition = { ru: "Стоимость обучения пока неизвестна и в эти суммы не включена.", en: "Tuition is still unknown and is not included in these amounts.", jp: "学費は未確認のため、この金額には含まれていません。" };
                fragment.append(node("p", missingTuition[language], "overview-note overview-missing-tuition"));
            }
            if (affordability && !data.journey?.work) { affordability.update(); fragment.append(affordability.section); }
            if(!data.generic)fragment.append(node("p",clarity[language][data.complete?"estimate":"partial"],"overview-note"));
            if(data.journey)fragment.append(node("p",j.budgetNote,"overview-note"));else if(career)fragment.append(node("p",career.note,"overview-note"));
            if(data.journey?.transitions.length){
                const moves=node('section',undefined,'journey-transitions');moves.append(node('h3',j.additional));
                const list=node('ol');
                for(const move of data.journey.transitions){const li=node('li');li.append(node('strong',`${move.from||'—'} → ${move.to||'—'} · ${date(move.start)}`),node('p',`${j.moving}: ${move.moving===null?j.unknown:money(move.moving)} · ${j.setup}: ${move.setup===null?j.unknown:money(move.setup)}`));list.append(li);}
                if(data.journey.work?.gapMonths>0){const li=node('li',`${j.gap}: ${data.journey.work.gapMonths} ${c.month} · ${money(data.journey.work.gap)}`);list.append(li);}
                moves.append(list);fragment.append(moves);
            }
            const groups = breakdown(data);
            if (groups.length) {
                const chart = node("section", undefined, "overview-breakdown"); chart.setAttribute("aria-labelledby", "overview-breakdown-heading");
                const heading = node("h3", v.breakdown); heading.id = "overview-breakdown-heading"; chart.append(heading);
                const bar = node("div", undefined, "overview-cost-bar"); bar.setAttribute("aria-hidden", "true");
                for (const group of groups.filter(group => group.high > 0)) {
                    const segment = node("span", undefined, `overview-tone-${group.key}`); segment.style.flexGrow = String(group.high); bar.append(segment);
                }
                if (bar.childNodes.length) chart.append(bar, node("p", v.shares, "overview-chart-note"));
                const legend = node("dl", undefined, "overview-cost-legend");
                for (const group of groups) {
                    const row = node("div", undefined, `overview-tone-${group.key}`); row.dataset.budgetGroup = group.key;
                    row.dataset.incomplete = String(group.missing);
                    const label = node("dt", v.categories[group.key]);
                    const value = node("dd", !group.known || group.missing && group.high === 0 ? v.unknown : amount(group.low, group.high));
                    if (group.missing && group.high > 0) value.append(node("small", v.known));
                    row.append(label, value); legend.append(row);
                }
                chart.append(legend);
                if (data.budget?.tuition.insurance) chart.append(node("p", insuranceNote[language] || insuranceNote.ru, "overview-note overview-insurance-note"));
                fragment.append(chart);
            }
            if (data.budget) fragment.append(node("p", c.startupNote.replace("{n}", data.budget.startupMonths), "overview-note"));
            if (data.path?.gapMonths > 0) fragment.append(node("p", `${c.gap}: ${data.path.gapMonths} ${c.month}. ${c.gapNote}`, "overview-note"));
            const clarifications=node("details",undefined,"overview-clarifications");
            clarifications.append(node("summary",c.clarify));
            clarifications.open=Boolean(data.path && data.path.status!=="ready" || data.first && !data.budget);
            const issues = node("ul", undefined, "overview-issues");
            for (const item of data.issues) issues.append(node("li", `${item.stage ? `${c[`stage${item.stage}`]}: ` : ""}${c.items[item.key] || c[item.key] || c.unknown}`));
            for(const item of data.journey?.missing||[])issues.append(node('li',`${item.stage?`${j[item.stage]}: `:''}${j[item.key]||c.unknown}`));
            if (data.path && data.path.status !== "ready") issues.append(node("li", data.path.status === "overlap" ? c.overlap : data.path.status === "invalid" ? c.invalid : data.path.status === "dates" ? dateCopy[language].path : c.chooseSecond));
            if (data.first && !data.budget) issues.append(node("li", c.invalid));
            if (!data.generic && (data.budget?.tuition.status !== "official" || data.path)) issues.append(node("li", c.estimates));
            issues.append(node("li", data.generic ? c.generic : c.source)); clarifications.append(issues);
            fragment.append(clarifications, node("h3", c.next), node("p", actionText, "overview-next-print"));
            content.replaceChildren(fragment);
            if (brief) root.JSGRouteLanguages.summary(brief, {
                language, paths, costs: compactCosts, journey: Boolean(data.journey && root.JSGJourneyNext),
                note: data.generic ? c.generic : [clarity[language][data.complete ? 'estimate' : 'partial'], data.journey?j.budgetNote:career?.note].filter(Boolean).join(' '),
                pending: [
                    data.path && data.path.status !== 'ready' ? data.path.status === 'overlap' ? c.overlap : data.path.status === 'invalid' ? c.invalid : data.path.status === 'dates' ? dateCopy[language].path : c.chooseSecond : '',
                    data.budget?.tuition.status === 'unknown' ? content.querySelector('.overview-missing-tuition')?.textContent : '',
                    ...[...issues.children].map(item => item.textContent),
                    preliminary ? dateCopy[language].preliminary : '',
                    ...(!state ? root.JSGRouteLanguages.profileNotes(answers, language) : []),
                ].filter(Boolean),
                next: { label: actionText, description: data.complete ? undefined : compact.incomplete, run: () => next.click() }, busy: busy(),
            });
        }
        update(); return { section, update, copy: c };
    }
    root.addEventListener?.("afterprint", () => document.body.classList.remove("route-summary-print"));
    root.JSGRouteOverview = Object.freeze({ model, breakdown, mount, cityImage });
})(globalThis);
