/* Page-local presentation. Reuse the existing arrival checklist; no second store. */
(function () {
    "use strict";
    const root = document.querySelector(".move-page main");
    if (!root || root.hasAttribute('data-move-page-owned')) return;
    const copy = {
        eyebrow: ["Твоя новая глава начинается здесь", "Your next chapter starts here", "新しい一歩は、ここから"],
        titleLead: ["Переезд", "Move", "日本で"],
        titleRest: ["в Японию", "to Japan", "新しい暮らし"],
        heroText: ["От первой идеи до первых дней в новой стране. Выбери свой путь — учёба или работа — и узнай, с чего начать.", "From your first idea to your first days in a new country. Choose study or work and find your starting point.", "最初の思いつきから、日本での暮らしまで。留学か仕事か、自分に合った道を選び、最初の一歩を見つけましょう。"],
        choosePath: ["Выбрать свой путь", "Choose my path", "自分の道を選ぶ"],
        openGuide: ["Узнать о переезде", "Explore the guide", "移住ガイドを見る"],
        clearSteps: ["Понятные шаги", "Clear steps", "分かりやすい手順"],
        sources: ["Официальные источники", "Official sources", "公式情報へのリンク"],
        experience: ["Личный опыт", "Personal experience", "実体験からのヒント"],
        goalEyebrow: ["01 / Твоя цель", "01 / Your goal", "01 / あなたの目的"],
        goalTitle: ["С чего начнём?", "Where shall we start?", "何から始めますか？"],
        goalNote: ["Два направления — один понятный план. Выбирай то, что подходит именно тебе.", "Two directions, one clear plan. Choose the path that suits you.", "留学と仕事、二つの選択肢。自分に合った道から始めましょう。"],
        education: ["Образование", "Education", "留学"],
        career: ["Карьера", "Career", "キャリア"],
        studyTitle: ["Учёба в Японии", "Study in Japan", "日本で学ぶ"],
        studyText: ["Языковые школы, университеты и профессиональные колледжи. От выбора программы до подготовки к поступлению.", "Language schools, universities and vocational colleges. From choosing a programme to preparing your application.", "日本語学校、大学、専門学校。課程選びから出願準備まで、順番に確認できます。"],
        workTitle: ["Работа в Японии", "Work in Japan", "日本で働く"],
        workText: ["Подработка, токутей гино или работа в компании. Разберись в требованиях и подготовься к следующему шагу.", "Part-time work, Specified Skilled Worker or a company job. Explore the requirements and prepare for your next step.", "アルバイト、特定技能、企業への就職。必要な条件を知り、次の一歩に備えましょう。"],
        programmes: ["Программы", "Programmes", "課程"],
        admission: ["Поступление", "Admission", "出願"],
        visa: ["Виза", "Visa", "ビザ"],
        costs: ["Расходы", "Costs", "費用"],
        jobSearch: ["Поиск работы", "Job search", "仕事探し"],
        statuses: ["Статусы", "Residence status", "在留資格"],
        documents: ["Документы", "Documents", "書類"],
        regions: ["Регионы", "Regions", "地域"],
        roadmapLead: ["Переезд — это ", "A new ", "日本での"],
        roadmapAccent: ["путь.", "beginning,", "暮らし"],
        roadmapRest: [" И у него есть план.", " one step at a time.", "へ、一歩ずつ。"],
        roadmapNote: ["От идеи до новой жизни в Японии", "From an idea to life in Japan", "最初の計画から日本での生活まで"],
        stepGoal: ["Определи цель", "Choose a goal", "目的を決める"],
        stepGoalNote: ["Учёба или работа", "Study or work", "留学・仕事"],
        stepRules: ["Изучи требования", "Explore requirements", "条件を知る"],
        stepRulesNote: ["Визы, сроки, условия", "Visas, timing, conditions", "ビザ・時期・条件"],
        stepPrepare: ["Подготовься", "Get prepared", "準備する"],
        stepPrepareNote: ["Документы и бюджет", "Documents and budget", "書類・予算"],
        stepArrive: ["Начни жизнь", "Settle in", "暮らしを始める"],
        stepArriveNote: ["Первые дни в стране", "Your first days in Japan", "来日後の手続き"],
        arrivalEyebrow: ["02 / После приезда", "02 / After arrival", "02 / 来日後"],
        arrivalTitle: ["Первые шаги на новом месте", "Your first steps in a new place", "新しい場所での第一歩"],
        arrivalNote: ["Самое важное после прилёта — в удобном чек-листе, с подробностями по каждому шагу.", "A practical arrival checklist with details for each step.", "来日後に大切な手続きを、詳しい説明付きのチェックリストにまとめました。"],
        checklistTitle: ["Что сделать по приезду?", "What to do after arrival", "来日後、何をする？"],
        checklistBadge: ["Чек-лист", "Checklist", "チェックリスト"],
        checklistNote: ["Четыре главных дела. Отметки сохраняются в этом браузере; полный список — по кнопке рядом.", "Four essentials. Your ticks are saved in this browser; use the button for the full list.", "まずは四つの基本項目。チェックはこのブラウザに保存されます。全項目は隣のボタンから。"],
        checkResidence: ["Проверить карту резидента", "Check your Residence Card", "在留カードを確認する"],
        checkAddress: ["Зарегистрировать адрес", "Register your address", "住所を登録する"],
        checkInsurance: ["Разобраться со страховкой", "Check health insurance", "健康保険を確認する"],
        checkPhoneBank: ["Оформить связь и банк", "Set up a phone and bank account", "通信・銀行を手配する"],
        fullProgress: ["Полный список:", "Full checklist:", "全項目の進捗："],
        arrivalAsideTitle: ["Пусть начало будет проще", "Make your start a little easier", "新生活を、少しスムーズに"],
        arrivalAsideText: ["От регистрации адреса до бытовых мелочей: открой пошаговые инструкции и сохрани свой прогресс.", "From registering your address to everyday details: follow the steps and keep track of your progress.", "住所の登録から日常の細かなことまで。手順を確認し、進み具合を記録しましょう。"],
        openChecklist: ["Открыть чек-лист", "Open the checklist", "チェックリストを開く"],
        closeChecklist: ["Свернуть подробности", "Hide the details", "詳細を閉じる"],
        videoEyebrow: ["03 / Видео и личный опыт", "03 / Videos and experience", "03 / 動画と実体験"],
        videoTitle: ["Остались вопросы? Посмотри мои видеоответы", "Still have questions? Watch my video answers", "気になることは、動画でも確認"],
        videoText: ["Учёба, работа, расходы и жизнь в Японии — в реальных историях и полезных выпусках Max in Japan.", "Study, work, costs and daily life in Japan, through real stories and practical videos by Max in Japan.", "留学、仕事、生活費、日本での日常。Max in Japanの実体験をテーマ別の動画で紹介します。"],
        videoAction: ["Смотреть видео по темам", "Browse videos by topic", "テーマ別に動画を見る"],
        videoCaption: ["Япония: от планов к жизни", "Japan: from plans to daily life", "計画から、日本での暮らしへ"]
    };
    const languageIndex = () => ({ ru: 0, en: 1, jp: 2 }[window.appI18n?.getLanguage()] ?? 0);
    const checklist = document.getElementById("arrivalChecklistBox");
    const toggle = document.getElementById("studentLifeToggle");
    const panel = document.getElementById("studentLifePanel");
    function syncPreview() {
        const full = [...(checklist?.querySelectorAll("input[data-arrival-check]") || [])];
        root.querySelectorAll("[data-move-arrival]").forEach(input => {
            const source = full.find(item => item.dataset.arrivalCheck === input.dataset.moveArrival);
            input.disabled = !source;
            input.checked = Boolean(source?.checked);
        });
        document.getElementById("moveArrivalProgress").textContent = `${full.filter(item => item.checked).length} / ${full.length}`;
    }
    function syncDisclosure() {
        const open = toggle?.getAttribute("aria-expanded") === "true";
        document.getElementById("studentLifeToggleAction").textContent = copy[open ? "closeChecklist" : "openChecklist"][languageIndex()];
    }
    function translate() {
        const index = languageIndex();
        root.querySelectorAll("[data-move-copy]").forEach(node => {
            const text = copy[node.dataset.moveCopy]?.[index];
            if (text) node.textContent = text;
        });
        syncDisclosure();
        syncPreview();
    }
    root.querySelectorAll("[data-move-arrival]").forEach(input => input.addEventListener("change", () => {
        const source = [...(checklist?.querySelectorAll("input[data-arrival-check]") || [])].find(item => item.dataset.arrivalCheck === input.dataset.moveArrival);
        if (source) {
            source.checked = input.checked;
            source.dispatchEvent(new Event("change", { bubbles: true }));
        }
        syncPreview();
    }));
    checklist?.addEventListener("change", syncPreview);
    // The existing reset handler rebuilds the detailed checklist before this bubbles.
    checklist?.addEventListener("click", syncPreview);
    toggle?.addEventListener("click", () => {
        syncDisclosure();
        if (toggle.getAttribute("aria-expanded") === "true") {
            panel?.focus({ preventScroll: true });
            panel?.scrollIntoView({ block: "start", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        }
    });
    document.getElementById("startGoalBtn")?.addEventListener("click", () => document.getElementById("moveGoalTitle")?.focus({ preventScroll: true }));
    const goals = [...root.querySelectorAll("[data-goal]")];
    function syncGoals() {
        goals.forEach(button => {
            const target = document.getElementById(button.getAttribute("aria-controls"));
            button.setAttribute("aria-expanded", String(Boolean(target && !target.classList.contains("hidden-content"))));
        });
    }
    const observer = new MutationObserver(syncGoals);
    goals.forEach(button => {
        const target = document.getElementById(button.getAttribute("aria-controls"));
        if (target) observer.observe(target, { attributes: true, attributeFilter: ["class"] });
    });
    window.addEventListener("languageChanged", translate);
    translate();
    syncGoals();
})();
