import type { Language } from './languages';
import type { QuestionId } from './questionnaire';

export type QuizBaseQuestion = Exclude<QuestionId, 'workTarget' | 'workSector' | 'studyTeaching' | 'english' | 'educationInstitution'>;
export type QuizQuestionCopy = readonly [string, string];
export interface QuizCopy {
  title: string; intro: string; question: string; of: string; next: string; build: string;
  unknown: string; unknownBudget: string; chosen: string; months: string; budgetPending: string; datePending: string;
  questions: Readonly<Record<QuizBaseQuestion, QuizQuestionCopy>>; workBudget: string;
  schoolCity: string; allCities: string; schoolLater: string; schoolPending: string; schoolEmpty: string; schoolWebsite: string;
  trail: string; edit: string; resume: string;
}

export const quizCopy = {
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
    } as const satisfies Record<Language, QuizCopy>;
