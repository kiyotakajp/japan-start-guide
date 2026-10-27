/* Preparation preserves the original goal. Work-quiz gates are planning rules, not visa eligibility checks. */
(function (root) {
    "use strict";
    const sources = {
        university: "https://www.studyinjapan.go.jp/en/planning/learn-about-schools/universities/",
        college: "https://www.studyinjapan.go.jp/en/planning/learn-about-schools/vocational-schools/",
        language: "https://sm.isi-education.com/en/long/",
        calendar: "https://www.studyinjapan.go.jp/en/planning/flow-chart/schedule.html"
    };
    const copy = {
        ru: {
            target: "К чему хочешь прийти после подготовки?", targets: ["Пока выбираю учебный путь", "Изучать только японский", "Поступить в колледж", "Поступить в университет"],
            recommend: "Рекомендуем начать с языковой школы", ready: "Язык для твоей цели", optional: "Это рекомендация, а не обязательный этап. Можно готовиться самостоятельно и продолжить без школы.",
            school: "Подобрать языковую школу", skip: "Продолжить без языковой школы", chosen: "Языковая подготовка включена в маршрут", skipped: "Продолжаем без языковой школы", cost: "Дальше: школа в твоём городе → срок → примерная стоимость и тарифы школы.",
            questionnaireSchool: "Добавить языковую школу в маршрут", questionnaireSkip: "Продолжить без школы",
            questionnaire: "Со школой — следующим вопросом выберешь школу. Без школы — этот шаг пропустим. Уже введённые ответы сохранятся.",
            work: "Работа: ориентир для подготовки — N2–N1 и общение на собеседовании. У каждой вакансии свои условия; это не единое требование к рабочей визе.",
            university: "Университет на японском: ориентир N2–N1; отдельно проверяются EJU, экзамены и условия программы. Для англоязычных программ требования другие.",
            college: "Колледж: N3 — промежуточная цель подготовки, не гарантия допуска. Для поступления часто нужен N2–N1 или другое предусмотренное школой подтверждение японского.",
            language: "Языковая школа: есть обучение с начального уровня. Но для долгосрочного курса могут требовать базу A1/N5 или подтверждение занятий — уточни условия школы и набора.",
            move: "Для переезда сначала нужно выбрать основание: учёба или работа. Языковая школа — возможный этап подготовки, а не гарантия переезда.",
            source: "Проверить требования", calendar: "После языковой школы: проверь поступление", finish: "Конец выбранного периода", intake: "Ближайший типичный апрельский набор", gap: "Возможная пауза до него", months: "мес.",
            aligned: "Период заканчивается к апрелю: по календарю это удобно для обычного весеннего набора. Это не подтверждение зачисления.",
            warning: "Конец периода не совпадает с апрельским набором. Это не запрет на поступление: проверь сроки подачи заранее, дату выпуска и условия на время паузы.",
            dates: "Расчёт считает границу периода: январь + 24 месяца = январь через два года; последний включённый месяц — декабрь. Фактическую дату окончания курса подтверждает школа.",
            deadlines: "Не жди окончания школы, чтобы подавать документы. Проверь экзамены, дедлайны и допустимый статус пребывания с обеими школами. У некоторых вузов есть осенний набор.",
            shorter: "К апрелю подходит более короткий период", availability: "Это календарный вариант, не подтверждённый курс. Проверь доступность, программу и тариф на выбранный набор; срок сам не меняется.",
            apply: "Выбрать этот срок", timetable: "Сроки подготовки — Study in Japan ↗"
        },
        en: {
            target: "What is your goal after preparation?", targets: ["Still choosing a study path", "Study Japanese only", "Enter a vocational college", "Enter a university"],
            recommend: "We recommend starting with language school", ready: "Japanese for your goal", optional: "A recommendation, not a required step. You can prepare independently and continue without language school.",
            school: "Find a language school", skip: "Continue without language school", chosen: "Language preparation is part of your route", skipped: "Continuing without language school", cost: "Next: a school in your city → duration → estimated fees and the school's fee page.",
            questionnaireSchool: "Add language school to my route", questionnaireSkip: "Continue without school",
            questionnaire: "With school: choose it in the next question. Without school: skip that step. Your existing answers will be kept.",
            work: "Work: N2–N1 and interview communication are useful preparation targets. Each vacancy has its own conditions; this is not a universal work-visa requirement.",
            university: "University taught in Japanese: aim for N2–N1; check EJU, examinations and programme requirements separately. English-taught programmes have different conditions.",
            college: "Vocational college: N3 is a preparation milestone, not guaranteed eligibility. Admission often requires N2–N1 or another accepted proof of Japanese ability.",
            language: "Language school: beginner classes exist. Long-term courses may still require A1/N5 basics or evidence of prior study. Check the school and intake conditions.",
            move: "Choose a basis for moving first: study or work. Language school can be preparation, not a guarantee that you can relocate.",
            source: "Check requirements", calendar: "After language school: check admission dates", finish: "End boundary of your chosen period", intake: "Next typical April intake", gap: "Possible gap before it", months: "months",
            aligned: "Your period ends by April, which fits the usual spring intake calendar. This does not confirm admission.",
            warning: "Your period does not end at the April intake. This does not prevent admission: check application deadlines in advance, graduation dates and arrangements for the gap.",
            dates: "This calculation uses a period boundary: January + 24 months is January two years later; December is the final included month. The school confirms the actual graduation date.",
            deadlines: "Do not wait until graduation to apply. Check exams, deadlines and permitted residence arrangements with both schools. Some universities have autumn intakes.",
            shorter: "A shorter period ending by April", availability: "A calendar option, not a confirmed course. Check programme availability and fees for your intake. Your chosen duration is not changed automatically.",
            apply: "Choose this duration", timetable: "Preparation timeline — Study in Japan ↗"
        },
        jp: {
            target: "準備後の目標は？", targets: ["進路を検討中", "日本語だけを学ぶ", "専門学校へ進学", "大学へ進学"],
            recommend: "まず日本語学校での準備をおすすめします", ready: "目標に必要な日本語", optional: "必須ではなく提案です。独学などで準備し、日本語学校なしで進めることもできます。",
            school: "日本語学校を探す", skip: "日本語学校なしで進む", chosen: "日本語の準備をルートに追加しました", skipped: "日本語学校なしで進めます", cost: "次は、希望都市の学校 → 期間 → 学費の概算と公式料金です。",
            questionnaireSchool: "ルートに日本語学校を追加", questionnaireSkip: "学校なしで進む",
            questionnaire: "学校を追加すると、次の質問で学校を選びます。学校なしなら、その質問は表示しません。入力済みの回答は引き継ぎます。",
            work: "就職：準備の目安はN2～N1と面接での会話力です。条件は求人ごとに異なり、すべての就労査証に共通する要件ではありません。",
            university: "日本語で学ぶ大学：N2～N1を目標にし、EJU・入試・プログラムの条件を別途確認しましょう。英語プログラムは条件が異なります。",
            college: "専門学校：N3は準備の中間目標であり、出願資格を保証しません。入学にはN2～N1や学校が認める別の日本語能力証明が必要な場合があります。",
            language: "日本語学校：初級クラスもあります。ただし長期コースではA1・N5相当や学習歴の証明を求められる場合があります。学校と募集期の条件を確認しましょう。",
            move: "まず留学か就職か、移住の基盤を決めましょう。日本語学校は準備の選択肢であり、移住を保証するものではありません。",
            source: "条件を確認", calendar: "日本語学校の次：進学日程を確認", finish: "選んだ期間の終了境界", intake: "次の一般的な4月入学", gap: "入学までの空白期間の目安", months: "か月",
            aligned: "期間が4月までに終わるため、一般的な春入学の日程と合います。ただし入学を保証するものではありません。",
            warning: "期間の終了と4月入学が一致しません。進学できないという意味ではなく、出願締切・卒業日・空白期間の対応を事前に確認しましょう。",
            dates: "期間の境界を計算します。1月から24か月の境界は2年後の1月で、含まれる最後の月は12月です。実際の修了日は学校に確認してください。",
            deadlines: "卒業を待たずに出願を準備しましょう。試験・締切・在留に関する対応を両校に確認してください。秋入学の大学もあります。",
            shorter: "4月までに終わる短い期間", availability: "日程上の候補であり、開講が確認されたコースではありません。募集・プログラム・学費を確認してください。期間は自動変更しません。",
            apply: "この期間を選ぶ", timetable: "準備の日程 — Study in Japan ↗"
        }
    };
    const node = (tag, value, cls) => { const el = document.createElement(tag); if (value) el.textContent = value; if (cls) el.className = cls; return el; };
    const gateCopy = {
        ru: {
            title: "Сначала — языковая подготовка", required: "Для продолжения этого маршрута требуется японский {level}. При текущем или неизвестном уровне сначала выбери языковую школу для подготовки.",
            schoolError: "Выбери конкретную языковую школу, чтобы продолжить. Цель подготовки — {level}; выбор школы сам по себе не подтверждает этот уровень.",
            company: "N2–N1 — ориентир этого сценария поиска работы на японском, а не универсальное требование к рабочему статусу. У вакансий, в том числе англоязычных, разные условия. Учиться можно и самостоятельно; обязательный выбор школы здесь — правило планировщика, не закона.",
            ssw: "Для многих сфер SSW (i) принимаются JLPT N4+ или JFT-Basic; отдельно проверяются отраслевой экзамен и исключения. Для такси, автобусов и эксплуатации поездов нужен N3+, для ухода за людьми — дополнительный языковой экзамен. Языковая школа сама по себе не обязательна по закону; здесь она добавляет этап подготовки.",
            next: "Выбери школу на следующем шаге. Пока школа не выбрана, продолжить этот маршрут нельзя. Уровень можно исправить выше; самооценка не заменяет сертификат.",
            scope: "Правило маршрута и официальные условия — разные вещи.", source: "Официальные условия ↗"
        },
        en: {
            title: "Start with Japanese preparation", required: "This planning route requires Japanese at {level}. With your current or unknown level, first choose a language school for preparation.",
            schoolError: "Choose a specific language school to continue. The preparation target is {level}; selecting a school does not establish proficiency.",
            company: "N2–N1 is this Japanese-speaking job-search scenario's target, not a universal work-status requirement. Vacancies, including English-speaking roles, have different conditions. Independent study is possible; mandatory school selection here is a planner rule, not a legal requirement.",
            ssw: "Many SSW (i) fields accept JLPT N4+ or JFT-Basic; industry tests and exemptions are checked separately. Taxis, buses and train operation require N3+; nursing care has an extra language test. Language school itself is not legally mandatory; here it adds a preparation stage.",
            next: "Choose a school in the next step. This route cannot continue without a school selection. You can correct your level above; self-assessment is not certification.",
            scope: "Planning rules are not official eligibility requirements.", source: "Official requirements ↗"
        },
        jp: {
            title: "まず日本語の準備から", required: "このプランを進めるための日本語の目安は{level}です。現在のレベルが不足・不明な場合は、先に準備のための日本語学校を選んでください。",
            schoolError: "続けるには具体的な日本語学校を選んでください。学習の目標は{level}です。学校の選択だけで日本語力を証明するものではありません。",
            company: "N2～N1は日本語での就職活動を想定したこのプランの目安で、就労資格の一律の要件ではありません。英語で働く求人など、条件は求人ごとに異なります。独学も可能です。ここでの学校選択はサイトのルールであり、法律上の義務ではありません。",
            ssw: "特定技能1号の多くの分野ではJLPT N4以上またはJFT-Basicが認められ、技能試験や免除条件も別途確認します。タクシー・バス・運輸係員はN3以上、介護には追加の日本語試験が必要です。日本語学校への通学自体は法律上の義務ではなく、このプランの準備段階です。",
            next: "次の質問で学校を選んでください。未選択のまま先には進めません。上で日本語レベルを修正できます。自己評価は証明書の代わりにはなりません。",
            scope: "プランのルールと公的な資格要件は異なります。", source: "公式の条件を確認 ↗"
        }
    };
    function workGate(answers, lang = "ru") {
        if (answers.goal !== "work" || !["company", "ssw"].includes(answers.workTarget) || !answers.japanese) return null;
        const c = gateCopy[lang] || gateCopy.ru, ssw = answers.workTarget === "ssw", level = ssw ? "N4+" : "N2–N1";
        return { ...c, level, requiresSchool: !(ssw ? ["n4", "n3", "n2"] : ["n2"]).includes(answers.japanese),
            required: c.required.replace("{level}", level), schoolError: c.schoolError.replace("{level}", level), explanation: ssw ? c.ssw : c.company,
            url: ssw ? "https://www.ssw.go.jp/en/about/sswv/exam/" : "https://www.jetro.go.jp/en/invest/setting_up/section2/page4.html" };
    }
    const studyCopy = {
        ru: {
            college: "Сейчас твой японский ниже N3 или уровень пока неизвестен. Начни с языковой школы, чтобы подготовиться к учёбе в колледже.",
            university: "Сейчас твой японский ниже N2 или уровень пока неизвестен. Рекомендуем сначала пройти подготовку в языковой школе, затем поступать в университет.",
            schoolError: "Выбери языковую школу и город кампуса, чтобы добавить подготовку к поступлению в маршрут.",
            next: "На следующем шаге выбери языковую школу. Колледж или университет останется твоей целью после подготовки.",
            english: "Рассмотреть обучение на английском",
            universityTarget: "Цель для университета — JLPT N1",
            universityNote: "Для учёбы на японском ориентируйся на N2–N1; лучше готовиться к N1. Экзамены и условия выбранной программы проверяются отдельно."
        },
        en: {
            college: "Your Japanese is below N3 or your level is not yet known. Start with language school to prepare for vocational-college study.",
            university: "Your Japanese is below N2 or your level is not yet known. We recommend language-school preparation before university study.",
            schoolError: "Choose a language school and campus city to add admission preparation to your route.",
            next: "Choose a language school in the next step. Your college or university will remain the goal after preparation.",
            english: "Consider English-taught study",
            universityTarget: "University preparation target — JLPT N1",
            universityNote: "For Japanese-taught study, aim for N2–N1, preferably N1. Check the chosen programme’s examinations and admission conditions separately."
        },
        jp: {
            college: "現在の日本語力がN3未満、またはレベルが未確認です。まず日本語学校で専門学校進学の準備をしましょう。",
            university: "現在の日本語力がN2未満、またはレベルが未確認です。大学進学の前に日本語学校で準備することをおすすめします。",
            schoolError: "進学準備をルートに追加するため、日本語学校とキャンパスの都市を選んでください。",
            next: "次の質問で日本語学校を選びましょう。準備後の目標である専門学校・大学はそのまま引き継ぎます。",
            english: "英語で学ぶルートを検討する",
            universityTarget: "大学進学の目標は JLPT N1",
            universityNote: "日本語での進学はN2～N1が目安で、N1を目指して準備しましょう。選んだ課程の試験・出願条件は別途確認してください。"
        }
    };
    function studyGate(answers, lang = "ru") {
        if (answers.goal !== "study" || !["college", "university"].includes(answers.studyTarget) || !answers.japanese || root.JSGRouteLanguages?.considersEnglish(answers)) return null;
        const c = studyCopy[lang] || studyCopy.ru, target = answers.studyTarget;
        return { ...c, kind: "study", title: (copy[lang] || copy.ru).recommend,
            level: target === "college" ? "N3+" : "N2–N1",
            requiresSchool: !(target === "college" ? ["n3", "n2"] : ["n2"]).includes(answers.japanese),
            required: c[target], explanation: (copy[lang] || copy.ru)[target],
            source: (copy[lang] || copy.ru).source, url: sources[target] };
    }
    const preparationGate = (answers, lang = "ru") => workGate(answers, lang) || studyGate(answers, lang);
    function universityTarget(host, lang) {
        const c = studyCopy[lang] || studyCopy.ru, target = node("div", "", "route-study-language-target");
        target.dataset.studyLanguageTarget = "N1";
        target.append(node("strong", c.universityTarget), node("p", c.universityNote));
        host.append(target);
    }
    function panel(host, answers, lang, onChoose, { questionnaire = false } = {}) {
        const showUniversityTarget = answers.goal === "study" && answers.studyTarget === "university" && !root.JSGRouteLanguages?.considersEnglish(answers);
        host.replaceChildren(); host.hidden = answers.goal === "travel" || !answers.japanese && !showUniversityTarget;
        const gate = questionnaire && preparationGate(answers, lang);
        host.classList.toggle("route-language-required", Boolean(gate?.requiresSchool));
        if (host.hidden) return;
        if (!answers.japanese) { universityTarget(host, lang); return; }
        if (gate?.requiresSchool) {
            const warning = node("p", gate.required, "route-language-error"); warning.setAttribute("role", "status"); warning.id = "routeLanguageRequirement";
            const button = node("button", copy[lang]?.questionnaireSchool || copy.ru.questionnaireSchool, "btn btn-primary"); button.type = "button"; button.dataset.languagePath = "school";
            button.setAttribute("aria-describedby", warning.id); button.addEventListener("click", () => onChoose("school"));
            const controls = node("div", "", "route-path-actions"); controls.append(button);
            if (gate.kind === "study") {
                const english = node("button", gate.english, "btn btn-secondary"); english.type = "button"; english.dataset.languagePath = "english";
                english.addEventListener("click", () => onChoose("english")); controls.append(english);
            }
            const source = node("a", gate.source); source.href = gate.url; source.target = "_blank"; source.rel = "noopener noreferrer";
            host.append(node("h3", gate.title), warning);
            if (answers.studyTarget === "university" && gate.kind === "study") universityTarget(host, lang);
            host.append(node("p", gate.explanation), controls, node("p", gate.next, "route-path-status"), source);
            return;
        }
        const c = copy[lang] || copy.ru, m = root.JSGRouteMatcher;
        const english = root.JSGRouteLanguages?.considersEnglish(answers);
        const lc = root.JSGRouteLanguages?.copy[lang] || root.JSGRouteLanguages?.copy.ru;
        host.append(node("h3", english ? lc.title : answers.japanese === 'unknown' ? lc?.unknownJapanese || c.ready : m.needsLanguage(answers) ? c.recommend : c.ready));
        if (answers.goal === "study" && answers.studyTarget === "university" && !english) universityTarget(host, lang);
        const targets = answers.goal === "study" ? (["college", "university", "language"].includes(answers.studyTarget) ? [answers.studyTarget] : ["university", "college"]) : [answers.goal];
        if (english) {
            host.append(node('p', lc.explanation), node('p', lc.assessment));
            if (['unknown', 'beginner'].includes(root.JSGRouteLanguages.normalize(answers).english)) host.append(node('p', lc.preparation));
            if (root.JSGRouteLanguages.normalize(answers).studyTeaching === 'both') host.append(node('p', lc.both));
            if (answers.languagePath === 'school') host.append(node('p', lc.schoolOnly));
        }
        for (const target of english ? [] : [...new Set([...targets, "language"])]) {
            host.append(node("p", target === "work" && root.JSGWorkGuide ? root.JSGWorkGuide.languageAdvice(answers,lang) : c[target]));
        }
        host.append(node("p", c.optional));
        const controls = node("div", "", "route-path-actions");
        for (const [value, label] of [["school", questionnaire ? c.questionnaireSchool : c.school], ["skip", questionnaire ? c.questionnaireSkip : c.skip]]) {
            const button = node("button", label, value === (english ? "skip" : "school") ? "btn btn-primary" : "btn btn-secondary");
            button.type = "button"; button.dataset.languagePath = value;
            button.setAttribute("aria-pressed", String(value === "school" ? m.languagePath(answers) : answers.languagePath === "skip"));
            button.addEventListener("click", () => onChoose(value)); controls.append(button);
        }
        host.append(controls, node("p", answers.languagePath === "skip" ? c.skipped : m.languagePath(answers) ? c.chosen : english ? lc.scope : c.cost, "route-path-status"));
        if (questionnaire && answers.languagePath !== "skip") host.querySelector(".route-path-status").textContent = c.questionnaire;
        const links = node("div", "", "route-path-sources");
        for (const key of [...new Set([...targets.filter(x => sources[x]), "language"])]) {
            const a = node("a", `${c.source} · ${key === "language" ? "ISI" : key === "work" || key === "move" ? "ISA" : "Study in Japan"} ↗`);
            a.href = key === "work" && answers.workTarget === "ssw" && root.JSGWorkGuide ? root.JSGWorkGuide.sources.tests[1] : sources[key]; a.target = "_blank"; a.rel = "noopener noreferrer"; links.append(a);
        }
        host.append(links);
        // Keep the recommendation and main language target visible; secondary
        // explanations and source links remain available without filling the step.
        const extra = node("details", "", "flow-details");
        extra.append(node("summary", { ru: "Подробнее об уровнях и требованиях", en: "More about levels and requirements", jp: "日本語レベルと条件の詳細" }[lang] || "Подробнее"));
        const paragraphs = [...host.querySelectorAll(":scope > p")];
        paragraphs.slice(1, -1).forEach(p => extra.append(p));
        extra.append(links); controls.before(extra);
    }
    function calendar(answers, state) {
        if (root.JSGRouteLanguages?.considersEnglish(answers)) return null;
        if (answers.goal !== "study" || answers.studyTarget === "language" || !String(state?.school).startsWith("language-")) return null;
        if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(state.start) || ![6,12,15,18,21,24].includes(Number(state.months))) return null;
        const [year, month] = state.start.split("-").map(Number), start = year * 12 + month - 1, end = start + Number(state.months);
        const stamp = n => `${Math.floor(n / 12)}-${String(n % 12 + 1).padStart(2, "0")}`;
        const april = Math.floor(end / 12) * 12 + 3 + (end % 12 > 3 ? 12 : 0);
        // Academic language courses commonly span 15–24 months. Offer only a
        // shorter calendar alternative, never silently invent an available course.
        const shorter = [24,21,18,15,12].find(n => n < Number(state.months) && (start + n) % 12 === 3) || null;
        return { end: stamp(end), april: stamp(april), gap: april - end, shorter };
    }
    function renderCalendar(host, answers, state, lang, onDuration) {
        host.replaceChildren(); const value = calendar(answers, state); host.hidden = !value;
        if (!value) return;
        const c = copy[lang] || copy.ru;
        const date = s => new Intl.DateTimeFormat(lang === "jp" ? "ja-JP" : lang === "en" ? "en-US" : "ru-RU", { year: "numeric", month: "long" }).format(new Date(`${s}-01T12:00:00`));
        host.append(node("h4", c.calendar));
        const facts = node("dl", "", "route-path-dates");
        for (const [label, text] of [[c.finish,date(value.end)],[c.intake,date(value.april)],[c.gap,`${value.gap} ${c.months}`]]) {
            const item = node("div"); item.append(node("dt", label), node("dd", text)); facts.append(item);
        }
        host.append(facts, node("p", value.gap ? c.warning : c.aligned), node("p", c.deadlines));
        if (value.shorter && value.gap) {
            host.append(node("p", `${c.shorter}: ${value.shorter} ${c.months}. ${c.availability}`));
            const button = node("button", `${c.apply} · ${value.shorter} ${c.months}`, "btn btn-secondary"); button.type = "button";
            button.dataset.calendarDuration = value.shorter; button.addEventListener("click", () => onDuration(value.shorter)); host.append(button);
        }
        const details = node("details"); details.append(node("summary", c.finish), node("p", c.dates));
        const a = node("a", c.timetable); a.href = sources.calendar; a.target = "_blank"; a.rel = "noopener noreferrer";
        host.append(details, a);
    }
    root.JSGRoutePath = Object.freeze({ copy, panel, workGate, studyGate, preparationGate, calendar, renderCalendar });
})(globalThis);
