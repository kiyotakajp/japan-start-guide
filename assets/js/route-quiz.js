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
            trail: "Твой выбор", edit: "Изменить ответ", resume: "Ответы сохраняются в этом браузере. Можно вернуться позже."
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
            trail: "Your answers", edit: "Edit answer", resume: "Answers stay in this browser. You can come back later."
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
            trail: "回答内容", edit: "回答を変更", resume: "回答はこのブラウザに保存されます。後で続けられます。"
        }
    };
    const schoolChoices = (type = "language") => root.JSGStudyPlan.schools(root.JSGGuideCatalog)
        .filter(school => school.type === type)
        .flatMap(school => root.JSGGuideCatalog.schoolCities(school).map(city => ({ value: `${school.id}:${city}`, school, city })));
    // Resolve only real school/campus pairs, never trust a draft's name or URL.
    const selectedSchool = value => typeof value === "string" ? schoolChoices().find(choice => choice.value === value) || null : null;
    const selectedInstitution = (value, type) => ["college", "university"].includes(type) && typeof value === "string" ? schoolChoices(type).find(choice => choice.value === value) || null : null;
    function mount(form, getLanguage, getGoalCopy, actions) {
        const c = () => copy[getLanguage()] || copy.ru;
        const question = name => name === "educationInstitution" ? [ec().institutionTitle, ec().institutionHint] : root.JSGRouteLanguages.question(name, getLanguage()) || c().questions[name] || root.JSGWorkGuide.questions(getLanguage())[name];
        const field = name => form.elements[name];
        const goalHost = form.querySelector(".route-choice-grid-goals");
        const educationAnswers = () => Object.fromEntries(["goal", "workTarget", "studyTarget", "education", "educationBasis", "educationWorkTarget"].map(name => [name, field(name).value]));
        const educationGate = () => root.JSGRouteLanguages.educationState(educationAnswers());
        const ec = () => root.JSGRouteLanguages.educationCopy[getLanguage()];
        const educationNotice = form.querySelector("#routeEducationAdvice");
        const presentation = () => ({language:getLanguage(),work:root.JSGWorkExplorer.workChoiceData(getLanguage()),sectors:root.JSGWorkExplorer.sectorChoiceData(getLanguage())});
        const content = root.JSGRouteLanguages.mountQuestionnaireContent(form,presentation(),{
            editable:()=>actions.canEdit?.()!==false,
            education:action=>{
                if(action==="review"){field("educationBasis").value=educationGate().token;field("educationBasis").dispatchEvent(new Event("change",{bubbles:true}));}
                else form.dispatchEvent(new CustomEvent("educationStudy",{detail:action}));
            },
            edit:name=>{if(!sequence().includes(name))return;navigation.restore(name);render();content.focus();form.dispatchEvent(new Event("input",{bubbles:true}));}
        });
        const institutionStep = form.querySelector('[data-school-question="institution"]');
        const institutionHost = institutionStep.querySelector('[data-school-picker-root]');
        const pickerCities = () => [...field("city").options].filter(option => option.value && option.value !== "any").map(option => ({ value: option.value, label: option.textContent }));
        const pickerData = (type, value, filter, required, requiredMessage, title) => ({
            kind:type, value, filter, required, requiredMessage, title, disabled:false, cities:pickerCities(),
            choices:(type==="language"?["language"]:["college","university"]).flatMap(kind=>schoolChoices(kind)).map(choice=>({
                value:choice.value, schoolId:choice.school.id, type:choice.school.type, city:choice.city,
                name:root.JSGGuideCatalog.campusName(choice.school,choice.city),
                cityLabel:root.JSGGuideCatalog.cityLabel(choice.city,getLanguage()),
                url:root.JSGGuideCatalog.campusUrl(choice.school,choice.city)
            })),
            copy:{city:c().schoolCity,allCities:c().allCities,pending:type==="language"?c().schoolPending:ec().institutionPending,
                later:c().schoolLater,empty:type==="language"?c().schoolEmpty:ec().empty,website:c().schoolWebsite,chosen:c().chosen,change:ec().change}
        });
        const schoolQuestions=root.JSGRouteLanguages.mountSchoolQuestions(form,{
            language:pickerData("language","","",false,"",c().questions.languageSchool[0]),
            institution:pickerData("college","","",true,ec().institutionPending,ec().institutionTitle)
        },{
            editable:()=>actions.canEdit?.()!==false,
            institution:{
                onFilter:value=>{institutionCity.value=value;institutionCity.dispatchEvent(new Event("change",{bubbles:true}));},
                onChoose:value=>{
                    const choice=selectedInstitution(value,field("studyTarget").value);if(!choice||institutionValue.disabled)return;
                    institutionValue.value=choice.value;
                    if(field("languagePath").value!=="school")field("city").value=choice.city.toLowerCase();
                    institutionValue.dispatchEvent(new Event("change",{bubbles:true}));
                },
                onChangeType:()=>{navigation.restore("studyTarget");render();content.focus();}
            },
            language:{
                onFilter:value=>{cityFilter.value=value;cityFilter.dispatchEvent(new Event("change",{bubbles:true}));},
                onChoose:value=>{
                    if(schoolValue.disabled)return;
                    const choice=selectedSchool(value);
                    if(!choice&&(value!=="later"||preparationGate()?.requiresSchool))return;
                    schoolValue.value=value;if(choice)field("city").value=choice.city.toLowerCase();
                    schoolValue.dispatchEvent(new Event("change",{bubbles:true}));
                },
                onChangeType:()=>{}
            }
        });
        const institutionValue=field("educationInstitution"),institutionCity=field("educationInstitutionCity");
        const schoolValue=field("languageSchool"),cityFilter=field("languageSchoolCity");
        const schoolStep=form.querySelector('[data-school-question="language"]'),schoolHost=schoolStep.querySelector('[data-school-picker-root]');
        const preparationGate = () => root.JSGRoutePath.preparationGate({ goal: field("goal").value, workTarget: field("workTarget").value, workSector: field("workSector").value,
            japanese: field("japanese").value, studyTarget: field("studyTarget").value, studyTeaching: field("studyTeaching").value }, getLanguage());
        const institutionData=()=>({...pickerData(["college","university"].includes(field("studyTarget").value)?field("studyTarget").value:"college",institutionValue.value,institutionCity.value,true,ec().institutionPending,ec().institutionTitle),disabled:institutionValue.disabled});
        const languageData=()=>{const gate=preparationGate();return {...pickerData("language",schoolValue.value,cityFilter.value,Boolean(gate?.requiresSchool),gate?.schoolError||"",c().questions.languageSchool[0]),disabled:schoolValue.disabled};};
        const advice = form.querySelector("#routeLanguageAdvice");
        form.classList.add("route-quiz");
        const frame = root.JSGRouteLanguages.mountQuizFrame(form, actions);
        const navigation=root.JSGRouteLanguages.createQuestionnaire(()=>({
            answers:{...educationAnswers(),...Object.fromEntries(["goal","studyTarget","workTarget","languagePath","educationWorkTarget","studyTeaching","city"].map(name=>[name,field(name).value]))},
            campus:{languageSchoolCity:selectedSchool(schoolValue.value)?.city||null,institutionCity:selectedInstitution(institutionValue.value,field("studyTarget").value)?.city||null},
            guards:{educationBlocked:educationGate().blocked,institutionSelected:Boolean(selectedInstitution(institutionValue.value,field("studyTarget").value)),
                requiresSchool:Boolean(preparationGate()?.requiresSchool),languageSchoolSelected:Boolean(selectedSchool(schoolValue.value)),languagePath:field("languagePath").value}
        }));
        const sequence=()=>content.active()?navigation.sequence():[];
        const unknownFlag = name => ({budget:"budgetUnknown",targetDate:"targetUnknown",tripDays:"tripDaysUnknown"})[name];
        const unknown = name => field(unknownFlag(name)).value === "true";
        function render() {
            if(!content.active())return;
            root.JSGRouteLanguages.goals(goalHost,field("goal").value,getGoalCopy(),"quiz-hint-goal");
            const state=navigation.snapshot(),key=state.current,list=state.questions,index=state.index;
            schoolValue.disabled=cityFilter.disabled=!list.includes("languageSchool");schoolValue.required=!schoolValue.disabled;
            if(key==="languageSchool")schoolQuestions.show("language",languageData());
            institutionValue.disabled=institutionCity.disabled=!list.includes("educationInstitution");institutionValue.required=!institutionValue.disabled;
            if(key==="educationInstitution")schoolQuestions.show("institution",institutionData());
            const entries=list.slice(0,index).map(name=>{
                const value=name==="goal"?form.querySelector("[name=goal]:checked")?.closest("label").querySelector("strong").textContent
                    :["budget","targetDate","tripDays"].includes(name)&&unknown(name)?c().unknown
                        :field(name).tagName==="SELECT"?field(name).selectedOptions[0]?.textContent:field(name).value;
                return {id:name,question:question(name)[0],value:value||""};
            });
            const header=content.update({
                question:key,
                choices:Object.fromEntries(["age","workTarget","workSector","education","japanese","studyTeaching","english","studyTarget","experience","travelStyle","city","companions"].map(name=>[
                    name,{title:question(name)[0],value:field(name).value,disabled:field(name).disabled,options:[...field(name).options].map(option=>[option.value,option.textContent])}
                ])),
                education:educationAnswers(),
                optional:Object.fromEntries(["budget","targetDate","tripDays"].map(name=>[name,{unknown:unknown(name),disabled:field(name).disabled,label:name==="budget"?c().unknownBudget:c().unknown,monthsLabel:c().months}])),
                trail:{title:c().trail,edit:c().edit,unknown:c().unknown,entries,hidden:index===0,disabled:false}
            });
            if(!header)return;
            const [title,explanation]=question(key);
            frame.update(header,{question:key,position:index+1,total:list.length,title,
                hint:key==="budget"&&["move","work"].includes(field("goal").value)?c().workBudget:explanation,
                goal:form.querySelector("[name=goal]:checked")?.closest("label").querySelector("strong").textContent||"",disabled:false,copy:{...c(),back:getGoalCopy().back}});
            root.JSGWorkQuizDesign?.update(form,key);
        }
        function validateEducation() {
            if(!content.active())return false;
            const blocked=navigation.educationBlock();if(!blocked)return true;
            const gate=educationGate();navigation.restore(blocked);render();
            const target=blocked==="education"?educationNotice:institutionStep;
            actions.onError(blocked==="education"?(gate.kind==="work"?ec().error:ec().nineError):ec().institutionPending);
            target.classList.remove("route-choice-attention");void target.offsetWidth;target.classList.add("route-choice-attention");
            target.scrollIntoView({block:"nearest",behavior:"auto"});(target===institutionStep?institutionHost.querySelector("select"):target.querySelector("button, summary"))?.focus({preventScroll:true});return false;
        }
        function validatePreparation() {
            if(!content.active())return false;
            const blocked=navigation.preparationBlock();if(!blocked)return true;
            const gate=preparationGate();navigation.restore(blocked);render();
            const target=blocked==="japanese"?advice:schoolStep;actions.onError(blocked==="japanese"?gate.required:gate.schoolError);
            target.classList.remove("route-choice-attention");void target.offsetWidth;target.classList.add("route-choice-attention");
            target.scrollIntoView({block:"nearest",behavior:"auto"});(blocked==="languageSchool"?schoolHost.querySelector("select"):advice.querySelector('[data-language-path="school"]'))?.focus({preventScroll:true});return false;
        }
        return {
            render,copy:c,current:navigation.current,sequence,focus:()=>content.focus(),validatePreparation,validateEducation,
            last:()=>content.active()&&navigation.snapshot().last,
            go(delta){if(content.active()){navigation.go(delta);render();content.focus();}},
            restore(name){if(content.active()){navigation.restore(name);render();}},reset(){if(content.active()){navigation.reset();render();}},
            fields(){if(!content.active())return [];return navigation.current()==="goal"?[...form.querySelectorAll("[name=goal]")]:[field(navigation.current())];},
            invalidFocus:()=>content.invalidFocus(),
            refresh(){if(!content.active())return;content.localize(presentation());schoolQuestions.refresh("language",languageData());schoolQuestions.refresh("institution",institutionData());render();},
            hideNote(){frame.hideResume();}
        };
    }
    root.JSGRouteQuiz = Object.freeze({ mount, copy, selectedSchool, selectedInstitution });
})(globalThis);
