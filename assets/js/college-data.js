(function (root) {
    "use strict";
    // Independent editorial snapshots: not invoices or universal admission rules.
    const checked = "2026-09-12";
    const text = (ru, en, jp) => ({ ru, en, jp });
    const fact = (url, value) => ({ source: url, checked, text: value, status: "checked" });
    const records = {};
    function add(index, url, edition, summary, fees, options = {}) {
        const id = `college-${index}`;
        records[id] = { id, source: { url, edition, checked, scope: "reference" }, summary: fact(url, summary), fees: fact(url, fees), prices: [], ...options };
    }
    const firstYear = text("Первый год указанной программы", "First year of the named programme", "記載課程の初年度");
    const price = (amount, extra = {}) => ({ months: 12, low: amount, high: amount, firstYear: true, label: firstYear, ...extra });

    add(0, "https://www.kcg.ac.jp/admission/a2027/tuition.html", "2027",
        text("KCG: IT, игры, инженерия и дизайн в Киото. Это профессиональный колледж, не магистратура KCGI.", "KCG: IT, games, engineering and design in Kyoto. A vocational college, not KCGI graduate school.", "KCG：京都のIT・ゲーム・工学・デザイン専門学校。KCGI大学院とは別です。"),
        text("Дневные программы: первый год ¥1 400 000 + депозит на материалы ¥100 000 + выпускное сообщество ¥30 000 = ¥1 530 000. Ноутбук отдельно. Со второго года базовая плата ¥1 190 000 + материалы; возможна индексация.", "Day programmes: year 1 ¥1,400,000 + ¥100,000 materials deposit + ¥30,000 alumni fee = ¥1,530,000. Laptop extra. Later base fees ¥1,190,000 plus materials; rates may change.", "昼間課程初年度1,400,000円＋教材等預り金100,000円＋校友会30,000円＝1,530,000円。PC別。次年度基本1,190,000円＋教材、改定あり。"), {
            prices: [price(1530000)],
            requirements: fact("https://www.kcg.ac.jp/admission/a2027/international_student/", text("12 лет образования или эквивалент; обычно JLPT N2 или признанный эквивалент. N3 допускается только для перечисленных международных курсов, не для всех направлений.", "12 years of education or equivalent; normally JLPT N2 or accepted equivalent. N3 is accepted only for the listed international courses, not every programme.", "12年教育または同等、原則JLPT N2以上相当。N3は指定国際コースのみで、全学科共通ではありません。"))
        });

    const halSummary = text("Дневные программы: игры, CG, IT и музыка; 2 или 4 года в зависимости от специальности.", "Day programmes in games, CG, IT and music; 2 or 4 years depending on the major.", "ゲーム・CG・IT・音楽の昼間課程。専攻により2年・4年制。");
    for (const [index, campus, entry, two, four] of [[1, "tokyo", 300000, 1703000, 1763000], [2, "osaka", 280000, 1623000, 1683000]]) {
        const url = `https://www.hal.ac.jp/${campus}/enter/daytime/formality`;
        const admission = `https://www.hal.ac.jp/${campus}/enter/international_student_os`;
        add(index, url, "2027", halSummary,
            text(`Первый год: 2-летние программы ¥${two.toLocaleString("en-US")}, 4-летние ¥${four.toLocaleString("en-US")}; вступительный ¥${entry.toLocaleString("en-US")} включён. Материалы отдельно. В последующие годы плата растёт; не умножай первый год на срок обучения.`,
                `Year 1: 2-year programmes ¥${two.toLocaleString("en-US")}, 4-year programmes ¥${four.toLocaleString("en-US")}; ¥${entry.toLocaleString("en-US")} admission included. Materials extra. Later annual fees increase; do not multiply year 1 by course length.`,
                `初年度：2年制${two.toLocaleString("en-US")}円、4年制${four.toLocaleString("en-US")}円。入学金${entry.toLocaleString("en-US")}円込み、教材別。次年度以降増額あり。初年度額を年数倍しないでください。`), {
                prices: [price(two, { high: four, label: text("HAL · первый год 2-/4-летних дневных программ", "HAL · year 1 of 2-/4-year day programmes", "HAL・昼間2年/4年制の初年度") })],
                requirements: fact(admission, text("Прямая подача из-за рубежа: 12 лет образования, обычно 18+; JLPT N2/N1, BJT 400 или JPT 525. Есть отдельная процедура с EJU 200. Для подачи из Японии условия другие.", "Direct overseas admission: 12 years of education, normally age 18+; JLPT N2/N1, BJT 400 or JPT 525. Separate EJU 200 route. Domestic application rules differ.", "海外直接出願：原則12年教育・18歳以上、JLPT N2/N1・BJT400・JPT525等。EJU200の別方式あり。国内出願は別条件。"))
            });
    }
    add(3, "https://comp.ecc.ac.jp/international_student/admission/support.html", "2027",
        text("ECC Computer, Осака: IT, разработка игр, CG и веб; программы 2–4 года.", "ECC Computer, Osaka: IT, game development, CG and web; 2–4-year programmes.", "ECCコンピュータ・大阪。IT・ゲーム開発・CG・Web、2〜4年制。"),
        text("Без скидок: первый год ¥1 400 000, затем ¥1 220 000/год. Материалы и прочие сборы ориентировочно ¥50 000–72 000/год отдельно. Льготы зависят от языка, посещаемости и программы — не вычтены.", "Before discounts: year 1 ¥1,400,000, then ¥1,220,000/year. Materials/other charges estimated ¥50,000–72,000/year extra. Language-, attendance- and programme-dependent reductions are not deducted.", "減免前：初年度1,400,000円、以降年1,220,000円。教材・諸費概算年50,000〜72,000円別。語学・出席・課程による減免は未控除。"), {
            prices: [price(1400000)],
            requirements: fact("https://comp.ecc.ac.jp/international_student/admission/", text("Подтверждение японского: например, N2/N1, EJU 200, BJT 400, JPT 525 или год языковой школы. Проверяются образование, посещаемость (90%+) и возможность оплатить учёбу.", "Japanese evidence includes N2/N1, EJU 200, BJT 400, JPT 525 or a year of language school. Education, attendance (90%+) and funding are checked.", "日本語要件例：N2/N1、EJU200、BJT400、JPT525、または日本語学校1年。学歴・出席率90%以上・経費支弁も審査。")),
            deadline: fact("https://comp.ecc.ac.jp/international_student/admission/", text("Подача из Японии на 2027: 01.09.2026–16.03.2027; закрывается раньше при заполнении мест. Из-за рубежа уточни отдельный график.", "Domestic 2027 applications: 1 Sep 2026–16 Mar 2027; may close when full. Confirm the overseas schedule separately.", "2027年度国内出願：2026年9月1日〜2027年3月16日、定員次第締切。海外出願日程は別途確認。"))
        });
    add(4, "https://www.neec.ac.jp/portal/tuition-guide/tuition/", "2027",
        text("Nihon Kogakuin: пример — 2-летняя информационная обработка в Kamata/Hachioji; другие специальности имеют свои тарифы.", "Nihon Kogakuin: example is 2-year Information Processing at Kamata/Hachioji; other majors have separate fees.", "日本工学院：蒲田・八王子の2年制情報処理科の例。他学科は別料金。"),
        text("Информационная обработка: первый год ¥1 341 010, второй ¥1 135 000. При поступлении книги около ¥25 000 и обязательный ноутбук отдельно. Это не общая цена всех факультетов.", "Information Processing: year 1 ¥1,341,010, year 2 ¥1,135,000. Initial books about ¥25,000 and a required laptop extra. Not a price for every department.", "情報処理科：初年度1,341,010円、2年次1,135,000円。入学時教科書約25,000円・必須PC別。全学科共通額ではありません。"), {
            prices: [price(1341010, { label: text("Информационная обработка · первый год", "Information Processing · first year", "情報処理科・初年度") })],
            additionalSources: ["https://www.neec.ac.jp/department/technical-field/ip/", "https://www.neec.ac.jp/portal/audience/abroad/"]
        });
    // The same official 2027 international guide contains separate, named fee tables.
    const tokyoGuide = "https://www.tech.ac.jp/pdf/visitor/application.pdf";
    add(5, tokyoGuide, "2027 · TECH.C. pp. 21–22",
        text("TECH.C.: IT, AI, игры, CG, дизайн и киберспорт; 3–4 года.", "TECH.C.: IT, AI, games, CG, design and esports; 3–4 years.", "TECH.C.：IT・AI・ゲーム・CG・デザイン・esports、3〜4年制。"),
        text("Первый год ¥1 700 800. Отдельно: материалы, экзамены около ¥20 000, медицинское сопровождение около ¥22 000/год. Последующие годы дороже.", "Year 1 ¥1,700,800. Extra: materials, qualification exams about ¥20,000, health management about ¥22,000/year. Later years cost more.", "初年度1,700,800円。教材・資格検定約20,000円・健康管理年約22,000円別。次年度以降増額。"), {
            prices: [price(1700800)],
            requirements: fact(tokyoGuide, text("12 лет образования или эквивалент; N2/N1, EJU 200, BJT 400 либо год японского образования с проверкой уровня N2. Собеседование и отбор.", "12-year education or equivalent; N2/N1, EJU 200, BJT 400, or one year of Japanese education with N2-level assessment. Interview and selection.", "12年教育等。N2/N1・EJU200・BJT400、または日本語教育等1年＋N2相当審査。面接・選考あり。"))
        });
    add(6, tokyoGuide, "2027 · TCA pp. 23–24",
        text("TCA: 3–4 года, дизайн, манга, игры, CG и анимация; автодизайн — отдельная программа.", "TCA: 3–4 years in design, manga, games, CG and animation; automotive design is a separate programme.", "TCA：デザイン・マンガ・ゲーム・CG・アニメ3〜4年制。自動車デザインは別課程。"),
        text("Первый год ¥1 700 800; автодизайн ¥1 800 800. Дополнительно материалы ≈¥15 000–72 000, медицинское сопровождение ≈¥22 000/год. Поздние годы дороже.", "Year 1 ¥1,700,800; automotive design ¥1,800,800. Extra materials ≈¥15,000–72,000, health management ≈¥22,000/year. Later years cost more.", "初年度1,700,800円、自動車デザイン1,800,800円。教材約15,000〜72,000円・健康管理年約22,000円別。次年度増額。"), {
            prices: [price(1700800, { high: 1800800, label: text("TCA · первый год, зависит от специальности", "TCA · first year, varies by major", "TCA・専攻別初年度") })],
            additionalSources: ["https://www.tca.ac.jp/visitor/abroad/"]
        });
    add(7, "https://www.oca.ac.jp/wp/wp-content/uploads/2025/08/f04bac0c022481f359adcb55634cde61.pdf", "2026",
        text("OCA, Осака: игры, CG, IT, AI, дизайн и анимация; 3–4 года.", "OCA, Osaka: games, CG, IT, AI, design and animation; 3–4 years.", "大阪OCA：ゲーム・CG・IT・AI・デザイン・アニメ、3〜4年制。"),
        text("Тариф 2026: первый год ¥1 565 800–1 640 800 по специальности. Сверху: книги/экзамены ≈¥26 000–65 000, фонд зарубежной практики ¥100 000, медицинское сопровождение ¥22 000. Для 2027 запроси обновлённый счёт.", "2026 schedule: year 1 ¥1,565,800–1,640,800 by major. Extra: books/exams ≈¥26,000–65,000, overseas-study fund ¥100,000, health management ¥22,000. Request updated 2027 fees.", "2026料金：専攻別初年度1,565,800〜1,640,800円。教材・検定約26,000〜65,000円、海外研修積立100,000円、健康管理22,000円別。2027額を要確認。"), {
            prices: [price(1565800, { high: 1640800, label: text("OCA · первый год по тарифу 2026", "OCA · first year, 2026 schedule", "OCA・2026料金の初年度") })],
            requirements: fact("https://www.oca.ac.jp/visitor/abroad/", text("12 лет образования или эквивалент. N2/N1, EJU 200, BJT 400 либо год в признанной японской школе с проверкой уровня N2. N3 сам по себе недостаточен.", "12-year education or equivalent. N2/N1, EJU 200, BJT 400, or one year at a recognised Japanese school plus N2-level assessment. N3 alone is insufficient.", "12年教育等。N2/N1・EJU200・BJT400、または認定等の日本語学校1年＋N2相当審査。N3のみでは不十分。"))
        });
    add(8, "https://www.tda.ac.jp/world/img/brochures/2027_guidelines.pdf", "2027",
        text("Tokyo Design Academy: дизайн, иллюстрация и анимация; большинство курсов 2–3 года, Design Communication — 1 год.", "Tokyo Design Academy: design, illustration and animation; most courses 2–3 years, Design Communication 1 year.", "東京デザイン専門学校：デザイン・イラスト・アニメ。主に2〜3年制、デザインコミュニケーション科は1年制。"),
        text("Обычные программы: первый год ¥1 430 000 + ¥10 000 членский сбор = ¥1 440 000. Второй год ¥1 250 000. Материалы, компьютер и расходники отдельно; годичный Design Communication имеет другой тариф.", "Standard programmes: year 1 ¥1,430,000 + ¥10,000 alumni fee = ¥1,440,000. Year 2 ¥1,250,000. Materials, computer and consumables extra; 1-year Design Communication uses another rate.", "通常課程初年度1,430,000円＋校友会10,000円＝1,440,000円。2年次1,250,000円。教材・PC・消耗品別、1年制デザインコミュニケーションは別料金。"), {
            prices: [price(1440000, { label: text("Обычные программы TDA · первый год", "Standard TDA programmes · first year", "TDA通常課程・初年度") })],
            requirements: fact("https://www.tda.ac.jp/entrance/internationalstudent-common.php", text("18+, 12 лет образования и подтверждённые средства. Японский: N2/N1, EJU 200, BJT 400, JPT 525 либо год признанного обучения в Японии. При 11-летнем образовании сначала обратись в колледж.", "Age 18+, 12-year education and proven funding. Japanese: N2/N1, EJU 200, BJT 400, JPT 525 or a year of recognised study in Japan. Contact the college first with 11-year schooling.", "18歳以上・12年教育・経費支弁。N2/N1・EJU200・BJT400・JPT525、または日本で所定の教育1年。11年教育は事前相談。")),
            deadline: fact("https://www.tda.ac.jp/entrance/internationalstudent-common.php", text("На апрель 2027: из Японии 01.09.2026–26.02.2027; из-за рубежа до 21.12.2026. У Design Communication отдельный срок.", "April 2027: domestic applications 1 Sep 2026–26 Feb 2027; overseas deadline 21 Dec 2026. Design Communication has a separate deadline.", "2027年4月：国内2026年9月1日〜2027年2月26日、海外12月21日まで。デザインコミュニケーション科は別締切。"))
        });
    add(9, "https://www.jec.ac.jp/wp-content/themes/jec/assets/img/foreign_guidline/pdf11.pdf", "2027",
        text("Japan Electronics College, Shinjuku: IT, AI, сети, электроника, игры и CG; программы 2–4 года.", "Japan Electronics College, Shinjuku: IT, AI, networks, electronics, games and CG; 2–4-year programmes.", "日本電子専門学校・新宿。IT・AI・ネットワーク・電気電子・ゲーム・CG、2〜4年制。"),
        text("Первый год: электротехника ¥1 251 600, IT/AI/Web ¥1 338 000, игры/CG/анимация ¥1 408 400. Вступительный включён; материалы и возможные дополнительные сборы отдельно. Пример полного 2-летнего курса игр: ¥2 659 800 без материалов.", "Year 1: electrical engineering ¥1,251,600, IT/AI/Web ¥1,338,000, games/CG/animation ¥1,408,400. Admission included; materials/possible extra charges separate. Example: full 2-year game course ¥2,659,800 before materials.", "初年度：電気工学1,251,600円、IT/AI/Web1,338,000円、ゲーム/CG/アニメ1,408,400円。入学金込み、教材・追加諸費別。2年制ゲーム例：全課程2,659,800円、教材別。"), {
            prices: [price(1251600, { high: 1408400, label: text("JEC · первый год, примеры разных специальностей", "JEC · first year, examples across majors", "JEC・専攻別初年度の例") })],
            requirements: fact("https://www.jec.ac.jp/entrance/foreign_guideline/", text("12 лет образования или эквивалент; посещаемость 80%+, если учился в Японии. Японский: N2/N1, EJU 200, BJT 400, JPT 525 либо год признанного обучения. Финансы и способ подачи проверяются отдельно.", "12-year education or equivalent; attendance 80%+ if studying in Japan. Japanese: N2/N1, EJU 200, BJT 400, JPT 525 or a year of recognised study. Funding and application route checked separately.", "12年教育等、日本での在籍者は出席率80%以上。N2/N1・EJU200・BJT400・JPT525、または所定の教育1年。経費・出願区分も別途審査。"))
        });
    add(10, tokyoGuide, "2027 · Tokyo Anime pp. 29–30",
        text("Tokyo Anime: озвучивание, VTuber, киберспорт и создание контента; программы 3–4 года.", "Tokyo Anime: voice acting, VTuber, esports and content production; 3–4-year programmes.", "東京アニメ：声優・VTuber・esports・コンテンツ制作、3〜4年制。"),
        text("Первый год ¥1 650 800. Материалы — отдельно, прошлогодний ориентир до ¥95 000; медицинское сопровождение ≈¥22 000/год. Последующие годы уточняются.", "Year 1 ¥1,650,800. Materials extra, prior-year reference up to ¥95,000; health management ≈¥22,000/year. Confirm later-year fees.", "初年度1,650,800円。教材別、前年度参考上限95,000円。健康管理年約22,000円別。次年度額は要確認。"), {
            prices: [price(1650800)],
            requirements: fact("https://www.anime.ac.jp/visitor/abroad/", text("12 лет образования или эквивалент; N2/N1, EJU 200, BJT 400 либо год японского образования с проверкой уровня N2. Собеседование, японский тест и документы.", "12-year education or equivalent; N2/N1, EJU 200, BJT 400, or a year of Japanese education with N2-level assessment. Interview, Japanese test and documents.", "12年教育等。N2/N1・EJU200・BJT400、または日本語教育等1年＋N2相当審査。面接・日本語試験・書類選考。"))
        });
    // Programme summaries use the individual schools' course pages, not the shared fee guide.
    records["college-5"].summary.source = "https://www.tech.ac.jp/about/";
    records["college-6"].summary.source = "https://www.tca.ac.jp/visitor/abroad/";
    records["college-10"].summary.source = "https://www.anime.ac.jp/visitor/abroad/";
    add(11, "https://global.osaka-anime.jp/ja/admissions/", "2027",
        text("Osaka Animation College: анимация, манга, иллюстрация и озвучивание; 2–3 года.", "Osaka Animation College: animation, manga, illustration and voice acting; 2–3 years.", "大阪アニメーションカレッジ：アニメ・マンガ・イラスト・声優、2〜3年制。"),
        text("Первый год ¥1 460 000 + материалы ≈¥70 000–130 000: всего ≈¥1 530 000–1 590 000. Последующие суммы зависят от курса и года. Жизнь и жильё отдельно.", "Year 1 ¥1,460,000 + materials ≈¥70,000–130,000: total ≈¥1,530,000–1,590,000. Later costs depend on course/year. Living and housing extra.", "初年度1,460,000円＋教材約70,000〜130,000円＝約1,530,000〜1,590,000円。次年度額は課程・学年別、生活・住居費別。"), {
            prices: [price(1530000, { high: 1590000, label: text("Первый год с оценкой материалов", "First year including estimated materials", "教材概算込み初年度") })],
            requirements: fact("https://global.osaka-anime.jp/ja/admissions/", text("18+, 12 лет образования или эквивалент и год языковой школы. Для подачи из-за рубежа или иного статуса свяжись с приёмной комиссией.", "Age 18+, 12-year education or equivalent and a year of language school. Contact admissions for overseas applications or another status.", "18歳以上、12年教育等と日本語学校1年。海外出願・別の在留資格は入試窓口に相談。")),
            deadline: fact("https://global.osaka-anime.jp/ja/admissions/", text("Опубликованный приём на 2027: 01.09.2026–18.12.2026; наличие мест уточни.", "Published 2027 application window: 1 Sep–18 Dec 2026; confirm available places.", "2027年度出願：2026年9月1日〜12月18日。定員状況を確認。"))
        });
    for (const [index, campus, amount] of [[12, "tokyo", 1583000], [13, "osaka", 1533000]]) {
        add(index, `https://www.mode.ac.jp/${campus}/enter/daytime/formality`, "2027",
            text("Mode Gakuen: мода, стиль, макияж, интерьер и графический дизайн; срок зависит от специальности.", "Mode Gakuen: fashion, styling, makeup, interiors and graphic design; duration depends on major.", "モード学園：ファッション・スタイリング・メイク・インテリア・グラフィック。修業年限は専攻別。"),
            text(`Мода/дизайн: первый год ¥${amount.toLocaleString("en-US")} со вступительным. Материалы отдельно: пример 2026 ¥31 500–101 500, для макияжа/красоты больше. Расходники ¥2 000–8 000/месяц. Другие программы и поздние годы имеют иной тариф.`,
                `Fashion/design: year 1 ¥${amount.toLocaleString("en-US")} including admission. Materials extra: 2026 example ¥31,500–101,500, more for makeup/beauty. Consumables ¥2,000–8,000/month. Other courses/later years use different rates.`,
                `ファッション・デザイン例：初年度${amount.toLocaleString("en-US")}円、入学金込み。教材別（2026参考31,500〜101,500円、メイク・美容は増額）。消耗品月2,000〜8,000円。他課程・次年度は別額。`), {
                prices: [price(amount, { label: text("Мода и дизайн · первый год", "Fashion and design · first year", "ファッション・デザイン例・初年度") })],
                requirements: fact("https://www.mode.ac.jp/tchinese", text("Обычно 18+, 12 лет образования. Японский: N2/N1 или признанный эквивалент; возможен путь после японской языковой школы. Правила прямой подачи из-за рубежа отличаются — уточни свой вариант.", "Normally age 18+, 12-year education. Japanese: N2/N1 or an accepted equivalent; a Japanese-language-school route is possible. Direct overseas rules differ; confirm your route.", "原則18歳以上・12年教育。N2/N1等の日本語条件、または日本語学校経由の方式あり。海外直接出願は条件が異なるため要確認。"))
            });
    }
    add(14, "https://www.tit.ac.jp/files/international/ryugakusei-boshu_2027.pdf", "2027 · Tokyo Business Academy",
        text("Tokyo Business Academy: бизнес, офис, AI/IT, флористика и работа с животными. Большинство курсов 2 года; ветеринарный уход — 3.", "Tokyo Business Academy: business, office, AI/IT, floristry and animal care. Most courses 2 years; veterinary nursing 3.", "東京ビジネス・アカデミー：経営・オフィス・AI/IT・フラワー・動物分野。主に2年制、愛玩動物看護は3年制。"),
        text("Обычная подача без скидок: первый год ¥1 287 000, второй ¥1 299 000. Материалы сверху: бизнес ≈¥67 000–137 000, AI/IT ≈¥67 000–72 000, флористика/животные существенно дороже. Льготы не вычтены.", "Regular application before reductions: year 1 ¥1,287,000, year 2 ¥1,299,000. Materials extra: business ≈¥67,000–137,000, AI/IT ≈¥67,000–72,000, floristry/animal courses substantially more. No reductions deducted.", "一般併願・減免前：初年度1,287,000円、2年次1,299,000円。教材別：経営約67,000〜137,000円、AI/IT約67,000〜72,000円、花・動物系は高額。減免未控除。"), {
            prices: [price(1287000, { label: text("Обычная подача · первый год без скидок", "Regular application · first year before reductions", "一般併願・減免前の初年度") })],
            additionalSources: ["https://www.tsb-yyg.ac.jp/apply/international-students/"]
        });
    add(15, "https://www.tsuji.ac.jp/admission/pdf/admission_requirements_osaka_2026.pdf", "2026",
        text("Tsuji: кулинария и кондитерское дело, Осака и Токио. Курсы и сроки различаются по кампусу; ниже пример 2-летнего курса.", "Tsuji: culinary and pastry studies, Osaka and Tokyo. Courses/durations vary by campus; a 2-year-course example follows.", "辻調：大阪・東京の調理・製菓。学科・年限は校舎別。以下は2年制の例。"),
        text("Ориентир 2026, 2-летняя кулинария: первый год ¥1 916 000, второй ¥1 874 000, продукты включены. Книги, форма, инструменты и компьютер отдельно. Тариф набора 2027 нужно подтвердить.", "2026 reference, 2-year culinary programme: year 1 ¥1,916,000, year 2 ¥1,874,000, ingredients included. Books, uniform, tools and computer extra. Confirm the 2027 intake rate.", "2026参考・2年制調理：初年度1,916,000円、2年次1,874,000円、食材込み。教科書・白衣・道具・PC別。2027入学料金は要確認。"), {
            prices: [price(1916000, { cities: ["Osaka", "Tokyo"], label: text("2-летняя кулинария · первый год, тариф 2026", "2-year culinary programme · year 1, 2026 rate", "2年制調理・2026初年度料金") })],
            additionalSources: ["https://www.tsuji.ac.jp/admission/pdf/admission_requirements_tokyo_2026.pdf", "https://www.tsuji.ac.jp/admission/flow/"]
        });
    add(16, "https://www.o-hara.ac.jp/senmon/school/osaka/admission/tuition/", "2027 · Osaka",
        text("O-HARA — сеть колледжей. Пример ниже только для бизнес-/бухгалтерских программ Осаки, не для всех городов и направлений.", "O-HARA is a college network. The example below covers Osaka business/accounting programmes only, not all cities or majors.", "大原は学校グループ。以下は大阪のビジネス・会計系の例で、全地域・学科共通ではありません。"),
        text("Осака: первый год ¥1 030 000 + вступительный ¥200 000 + материалы ¥80 000 = ¥1 310 000. Экзамены, поездки и прочие расходы отдельно. Для Tokyo/Yokohama запроси свой тариф.", "Osaka: year 1 ¥1,030,000 + ¥200,000 admission + ¥80,000 materials = ¥1,310,000. Exams, trips and other costs extra. Request separate Tokyo/Yokohama rates.", "大阪：初年度1,030,000円＋入学金200,000円＋教材80,000円＝1,310,000円。検定・行事・諸費別。東京・横浜は各校料金を確認。"), {
            prices: [price(1310000, { cities: ["Osaka"], label: text("Осака · бизнес/бухгалтерия, первый год", "Osaka · business/accounting, first year", "大阪・ビジネス/会計系初年度") })],
            additionalSources: ["https://www.o-hara.ac.jp/senmon/ryugaku/"]
        });

    Object.assign(root.JSGInstitutionData.records, records);
})(globalThis);
