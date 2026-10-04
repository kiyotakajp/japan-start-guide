/* Editorial guidance, not an eligibility decision or a live vacancy feed.
 * Source review: docs/WORK_GUIDE.md. No user answers leave this page on link clicks.
 */
(function (root) {
    "use strict";
    const checked = "2026-09-13";
    const sources = {
        statuses: ["MOFA · working statuses", "https://www.mofa.go.jp/j_info/visit/visa/long/index.html"],
        company: ["JETRO · qualifications and activities", "https://www.jetro.go.jp/en/invest/setting_up/section2/page4.html"],
        procedure: ["MOFA · working visa", "https://www.mofa.go.jp/j_info/visit/visa/long/visa1.html"],
        ssw: ["ISA · Specified Skilled Worker", "https://www.ssw.go.jp/en/about/visa/"],
        tests: ["ISA · SSW tests and preparation", "https://www.ssw.go.jp/en/about/step/"],
        contract: ["ISA · finding an employer", "https://www.ssw.go.jp/en/about/sswv/"],
        hsp: ["ISA · Highly Skilled Professional", "https://www.moj.go.jp/isa/applications/resources/newimmiact_3_index.html"],
        hspQa: ["ISA · points and minimum income", "https://www.moj.go.jp/isa/applications/resources/newimmiact_3_qa.html"],
        baito: ["JASSO · part-time work", "https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/"],
        hello: ["Hello Work", "https://www.hellowork.mhlw.go.jp/member/mem_top.html"],
        foreign: ["MHLW · foreign worker support", "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/koyou/gaikokujin/index.html"],
        conditions: ["MHLW · written employment conditions", "https://www.mhlw.go.jp/bunya/roudoukijun/faq_kijyunhou_4.html"],
        jetro: ["JETRO · Open for Professionals", "https://www.jetro.go.jp/en/hrportal/company/"],
        career: ["CareerCross", "https://www.careercross.com/en"],
        daijob: ["Daijob", "https://www.daijob.com/en/"],
        food: ["ISA · Food Service notice", "https://www.ssw.go.jp/en/about/visa/food_service_1/"],
        care: ["ISA · Nursing Care", "https://www.ssw.go.jp/en/about/visa/nursing_care_1/"],
        driving: ["ISA · Automobile Transportation", "https://www.ssw.go.jp/en/about/visa/automobile_transportation_business_1/"],
        rail: ["ISA · Railway", "https://www.ssw.go.jp/en/about/visa/railway_1/"]
    };
    const targets = ["undecided", "company", "ssw", "transfer", "hsp", "baito"];
    const sectors = ["undecided", ...root.JSGWorkExplorer.sectors.map(field=>field.id), "other"];
    const copy = {
        ru: {
            heading: "Твой рабочий путь", choose: "Рассмотреть этот путь", other: "Другие рабочие пути", compare: "С чего начать сравнение", requirements: "Что нужно проверить", search: "Где искать работу", steps: "Три ближайших шага", documents: "Документы и порядок действий", offer: "Что спросить у работодателя", more: "Какие ещё бывают статусы", source: "Официальные условия", checked: "Сверено", note: "Это ориентир, не решение о выдаче визы. «Рабочая виза» — общее название: вид деятельности определяет подходящий статус пребывания. Проверь актуальные условия у ISA и своего консульства.",
            question: ["Какой рабочий путь тебе ближе?", "Можно пока не разбираться в названиях. Выбери «Помоги сравнить» — покажем, с чего начать."],
            sectorQuestion: ["Какая сфера 特定技能 интересует?", "От сферы зависят экзамены и требования к языку. Здесь — несколько примеров; полный список есть в официальном источнике."],
            targetLabels: ["Помоги сравнить варианты", "Работа по специальности · 技人国", "Токутэй гино · 特定技能", "Перевод внутри компании", "Высококвалифицированный специалист · HSP", "Подработка во время учёбы · アルバイト"],
            sectorLabels: ["Пока выбираю сферу", "Отели и размещение", "Промышленное производство", "Уход за людьми · 介護", "Такси и автобусы", "Управление движением поездов", "Общепит · проверить ограничения", "Другая сфера из списка ISA"],
            suggestedDegree: "У тебя указано высшее образование: начни с сопоставления специальности и обязанностей. Это не подтверждение права на статус.",
            suggestedPractical: "Можно сравнить практические сферы 特定技能 с работой по специальности. Отсутствие высшего образования само по себе не определяет единственный путь.",
            noDegree: "Университетский диплом не указан. Для 技人国 проверь подходящее образование, подтверждённый стаж или предусмотренное исключение — ответ «3+ года» не доказывает выполнение критерия опыта.",
            language: "Для многих вакансий полезна подготовка до N2–N1, но это не единый языковой порог всех рабочих статусов. Смотри язык конкретной вакансии, включая англоязычные позиции.",
            sswLanguage: "SSW (i): обычно профильный экзамен плюс JFT-Basic или JLPT N4+. У такси/автобусов и управления движением поездов — N3+; у ухода — дополнительный языковой тест. Самооценка в анкете не заменяет сертификат; исключения уточняй отдельно.",
            drivingLanguage: "Для выбранного направления нужен JLPT N3+ и другие отраслевые условия. Для такси/автобусов отдельно проверяются японские водительские права и обучение.",
            careLanguage: "Уход: помимо общего японского и навыков, проверь Nursing Care Japanese Language Evaluation Test.",
            lower: "Язык пока указан как начальный или неизвестный. Сначала уточни свой уровень и формат нужного экзамена; языковая школа — один из вариантов подготовки, не обязательная покупка.",
            family: "Если рассчитываешь на переезд супруга или детей как иждивенцев: SSW (i) обычно не даёт такого пути. Для SSW (ii) условия другие. Не планируй семейный переезд по одному этому расчёту.",
            foodWarning: "Важно: при проверке 13.09.2026 официальный портал сообщал о приостановке выдачи COE для SSW (i) в общепите с 13 апреля 2026. Это не означает запрет всех продлений и смен статуса. До оплаты экзамена или посредника проверь актуальное уведомление и применимость к твоему случаю.",
            allSectors: "Полный список сфер и текущие условия", city: "При поиске укажи город: {city}. Ссылки ниже открывают площадки, а не отфильтрованные вакансии. Проверь адрес рабочего места: головной офис может быть в другом городе.", anyCity: "Город пока не выбран — сравни вакансии в нескольких регионах вместе с расходами на жильё.",
            abroad: "Из-за рубежа проверяй, принимает ли компания overseas applicants и помогает ли с COE. Если ты уже в Японии — подходит ли текущий статус или требуется его изменение. Наличие объявления не гарантирует оформление.",
            hello: "Государственный поиск и консультации. Для личного обращения в Японии проверь ближайшее отделение и языковую поддержку.", jetro: "Каталог компаний, заинтересованных в иностранных специалистах. Это не гарантия открытой вакансии или визовой поддержки.", board: "Коммерческая площадка. Проверяй работодателя, язык, место работы и возможность подачи из-за рубежа в каждом объявлении.", sswSearch: "Официальная схема поиска компании, интервью и договора для SSW; требования к направляющим организациям зависят от страны.",
            offerText: "Запроси письменные условия: обязанности, рабочее место, зарплату до удержаний, налоги и страхование, переработки, выходные, жильё и вычеты, испытательный срок, комиссии и возвраты. Не рассчитывай бюджет по обещанию «столько-то на руки» без разбивки.",
            safety: "Не плати за «гарантированную визу». Сверяй компанию и посредника, получателя денег, договор и основания платежа. Не начинай работу без требуемого разрешения.",
            docText: "Попроси у работодателя точный список для выбранного статуса: резюме / 職務経歴書, подтверждения образования или стажа, сертификаты экзаменов, договор и документы компании. Паспорт, фото, формы, переводы и дополнительные сведения — по требованиям ISA и консульства. Не загружай их на этот сайт.",
            process: "При найме из-за рубежа согласуй с работодателем COE → подачу на визу → въезд. COE не гарантирует визу. При нахождении в Японии сначала уточни нужную процедуру изменения статуса. Не бронируй невозвратный переезд на основании одного предложения работы.",
            moreText: "Есть также статусы «Преподаватель», «Исследователь», «Квалифицированный труд», «Уход», «Управление бизнесом» и другие. Например, 技能 и 特定技能 — разные статусы. Выбирай по реальным обязанностям, а не только названию вакансии.",
            paths: {
                company: ["Работа по специальности · 技術・人文知識・国際業務", "IT, инженерия, гуманитарные и международные услуги — сверяем обязанности и квалификацию.", ["Работодатель и деятельность, соответствующая этому статусу; не любая работа в компании подходит.", "Для технических/гуманитарных задач проверяют профильное высшее образование, подходящий японский профессиональный диплом или обычно 10 лет релевантного опыта с учитываемыми периодами обучения. Для отдельных IT-квалификаций есть исключения; международные услуги имеют отдельные критерии."], ["Сопоставить профессию, диплом и критерии статуса", "Подготовить резюме и отобрать подходящие вакансии", "Проверить договор и оформление с работодателем"]],
                ssw: ["Токутэй гино · 特定技能", "Практическая работа в разрешённых сферах: начинаем с выбранной отрасли и экзаменов.", ["Для SSW (i) нужны предусмотренные для сферы навыки, подтверждение японского и принимающий работодатель; условия экзаменационных освобождений проверяются отдельно.", "SSW (i): как правило, до 5 лет суммарно. SSW (ii) требует более продвинутых навыков и доступен не во всех сферах; переход не автоматический."], ["Проверить сферу, ограничения и экзамены", "Найти принимающего работодателя и пройти интервью", "Проверить договор, поддержку и документы SSW"]],
                transfer: ["Перевод внутри компании · 企業内転勤", "Для сотрудника зарубежного офиса, которого переводят в японское подразделение.", ["Нужен реальный внутрикорпоративный перевод и подходящие обязанности; обычная новая вакансия не равна переводу.", "Попроси HR проверить связи компаний, подтверждения работы до перевода, срок назначения, оплату и актуальные критерии ISA."], ["Уточнить возможность перевода у HR", "Согласовать обязанности и документы компаний", "Подтвердить статус и порядок переезда"]],
                hsp: ["Высококвалифицированный специалист · 高度専門職", "Для профильной работы с проверкой баллов и подтверждающих документов.", ["В стандартной балльной системе нужен минимум 70 баллов и соответствующая деятельность. Этот тест баллы не рассчитывает.", "Учитываются образование, опыт, доход и другие критерии. Для технической/профессиональной и управленческой категорий действует также минимальный годовой доход ¥3 млн; одних баллов недостаточно."], ["Проверить официальную таблицу баллов", "Подтвердить работу, доход и основания каждого балла", "Сверить пакет документов с работодателем"]],
                baito: ["Подработка во время учёбы · アルバイト", "Дополнение к учебному пути, а не отдельная виза для переезда на полный рабочий день.", ["Для студента нужны соответствующий статус и разрешение на деятельность вне него. Обычно максимум 28 часов в неделю суммарно; на длительных официальных каникулах — до 8 часов в день.", "Работа не должна мешать учёбе; работа в заведениях индустрии развлечений для взрослых запрещена. Не закладывай будущую подработку как гарантированную оплату всей учёбы."], ["Проверить учебный статус и разрешение на подработку", "Узнать о вакансиях у школы и проверить график", "Согласовать условия и учитывать часы всех работ"]]
            }
        },
        en: {
            heading: "Your work route", choose: "Explore this route", other: "Other work routes", compare: "Where to start comparing", requirements: "Requirements to check", search: "Where to look for work", steps: "Your next three steps", documents: "Documents and procedure", offer: "Questions for the employer", more: "Other residence statuses", source: "Official requirements", checked: "Reviewed", note: "Planning guidance, not a visa decision. ‘Work visa’ is an umbrella term: your activities determine the relevant residence status. Check current rules with ISA and your consulate.",
            question: ["Which work route interests you?", "You do not need to know the terminology yet. Choose ‘Help me compare’ for starting points."], sectorQuestion: ["Which SSW field interests you?", "Tests and Japanese requirements depend on the field. These are examples; the official source has the full list."],
            targetLabels: ["Help me compare", "Professional employment · 技人国", "Specified Skilled Worker · 特定技能", "Intra-company transfer", "Highly Skilled Professional · HSP", "Part-time work while studying"], sectorLabels: ["Still choosing a field", "Accommodation", "Industrial manufacturing", "Nursing care · 介護", "Taxi and bus driving", "Railway train operation", "Food service · check restrictions", "Another ISA-listed field"],
            suggestedDegree: "You entered a university degree: start by comparing your subject with the job duties. This does not establish eligibility.", suggestedPractical: "Compare practical SSW fields with professional employment. Not having a university degree does not determine a single route.", noDegree: "No university degree entered. Check qualifying education, documented experience or an applicable exception for this status. ‘3+ years’ does not establish the experience criterion.",
            language: "N2–N1 preparation is useful for many roles, not a universal legal threshold for all work statuses. Check each vacancy’s language, including English-speaking roles.",
            sswLanguage: "SSW (i) usually requires an industry skills test plus JFT-Basic or JLPT N4+. Taxi/bus driving and railway train operation require N3+; nursing care has an additional language test. Self-assessment is not certification; check exemptions separately.", drivingLanguage: "This field requires JLPT N3+ and additional industry conditions. Taxi/bus roles also require checks of Japanese driving licences and training.", careLanguage: "Nursing care: check the Nursing Care Japanese Language Evaluation Test in addition to general Japanese and skills requirements.", lower: "Your Japanese is beginner or not assessed. Check your level and the relevant test first; a language school is one preparation option, not a required purchase.", family: "If you expect to bring a spouse or children as dependants, SSW (i) generally does not provide that route. SSW (ii) has different conditions. Do not rely on this estimate alone for a family move.",
            foodWarning: "Important: when reviewed on 13 September 2026, the official portal reported suspension of COE issuance for SSW (i) food service from 13 April 2026. This is not a ban on every renewal or status change. Check the current notice and your case before paying a test or agent fee.",
            allSectors: "All fields and current conditions", city: "Use {city} in the location filter. The links below open platforms, not filtered vacancies. Check the actual work location; the head office may be elsewhere.", anyCity: "No city chosen yet: compare vacancies across regions alongside housing costs.", abroad: "From overseas, check acceptance of overseas applicants and COE support. If already in Japan, check whether your status permits the work or needs changing. A job listing does not guarantee sponsorship.",
            hello: "Public job search and advice. For an in-person visit in Japan, check your nearest office and language support.", jetro: "Companies interested in international professionals, not a guarantee of an open vacancy or visa support.", board: "Commercial job board. Check the employer, language, location and overseas eligibility in each listing.", sswSearch: "Official guidance on SSW employers, interviews and contracts. Sending-organisation procedures vary by country.",
            offerText: "Request written duties, location, gross salary, taxes and insurance, overtime, days off, accommodation deductions, probation, fees and refunds. Do not budget from a promised take-home figure without a breakdown.", safety: "Do not pay for a ‘guaranteed visa’. Verify the company, agent, payee, contract and payment basis. Do not start work without the required permission.", docText: "Ask the employer for the status-specific list: resume / work history, education or experience evidence, test certificates, contract and company records. Passport, photos, forms, translations and extra documents follow ISA and consular requirements. Do not upload them here.", process: "For overseas hiring, agree on COE → visa application → entry with the employer. COE does not guarantee a visa. If already in Japan, check the relevant status-change procedure. An offer alone is not a reason for non-refundable moving bookings.", moreText: "Other statuses include Instructor, Researcher, Skilled Labor, Nursing Care and Business Manager. Skilled Labor (技能) and SSW (特定技能) are different. Match the actual duties, not just the job title.",
            paths: {
                company: ["Professional employment · 技術・人文知識・国際業務", "IT, engineering, humanities and international services: compare duties and qualifications.", ["An employer and activities covered by this status; not every company job qualifies.", "Technical/humanities work: relevant higher education, an eligible Japanese vocational qualification or generally 10 years of relevant experience including countable study periods. Certain IT qualifications have exceptions; international services follow separate criteria."], ["Compare qualifications and intended duties", "Prepare a resume and shortlist suitable jobs", "Check the contract and immigration process"]],
                ssw: ["Specified Skilled Worker · 特定技能", "Practical work in designated fields: start with an industry and its tests.", ["SSW (i) requires field-specific skills, evidence of Japanese and an accepting employer. Check test exemptions separately.", "SSW (i) generally allows five years in total. SSW (ii) requires more advanced skills and is not available in every field; progression is not automatic."], ["Check the field, restrictions and tests", "Find an accepting employer and interview", "Check the contract, support and SSW documents"]],
                transfer: ["Intra-company transfer · 企業内転勤", "For an employee transferring from an overseas office to an office in Japan.", ["A genuine corporate transfer with qualifying duties is required; a new job offer alone is not a transfer.", "Ask HR to check the corporate relationship, evidence of prior employment, assignment period, pay and current ISA criteria."], ["Ask HR about a possible transfer", "Confirm duties and corporate documents", "Check residence status and relocation procedure"]],
                hsp: ["Highly Skilled Professional · 高度専門職", "Professional activity with a points and supporting-evidence check.", ["The standard points system needs at least 70 points and qualifying activity. This quiz does not calculate your points.", "Education, experience, income and other criteria apply. Technical/professional and business-management categories also require at least ¥3 million annual income; points alone are insufficient."], ["Check the official points table", "Document the job, income and each claimed point", "Review the application with the employer"]],
                baito: ["Part-time work while studying · アルバイト", "An addition to study, not a separate full-time relocation visa.", ["Students need the appropriate status and permission for other activities. Generally up to 28 hours weekly across all jobs; up to eight hours daily during official long school holidays.", "Work must not interfere with study; adult-entertainment businesses are prohibited. Do not treat future part-time income as guaranteed full tuition funding."], ["Check student status and work permission", "Ask your school about jobs and review hours", "Agree on conditions and track all working hours"]]
            }
        },
        jp: {
            heading: "あなたの就職ルート", choose: "このルートを検討", other: "他の就職ルート", compare: "比較の出発点", requirements: "確認する条件", search: "仕事の探し方", steps: "次の3つのステップ", documents: "書類と手続き", offer: "雇用主に確認すること", more: "その他の在留資格", source: "公式の条件", checked: "確認日", note: "計画の参考情報であり、査証の審査ではありません。「就労ビザ」は総称で、活動内容に合う在留資格を確認します。最新条件は出入国在留管理庁と領事館で確認してください。",
            question: ["どの就職ルートに関心がありますか？", "まだ制度名を知らなくても大丈夫です。「比較から始めたい」で出発点を確認できます。"], sectorQuestion: ["特定技能のどの分野に関心がありますか？", "分野により試験と日本語要件が異なります。ここは一部の例です。全分野は公式資料で確認できます。"],
            targetLabels: ["比較から始めたい", "専門分野での就職・技人国", "特定技能", "企業内転勤", "高度専門職・HSP", "留学中のアルバイト"], sectorLabels: ["まだ選んでいる", "宿泊", "工業製品製造業", "介護", "タクシー・バス運転", "鉄道の運輸係員", "外食業・制限を確認", "ISAの別の分野"],
            suggestedDegree: "大学卒と回答されています。専攻と職務内容の対応から確認しましょう。在留資格の適合を保証するものではありません。", suggestedPractical: "特定技能の実務分野と専門職を比較できます。大学卒でないことだけで進路が一つに決まるわけではありません。", noDegree: "大学卒の回答はありません。対象となる学歴、実務経験、例外を確認しましょう。「3年以上」という回答だけでは経験要件の充足は確認できません。",
            language: "多くの求人ではN2～N1を目指す準備が役立ちますが、すべての就労資格に共通する法的条件ではありません。英語で働く求人も含め、募集ごとの言語条件を確認してください。", sswLanguage: "特定技能1号は原則として分野の技能試験とJFT-BasicまたはJLPT N4以上。タクシー・バスと鉄道の運輸係員はN3以上、介護は追加の日本語試験があります。自己評価は証明書ではありません。試験免除は別途確認してください。", drivingLanguage: "この分野はJLPT N3以上と分野別条件が必要です。タクシー・バスでは日本の運転免許や研修も確認してください。", careLanguage: "介護では、一般の日本語・技能要件に加えて介護日本語評価試験を確認してください。", lower: "日本語は初級または未評価と回答されています。現在の力と必要な試験を確認しましょう。日本語学校は準備方法の一つで、必須購入ではありません。", family: "配偶者や子を扶養家族として呼ぶ予定なら、特定技能1号では原則としてその帯同が認められません。2号は条件が異なります。この試算だけで家族の移住を決めないでください。",
            foodWarning: "重要：2026年9月13日の確認時点で、公式サイトは外食業の特定技能1号について2026年4月13日からのCOE交付停止を案内していました。すべての更新・資格変更の禁止という意味ではありません。受験料や仲介料を払う前に、最新通知と自分への適用を確認してください。",
            allSectors: "全分野と現在の条件", city: "勤務地フィルターに{city}を設定してください。下のリンクは求人サイトの入口で、絞り込み済みではありません。本社所在地ではなく実際の勤務地を確認しましょう。", anyCity: "都市は未選択です。複数地域の求人と住居費を合わせて比較しましょう。", abroad: "海外からは海外応募とCOE支援の可否を確認してください。日本在住なら現在の資格で働けるか、変更が必要かを確認します。求人の掲載は在留手続きの保証ではありません。",
            hello: "公的な求人検索・相談。日本で窓口に行く場合は最寄りの窓口と言語対応を確認してください。", jetro: "外国人材に関心のある企業一覧。募集中の求人や査証支援を保証するものではありません。", board: "民間の求人サイト。雇用主、言語、勤務地、海外応募の可否は求人ごとに確認してください。", sswSearch: "特定技能の企業探し、面接、契約の公式案内。送出機関の手続きは国により異なります。",
            offerText: "職務、勤務地、額面給与、税・保険、残業、休日、住居費の控除、試用期間、手数料・返金条件を書面で確認しましょう。内訳のない手取り額の約束だけで予算を決めないでください。", safety: "「ビザ保証」に支払わないでください。会社・仲介業者・受取人・契約・支払い根拠を確認し、必要な許可なく働き始めないでください。", docText: "資格別の必要書類を雇用主に確認：履歴書・職務経歴書、学歴・職歴証明、試験証明、契約、会社資料など。旅券、写真、申請書、翻訳、追加資料はISAと領事館の条件に従います。このサイトへはアップロードしないでください。", process: "海外採用では雇用主とCOE→査証申請→入国を確認します。COEは査証を保証しません。日本在住なら必要な資格変更手続きを確認してください。内定だけで返金不可の引越し予約をしないでください。", moreText: "「教育」「研究」「技能」「介護」「経営・管理」など他の資格もあります。「技能」と「特定技能」は別です。求人名だけでなく実際の活動内容で確認してください。",
            paths: {
                company: ["専門分野での就職・技術・人文知識・国際業務", "IT、技術、人文・国際業務。仕事内容と資格を照合します。", ["この在留資格に該当する活動と雇用主が必要です。会社の仕事ならすべて対象になるわけではありません。", "技術・人文分野は関連する高等教育、日本の対象専門課程修了、または原則10年の関連経験（算入可能な学習期間を含む）を確認します。一部IT資格には例外があり、国際業務は別の基準です。"], ["学歴・職歴と予定業務を照合する", "履歴書を用意し求人を絞る", "契約と在留手続きを確認する"]],
                ssw: ["特定技能", "指定分野での実務。希望分野と試験から確認します。", ["1号は分野の技能、日本語の証明、受入れ企業が必要です。試験免除は別途確認してください。", "1号は原則通算5年まで。2号はより熟練した技能が必要で、全分野が対象ではなく、自動移行でもありません。"], ["分野・制限・試験を確認する", "受入れ企業を探して面接する", "契約・支援・必要書類を確認する"]],
                transfer: ["企業内転勤", "海外事業所の職員が日本の事業所へ転勤する場合。", ["実際の企業内転勤と対象業務が必要です。新規採用の内定だけでは転勤になりません。", "企業間の関係、転勤前の勤務証明、赴任期間、報酬、最新のISA基準を人事担当者に確認してください。"], ["人事に転勤の可能性を確認する", "業務と企業資料を確認する", "在留資格と赴任手続きを確認する"]],
                hsp: ["高度専門職", "専門活動とポイント・証拠書類を確認する進路です。", ["通常のポイント制は70点以上と対象活動が必要です。このテストはポイントを計算しません。", "学歴・職歴・年収などを確認します。高度専門・技術活動と経営・管理活動には年収300万円以上の条件もあり、ポイントだけでは足りません。"], ["公式のポイント表を確認する", "職務・年収・各加点を証明する", "雇用主と申請資料を確認する"]],
                baito: ["留学中のアルバイト", "留学に付随する働き方で、フルタイム移住用の独立した査証ではありません。", ["留学生は対象の在留資格と資格外活動許可が必要です。原則すべての仕事を合計して週28時間まで、学校の正式な長期休業中は1日8時間まで。", "学業を妨げる仕事や風俗営業等での仕事は不可。将来のアルバイトを学費全額の確実な財源と考えないでください。"], ["留学資格と資格外活動許可を確認する", "学校に求人を相談し時間を確認する", "条件に合意し全仕事の時間を管理する"]]
            }
        }
    };
    const text = lang => copy[lang] || copy.ru;
    const normalize = a => ({ workTarget: targets.includes(a?.workTarget) ? a.workTarget : "undecided", workSector: a?.workTarget === "ssw" && sectors.includes(a.workSector) ? a.workSector : "undecided" });
    const options = lang => ({workTarget:targets.map(id=>[id,root.JSGWorkExplorer.pathLabel(id,lang)]),workSector:[["undecided",text(lang).sectorLabels[0]],...root.JSGWorkExplorer.fieldOptions(lang),["other",text(lang).sectorLabels.at(-1)]]});
    const questions = lang => ({workTarget:text(lang).question,workSector:[text(lang).sectorQuestion[0],{ru:"Сначала группа занятий. Подробности — внутри карточки.",en:"Start with a group of activities. Details are inside each card.",jp:"まず仕事のグループから。詳細は各カードで確認できます。"}[lang]||text(lang).sectorQuestion[1]]});
    const languageAdvice = (a,lang) => normalize(a).workTarget === "ssw" ? text(lang).sswLanguage : normalize(a).workTarget === "baito" ? text(lang).paths.baito[2][0] : text(lang).language;
    function recommendation(a,lang) {
        const {workTarget} = normalize(a), c=text(lang), p=c.paths[workTarget];
        if(a.goal!=="work") return null;
        if(!p) return {actions:[[c.compare,"#work-requirements"],[c.search,"#work-search"],[c.documents,"#work-documents"]]};
        return {title:p[0],summary:p[1],reasons:[languageAdvice(a,lang)],actions:p[3].map((title,i)=>[title,["#work-requirements","#work-search","#work-documents"][i]])};
    }
    const node = (tag,value,cls) => {const n=document.createElement(tag); if(value)n.textContent=value; if(cls)n.className=cls; return n;};
    const link = (key,label) => {const a=node("a",label||sources[key][0]); a.href=sources[key][1]; a.target="_blank"; a.rel="noopener noreferrer"; return a;};
    const list = values => {const ul=node("ul"); values.forEach(value=>ul.append(node("li",value))); return ul;};
    function mount(result,a,lang,onChange,busy=()=>false,settings={}) {
        if(a.goal!=="work")return null;
        const c=text(lang), state=normalize(a), chosen=c.paths[state.workTarget];
        const host=node("section",undefined,"work-guide"); host.id="work-guide";
        const heading=node("h3",c.heading); heading.tabIndex=-1; host.append(heading,node("p",`${c.checked}: ${checked}`,"work-reviewed"),node("p",c.note,"work-note"));
        function fold(title,id) {const d=node("details",undefined,"work-fold"); d.id=id; d.append(node("summary",title));host.append(d);return d;}
        const requirements=node("section",undefined,"work-requirements"); requirements.id="work-requirements"; requirements.tabIndex=-1;
        requirements.append(node("h4",chosen ? c.requirements : c.compare)); host.append(requirements);
        function picker(parent) {
            const grid=node("div",undefined,"work-route-options"); parent.append(grid);
            const recommended=["unknown","other","studying"].includes(a.education)?null:["bachelor","master"].includes(a.education)?"company":"ssw";
            for(const id of targets.filter(id=>id!=="undecided"&&!settings.excludeTargets?.includes(id))) {
                const p=c.paths[id], card=node("article"); card.append(node("h4",root.JSGWorkExplorer.pathLabel(id,lang)),node("p",p[1]));
                if(!chosen && id===recommended) card.append(node("p",id==="company"?c.suggestedDegree:c.suggestedPractical,"work-note"));
                const b=node("button",c.choose,"btn btn-secondary"); b.type="button"; b.dataset.workChoose=id; b.disabled=busy();
                b.setAttribute("aria-pressed",String(id===state.workTarget));
                b.addEventListener("click",()=>{if(!busy())onChange({workTarget:id,workSector:id===state.workTarget?state.workSector:"undecided"});}); card.append(b);grid.append(card);
            }
        }
        if(!chosen) picker(requirements);
        else {
            root.JSGWorkExplorer.explainResult(requirements,state.workTarget,lang);
            requirements.append(node("p",chosen[0],"work-selected"),list(chosen[2]),node("p",languageAdvice(a,lang)));
            if(["none","n5"].includes(a.japanese)) requirements.append(node("p",c.lower,"work-note"));
            if(state.workTarget==="company" && !["bachelor","master"].includes(a.education))requirements.append(node("p",c.noDegree,"work-caution"));
            if(state.workTarget==="ssw") {
                if(!settings.externalSectorPicker) {
                    const label=node("label",c.sectorQuestion[0]), select=node("select"); select.dataset.workSector="";
                    for(const [id,title] of options(lang).workSector) {const o=node("option",title);o.value=id;o.selected=id===state.workSector;select.append(o);}
                    select.disabled=busy();select.addEventListener("change",()=>{if(!busy())onChange({workSector:select.value});});label.append(select);requirements.append(label);
                }
                const fieldInfo=node("section",undefined,"work-selected-field");fieldInfo.append(node("h4",root.JSGWorkExplorer.label("fieldHeading",lang)));
                root.JSGWorkExplorer.fieldBody(fieldInfo,state.workSector,lang);
                if(fieldInfo.children.length>1)requirements.append(fieldInfo);
                if(["partner","family"].includes(a.companions))requirements.append(node("p",c.family,"work-caution"));
                requirements.append(link("ssw",c.allSectors));
            }
            const sourceKeys={company:["company"],ssw:["ssw","tests"],transfer:["company","statuses"],hsp:["hsp","hspQa"],baito:["baito"]}[state.workTarget];
            const refs=node("div",undefined,"work-links");sourceKeys.forEach(key=>refs.append(link(key)));requirements.append(refs);
            picker(fold(c.other,"work-other"));
        }
        const search=fold(c.search,"work-search");
        const cities={ru:{tokyo:"Токио",osaka:"Осака",kyoto:"Киото",fukuoka:"Фукуока",sapporo:"Саппоро",okinawa:"Окинава"},en:{tokyo:"Tokyo",osaka:"Osaka",kyoto:"Kyoto",fukuoka:"Fukuoka",sapporo:"Sapporo",okinawa:"Okinawa"},jp:{tokyo:"東京",osaka:"大阪",kyoto:"京都",fukuoka:"福岡",sapporo:"札幌",okinawa:"沖縄"}};
        const city=(cities[lang]||cities.ru)[a.city];
        search.append(node("p",city?c.city.replace("{city}",city):c.anyCity),node("p",c.abroad));
        const boards=state.workTarget==="ssw"?[ ["contract",c.sswSearch],["hello",c.hello],["foreign",c.hello] ]:state.workTarget==="baito"?[["baito",c.paths.baito[3][1]],["hello",c.hello],["foreign",c.hello]]:[["jetro",c.jetro],["career",c.board],["daijob",c.board],["hello",c.hello]];
        for(const [key,description]of boards){const item=node("div",undefined,"work-search-item");item.append(link(key),node("p",description));search.append(item);}
        const docs=fold(c.documents,"work-documents");docs.append(node("p",c.docText),node("p",state.workTarget==="baito"?c.paths.baito[2][0]:c.process),link(state.workTarget==="baito"?"baito":"procedure"));
        const offer=fold(c.offer,"work-offer");offer.append(node("p",c.offerText),node("p",c.safety,"work-caution"),link("conditions"),link("foreign"));
        const guideTitles={ru:["Где искать работу: памятка","Как подготовить японское резюме","Что проверить в договоре"],en:["Job-search guide","Preparing a Japanese CV","Check employment terms"],jp:["仕事探しのガイド","日本の応募書類を準備","雇用条件を確認"]}[lang];
        [[search,"job-search"],[docs,"resume"],[offer,"job-offer"]].forEach(([host,id],index)=>{const a=node("a",guideTitles[index]+" ↗","btn btn-secondary");a.href="guide.html#"+id;host.append(a);});
        const more=fold(c.more,"work-more");more.append(node("p",c.moreText),link("statuses"));
        if(chosen){const steps=node("section",undefined,"work-steps");steps.append(node("h4",c.steps));const ol=node("ol");chosen[3].forEach(step=>ol.append(node("li",step)));steps.append(ol);host.append(steps);}
        // With optional language preparation, the career destination stays in the
        // final plan; the existing school/cost steps continue to own those screens.
        if(result.classList.contains("route-guided")) {host.dataset.flowAt="2";host.classList.toggle("flow-off",result.dataset.flowStage!=="2");}
        if(settings.container) settings.container.append(host);
        else if(result.classList.contains("route-guided")) result.querySelector(".route-result-actions").before(host);
        else (result.querySelector(".route-overview") || result.querySelector(".route-result-head")).after(host);
        for(const a of result.querySelectorAll('a[href^="#work-"]'))a.addEventListener("click",event=>{
            const target=host.querySelector(a.getAttribute("href"));if(!target)return;
            event.preventDefault();if(target.tagName==="DETAILS")target.open=true;
            (target.querySelector("summary")||target).focus();target.scrollIntoView({block:"start",behavior:"auto"});
        });
        return host;
    }
    function entry(host,target,lang) {
        if(!host)return;
        const c=text(lang), a=node("a",c.choose,"btn btn-primary");
        a.href=`personal-route.html?work=${targets.includes(target)?target:"undecided"}`;
        host.replaceChildren(node("h3",c.heading),node("p",c.note),a);
        if(target==="ssw")host.append(node("p",c.sswLanguage),node("p",c.foodWarning,"work-caution"),link("food"));
    }
    root.JSGWorkGuide=Object.freeze({copy,checked,sources,normalize,options,questions,languageAdvice,recommendation,mount,entry});
})(globalThis);
