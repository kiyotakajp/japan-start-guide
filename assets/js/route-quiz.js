/* One question at a time; personal-route remains the owner of answers and saving. */
(function (root) {
    "use strict";
    const copy = {
        ru: {
            title: "Твой первый шаг в Японию", intro: "Ответь на короткие вопросы. Подберём отправную точку, затем шаг за шагом разберём варианты и расходы.",
            question: "Вопрос", of: "из", next: "Продолжить", build: "Подобрать мой путь", unknown: "Пока не знаю", unknownBudget: "Сначала хочу узнать стоимость", chosen: "Выбрано", months: "Примерно через {n} мес.",
            budgetPending: "Бюджет пока не указан: сначала посмотри расходы, затем сравни их со своими средствами.", datePending: "Дата пока не выбрана. Наборы, сроки подготовки и доступность нужно проверить после её выбора.",
            questions: {
                goal: ["Зачем ты хочешь в Японию?", "Начнём с главного. Ответы можно менять — это не заявка и не обязательство."],
                studyTarget: ["Чему ты хочешь учиться?", "Если пока не знаешь, поможем выбрать первый этап по уровню языка и образованию."],
                japanese: ["Как у тебя с японским?", "Выбери ближайший к тебе вариант. Это самооценка, не подтверждение JLPT. Ниже объясним, нужна ли языковая подготовка."],
                languageSchool: ["Какую языковую школу выбираешь?", "Выбери школу и город кампуса. Они перейдут в твой маршрут; срок и расходы уточним после анкеты. Это не заявка и не подтверждение свободных мест."],
                education: ["Какое образование уже есть?", "Это контекст для маршрута. Условия поступления и работы нужно проверять отдельно."],
                experience: ["Есть ли опыт работы?", "Поможет различить подготовку с нуля и прямой поиск работодателя."],
                age: ["Твоя возрастная группа?", "Нужен только общий контекст, не дата рождения. Возраст сам по себе не закрывает путь."],
                travelStyle: ["Что хочется увидеть в поездке?", "Подберём готовые маршруты из каталога по твоим интересам."],
                tripDays: ["На сколько дней хочется поехать?", "Примерно тоже подойдёт. Сопоставим длительность с готовыми маршрутами; можно изменить позже."],
                city: ["Есть город, в который хочется?", "Город поможет сузить варианты. «Пока не решил(а)» оставит выбор открытым — ничего не выберем за тебя."],
                targetDate: ["Когда хотелось бы приехать?", "Можно выбрать месяц, примерный горизонт или пока пропустить. Это желание, не подтверждённая дата набора."],
                budget: ["Сколько денег планируешь выделить?", "На одного человека: для учёбы — на первый год, для поездки — на весь срок. Если ещё не считал(а), сначала посмотри стоимость."],
                companions: ["С кем планируешь ехать?", "Базовый расчёт будет на одного человека. Для спутников расходы и документы нужно проверять отдельно."]
            },
            workBudget: "Укажи доступные средства на подготовку и первое время. Это не цена переезда и не требование для визы. Пока не знаешь — пропусти.",
            schoolCity: "Город школы", allCities: "Все города", schoolLater: "Пока не выбрал(а) — решу позже", schoolPending: "Выбери школу или явно отложи выбор. Ничего не выберем за тебя.", schoolEmpty: "В этом городе пока нет языковых школ в каталоге. Можно посмотреть другой город или отложить выбор.", schoolWebsite: "О школе ↗",
            trail: "Твой выбор", edit: "Изменить ответ", resume: "Ответы сохраняются в этом браузере. Можно вернуться позже.", japaneseNone: "С нуля / не уверен(а) в уровне"
        },
        en: {
            title: "Your first step towards Japan", intro: "Answer a few short questions. Find a starting point, then work through your options and costs one step at a time.",
            question: "Question", of: "of", next: "Continue", build: "Find my starting point", unknown: "Not sure yet", unknownBudget: "Show me the costs first", chosen: "Selected", months: "In about {n} months",
            budgetPending: "No budget entered yet: explore the costs before comparing them with your available funds.", datePending: "No date chosen yet. Check intakes, preparation time and availability once you choose it.",
            questions: {
                goal: ["What brings you to Japan?", "Start with your main goal. You can change your answers; this is not an application or commitment."],
                studyTarget: ["What would you like to study?", "Not sure yet? Your Japanese and education will help us suggest a first stage."],
                japanese: ["How is your Japanese?", "Choose the closest option. This is self-assessment, not JLPT certification. Below we explain language preparation."],
                languageSchool: ["Which language school would you choose?", "Choose a school and campus city for your route. We will work out duration and costs after the questions. This is not an application or confirmation of availability."],
                education: ["What education have you completed?", "This provides context for your route. Admission and employment requirements need a separate check."],
                experience: ["Do you have work experience?", "This helps distinguish preparation from scratch from a direct employer search."],
                age: ["Which age group are you in?", "Only general context, not your birth date. Age alone does not rule out a route."],
                travelStyle: ["What would you like to explore?", "We will suggest ready-made catalogue routes based on your interests."],
                tripDays: ["How many days would you like to visit?", "An estimate is fine. We will compare the length with catalogue routes; you can change it later."],
                city: ["Do you have a city in mind?", "A city narrows the options. Choose ‘Not decided yet’ to keep them open — we will not select a city for you."],
                targetDate: ["When would you like to arrive?", "Choose a month, an approximate timeframe or skip for now. This is a preference, not a confirmed intake."],
                budget: ["How much can you set aside?", "Per person: the first year for study or the whole trip for travel. Not calculated yet? Explore the costs first."],
                companions: ["Who are you going with?", "The basic estimate is per person. Check your companions’ costs and documents separately."]
            },
            workBudget: "Enter funds for preparation and your initial stay. This is not a relocation price or a visa requirement. You can skip it for now.",
            schoolCity: "School city", allCities: "All cities", schoolLater: "Not chosen yet — decide later", schoolPending: "Choose a school or explicitly leave it for later. We will not choose for you.", schoolEmpty: "Our catalogue has no language schools in this city yet. Browse another city or decide later.", schoolWebsite: "About the school ↗",
            trail: "Your answers", edit: "Edit answer", resume: "Answers stay in this browser. You can come back later.", japaneseNone: "Starting from scratch / unsure of my level"
        },
        jp: {
            title: "日本への最初の一歩", intro: "短い質問に答えて、自分に合う出発点を見つけましょう。その後、選択肢と費用を一つずつ確認できます。",
            question: "質問", of: "/", next: "次へ", build: "自分に合う進路を見る", unknown: "まだ決めていない", unknownBudget: "先に費用を知りたい", chosen: "選択中", months: "約{n}か月後",
            budgetPending: "予算は未入力です。まず費用を調べ、その後で手元の資金と比較しましょう。", datePending: "来日時期は未定です。選択後に募集時期、準備期間、空き状況を確認してください。",
            questions: {
                goal: ["日本で何をしたいですか？", "まず主な目的から。回答は変更できます。申込みや契約ではありません。"],
                studyTarget: ["何を学びたいですか？", "まだ決めていない場合は、日本語力と学歴から最初の段階を提案します。"],
                japanese: ["今の日本語レベルは？", "近いものを選んでください。自己評価であり、JLPTの証明ではありません。下で日本語の準備について説明します。"],
                languageSchool: ["どの日本語学校を選びますか？", "学校とキャンパスの都市を選ぶと、ルートに引き継がれます。期間と費用は質問の後で確認します。申込みや空き状況の確認ではありません。"],
                education: ["修了した教育課程は？", "進路を考えるための背景情報です。入学・就職の条件は別途確認が必要です。"],
                experience: ["職歴はありますか？", "基礎からの準備か、企業への直接応募かを考える参考にします。"],
                age: ["年齢層を教えてください", "生年月日ではなく大まかな背景情報です。年齢だけで進路を除外しません。"],
                travelStyle: ["旅で何を楽しみたいですか？", "興味に合わせてカタログのモデルコースを提案します。"],
                tripDays: ["何日間の旅行を考えていますか？", "おおよその日数で大丈夫です。モデルコースと比較します。後で変更できます。"],
                city: ["希望する都市はありますか？", "都市から候補を絞ります。「まだ決めていない」なら選択肢を残します。勝手に都市を決めることはありません。"],
                targetDate: ["いつ来日したいですか？", "月や大まかな時期を選ぶか、今は未定にできます。希望時期であり、入学時期の確定ではありません。"],
                budget: ["用意できる予算は？", "1人分で、留学は初年度、旅行は全日程の予算です。まだ計算していなければ、先に費用を見ましょう。"],
                companions: ["誰と来日しますか？", "基本の費用計算は1人分です。同行者の費用や書類は別に確認してください。"]
            },
            workBudget: "準備と滞在初期に使える資金を入力してください。移住費用や査証の資金要件ではありません。未定でも続けられます。",
            schoolCity: "学校の都市", allCities: "すべての都市", schoolLater: "まだ決めていない・後で選ぶ", schoolPending: "学校を選ぶか、後で選ぶことを指定してください。自動選択はしません。", schoolEmpty: "この都市の日本語学校はまだ掲載されていません。別の都市を見るか、後で選べます。", schoolWebsite: "学校の詳細 ↗",
            trail: "回答内容", edit: "回答を変更", resume: "回答はこのブラウザに保存されます。後で続けられます。", japaneseNone: "これから学ぶ／レベルがわからない"
        }
    };
    const node = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
    const schoolChoices = (type = "language") => root.JSGStudyPlan.schools(root.JSGGuideCatalog)
        .filter(school => school.type === type)
        .flatMap(school => root.JSGGuideCatalog.schoolCities(school).map(city => ({ value: `${school.id}:${city}`, school, city })));
    // Resolve only real school/campus pairs, never trust a draft's name or URL.
    const selectedSchool = value => typeof value === "string" ? schoolChoices().find(choice => choice.value === value) || null : null;
    const selectedInstitution = (value, type) => ["college", "university"].includes(type) && typeof value === "string" ? schoolChoices(type).find(choice => choice.value === value) || null : null;
    function mount(form, getLanguage) {
        let key = "goal", lastLanguage = "";
        const c = () => copy[getLanguage()] || copy.ru;
        const question = name => name === "educationInstitution" ? [ec().institutionTitle, ec().institutionHint] : root.JSGRouteLanguages.question(name, getLanguage()) || c().questions[name] || root.JSGWorkGuide.questions(getLanguage())[name];
        const field = name => form.elements[name];
        for (const name of ["educationBasis", "educationWorkTarget"]) {
            const input = node("input"); input.type = "hidden"; input.name = name; form.append(input);
        }
        const educationAnswers = () => Object.fromEntries(["goal", "workTarget", "studyTarget", "education", "educationBasis", "educationWorkTarget"].map(name => [name, field(name).value]));
        const educationGate = () => root.JSGRouteLanguages.educationState(educationAnswers());
        const ec = () => root.JSGRouteLanguages.educationCopy[getLanguage()];
        const educationNotice = node("div"); educationNotice.id = "routeEducationAdvice";
        field("education").closest(".route-fields").after(educationNotice);
        const institutionStep = node("section", "", "route-step quiz-institution-step");
        institutionStep.dataset.routeStep = "institution"; institutionStep.hidden = true;
        const institutionHeading = node("header", "", "route-step-heading"), institutionTitle = node("h2"), institutionIntro = node("p"), institutionHeadingCopy = node("div");
        institutionTitle.tabIndex = -1; institutionHeadingCopy.append(institutionTitle, institutionIntro); institutionHeading.append(node("span"), institutionHeadingCopy);
        const institutionValue = node("select"); institutionValue.name = "educationInstitution"; institutionValue.hidden = true;
        const institutionCity = node("select"); institutionCity.name = "educationInstitutionCity"; institutionCity.id = "quizInstitutionCity";
        const institutionCityLabel = node("label", "", "quiz-school-filter"), institutionCaption = node("span"); institutionCityLabel.append(institutionCaption, institutionCity);
        const institutionStatus = node("p", "", "quiz-school-status"); institutionStatus.id = "quizInstitutionRequirement"; institutionStatus.setAttribute("role", "status");
        const institutionGrid = node("div", "", "quiz-school-grid"); institutionGrid.setAttribute("role", "group"); institutionGrid.setAttribute("aria-describedby", institutionStatus.id);
        const institutionChange = node("button", "", "btn btn-secondary"); institutionChange.type = "button";
        institutionChange.addEventListener("click", () => { key = "studyTarget"; render(); focus(); });
        institutionStep.append(institutionHeading, institutionValue, institutionCityLabel, institutionStatus, institutionGrid, institutionChange);
        form.querySelector(".route-form-actions").before(institutionStep);
        function refreshInstitutions() {
            const value = institutionValue.value, city = institutionCity.value;
            institutionValue.replaceChildren(new Option(ec().institutionPending, ""), ...["college", "university"].flatMap(type => schoolChoices(type)).map(choice => new Option(`${root.JSGGuideCatalog.campusName(choice.school, choice.city)} · ${root.JSGGuideCatalog.cityLabel(choice.city, getLanguage())}`, choice.value)));
            institutionValue.value = value;
            institutionCity.replaceChildren(new Option(c().allCities, ""), ...[...field("city").options].filter(o => o.value && o.value !== "any").map(o => new Option(o.textContent, o.value)));
            institutionCity.value = city;
        }
        function renderInstitutions() {
            refreshInstitutions(); institutionCaption.textContent = c().schoolCity; institutionChange.textContent = ec().change;
            institutionValue.setAttribute("aria-label", ec().institutionTitle); institutionGrid.setAttribute("aria-label", ec().institutionTitle);
            const chosen = selectedInstitution(institutionValue.value, field("studyTarget").value);
            institutionStatus.textContent = chosen ? `${c().chosen}: ${root.JSGGuideCatalog.campusName(chosen.school, chosen.city)} · ${chosen.city}` : ec().institutionPending;
            institutionStatus.classList.toggle("route-language-error", !chosen); institutionStep.classList.toggle("route-language-required", !chosen);
            institutionGrid.setAttribute("aria-invalid", String(!chosen)); institutionGrid.replaceChildren();
            for (const choice of schoolChoices(field("studyTarget").value).filter(choice => !institutionCity.value || institutionCity.value === choice.city.toLowerCase())) {
                const card = node("div", "", "quiz-school-card"), button = node("button", "", "quiz-option");
                button.type = "button"; button.dataset.quizInstitution = choice.value; button.setAttribute("aria-pressed", String(chosen?.value === choice.value));
                button.append(node("strong", root.JSGGuideCatalog.campusName(choice.school, choice.city)), node("span", root.JSGGuideCatalog.cityLabel(choice.city, getLanguage())));
                button.addEventListener("click", () => {
                    institutionValue.value = choice.value;
                    if (field("languagePath").value !== "school") field("city").value = choice.city.toLowerCase();
                    institutionValue.dispatchEvent(new Event("change", { bubbles: true }));
                    [...institutionGrid.querySelectorAll("button")].find(b => b.dataset.quizInstitution === choice.value)?.focus({ preventScroll: true });
                });
                const link = node("a", c().schoolWebsite); link.href = root.JSGGuideCatalog.campusUrl(choice.school, choice.city); link.target = "_blank"; link.rel = "noopener noreferrer";
                card.append(button, link); institutionGrid.append(card);
            }
            if (!institutionGrid.children.length) institutionGrid.append(node("p", ec().empty));
        }
        refreshInstitutions();
        const preparationGate = () => root.JSGRoutePath.workGate({ goal: field("goal").value, workTarget: field("workTarget").value, workSector: field("workSector").value, japanese: field("japanese").value }, getLanguage());
        const wrappers = new Map();
        const skips = new Map();
        const schoolStep = node("section", "", "route-step quiz-school-step");
        schoolStep.dataset.routeStep = "school"; schoolStep.hidden = true;
        const schoolHeading = node("header", "", "route-step-heading"), schoolTitle = node("h2"), schoolIntro = node("p"), schoolHeadingCopy = node("div");
        schoolTitle.tabIndex = -1; schoolHeadingCopy.append(schoolTitle, schoolIntro); schoolHeading.append(node("span"), schoolHeadingCopy);
        const schoolValue = node("select"); schoolValue.name = "languageSchool"; schoolValue.hidden = true;
        const cityFilter = node("select"); cityFilter.name = "languageSchoolCity"; cityFilter.id = "quizSchoolCity";
        const cityLabel = node("label", "", "quiz-school-filter"), cityCaption = node("span"); cityLabel.append(cityCaption, cityFilter);
        const schoolStatus = node("p", "", "quiz-school-status"); schoolStatus.setAttribute("role", "status");
        const schoolGrid = node("div", "", "quiz-school-grid"); schoolGrid.setAttribute("role", "group");
        const schoolLater = node("button", "", "quiz-option quiz-school-later"); schoolLater.type = "button"; schoolLater.dataset.quizSchoolLater = "";
        schoolStep.append(schoolHeading, schoolValue, cityLabel, schoolStatus, schoolGrid, schoolLater);
        form.querySelector(".route-form-actions").before(schoolStep);
        schoolStep.after(institutionStep);
        const choiceLabel = choice => `${root.JSGGuideCatalog.campusName(choice.school, choice.city)} · ${root.JSGGuideCatalog.cityLabel(choice.city, getLanguage())}`;
        function refreshSchoolOptions() {
            const value = schoolValue.value, filter = cityFilter.value;
            schoolValue.replaceChildren(new Option(c().schoolPending, ""), new Option(c().schoolLater, "later"), ...schoolChoices().map(choice => new Option(choiceLabel(choice), choice.value)));
            schoolValue.value = value;
            const cities = [...field("city").options].filter(option => option.value && option.value !== "any");
            cityFilter.replaceChildren(new Option(c().allCities, ""), ...cities.map(option => new Option(option.textContent, option.value)));
            cityFilter.value = filter;
        }
        function renderSchoolChoice() {
            refreshSchoolOptions(); cityCaption.textContent = c().schoolCity;
            schoolGrid.setAttribute("aria-label", c().questions.languageSchool[0]);
            schoolValue.setAttribute("aria-label", c().questions.languageSchool[0]);
            const selected = selectedSchool(schoolValue.value);
            const gate = preparationGate(), required = Boolean(gate?.requiresSchool);
            schoolStep.classList.toggle("route-language-required", required && !selected);
            schoolStatus.classList.toggle("route-language-error", required && !selected);
            schoolStatus.textContent = selected ? `${c().chosen}: ${choiceLabel(selected)}` : schoolValue.value === "later" ? c().schoolLater : c().schoolPending;
            if (required && !selected) schoolStatus.textContent = gate.schoolError;
            schoolStatus.id = "quizSchoolRequirement";
            schoolGrid.setAttribute("aria-describedby", schoolStatus.id);
            schoolGrid.setAttribute("aria-invalid", String(required && !selected));
            schoolGrid.replaceChildren();
            const supported = [...field("city").options].map(option => option.value);
            const choices = schoolChoices().filter(choice => supported.includes(choice.city.toLowerCase()) && (!cityFilter.value || cityFilter.value === choice.city.toLowerCase()));
            for (const choice of choices) {
                const card = node("div", "", "quiz-school-card"), button = node("button", "", "quiz-option");
                button.type = "button"; button.dataset.quizSchool = choice.value;
                button.setAttribute("aria-pressed", String(schoolValue.value === choice.value));
                button.append(node("strong", root.JSGGuideCatalog.campusName(choice.school, choice.city)), node("span", root.JSGGuideCatalog.cityLabel(choice.city, getLanguage())));
                button.addEventListener("click", () => {
                    schoolValue.value = choice.value; field("city").value = choice.city.toLowerCase();
                    schoolValue.dispatchEvent(new Event("change", { bubbles: true }));
                    [...schoolGrid.querySelectorAll("button")].find(item => item.dataset.quizSchool === choice.value)?.focus({ preventScroll: true });
                });
                const link = node("a", c().schoolWebsite);
                link.href = root.JSGGuideCatalog.campusUrl(choice.school, choice.city); link.target = "_blank"; link.rel = "noopener noreferrer";
                card.append(button, link); schoolGrid.append(card);
            }
            if (!choices.length) schoolGrid.append(node("p", c().schoolEmpty));
            schoolLater.textContent = c().schoolLater; schoolLater.setAttribute("aria-pressed", String(schoolValue.value === "later"));
            schoolLater.hidden = schoolLater.disabled = required;
        }
        schoolLater.addEventListener("click", () => { schoolValue.value = "later"; schoolValue.dispatchEvent(new Event("change", { bubbles: true })); });
        refreshSchoolOptions();
        const steps = [...form.querySelectorAll("[data-route-step]")];
        const advice = document.getElementById("routeLanguageAdvice");
        form.classList.add("route-quiz");
        const note = node("p", "", "quiz-resume"); form.after(note);
        const trail = node("details", "", "quiz-trail"), summary = node("summary"), answers = node("div");
        trail.append(summary, answers); form.querySelector(".route-form-actions").before(trail);
        const sequence = () => {
            const goal = field("goal").value;
            const school = goal !== "travel" && field("languagePath").value === "school";
            const degree = goal === "study" && field("studyTarget").value !== "language";
            const profile = goal === "travel" ? ["travelStyle", "tripDays"] : [
                ...(goal === "work" ? ["workTarget", ...(field("workTarget").value === "ssw" ? ["workSector"] : [])] : []),
                ...(goal === "study" ? ["studyTarget"] : []), "japanese",
                ...(degree ? ["studyTeaching"] : []), ...(school ? ["languageSchool"] : []), ...(degree ? ["english"] : []), "education",
                ...(goal === "study" && field("educationWorkTarget").value === "company" && ["college", "university"].includes(field("studyTarget").value) && !root.JSGRouteLanguages.considersEnglish({ ...educationAnswers(), studyTeaching: field("studyTeaching").value }) ? ["educationInstitution"] : []),
                ...(goal === "study" ? [] : ["experience"]), "age"
            ];
            const chosen = school ? selectedSchool(schoolValue.value) : goal === "study" && field("educationWorkTarget").value === "company" && profile.includes("educationInstitution") ? selectedInstitution(institutionValue.value, field("studyTarget").value) : null;
            const cityAnswered = chosen && field("city").value === chosen.city.toLowerCase();
            return ["goal", ...profile, ...(!cityAnswered ? ["city"] : []), "targetDate", "budget", "companions"];
        };
        const unknownFlag = name => ({budget:'budgetUnknown', targetDate:'targetUnknown', tripDays:'tripDaysUnknown'})[name];
        const unknown = name => field(unknownFlag(name)).value === "true";
        for (const name of ["budget", "targetDate", "tripDays"]) {
            const button = node("button", "", "quiz-skip"); button.type = "button"; button.dataset.quizUnknown = name;
            field(name).closest("label").after(button); skips.set(name, button);
            button.addEventListener("click", () => {
                field(name).value = "";
                field(unknownFlag(name)).value = "true";
                field(name).required = false;
                // A dedicated event must not be confused with typing a new amount/date.
                form.dispatchEvent(new Event("change", { bubbles: true }));
            });
        }
        const shortcuts = node("div", "", "quiz-shortcuts");
        field("targetDate").closest("label").after(shortcuts);
        for (const n of [6, 12, 24]) {
            const button = node("button"); button.type = "button"; button.dataset.quizMonths = n;
            button.addEventListener("click", () => {
                const now = new Date(), total = now.getFullYear() * 12 + now.getMonth() + n;
                field("targetDate").value = `${Math.floor(total / 12)}-${String(total % 12 + 1).padStart(2, "0")}`;
                field("targetDate").dispatchEvent(new Event("change", { bubbles: true }));
            });
            shortcuts.append(button);
        }
        function refreshOptions() {
            for (const select of form.querySelectorAll(".route-fields select")) {
                let group = wrappers.get(select.name);
                if (!group) {
                    group = node("div", "", "quiz-options"); group.dataset.quizOptions = select.name;
                    group.setAttribute("role", "group"); select.closest("label").after(group); wrappers.set(select.name, group);
                }
                group.setAttribute("aria-label", question(select.name)[0]);
                if(root.JSGRouteLanguages.choices(group,select,getLanguage(),value=>{
                    select.value=value;select.dispatchEvent(new Event("change",{bubbles:true}));
                }))continue;
                if(root.JSGWorkExplorer?.quizOptions(group,select,getLanguage(),value=>{
                    select.value=value;select.dispatchEvent(new Event("change",{bubbles:true}));
                }))continue;
                group.replaceChildren();
                for (const option of [...select.options].filter(o => o.value)) {
                    const title = select.name === "japanese" && option.value === "none" ? c().japaneseNone : option.textContent;
                    const button = node("button", title, "quiz-option"); button.type = "button";
                    button.dataset.quizValue = option.value;
                    button.addEventListener("click", () => {
                        select.value = option.value; select.dispatchEvent(new Event("change", { bubbles: true }));
                    }); group.append(button);
                }
            }
        }
        function render() {
            const list = sequence(); if (!list.includes(key)) key = "goal";
            if (educationGate().blocked && list.includes("education") && list.indexOf(key) > list.indexOf("education")) key = "education";
            if (list.includes("educationInstitution") && list.indexOf(key) > list.indexOf("educationInstitution") && !selectedInstitution(institutionValue.value, field("studyTarget").value)) key = "educationInstitution";
            // A restored draft or editing an earlier answer cannot bypass preparation.
            if (preparationGate()?.requiresSchool && list.indexOf(key) > list.indexOf("japanese")) {
                if (field("languagePath").value !== "school") key = "japanese";
                else if (!selectedSchool(schoolValue.value) && list.indexOf(key) > list.indexOf("languageSchool")) key = "languageSchool";
            }
            schoolValue.disabled = cityFilter.disabled = !list.includes("languageSchool"); schoolValue.required = !schoolValue.disabled;
            if (key === "languageSchool") renderSchoolChoice();
            institutionValue.disabled = institutionCity.disabled = !list.includes("educationInstitution"); institutionValue.required = !institutionValue.disabled;
            if (key === "educationInstitution") renderInstitutions();
            if (lastLanguage !== getLanguage() || !wrappers.size) { refreshOptions(); lastLanguage = getLanguage(); }
            const index = list.indexOf(key), element = key === "goal" ? form.querySelector("[name=goal]") : field(key);
            const current = element.closest("[data-route-step]");
            form.dataset.quizQuestion = key;
            steps.forEach(step => { step.hidden = step !== current; });
            for (const label of form.querySelectorAll(".route-fields label")) label.hidden = !label.contains(element) || element.tagName === "SELECT";
            for (const [name, group] of wrappers) {
                group.hidden = name !== key;
                if(root.JSGRouteLanguages.choices(group,field(name),getLanguage(),value=>{
                    field(name).value=value;field(name).dispatchEvent(new Event("change",{bubbles:true}));
                }))continue;
                for (const button of group.querySelectorAll("button[data-quiz-value]")) button.setAttribute("aria-pressed", String(button.dataset.quizValue === field(name).value));
                for (const card of group.querySelectorAll("[data-work-option]")) card.dataset.selected=String(card.dataset.workOption===field(name).value);
                const chosen=group.querySelector("[data-work-selection]");
                if(chosen) {
                    chosen.hidden=!field(name).value||field(name).value==="undecided";
                    chosen.textContent=`${root.JSGWorkExplorer.label("selected",getLanguage())}: ${field(name).selectedOptions[0]?.textContent||""}`;
                }
            }
            educationNotice.hidden = key !== "education";
            root.JSGRouteLanguages.educationNotice(educationNotice, educationAnswers(), getLanguage(), action => {
                if (action === "review") {
                    field("educationBasis").value = educationGate().token;
                    field("educationBasis").dispatchEvent(new Event("change", { bubbles: true }));
                } else form.dispatchEvent(new CustomEvent("educationStudy", { detail: action }));
            });
            const [title, explanation] = question(key);
            const heading = current.querySelector("h2"), hint = current.querySelector(".route-step-heading p");
            heading.textContent = title; heading.id = `quiz-question-${key}`;
            hint.textContent = key === "budget" && ["move", "work"].includes(field("goal").value) ? c().workBudget : explanation;
            hint.id = `quiz-hint-${key}`;
            current.querySelector(".route-step-heading > span").textContent = String(index + 1).padStart(2, "0");
            if (element.tagName === "INPUT") element.setAttribute("aria-describedby", hint.id);
            for (const [name, button] of skips) {
                button.hidden = key !== name; button.textContent = name === "budget" ? c().unknownBudget : c().unknown;
                button.setAttribute("aria-pressed", String(unknown(name))); field(name).required = !unknown(name);
            }
            shortcuts.hidden = key !== "targetDate";
            for (const button of shortcuts.children) button.textContent = c().months.replace("{n}", button.dataset.quizMonths);
            // Ask about teaching language before suggesting preparation for a degree.
            advice.classList.toggle("quiz-off", !(["studyTeaching", "english"].includes(key) || key === "japanese" && (field("goal").value !== "study" || field("studyTarget").value === "language")));
            const text = `${c().question} ${index + 1} ${c().of} ${list.length}`;
            document.getElementById("routeProgressText").textContent = text;
            document.getElementById("routeProgressName").textContent = key === "goal" ? "" : form.querySelector("[name=goal]:checked")?.closest("label").querySelector("strong").textContent || "";
            const progress = document.querySelector(".route-progress"); progress.setAttribute("aria-valuemax", list.length); progress.setAttribute("aria-valuenow", index + 1);
            const bar = document.getElementById("routeProgressBar"); bar.dataset.step = index + 1;
            // No inline styles: the app's CSP permits external stylesheets only.
            bar.dataset.quizTotal = list.length;
            document.getElementById("routeBack").hidden = index === 0;
            document.getElementById("routeNext").textContent = index === list.length - 1 ? c().build : c().next;
            document.querySelector(".route-intro h1").textContent = c().title;
            document.querySelector(".route-intro > div > p:last-child").textContent = c().intro;
            note.textContent = c().resume; note.hidden = form.hidden;
            summary.textContent = c().trail; trail.hidden = index === 0;
            answers.replaceChildren();
            for (const name of list.slice(0, index)) {
                let value;
                if (name === "goal") value = form.querySelector("[name=goal]:checked")?.closest("label").querySelector("strong").textContent;
                else if (["budget", "targetDate", "tripDays"].includes(name) && unknown(name)) value = c().unknown;
                else if (field(name).tagName === "SELECT") value = field(name).selectedOptions[0]?.textContent;
                else value = field(name).value;
                const button = node("button"); button.type = "button"; button.dataset.quizEdit = name;
                button.append(node("span", question(name)[0]), node("strong", value || c().unknown));
                button.setAttribute("aria-label", `${c().edit}: ${question(name)[0]} ${value || ""}`);
                button.addEventListener("click", () => { key = name; trail.open = false; render(); focus(); form.dispatchEvent(new Event("input", { bubbles: true })); });
                answers.append(button);
            }
            root.JSGWorkQuizDesign?.update(form, key, getLanguage(), index, list.length);
        }
        function focus() { form.querySelector("[data-route-step]:not([hidden]) h2")?.focus(); }
        function validateEducation() {
            const list = sequence(), gate = educationGate();
            let target, message;
            if (gate.blocked && list.indexOf(key) >= list.indexOf("education") && list.includes("education")) {
                key = "education"; render(); target = educationNotice; message = gate.kind === "work" ? ec().error : ec().nineError;
            } else if (list.includes("educationInstitution") && list.indexOf(key) >= list.indexOf("educationInstitution") && !selectedInstitution(institutionValue.value, field("studyTarget").value)) {
                key = "educationInstitution"; render(); target = institutionStep; message = ec().institutionPending;
            } else return true;
            const error = document.getElementById("routeFormError"); error.textContent = message; error.hidden = false;
            target.classList.remove("route-choice-attention"); void target.offsetWidth; target.classList.add("route-choice-attention");
            target.scrollIntoView({ block: "nearest", behavior: "auto" });
            (target === institutionStep ? institutionCity : target.querySelector("button, summary"))?.focus({ preventScroll: true });
            return false;
        }
        function validatePreparation() {
            const gate = preparationGate(), list = sequence();
            if (!gate?.requiresSchool || list.indexOf(key) < list.indexOf("japanese")) return true;
            let target, message;
            if (field("languagePath").value !== "school") {
                key = "japanese"; render(); target = advice; message = gate.required;
            } else if (key !== "japanese" && !selectedSchool(schoolValue.value)) {
                key = "languageSchool"; render(); target = schoolStep; message = gate.schoolError;
            } else return true;
            const error = document.getElementById("routeFormError"); error.textContent = message; error.hidden = false;
            target.classList.remove("route-choice-attention");
            // Restart the short feedback animation on repeated clicks; CSS respects reduced motion.
            void target.offsetWidth;
            target.classList.add("route-choice-attention");
            target.scrollIntoView({ block: "nearest", behavior: "auto" });
            (key === "languageSchool" ? cityFilter : advice.querySelector('[data-language-path="school"]'))?.focus({ preventScroll: true });
            return false;
        }
        return {
            render, copy: c, current: () => key, sequence, focus, validatePreparation, validateEducation,
            last: () => key === sequence().at(-1),
            go(delta) { const list = sequence(); key = list[Math.max(0, Math.min(list.length - 1, list.indexOf(key) + delta))]; render(); focus(); },
            restore(name) { key = sequence().includes(name) ? name : "goal"; render(); },
            reset() { key = "goal"; render(); },
            fields() { return key === "goal" ? [...form.querySelectorAll("[name=goal]")] : [field(key)]; },
            invalidFocus() { (key === "goal" ? form.querySelector("[name=goal]") : key === "languageSchool" ? cityFilter : wrappers.get(key)?.querySelector("button") || field(key)).focus(); },
            refresh() { lastLanguage = ""; refreshSchoolOptions(); refreshInstitutions(); render(); },
            hideNote() { note.hidden = true; }
        };
    }
    root.JSGRouteQuiz = Object.freeze({ mount, copy, selectedSchool, selectedInstitution });
})(globalThis);
