(function (root) {
    "use strict";
    // Editorial snapshots of official sources, not invoices or promises of admission.
    // Keys are immutable catalogue IDs. Never infer prices from another campus.
    const checked = "2026-09-08";
    const text = (ru, en, jp) => ({ ru, en, jp });
    const source = (url, edition) => ({ url, edition, checked, scope: "reference" });
    const fact = (url, value, status = "checked") => ({ source: url, checked, text: value, status });
    const records = {};
    function add(id, url, edition, summary, fees, options = {}) {
        records[id] = { id, source: source(url, edition), summary: fact(url, summary), fees: fact(url, fees), prices: [], ...options };
    }
    function price(months, amount, label, extra = {}) {
        return { months, low: amount, high: amount, label, ...extra };
    }
    const general = text("Общий японский", "General Japanese", "総合日本語");
    const academic = text("Подготовка к поступлению", "Academic preparation", "進学準備");
    const firstYear = text("Первый год программы", "First programme year", "コース初年度");

    add("language-0", "https://sm.isi-education.com/en/long/", "2027/28",
        text("Академические и карьерные курсы. Цена и набор зависят от кампуса; выбирай его перед расчётом.", "Academic and career courses. Select a campus: fees and intakes differ.", "進学・キャリアコース。料金・入学時期は校舎別です。計算前に校舎を選択。"),
        text("Тарифы по кампусам — в расчёте. Например, Kyoto: первый год ¥1 015 000, академические 24 месяца ¥1 890 000. Жильё отдельно.", "Campus fees are in the calculator. Kyoto example: first year ¥1,015,000; academic 24 months ¥1,890,000. Housing extra.", "校舎別料金は計算欄へ。京都の例：初年度1,015,000円、進学24か月1,890,000円。住居別。"));
    add("language-1", "https://www.genkijacs.com/Pricelist2026.pdf", "2026",
        text("Разговорный японский и культура. Долгосрочную программу со студенческой визой не путай с коротким курсом другого кампуса.", "Conversation and culture. A short course at another campus is not equivalent to a student-visa programme.", "会話・文化。別校舎の短期コースを留学ビザ対象の長期コースと混同しないでください。"),
        text("В проверенном расчёте Fukuoka / Nagoya: 12 месяцев ¥1 380 000; 18 месяцев ¥1 980 000 по прайсу 2026. Для остальных кампусов нужен отдельный тариф.", "Verified calculator, Fukuoka / Nagoya: 12 months ¥1,380,000; 18 months ¥1,980,000, 2026 list. Other campuses require a separate quote.", "確認済み計算：福岡・名古屋12か月1,380,000円、18か月1,980,000円（2026）。他校舎は別見積。"));
    add("language-2", "https://www.kudan-japanese-school.com/en/cource_fee.php", "2026 · web",
        text("Разговорные и интенсивные курсы в Tokyo. Короткие курсы оплачиваются по учебным неделям, не по календарным месяцам.", "Conversation and intensive courses in Tokyo. Short courses are billed by study week, not calendar month.", "東京の会話・集中コース。短期料金は暦月ではなく授業週単位。"),
        text("Опубликовано: ¥18 000 за неделю + ¥20 000 регистрация. Пример 4 недель: ¥92 000. Это не цена годового визового курса — запроси её отдельно.", "Published: ¥18,000/week plus ¥20,000 registration. Four weeks: ¥92,000. Not a one-year student-visa quote; request that separately.", "公表額：週18,000円＋登録20,000円。4週92,000円。1年間の留学ビザコース料金ではありません。別途見積を依頼。"), {
            requirements: fact("https://www.kudan-japanese-school.com/en/intensive.php", text("Есть классы разных уровней. Согласуй курс, вступительный уровень и документы для своего статуса пребывания.", "Classes cover different levels. Confirm placement, entry level and documents for your residence status.", "各レベルに対応。コース・入学レベル・在留資格に必要な書類を確認。")),
            housing: fact("https://www.kudan-japanese-school.com/en/accommodation.php", text("Homestay: с апреля 2025 от ¥3 300 за ночь; размещение и дополнительные сборы уточняются отдельно.", "Homestay from April 2025: ¥3,300/night; confirm placement and additional fees.", "2025年4月以降ホームステイ1泊3,300円〜。手配・追加料金は別途確認。"))
        });
    add("language-3", "https://www.kaij.jp/courses/general/", "2027",
        text("Общий курс: 3, 6, 9 или 12 месяцев; начало в январе, апреле, июле и октябре. На занятиях нужен совместимый iPad.", "General course: 3, 6, 9 or 12 months; January, April, July and October starts. Compatible iPad required.", "総合コース3・6・9・12か月。1・4・7・10月開始。対応iPadが必要。"),
        text("2027: 12 месяцев ¥1 130 000. Для оформления студенческой визы ещё ¥50 000 рассмотрение + ¥15 000 медсбор: всего ¥1 195 000. Аренда iPad отдельно.", "2027: 12 months ¥1,130,000. Student-visa applicants add ¥50,000 screening + ¥15,000 health fee: ¥1,195,000 total. iPad rental extra.", "2027年12か月1,130,000円。留学ビザ申請者は選考50,000円・健康管理15,000円を加え計1,195,000円。iPadレンタル別。"), {
            prices: [price(12, 1195000, general, { starts: [1, 4, 7, 10] })],
            requirements: fact("https://www.kaij.jp/ja/wp-content/uploads/sites/2/2026/02/KAI_Fees_2026_en.pdf", text("Обычно от 18 лет или после окончания старшей школы; распределение по уровню. Визовые документы согласуются отдельно.", "Normally age 18+ or high-school graduate; level placement. Confirm visa documents separately.", "原則18歳以上または高校卒業。レベル分けあり。査証書類は別途確認。"))
        });
    add("language-4", "https://ala-school.jp/fee-jp/", "2026-10+",
        text("Практический японский. Визовая таблица содержит 6, 12, 18 и 24 месяца; точный набор согласуется со школой.", "Practical Japanese. Visa-course fee table covers 6, 12, 18 and 24 months; confirm the intake.", "実用日本語。留学ビザ用料金表は6・12・18・24か月。入学時期は確認。"),
        text("С октября 2026: 12 мес. ¥832 000; 18 — ¥1 212 400; 24 — ¥1 565 000. Включены сборы, учебники и страхование студента; жильё отдельно.", "From October 2026: 12 months ¥832,000; 18 ¥1,212,400; 24 ¥1,565,000. Includes listed fees, books and student insurance; housing extra.", "2026年10月以降：12か月832,000円、18か月1,212,400円、24か月1,565,000円。諸費用・教材・留学生保険込み、住居別。"), {
            prices: [price(6, 490400, general), price(12, 832000, general), price(18, 1212400, general), price(24, 1565000, general)],
            housing: fact("https://ala-school.jp/fee-jp/", text("Собственного общежития нет. Жильё и первоначальные платежи рассчитывай отдельно.", "No school dormitory. Budget housing and initial charges separately.", "学校の寮はありません。住居・初期費用は別途計算。"))
        });
    add("language-5", "https://kyotominsai.co.jp/s/2025A_202504-sakm.pdf", "2025",
        text("Kyoto: академические 15–24 месяца, отдельный углублённый курс 12 месяцев. Для нового набора нужен свежий счёт.", "Kyoto: academic 15–24 months, separate advanced 12-month course. Obtain a new-intake invoice.", "京都：進学15〜24か月、別の上級12か月コース。新年度の見積は要確認。"),
        text("Справочник 2025: первый год академического курса ¥987 000; 24 месяца ¥1 815 000, включая указанную госмедстраховку. Не текущая оферта.", "2025 reference: academic first year ¥987,000; 24 months ¥1,815,000 including listed national health insurance. Not a current offer.", "2025年参考：進学初年度987,000円、24か月1,815,000円（記載の国保込み）。現行料金の確約ではありません。"));
    add("language-6", "https://www.akamonkai.ac.jp/english/file/2704_general.pdf", "2027-04",
        text("Академический курс: апрель 24, июль 21, октябрь 18, январь 15 месяцев. Есть общий двухлетний курс.", "Academic: April 24, July 21, October 18, January 15 months. General two-year course also offered.", "進学：4月24・7月21・10月18・1月15か月。総合2年コースもあります。"),
        text("Первый год ¥915 000. Полные курсы: 15 мес. ¥1 120 000; 18 — ¥1 325 000; 21 — ¥1 530 000; 24 — ¥1 735 000. Включены рассмотрение, поступление, обучение и инфраструктура; дополнительные расходы уточни.", "First year ¥915,000. Full courses: 15 months ¥1,120,000; 18 ¥1,325,000; 21 ¥1,530,000; 24 ¥1,735,000. Includes screening, admission, tuition and facilities; confirm extras.", "初年度915,000円。全期間：15か月1,120,000円、18か月1,325,000円、21か月1,530,000円、24か月1,735,000円。選考・入学・授業・施設費込み。追加費用は要確認。"), {
            prices: [price(12, 915000, firstYear, { firstYear: true }), price(15, 1120000, academic, { starts: [1] }), price(18, 1325000, academic, { starts: [10] }), price(21, 1530000, academic, { starts: [7] }), price(24, 1735000, academic, { starts: [4] })]
        });
    add("language-7", "https://yosida.com/intensive-japanese/long-term-fees", "2026-10+",
        text("Долгосрочный японский в Tokyo. После первого года опубликована стоимость продолжения на полгода.", "Long-term Japanese in Tokyo. Six-month continuation fees are published after year one.", "東京の長期日本語。初年度後の6か月継続料金を公表。"),
        text("С октября 2026: первый год ¥843 000; следующие 6 месяцев ¥360 000. Значит, 18 мес. ≈¥1 203 000, 24 ≈¥1 563 000 при неизменных ставках. Пособия JLPT/EJU отдельно.", "From October 2026: year one ¥843,000; each further six months ¥360,000. Thus 18 months ≈¥1,203,000; 24 ≈¥1,563,000 if unchanged. JLPT/EJU books extra.", "2026年10月以降：初年度843,000円、継続6か月360,000円。同額継続なら18か月約1,203,000円、24か月約1,563,000円。JLPT/EJU教材別。"), {
            prices: [price(12, 843000, firstYear, { firstYear: true }), price(18, 1203000, general, { projected: true }), price(24, 1563000, general, { projected: true })]
        });
    add("language-8", "https://cotoacademy.com/course/intensive-japanese-courses-tokyo-yokohama/", "2026 · web",
        text("Разговорные интенсивы в Tokyo / Yokohama. Недели занятий не равны календарным месяцам; условия пребывания проверяются отдельно.", "Conversation intensives in Tokyo / Yokohama. Teaching weeks are not calendar months; confirm residence arrangements separately.", "東京・横浜の会話集中コース。授業週は暦月とは異なります。在留条件は別途確認。"),
        text("4 недели ¥136 000; 12 недель ¥360 000; 24 недели ¥648 000; 36 недель ¥972 000. Регистрация ¥10 000; для сроков свыше 3 месяцев школа указывает освобождение от регистрации и материалов.", "4 weeks ¥136,000; 12 weeks ¥360,000; 24 weeks ¥648,000; 36 weeks ¥972,000. Registration ¥10,000; school waives registration/materials for over 3 months.", "4週136,000円、12週360,000円、24週648,000円、36週972,000円。登録10,000円。3か月超は登録・教材費免除の記載あり。"), { visaPath: false });
    add("language-9", "https://tcj-education.com/international-student/", "2026 · web",
        text("В Tokyo есть отдельные направления для университета, магистратуры, колледжа и поиска работы; обучение до двух лет.", "Tokyo offers separate university, graduate, vocational and job-search tracks, up to two years.", "東京に大学・大学院・専門学校・就職の各進路コース。最長2年。"),
        text("Полный актуальный тариф визового курса на проверенной странице не опубликован. Запроси счёт для выбранного набора; цены занятий для уже живущих в Японии сюда не подставляем.", "The checked page does not publish a full current student-visa price. Request an intake-specific invoice; resident-course prices are not substituted.", "確認したページに留学ビザコースの現行総額は未掲載。入学期別見積を依頼。在日者向け料金は代用しません。"), {
            requirements: fact("https://tcj-education.com/international-student/", text("Уровень определяют тестом; есть начинающие и продвинутые классы. Индивидуальные условия поступления уточняются на собеседовании.", "Placement test; beginner through advanced classes. Individual eligibility is assessed at interview.", "レベルテストで初級〜上級に編成。個別の入学条件は面接で確認。")),
            housing: fact("https://tcj-education.com/international-student/", text("Можно подать заявку на общежитие. Цену, первоначальные платежи и свободные места запроси отдельно.", "Dormitory applications are possible. Request rent, initial charges and availability separately.", "寮への申込み可。家賃・初期費用・空室は別途照会。"))
        });
    add("language-10", "https://japanese.arc-academy.net/en/wp-content/uploads/sites/3/2026/07/admission-procedure-202607-en.pdf", "2027/28",
        text("Tokyo и Kyoto — разные кампусы и наборы. Выбор города определяет название школы и доступную программу.", "Tokyo and Kyoto have different campuses and intakes. City selection determines the campus and programme.", "東京・京都は別校舎・入学期。都市に応じて校舎・コースを確認。"),
        text("Например, ARC Kyoto: язык и культура 12 мес. ≈¥947 340; академические 24 мес. ≈¥1 775 010. Включён ориентир на учебники; жильё отдельно.", "Example, ARC Kyoto: language/culture 12 months ≈¥947,340; academic 24 months ≈¥1,775,010. Includes sample book costs; housing extra.", "京都の例：日本語・文化12か月約947,340円、進学24か月約1,775,010円。教材目安込み、住居別。"));
    add("language-11", "https://www.sng.ac.jp/en/course/pricing/", "2026 · web",
        text("Tokyo: год и два года — апрель; полтора года — октябрь по опубликованной таблице.", "Tokyo: one/two years from April; 18 months from October in the published table.", "公表表：東京1年・2年は4月、1年半は10月。"),
        text("12 мес. ¥990 000; 18 — ¥1 415 800; 24 — ¥1 840 000. Сборы, материалы и студенческое страхование включены; госмедстраховка и жизнь отдельно.", "12 months ¥990,000; 18 ¥1,415,800; 24 ¥1,840,000. Fees, materials and student insurance included; national health insurance/living extra.", "12か月990,000円、18か月1,415,800円、24か月1,840,000円。諸費用・教材・留学生保険込み、国保・生活費別。"), {
            prices: [price(12, 990000, general, { starts: [4] }), price(18, 1415800, general, { starts: [10] }), price(24, 1840000, general, { starts: [4] })],
            requirements: fact("https://www.sng.ac.jp/admission/student-visa-application-long-term-course/", text("Как правило, требуется оконченное среднее образование. Документы и собеседование; условия визового курса нужно подтвердить.", "Normally completed secondary education. Documents and interview; confirm student-visa course eligibility.", "原則中等教育修了。書類・面接、留学ビザコースの資格は要確認。"))
        });
    add("language-12", "https://www.kcpinternational.com/costs/", "2026 · web · USD",
        text("KCP International: интенсив с культурной программой. Международный пакет тарифицируется в долларах США, а не в иенах.", "KCP International combines intensive Japanese and culture. Its international package is priced in US dollars, not yen.", "KCP Internationalは集中日本語＋文化。国際向けパッケージは円ではなく米ドル建て。"),
        text("Семестр: занятия $3 000; с общежитием $6 700; с семьёй $7 700. Депозит $350 входит в цену. Это не годовой счёт в иенах; перелёт и питание уточни отдельно.", "Semester: courses $3,000; with dorm $6,700; with homestay $7,700. $350 deposit is included. Not an annual yen quote; check flights/meals separately.", "1学期：授業3,000米ドル、寮付き6,700、ホームステイ7,700。内金350は総額内。年額円料金ではありません。航空券・食費は別途確認。"), {
            requirements: fact("https://www.kcpinternational.com/eligibility/", text("Для международного пакета: от 18 лет, оконченное среднее образование; для студентов указан GPA от 2,75/4. Доступность по гражданству уточни.", "International package: age 18+, high-school completion; enrolled students normally GPA 2.75/4+. Confirm nationality eligibility.", "国際パッケージ：18歳以上・高校卒、在学生は原則GPA2.75/4以上。国籍による申込可否は確認。")),
            deadline: fact("https://www.kcpinternational.com/schedule/", text("Даты и крайний срок указаны отдельно для каждого семестра. Открой расписание выбранного года; годовой единый дедлайн не применяется.", "Dates and deadlines are semester-specific. Open the schedule for your year; there is no single annual deadline.", "日程・締切は学期別。希望年度の予定表を確認。共通の年間締切ではありません。"))
        });
    add("language-13", "https://www.naganuma-school.ac.jp/jp/courses/fees.html", "2027-04 · provisional",
        text("Коммуникация, поступление и деловой японский. Новая таблица с апреля 2027 помечена школой как предварительная, в процессе согласования.", "Communication, academic and business Japanese. April 2027 figures are marked provisional/pending approval by the school.", "会話・進学・ビジネス日本語。2027年4月表は学校が認定申請中・変更ありと明記。"),
        text("Предварительно с апреля 2027: 12 мес. ¥1 210 000; 18 — ¥1 700 000; 24 — ¥2 190 000. Без дополнительных предметов EJU и жилья.", "Provisional from April 2027: 12 months ¥1,210,000; 18 ¥1,700,000; 24 ¥2,190,000. Extra EJU subjects and housing excluded.", "2027年4月予定：12か月1,210,000円、18か月1,700,000円、24か月2,190,000円。EJU追加科目・住居別。"), {
            prices: [price(12, 1210000, general), price(18, 1700000, general), price(24, 2190000, general)]
        });
    add("language-14", "https://nihongo-center.com/intensive-japanese-program-kyoto/pricing/", "2026/27",
        text("Kyoto: октябрь — 18 месяцев, апрель — 24. Для сертификата окончания школа указывает достижение N2/B2.", "Kyoto: October 18 months, April 24. School specifies N2/B2 for its completion certificate.", "京都：10月18か月、4月24か月。修了証にはN2/B2到達が必要との記載。"),
        text("Первый год ≈¥1 076 800; 18 мес. ¥1 579 800; 24 — ¥2 072 600. Включены материалы, инфраструктура, мероприятия, указанная страховка и медосмотр. Жильё отдельно.", "First year ≈¥1,076,800; 18 months ¥1,579,800; 24 ¥2,072,600. Includes books, facilities, activities, listed insurance and checkup. Housing extra.", "初年度約1,076,800円、18か月1,579,800円、24か月2,072,600円。教材・施設・活動・記載保険・健診込み。住居別。"), {
            prices: [price(12, 1076800, firstYear, { firstYear: true }), price(18, 1579800, academic, { starts: [10] }), price(24, 2072600, academic, { starts: [4] })],
            deadline: fact("https://nihongo-center.com/intensive-japanese-program-kyoto/pricing/", text("Апрель 2027: на странице указан срок 31.10.2026. Другие наборы и наличие мест подтверждай отдельно.", "April 2027: page lists 31 October 2026 deadline. Confirm other intakes and vacancies separately.", "2027年4月入学：ページ記載締切2026年10月31日。他期・空席は別途確認。"))
        });
    add("language-15", "https://www.communica-institute.org/en/longterm.html", "2026 · web",
        text("Kobe: общий японский, подготовка к дальнейшей учёбе и деловое общение. Оплата по полугодиям.", "Kobe: general Japanese, academic preparation and business communication. Six-month payments.", "神戸：総合日本語・進学・ビジネス。半年単位の納付。"),
        text("Первый год со вступительными сборами ¥1 015 000, без учебников и страхования. С опубликованными доплатами: примерно ¥1 053 100–1 065 100. Счёт нужно подтвердить.", "First year incl. entry fees ¥1,015,000, before books/insurance. With published extras: approximately ¥1,053,100–1,065,100. Confirm invoice.", "初年度入学諸費用込み1,015,000円、教材・保険別。公表追加額込み約1,053,100〜1,065,100円。請求額は要確認。"), {
            prices: [price(12, 1053100, firstYear, { firstYear: true, high: 1065100 }), price(24, 2016200, general, { high: 2040200 })]
        });
    add("language-16", "https://www.yamasa.org/courses-overview/", "2026-10+",
        text("Okazaki: новая двухлетняя программа языка и культуры. Для студенческой визы выбирается именно двухлетний курс, не краткосрочный.", "Okazaki: new two-year language/culture programme. Student-visa applicants need that programme, not the short-course track.", "岡崎：新しい言語文化研究2年課程。留学ビザ申請は短期ではなく2年課程。"),
        text("24 месяца ¥1 862 920 + рассмотрение для студенческой визы ¥33 000 = ¥1 895 920. Скидку за предоплату не вычитаем; жильё отдельно.", "24 months ¥1,862,920 + ¥33,000 student-visa screening = ¥1,895,920. No prepayment discount assumed; housing extra.", "24か月1,862,920円＋留学ビザ選考33,000円＝1,895,920円。前納割引は未適用、住居別。"), {
            prices: [price(24, 1895920, general, { starts: [1, 4, 7, 10] })],
            requirements: fact("https://db.yamasa.org/doc/ryugaku.nsf/CourseApplication1?OpenForm=&ln=zhtw", text("От 18 лет; подтверждение A1/N5 или свыше 150 часов изучения. Проверь весь список документов нового курса.", "Age 18+; A1/N5 evidence or over 150 study hours. Check the new programme's full document list.", "18歳以上、A1/N5相当の証明または150時間超の学習。新課程の必要書類一式を確認。")),
            deadline: fact("https://www.yamasa.org/courses-overview/", text("Апрель: документы до 15 сентября предыдущего года; июль — до 15 января. Для остальных наборов смотри таблицу школы.", "April: documents by 15 September in the prior year; July by 15 January. Other intakes: see school table.", "4月入学は前年9月15日、7月は1月15日まで。他の入学期は学校の表で確認。"))
        });

    // Undergraduate examples, never a price for every faculty or an entire degree.
    const bachelor = text("Бакалавриат: первый год, без экзамена и проживания", "Undergraduate first year, excluding exam and living costs", "学部初年度、受験料・生活費別");
    function university(index, url, edition, summary, fees, amounts, options = {}) {
        add(`university-${index}`, url, edition, summary, fees, {
            prices: amounts.map(([amount, label = bachelor]) => price(12, amount, label, { firstYear: true, facultyExample: true })), ...options
        });
    }
    university(0, "https://www.kyoto-u.ac.jp/en/current/how-to/tuition/tuition-and-fees", "2026",
        text("Kyoto University. Ниже базовый тариф бакалавриата, не магистратуры или юридической школы.", "Kyoto University. Undergraduate base fees below, not graduate or law-school fees.", "京都大学。以下は学部基本料金で、大学院・法科大学院とは別。"),
        text("Обучение ¥535 800/год + вступительный сбор ¥282 000 = ¥817 800 за первый год. Экзамен и прочие расходы отдельно. Тариф может измениться.", "Tuition ¥535,800/year + admission ¥282,000 = ¥817,800 first year. Exam and other costs extra. Rates may change.", "授業料年535,800円＋入学料282,000円＝初年度817,800円。検定料・その他別、改定の場合あり。"), [[817800]]);
    university(1, "https://www.u-tokyo.ac.jp/en/prospective-students/tuition_fees.html", "2026 · new undergraduate entrants",
        text("University of Tokyo. Использован новый тариф бакалавриата; старые ¥535 800 нельзя применять к новым студентам бакалавриата.", "University of Tokyo. New undergraduate rate; the old ¥535,800 rate does not apply to new undergraduates.", "東京大学。新入学部生の改定料金。従来の535,800円は新入学部生に適用しません。"),
        text("Обучение ¥642 960/год + вступительный сбор ¥282 000 = ¥924 960 в первый год. Без экзамена, жилья и личных расходов.", "Tuition ¥642,960/year + admission ¥282,000 = ¥924,960 first year. Exam, housing and personal costs excluded.", "授業料年642,960円＋入学料282,000円＝初年度924,960円。検定料・住居・生活費別。"), [[924960]]);
    university(2, "https://www.osaka-u.ac.jp/en/campus/life/tuition/tuition.html", "2026",
        text("The University of Osaka. Пример для бакалавриата; у юридической школы другой тариф.", "The University of Osaka. Undergraduate example; law school has a different rate.", "大阪大学。学部の例。法科大学院は別料金。"),
        text("¥535 800/год + вступительный сбор ¥282 000 = ¥817 800 в первый год. Экзамен бакалавриата ¥17 000 отдельно; жильё не включено.", "¥535,800/year + ¥282,000 admission = ¥817,800 first year. Undergraduate exam ¥17,000 extra; housing excluded.", "年535,800円＋入学料282,000円＝初年度817,800円。学部検定料17,000円・住居別。"), [[817800]]);
    university(3, "https://www.tohoku.ac.jp/japanese/2025/12/news20251201-info.html", "2027 · planned",
        text("Tohoku University, Sendai. Для новых иностранных студентов со статусом «留学» с 2027 объявлено повышение; не относится ко всем действующим студентам.", "Tohoku University, Sendai. A 2027 increase is announced for new international student-status entrants, not all current students.", "東北大学・仙台。2027年度以降の新規留学生向け改定。全在学生共通ではありません。"),
        text("Планируемое обучение бакалавриата/магистратуры ¥900 000/год. Со вступительным сбором ¥282 000 ориентир первого года ¥1 182 000, без экзамена. Проверь окончательное решение и свой набор.", "Planned undergraduate/master's tuition ¥900,000/year. With ¥282,000 admission: first-year reference ¥1,182,000, excluding exam. Confirm final rules and your intake.", "学部・修士の予定授業料年900,000円。入学料282,000円込み初年度参考1,182,000円、検定料別。最終規程・入学年度を確認。"), [[1182000]], {
            additionalSources: ["https://admissions.tohoku.ac.jp/ja/adcms/wp-content/uploads/2026/04/gwc-pamphlet.pdf"]
        });
    university(4, "https://life.gmc.nagoya-u.ac.jp/en/life-at-nu/tuition/", "2026-01",
        text("Nagoya University. Пример базовой стоимости бакалавриата. Экзаменационные сборы различаются по способу поступления.", "Nagoya University. Undergraduate base-cost example. Application fees depend on admission route.", "名古屋大学。学部基本費用の例。検定料は入試方式によって異なります。"),
        text("Обучение ¥535 800/год + поступление ¥282 000 = ¥817 800 в первый год, без экзамена и жизни. Стипендия не вычтена.", "Tuition ¥535,800/year + admission ¥282,000 = ¥817,800 first year, before exam and living costs. No scholarship deducted.", "授業料年535,800円＋入学料282,000円＝初年度817,800円。検定料・生活費別、奨学金未控除。"), [[817800]]);
    university(5, "https://www.econ.kyushu-u.ac.jp/english/pa_index/pa_9/", "2026 · web",
        text("Kyushu University, Fukuoka. В качестве проверяемого примера взята таблица экономического факультета.", "Kyushu University, Fukuoka. The Economics faculty table supplies this documented example.", "九州大学・福岡。確認可能な例として経済学部の料金表を使用。"),
        text("Экономика, бакалавриат: ¥535 800/год + ¥282 000 при поступлении = ¥817 800 в первый год. Экзамен ¥17 000 отдельно. Другие программы проверь отдельно.", "Economics undergraduate: ¥535,800/year + ¥282,000 admission = ¥817,800 first year. ¥17,000 exam extra. Check other programmes separately.", "経済学部：年535,800円＋入学料282,000円＝初年度817,800円。検定料17,000円別。他課程は別途確認。"), [[817800, text("Экономика · первый год", "Economics · first year", "経済・初年度")]]);
    university(6, "https://intl-student-handbook.oia.hokudai.ac.jp/en/campus_life-en/tuition", "2026-04-01",
        text("Hokkaido University, Sapporo. Базовый бакалавриат; профессиональная юридическая программа стоит иначе.", "Hokkaido University, Sapporo. Base undergraduate rate; professional law has different fees.", "北海道大学・札幌。学部基本額。法科大学院は別料金。"),
        text("¥535 800 обучения в год + ¥282 000 при поступлении = ¥817 800 в первый год. Экзамен ¥17 000 и жильё отдельно.", "¥535,800 annual tuition + ¥282,000 admission = ¥817,800 first year. ¥17,000 exam and housing extra.", "年授業料535,800円＋入学料282,000円＝初年度817,800円。検定料17,000円・住居別。"), [[817800]]);
    university(7, "https://www.tsukuba.ac.jp/en/news/pdf/20260324150900-en.pdf", "2027-04 · new international entrants",
        text("University of Tsukuba. Для новых иностранных студентов со статусом «留学» с апреля 2027 используется повышенный тариф.", "University of Tsukuba. Revised rate for new international student-status entrants from April 2027.", "筑波大学。2027年4月以降の新規留学生向け改定額。"),
        text("Бакалавриат: ¥608 800/год + вступительный сбор ¥282 000 = ¥890 800 в первый год. Без экзамена и жилья. Для других категорий правила отличаются.", "Undergraduate: ¥608,800/year + ¥282,000 admission = ¥890,800 first year. Exam/housing excluded. Other student categories differ.", "学部：年608,800円＋入学料282,000円＝初年度890,800円。検定料・住居別。他の学生区分は異なります。"), [[890800]], {
            additionalSources: ["https://www.tsukuba.ac.jp/en/admissions/fees-tuition/"]
        });
    university(8, "https://www.waseda.jp/fire/sils/assets/uploads/2026/06/2027_April-Overseas_Guide.pdf", "2027-04 · SILS",
        text("Waseda: здесь пример англоязычного SILS, не общий тариф всех факультетов.", "Waseda: this example is English-taught SILS, not a university-wide rate.", "早稲田：英語課程SILSの例で、全学部共通額ではありません。"),
        text("SILS: первый год ¥1 693 000, включая вступительный сбор ¥200 000 и указанный медсбор. Второй и третий годы — по ¥1 693 000; четвёртый — ¥1 733 000. Экзамен и жизнь отдельно.", "SILS: first year ¥1,693,000 incl. ¥200,000 admission and listed health fees. Years 2/3: ¥1,693,000 each; year 4: ¥1,733,000. Exam/living extra.", "SILS初年度1,693,000円（入学金200,000円・記載保健費込み）。2・3年次各1,693,000円、4年次1,733,000円。検定・生活費別。"), [[1693000, text("SILS · первый год", "SILS · first year", "SILS・初年度")]]);
    university(9, "https://www.keio.ac.jp/files/74725a53d22ba2b1b26d1889f8567d82404785eb0003ebc298aa8ae44022f822", "2026",
        text("Keio: цена и кампус зависят от факультета и года обучения. Ниже примеры, а не тариф любого кампуса.", "Keio: fees/campus depend on faculty and study year. Examples below are not a rate for every campus.", "慶應：学部・学年で料金とキャンパスが異なります。以下は例。"),
        text("Первый год: литература ¥1 503 350; экономика ¥1 508 350; наука/техника ¥2 093 350; медицина ¥3 953 350. Вступительный сбор включён; экзамен/жизнь отдельно. Медицина — не четырёхлетний бюджет.", "First year: Letters ¥1,503,350; Economics ¥1,508,350; Science/Technology ¥2,093,350; Medicine ¥3,953,350. Admission included; exam/living extra. Medicine is not a four-year budget.", "初年度：文1,503,350円、経済1,508,350円、理工2,093,350円、医3,953,350円。入学金込み、検定・生活費別。医学を4年予算に換算しません。"), []);
    university(10, "https://piloti.sophia.ac.jp/assets/uploads/2025/12/undergraduate_2026.pdf", "2026",
        text("Sophia, Tokyo. Первый год различается по факультету; суммы включают вступительный сбор и указанную страховку.", "Sophia, Tokyo. First-year fees vary by faculty; listed admission and insurance included.", "上智・東京。初年度額は学科別、入学金・記載保険料込み。"),
        text("Примеры: базовые гуманитарные/социальные ¥1 408 650; FLA ¥1 668 650; наука/техника ¥1 952 650; сестринское дело ¥1 954 650. Для журналистики, психологии и SPSF другие суммы. Экзамен/жизнь отдельно.", "Examples: base humanities/social sciences ¥1,408,650; FLA ¥1,668,650; Science/Technology ¥1,952,650; Nursing ¥1,954,650. Journalism, Psychology and SPSF differ. Exam/living extra.", "例：一般文社系1,408,650円、FLA1,668,650円、理工1,952,650円、看護1,954,650円。新聞・心理・SPSFは別額。検定・生活費別。"), [
            [1408650, text("Базовые гуманитарные/социальные · первый год", "Base humanities/social sciences · first year", "一般文社系・初年度")],
            [1954650, text("Сестринское дело · первый год", "Nursing · first year", "看護・初年度")]
        ]);
    university(11, "https://en.ritsumei.ac.jp/e-ug/financial_info/fees.html/", "2027 · GS / ISSE",
        text("Ritsumeikan: примеры англоязычных GS и ISSE. Кампус и факультет нужно выбрать отдельно; это не единый тариф Kyoto/Osaka/Shiga.", "Ritsumeikan: English-taught GS/ISSE examples. Choose faculty/campus separately; not a common Kyoto/Osaka/Shiga rate.", "立命館：英語課程GS・ISSEの例。学部・キャンパスを別途選択。京都・大阪・滋賀共通額ではありません。"),
        text("Первый год GS ≈¥1 696 200; ISSE ≈¥2 024 600, включая вступительный и указанные членские сборы. Другие факультеты и дополнительные расходы — по своей таблице. Стипендии не вычтены.", "First year GS ≈¥1,696,200; ISSE ≈¥2,024,600, incl. admission and listed membership fees. Other faculties/extras use their own tables. No scholarships deducted.", "初年度GS約1,696,200円、ISSE約2,024,600円（入学金・記載会費込み）。他学部・追加費用は各表参照。奨学金未控除。"), []);
    university(12, "https://www.doshisha.ac.jp/en/students/procedure/index.html", "2026",
        text("Doshisha, Kyoto. Пример гуманитарных и ряда социальных факультетов, включая ILA; не тариф науки и техники.", "Doshisha, Kyoto. Humanities and selected social-science example, including ILA; not science/engineering fees.", "同志社・京都。ILAを含む文系の一部の例。理工系の料金ではありません。"),
        text("Первый год: ¥200 000 при поступлении + ¥803 000 обучения + ¥167 000 инфраструктуры = ¥1 170 000. Членские и прочие сборы отдельно. Последующие годы нельзя считать простым вычитанием вступительного сбора.", "First year: ¥200,000 admission + ¥803,000 tuition + ¥167,000 facilities = ¥1,170,000. Association/other fees extra. Later years are not first year minus admission.", "初年度：入学金200,000円＋授業料803,000円＋施設費167,000円＝1,170,000円。会費等別。次年度額は単に入学金を引いた額ではありません。"), [[1170000, text("Указанные гуманитарные факультеты · без прочих сборов", "Listed humanities · other fees extra", "記載文系・諸会費別")]]);
    university(13, "https://www.meiji.ac.jp/suito/mkmht000002b7evj-att/2027gakubu_English.pdf", "2027",
        text("Meiji. Примеры первого года по факультетам. Tokyo/Kanagawa — не взаимозаменяемые кампусы для одного курса.", "Meiji. Faculty-specific first-year examples. Tokyo/Kanagawa campuses are not interchangeable for one course.", "明治。学部別初年度の例。同一課程の東京・神奈川キャンパスを自由に交換できる意味ではありません。"),
        text("Коммерция ¥1 386 000; право ¥1 387 300; Global Japanese ¥1 571 000; наука/техника, кроме математики, ¥1 886 000. Вступительный и указанные сборы включены; экзамен/жизнь отдельно.", "Commerce ¥1,386,000; Law ¥1,387,300; Global Japanese ¥1,571,000; Science/Technology except Mathematics ¥1,886,000. Admission/listed fees included; exam/living extra.", "商1,386,000円、法1,387,300円、国際日本1,571,000円、理工（数学除く）1,886,000円。入学金・記載会費込み、検定・生活費別。"), []);
    university(14, "https://www.hosei.ac.jp/application/files/6217/8176/6062/HP2026.pdf", "2026 · spring entrants",
        text("Hosei. Весенний набор 2026, первый год. Факультеты и кампусы Ichigaya/Tama/Koganei различаются.", "Hosei. Spring 2026 first-year entrants. Faculties and Ichigaya/Tama/Koganei campuses differ.", "法政。2026年度春入学の初年度。学部・市ヶ谷/多摩/小金井キャンパスで異なります。"),
        text("Примеры: экономика ¥1 313 000; право ¥1 314 600; GIS ¥1 582 000; информационные науки ¥1 824 000. Включены вступительный ¥240 000 и указанные сборы. Экзамен/жизнь отдельно; авиационная подготовка имеет отдельные расходы.", "Examples: Economics ¥1,313,000; Law ¥1,314,600; GIS ¥1,582,000; Computer/Information Sciences ¥1,824,000. ¥240,000 admission/listed fees included. Exam/living extra; pilot training has separate costs.", "例：経済1,313,000円、法律1,314,600円、GIS1,582,000円、情報科学1,824,000円。入学金240,000円・記載諸費込み。検定・生活費別、航空操縦は別途。"), []);
    university(15, "https://admissions.apu.ac.jp/costs_scholarships/tuition_fees/?lang=en", "2027",
        text("APU, Beppu. Бакалавриат без вычета стипендий; первый год и последующие годы имеют разные тарифы.", "APU, Beppu. Undergraduate fees before scholarships; first and later years differ.", "APU・別府。奨学金控除前の学部料金。初年度と次年度以降は異なります。"),
        text("Обучение: первый год ¥1 455 000, годы 2–4 по ¥1 655 000. Вступительный ¥200 000 отдельно: первый год ¥1 655 000 до страховки и проживания. Студенческая страховка ¥12 740 дополнительно.", "Tuition: year 1 ¥1,455,000; years 2–4 ¥1,655,000 each. ¥200,000 admission extra: year 1 ¥1,655,000 before insurance/housing. Student insurance ¥12,740 extra.", "授業料：初年度1,455,000円、2〜4年各1,655,000円。入学金200,000円別、初年度計1,655,000円（保険・住居別）。学生保険12,740円追加。"), [[1655000]], {
            housing: fact("https://admissions.apu.ac.jp/costs_scholarships/tuition_fees/?lang=en", text("AP House: первоначальный платёж ¥243 600, включая въезд ¥32 000, депозит ¥98 000 и два месяца аренды. Не добавляй эти месяцы повторно к бюджету.", "AP House upfront ¥243,600: ¥32,000 move-in, ¥98,000 deposit and two months' rent. Do not count those months twice.", "AP House初期243,600円：入居32,000円、保証金98,000円、家賃2か月分。家賃の二重計上に注意。"))
        });

    // September catalogue expansion. Keep earlier verification dates untouched.
    {
        const checked = "2026-09-25";
        const fact = (url, value) => ({ source: url, checked, text: value, status: "checked" });
        const add = (id, url, edition, summary, fees, options = {}) => {
            records[id] = { id, source: { url, edition, checked, scope: "reference" }, summary: fact(url, summary), fees: fact(url, fees), prices: [], ...options };
        };
        const yuFees = "https://yula.jp/en/tuition/", yuCourses = "https://yula.jp/en/course/", yuAdmission = "https://yula.jp/en/admission/";
        for (const [id, city, edition] of [["language-17", "Sapporo", "2025-04+ · web"], ["language-20", "Osaka", "web · 2026-09-25"]]) {
            add(id, yuFees, edition,
                text(`${city}: долгосрочный японский, JLPT и EJU. Апрель — 12/24 месяца; октябрь — 18. Подтверди набор.`, `${city}: long-term Japanese, JLPT and EJU. April: 12/24 months; October: 18. Confirm intake.`, `${city}：長期日本語・JLPT・EJU。4月12/24か月、10月18か月。募集状況は要確認。`),
                text("12 мес. ¥900 000; 18 — ¥1 310 000; 24 — ¥1 720 000. Включён сбор за рассмотрение ¥30 000, обучение и указанные школьные сборы. Жильё отдельно.", "12 months ¥900,000; 18 ¥1,310,000; 24 ¥1,720,000. Includes ¥30,000 screening, tuition and listed school charges. Housing extra.", "12か月900,000円、18か月1,310,000円、24か月1,720,000円。選考30,000円・授業料・記載諸費込み。住居別。"), {
                    prices: [price(12, 900000, general, { starts: [4], cities: [city] }), price(18, 1310000, general, { starts: [10], cities: [city] }), price(24, 1720000, general, { starts: [4], cities: [city] })],
                    requirements: fact(yuAdmission, text("12 лет образования, собеседование, документы о 150+ часах японского. Школа указывает обычный возраст до 29 лет; исключения уточни.", "12-year education, interview and evidence of 150+ Japanese-study hours. School normally specifies under 29; ask about exceptions.", "12年教育・面接・日本語150時間以上の書類。原則29歳未満の記載あり、例外は照会。")),
                    additionalSources: [yuCourses]
                });
        }
        const merosFees = "https://meros.ac.jp/course_info_menu/tuitionfee/";
        add("language-18", merosFees, "2026 · published fee image",
            text("Meros, Токио: общий японский, JLPT/EJU и подготовка к дальнейшей учёбе. Срок курса привязан к месяцу начала.", "Meros, Tokyo: Japanese, JLPT/EJU and preparation for further education. Course duration depends on the intake.", "メロス・東京：日本語・JLPT/EJU・進学準備。入学月により期間が異なります。"),
            text("Таблица 2026: 12 мес. ¥888 000; 15 — ¥1 092 500; 18 — ¥1 297 000; 21 — ¥1 501 500; 24 — ¥1 706 000. Рассмотрение и поступление включены; страховка (¥10 000 за апрельский год), материалы и внешние экзамены отдельно.", "2026 table: 12 months ¥888,000; 15 ¥1,092,500; 18 ¥1,297,000; 21 ¥1,501,500; 24 ¥1,706,000. Screening/admission included; insurance (¥10,000 for an April-start year), materials and external exams extra.", "2026表：12か月888,000円、15か月1,092,500円、18か月1,297,000円、21か月1,501,500円、24か月1,706,000円。選考・入学金込み。保険（4月開始1年10,000円）・教材・外部試験別。"), {
                prices: [[12,888000,4],[15,1092500,1],[18,1297000,10],[21,1501500,7],[24,1706000,4]].map(([months, amount, start]) => price(months, amount, general, { starts: [start], cities: ["Tokyo"] })),
                additionalSources: ["https://meros.ac.jp/school/wp-content/uploads/2025/08/gakuhi01-2026_EN.png", "https://meros.ac.jp/admission/"]
            });
        const fflc = "https://www.fflc.ac.jp/en/admission/japanese/index.html";
        add("language-19", fflc, "web · 2026-09-25",
            text("FFLC, Фукуока: японские курсы на 1, 1,5 и 2 года. Это языковое отделение, не профессиональный курс гостиничного дела или бизнеса.", "FFLC, Fukuoka: Japanese courses of 1, 1.5 and 2 years. Language department, not the vocational hotel/business course.", "FFLC・福岡：日本語科1年・1年半・2年。ホテル・ビジネスの専門課程とは別。"),
            text("На текущей странице в разделе Tuition школа предлагает связаться с ней. Сопоставимого полного тарифа нет: запроси цену своего набора. Старый PDF не подставляется как актуальная стоимость.", "The current Tuition section directs applicants to contact the school. No comparable full fee: request an intake-specific quote. An old PDF is not used as a current price.", "現行Tuition欄は問い合わせを案内。比較可能な総額は未確認。入学期別見積を依頼。旧PDFを現行料金として代用しません。"), {
                requirements: fact(fflc, text("От 18 лет, 12 лет образования и средства на учёбу/жизнь. Для японского курса — N5 или эквивалент, включая 150+ часов подготовки; документы согласуй со школой.", "Age 18+, 12-year education and study/living funds. Japanese course: N5 or equivalent, including 150+ study hours; confirm documents with the school.", "18歳以上・12年教育・学費生活費の資金。日本語科はN5相当または150時間以上の学習等。必要書類は学校と確認。"))
            });
        const universityFees = text("Первый год: поступление ¥282 000 + обучение ¥535 800 = ¥817 800. Экзамен, страховка, другие сборы и жизнь отдельно. Это справочный тариф, не цена всей степени; новые наборы могут стоить иначе.", "Year 1: ¥282,000 admission + ¥535,800 tuition = ¥817,800. Exam, insurance, other charges and living extra. Reference rate, not a whole-degree quote; new intakes may differ.", "初年度：入学282,000円＋授業535,800円＝817,800円。検定・保険・諸費・生活費別。学位全体の額ではなく参考額。新入生料金は変更の可能性あり。");
        add("university-16", "https://www.kobe-u.ac.jp/en/campus-life/tuition/about/", "web · 2026-09-25",
            text("Kobe University: бакалавриат в Кобе. Условия поступления зависят от факультета, а не только от JLPT.", "Kobe University: undergraduate study in Kobe. Faculty-specific admission, not JLPT alone.", "神戸大学の学部課程。JLPTだけでなく学部別入試条件を確認。"), universityFees, {
                prices: [price(12,817800,firstYear,{ firstYear: true, cities: ["Kobe"] })],
                additionalSources: ["https://www.kobe-u.ac.jp/en/academics/admissions/about/"]
            });
        add("university-17", "https://www.hiroshima-u.ac.jp/en/igs/fees-scholarships", "2025-03 · IGS published reference",
            text("IGS — бакалавриат на английском в Хигасихиросиме: культура, общество и окружающая среда. Здесь указан именно IGS, не любой факультет Hiroshima University.", "IGS: English-taught bachelor's in Higashihiroshima, covering culture, society and environment. This entry is IGS, not every Hiroshima University faculty.", "東広島の英語学士課程IGS。文化・社会・環境を学びます。この項目はIGSで、広島大学全学部の案内ではありません。"), universityFees, {
                prices: [price(12,817800,text("IGS · первый год", "IGS · first year", "IGS・初年度"),{ firstYear: true, cities: ["Higashihiroshima"] })],
                additionalSources: ["https://www.hiroshima-u.ac.jp/en/igs", "https://www.hiroshima-u.ac.jp/en/igs/contact"]
            });
        add("university-18", "https://www.kanazawa-u.ac.jp/wp/wp-content/uploads/2025/10/r8.4_gakusi_nyugakutetsuzukiyoko_English.pdf", "2026 · undergraduate",
            text("Kanazawa University: пример первого года обычного бакалавриата. Специальная подготовка школьных медсестёр и магистратура имеют отдельные условия.", "Kanazawa University: regular undergraduate first-year example. Special school-nurse training and graduate programmes have separate conditions.", "金沢大学の一般学士課程の初年度例。養護教諭特別別科・大学院は別条件。"), universityFees, {
                prices: [price(12,817800,firstYear,{ firstYear: true, cities: ["Kanazawa"] })]
            });
        const collegeReq = text("Подача из-за рубежа: 12 лет образования, обычно от 18 лет; N2/N1, BJT 400+ или JPT 525+. Документы и онлайн-собеседование. Для поступающих из Японии правила отдельные.", "Overseas applicants: 12-year education, normally 18+; N2/N1, BJT 400+ or JPT 525+. Documents and online interview. Japan-based applicants follow separate rules.", "海外出願：12年教育・原則18歳以上、N2/N1・BJT400以上・JPT525以上。書類・オンライン面接。国内在住者は別要項。");
        const collegeDeadline = text("Для подачи из-за рубежа на апрель 2027: до 30 ноября 2026, но при заполнении мест приём может закончиться раньше. Проверь наличие мест.", "Overseas April 2027 applications: through November 30, 2026; may close earlier when full. Confirm availability.", "海外から2027年4月入学への出願は2026年11月30日まで。定員次第で早期終了。募集状況を確認。");
        const hal = "https://www.hal.ac.jp/nagoya/enter/international_student_os";
        add("college-17", "https://www.hal.ac.jp/nagoya/enter/daytime/formality", "2027 · Nagoya",
            text("HAL Nagoya: дневные 2-/4-летние программы IT, игр, CG и музыки. Тариф только для Нагои.", "HAL Nagoya: 2-/4-year day courses in IT, games, CG and music. Nagoya fees only.", "HAL名古屋：IT・ゲーム・CG・音楽の昼間2年/4年課程。名古屋校のみの料金。"),
            text("Первый год: 2-летняя программа ¥1 583 000; 4-летняя ¥1 643 000, включая вступительный ¥250 000. Материалы и отбор отдельно; последующие годы дорожают. Не умножай первый год на 2 или 4.", "Year 1: 2-year course ¥1,583,000; 4-year course ¥1,643,000, including ¥250,000 admission. Materials/screening extra; later annual fees increase. Do not multiply year 1 by 2 or 4.", "初年度：2年制1,583,000円、4年制1,643,000円、入学金250,000円込み。教材・選考別。次年度増額あり。初年度額を2倍・4倍しないでください。"), {
                prices: [price(12,1583000,text("HAL Nagoya · первый год 2-/4-летних программ", "HAL Nagoya · year 1 of 2-/4-year courses", "HAL名古屋・2年/4年課程初年度"),{ high:1643000, firstYear:true, cities:["Nagoya"] })],
                requirements: fact(hal,collegeReq), deadline: fact(hal,collegeDeadline), additionalSources:["https://www.hal.ac.jp/nagoya/enter/international_student"]
            });
        const mode = "https://www.mode.ac.jp/nagoya/enter/international_student_os";
        add("college-18", "https://www.mode.ac.jp/nagoya/enter/daytime/formality", "2027 · Nagoya · fashion",
            text("Nagoya Mode Gakuen: профессиональная подготовка в моде и дизайне. Расчёт ниже — пример fashion-программ, не всех направлений красоты.", "Nagoya Mode Gakuen: vocational fashion/design. The estimate is for fashion programmes, not all beauty courses.", "名古屋モード学園のファッション・デザイン。以下は服飾系の例で、美容系全課程の共通額ではありません。"),
            text("Первый год fashion design / fashion business: ¥1 199 000 + вступительный ¥250 000 = ¥1 449 000. Материалы, отбор и личные инструменты отдельно. Для других программ запроси свой расчёт.", "Fashion design / fashion business year 1: ¥1,199,000 + ¥250,000 admission = ¥1,449,000. Materials, screening and personal tools extra. Other programmes need their own quote.", "服飾デザイン・ビジネス初年度：1,199,000円＋入学金250,000円＝1,449,000円。教材・選考・個人工具別。他課程は別見積。"), {
                prices: [price(12,1449000,text("Fashion design / business · первый год", "Fashion design / business · first year", "服飾デザイン・ビジネス初年度"),{ firstYear:true, cities:["Nagoya"] })],
                requirements: fact(mode,collegeReq), deadline: fact(mode,collegeDeadline), additionalSources:["https://www.mode.ac.jp/nagoya/enter/international_student"]
            });
    }

    // October expansion. New checks never re-date the older catalogue evidence.
    {
        const checked = "2026-10-01";
        const fact = (url, value) => ({ source: url, checked, text: value, status: "checked" });
        const add = (id, url, edition, summary, fees, options = {}) => {
            records[id] = { id, source: { url, edition, checked, scope: "reference" }, summary: fact(url, summary), fees: fact(url, fees), prices: [], ...options };
        };
        const sjls = "https://www.sjls.ac.jp/eng/tuition_collection/index.html";
        add("language-21", sjls, "web · 2026-10-01",
            text("SJLS, Сендай: японский; срок привязан к набору.", "SJLS, Sendai: Japanese; duration depends on intake.", "仙台国際日本語学校。期間は入学期によります。"),
            text("12 мес. ¥736 000; 18 — ¥1 064 000; 21 — ¥1 228 000; 24 — ¥1 392 000. Добавлен отбор ¥20 000. Страховка около ¥10 000 и жильё отдельно. 15 мес.: языковые версии тарифа расходятся, запроси счёт.", "12 months ¥736,000; 18 ¥1,064,000; 21 ¥1,228,000; 24 ¥1,392,000, including ¥20,000 screening. Insurance around ¥10,000 and housing extra. 15 months: translated fees conflict; request a quote.", "選考20,000円込み：12か月736,000円、18か月1,064,000円、21か月1,228,000円、24か月1,392,000円。保険約10,000円・住居別。15か月は言語版に相違があり要照会。"), {
                prices: [[12,736000,4],[18,1064000,10],[21,1228000,7],[24,1392000,4]].map(([months, amount, start]) => price(months, amount, general, { cities: ["Sendai"], starts: [start] })),
                deadline: fact(sjls, text("Апрель: подача осенью предыдущего года; июль, октябрь и январь — другие окна. Проверь календарь своего набора.", "April: apply the preceding autumn; July, October and January have different windows. Check your intake calendar.", "4月入学は前年秋に出願。7・10・1月は別日程。希望期の募集状況を確認。")),
                additionalSources: ["https://www.sjls.ac.jp/tuition_collection/index.html"]
            });
        const ymca = "https://www.hymca.jp/en/files/ryugaku_visa.pdf?v=202608";
        add("language-22", ymca, "2027 · student-visa course",
            text("Японское отделение YMCA в городе Хиросима. Апрель: 12/24 месяца; октябрь: 18.", "YMCA Japanese department in Hiroshima city. April: 12/24 months; October: 18.", "広島市のYMCA日本語科。4月12/24か月、10月18か月。"),
            text("2027: 12 мес. ¥827 500; 18 — ¥1 181 500; 24 — ¥1 535 000. Включены отбор, поступление, обучение, материалы, школьные сборы и указанная страховка. Жизнь отдельно; скидки не вычтены.", "2027: 12 months ¥827,500; 18 ¥1,181,500; 24 ¥1,535,000. Screening, admission, tuition, materials, facility charges and listed insurance included. Living extra; no discounts deducted.", "2027年：12か月827,500円、18か月1,181,500円、24か月1,535,000円。選考・入学・授業・教材・施設・記載保険込み。生活費別、割引未適用。"), {
                prices: [[12,827500,4],[18,1181500,10],[24,1535000,4]].map(([months, amount, start]) => price(months, amount, general, { cities: ["Hiroshima"], starts: [start] })),
                requirements: fact(ymca, text("Изучи правила для подачи из-за рубежа, документы об образовании, финансировании и поручителе. Сам выбор школы не подтверждает допуск.", "Check overseas application rules, education, funding and guarantor documents. Selecting the school does not confirm eligibility.", "海外出願・学歴・経費支弁・保証人の書類を確認。学校の選択だけで出願資格は確定しません。")),
                additionalSources: ["https://www.hymca.jp/en/admissions.html"]
            });
        const iay = "https://international-academy.jp/studentvisa-j";
        add("language-23", iay, "2027-04+ · published course totals",
            text("IAY, Саппоро: подготовка к дальнейшей учёбе. Курса на 12 месяцев нет.", "IAY, Sapporo: preparation for further study. No 12-month course.", "IAY・札幌の進学準備。12か月課程はありません。"),
            text("С апреля 2027: 18 мес. ¥1 340 000; 21 — ¥1 547 500; 24 — ¥1 750 000 за весь курс. Школьные расходы и студенческая страховка включены; жильё отдельно. Подтверди сумму и набор.", "From April 2027: full-course totals of ¥1,340,000 for 18 months, ¥1,547,500 for 21, ¥1,750,000 for 24. School charges/student insurance included; housing extra. Confirm amount and intake.", "2027年4月以降の全期間：18か月1,340,000円、21か月1,547,500円、24か月1,750,000円。諸費・留学生保険込み、住居別。金額・入学期は要確認。"), {
                prices: [[18,1340000,10],[21,1547500,7],[24,1750000,4]].map(([months, amount, start]) => price(months, amount, general, { cities: ["Sapporo"], starts: [start] })),
                requirements: fact(iay, text("24 мес.: N5/150 часов; 21: N5/250; 18: N4/350. Нужны 12 лет образования и другие условия школы; английский — дополнительное требование.", "24 months: N5/150 hours; 21: N5/250; 18: N4/350. Twelve-year education and other school conditions apply; English is an additional requirement.", "24か月N5/150時間、21か月N5/250時間、18か月N4/350時間。12年教育ほか条件・一定の英語力が必要。")),
                additionalSources: ["https://international-academy.jp/"]
            });
        const seikaFees = "https://www.kyoto-seika.ac.jp/about/tuition-and-fee/index.html";
        const seikaAdmission = "https://www.kyoto-seika.ac.jp/admissions/application_int.html";
        add("university-19", seikaFees, "2026 · undergraduate reference",
            text("Kyoto Seika: бакалавриат; стоимость зависит от факультета.", "Kyoto Seika undergraduate study; faculty-specific fees.", "京都精華大学の学部課程。学費は学部別。"),
            text("Первый год по тарифам 2026: ¥1 319 660–1 812 660. Включены вступительный ¥200 000 и сборы иностранного студента ¥33 660. Экзамен, материалы и жизнь отдельно; суммы 2027 могут измениться.", "2026 first-year reference: ¥1,319,660–1,812,660, including ¥200,000 admission and ¥33,660 international-student charges. Exam, materials and living extra; 2027 may change.", "2026年度初年度参考：1,319,660〜1,812,660円。入学金200,000円・留学生諸費33,660円込み。検定・教材・生活費別。2027年度は変更の可能性あり。"), {
                prices: [price(12,1319660,firstYear,{ high:1812660, firstYear:true, cities:["Kyoto"] })],
                requirements: fact(seikaAdmission, text("Японский: JLPT N2+ либо EJU 220+ и письмо 25+. Также нужны образовательные документы и отбор факультета.", "Japanese: JLPT N2+ or EJU 220+ and writing 25+. Educational records and faculty selection also required.", "日本語はJLPT N2以上またはEJU220点以上・記述25点以上。学歴書類と学部の選考も必要。")),
                additionalSources: ["https://www.kyoto-seika.ac.jp/eng/admissions/exam/international.html"]
            });
        const kuasFees = "https://www.kuas.ac.jp/en/admission/tuition/";
        const kuasAdmission = "https://www.kuas.ac.jp/en/admission/ug/";
        add("university-20", kuasFees, "2027+ · Engineering",
            text("Только Engineering: англоязычный бакалавриат, Uzumasa, Киото. Другие факультеты не подменяются этим тарифом.", "Engineering only: English-taught undergraduate programme, Uzumasa, Kyoto. Not a fee for other faculties.", "京都太秦の英語工学学士課程のみ。他学部の料金ではありません。"),
            text("С 2027: первый год ¥2 294 500 со вступительным и ассоциационными сборами. Это не цена четырёх лет. Отбор, жильё и личные расходы отдельно; стипендии не вычтены.", "From 2027: year 1 ¥2,294,500 including admission and association fees. Not a four-year total. Application, housing and personal costs extra; no scholarships deducted.", "2027年以降初年度2,294,500円、入学・会費込み。4年総額ではありません。出願・住居・個人費別、奨学金未控除。"), {
                prices: [price(12,2294500,firstYear,{ firstYear:true, cities:["Kyoto"] })],
                requirements: fact(kuasAdmission, text("Подтверждение английского и академической подготовки. Предварительный японский для англоязычного приёма не требуется.", "Evidence of English proficiency and academic preparation. Prior Japanese is not required for English-track admission.", "英語力と学力の証明が必要。英語課程入試では入学前の日本語力は不要。")),
                deadline: fact(kuasAdmission, text("Сентябрь 2027: опубликован период 1 октября 2026 — 26 февраля 2027. Возможен ранний конец приёма; проверь календарь.", "September 2027: published window October 1, 2026–February 26, 2027. May close early; check the calendar.", "2027年9月入学は2026年10月1日〜2027年2月26日予定。早期終了の可能性があり要確認。")),
                additionalSources: ["https://www.kuas.ac.jp/en/academics/eng/"]
            });
        const tiuFees = "https://www.tiu.ac.jp/etrack/admissions/tuition/";
        const tiuFaq = "https://www.tiu.ac.jp/etrack/admissions/faq/";
        add("university-21", tiuFees, "2027 · E-Track first-year entrants",
            text("TIU E-Track: англоязычный бакалавриат, разные цены специальностей.", "TIU E-Track: English-taught bachelor's programmes with major-specific fees.", "TIU E-Track英語学士課程。料金は専攻別。"),
            text("2027, первый год со сбором выпускников ¥40 000: BE/IR ¥1 710 000; DBI ¥1 910 000; Data Science & AI ¥2 010 000. Поступление включено, отбор и жильё отдельно. Без скидок; не цена всей степени.", "2027 year 1 including ¥40,000 alumni fee: BE/IR ¥1,710,000; DBI ¥1,910,000; Data Science & AI ¥2,010,000. Admission included; application/housing extra. No discounts; not a whole-degree total.", "2027初年度・同窓会費40,000円込み：BE/IR1,710,000円、DBI1,910,000円、DSAI2,010,000円。入学金込み、出願・住居別。減免前、学位総額ではありません。"), {
                prices: [price(12,1710000,firstYear,{ high:2010000, firstYear:true, cities:["Tokyo"] })],
                requirements: fact(tiuFaq, text("Четыре специальности на английском. Требования к английскому и образованию проверь до подачи; японский входит в учебный план.", "Four English-taught majors. Check English and education eligibility before applying; Japanese is part of the curriculum.", "4つの英語専攻。出願前に英語・学歴要件を確認。日本語もカリキュラムに含まれます。")),
                additionalSources: ["https://www.tiu.ac.jp/etrack/academics/", "https://www.tiu.ac.jp/etrack/life/facilities/"]
            });
        const sendaiFees = "https://www.sca.ac.jp/cms/wp-content/themes/sca/assets/pdf/school/public_info/07/tuition_miscellaneous.pdf";
        const sendaiAdmission = "https://www.sca.ac.jp/abroad/";
        add("college-19", sendaiFees, "2026 · 3-/4-year vocational courses",
            text("Sendai Design & Technology: профессиональные 3-/4-летние программы, не школьное отделение.", "Sendai Design & Technology: 3-/4-year vocational programmes, not the secondary-school division.", "仙台テックの3・4年専門課程。高等課程とは別。"),
            text("Первый год по таблице 2026: ¥1 550 000. Дополнительно: материалы около ¥20 000–70 000, поездка ¥100 000, здоровье ¥19 250; отбор и жизнь отдельно. Для 2027 запроси новый счёт.", "2026 year-one table: ¥1,550,000. Extra: materials around ¥20,000–70,000, study trip ¥100,000, health ¥19,250; screening/living extra. Request a new quote for 2027.", "2026初年度表1,550,000円。別途教材約20,000〜70,000円、研修100,000円、健康19,250円。選考・生活費別。2027年度は新見積を依頼。"), {
                prices: [price(12,1550000,firstYear,{ firstYear:true, cities:["Sendai"] })],
                requirements: fact(sendaiAdmission, text("12 лет образования; N2/N1, EJU 200+, BJT 400+ либо другой указанный школой путь подтверждения японского.", "Twelve-year education; N2/N1, EJU 200+, BJT 400+ or another school-listed Japanese eligibility route.", "12年教育、N2/N1・EJU200点以上・BJT400点以上など学校指定の日本語要件。")),
                additionalSources: ["https://www.sca.ac.jp/school/public_info/"]
            });
        const fukuokaAdmission = "https://www.fca.ac.jp/visitor/abroad-en/";
        add("college-20", fukuokaAdmission, "2027 · international admissions; fee quote required",
            text("Fukuoka Design & Technology: IT, игры, CG и творческие специальности на японском.", "Fukuoka Design & Technology: IT, games, CG and creative majors in Japanese.", "福岡テック：日本語でIT・ゲーム・CG・クリエイティブ分野を学習。"),
            text("Сопоставимый полный тариф специальности не подтверждён. Запроси обучение, поступление, материалы и другие сборы. Указанный отбор ¥30 000 — не стоимость курса.", "A comparable full major-specific fee is unconfirmed. Request tuition, admission, materials and other charges. The listed ¥30,000 screening fee is not course tuition.", "専攻別総額は未確認。授業・入学・教材・諸費を照会。記載の選考料30,000円は学費総額ではありません。"), {
                requirements: fact(fukuokaAdmission, text("12 лет образования; N2/N1, EJU 200+, BJT 400+ либо признанный школой альтернативный путь. Предусмотрены японский тест и собеседование.", "Twelve-year education; N2/N1, EJU 200+, BJT 400+ or a school-recognised alternative. Japanese test and interview apply.", "12年教育、N2/N1・EJU200点以上・BJT400点以上または学校指定の別条件。日本語試験・面接あり。"))
            });
        const sapporoAdmission = "https://www.smg.ac.jp/td/admission/";
        add("college-21", sapporoAdmission, "2027 · two-year vocational courses",
            text("Саппоро: манга, анимация и озвучка, двухлетние профессиональные программы.", "Sapporo: manga, animation and voice acting, two-year vocational programmes.", "札幌のマンガ・アニメ・声優の2年専門課程。"),
            text("Первый год: база ¥1 120 000 + материалы/мероприятия около ¥170 000–210 000 + отбор ¥20 000 ≈ ¥1 310 000–1 350 000. Жизнь отдельно. Без скидок; второй год отличается.", "Year 1: ¥1,120,000 base + roughly ¥170,000–210,000 materials/activities + ¥20,000 screening ≈ ¥1,310,000–1,350,000. Living extra. No discounts; year 2 differs.", "初年度基本1,120,000円＋教材等約170,000〜210,000円＋選考20,000円＝概算1,310,000〜1,350,000円。生活費別・減免前。2年次は異なります。"), {
                prices: [price(12,1310000,firstYear,{ high:1350000, firstYear:true, cities:["Sapporo"] })],
                requirements: fact(sapporoAdmission, text("12 лет образования; N2, EJU 200+, BJT 400+ либо другой указанный способ подтвердить японский. Уточни документы и отбор.", "Twelve-year education; N2, EJU 200+, BJT 400+ or another listed Japanese eligibility route. Confirm documents and selection.", "12年教育、N2・EJU200点以上・BJT400点以上など日本語条件。書類・選考は要確認。")),
                additionalSources: ["https://www.smg.ac.jp/td/for-foreign/"]
            });
    }

    function schoolRecord(name) {
        for (const type of ["language", "university", "college"]) {
            const index = root.JSGGuideCatalog?.study[type].institutions.findIndex(s => s.name === name);
            if (index >= 0) return records[`${type}-${index}`] || null;
        }
        return null;
    }
    function get(name, city) {
        const record = schoolRecord(name);
        if (!record) return null;
        const school = root.JSGGuideCatalog.study[record.id.split("-")[0]].institutions[Number(record.id.split("-")[1])];
        if (city && !root.JSGGuideCatalog.schoolCities(school).includes(city)) return null;
        return record;
    }
    function estimate(name, city, months) {
        const record = get(name, city);
        const rows = city ? record?.prices.filter(p => p.months === Number(months) && (!p.cities || p.cities.includes(city))) || [] : [];
        const items = rows.map(p => ({ ...p, source: record.source, kind: p.firstYear ? "firstYear" : "course", campus: city, program: "general" }));
        if (!items.length) return { status: "unknown", items: [] };
        return { status: "estimate", low: Math.min(...items.map(p => p.low)), high: Math.max(...items.map(p => p.high)), firstYear: items.some(p => p.firstYear), items };
    }
    const labels = {
        ru: { details: "Программы, условия и источники", summary: "Программа", fees: "Стоимость и состав цены", requirements: "Требования", deadline: "Срок подачи", housing: "Жильё", source: "Официальный источник ↗", checked: "Проверено", pending: "Для выбранного курса и набора данные нужно уточнить у учебного заведения.", notice: "Справочные сведения, не предложение об оплате. Уточни кампус, программу, набор и полный счёт перед подачей. Проживание и личные расходы считай отдельно." },
        en: { details: "Programmes, conditions and sources", summary: "Programme", fees: "Fees and inclusions", requirements: "Requirements", deadline: "Application deadline", housing: "Housing", source: "Official source ↗", checked: "Checked", pending: "Confirm details for your chosen programme and intake with the institution.", notice: "Reference information, not an invoice. Confirm campus, programme, intake and full invoice before applying. Calculate living and personal expenses separately." },
        jp: { details: "課程・条件・出典", summary: "課程", fees: "料金・含まれる費用", requirements: "出願条件", deadline: "出願締切", housing: "住居", source: "公式出典 ↗", checked: "確認日", pending: "希望課程・入学期の条件を学校に確認してください。", notice: "参考情報であり請求額ではありません。出願前にキャンパス・課程・入学期・総額を確認。住居・生活費は別計算。" }
    };
    const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
    function detailsHtml(name, city, language, { includeFees = true } = {}) {
        const record = get(name, city);
        if (!record) return "";
        const lang = labels[language] ? language : "ru", c = labels[lang];
        const profile = root.JSGSchoolProfiles?.get(name, city) || record;
        const sections = ["summary", "fees", "requirements", "deadline", "housing"].filter(key => includeFees || key !== "fees").map(key => {
            const field = profile[key];
            const value = field?.text[lang] || c.pending;
            return `<section><h5>${escape(c[key])}</h5><p>${escape(value)}</p>${field ? `<p><a href="${escape(field.source)}" target="_blank" rel="noopener noreferrer">${escape(c.source)}</a> <small>${escape(c.checked)}: ${escape(field.checked)}</small></p>` : ""}</section>`;
        }).join("");
        const extra = (record.additionalSources || []).map(url => `<p><a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(c.source)}</a></p>`).join("");
        return `<details class="institution-facts"><summary>${escape(c.details)}</summary><p>${escape(c.notice)}</p>${sections}${extra}</details>`;
    }
    root.JSGInstitutionData = Object.freeze({ get, estimate, records, detailsHtml, labels });
})(globalThis);
