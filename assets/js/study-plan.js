(function (root) {
    "use strict";
    const copy = {
        ru: {
            title: "Твой учебный путь — от выбора школы до приезда", intro: "Выбери конкретную школу и настрой расходы. Расчёт на одного человека, в иенах: без предполагаемой подработки и неподтверждённых стипендий.",
            school: "Школа или учебное заведение", city: "Город / регион кампуса", duration: "Срок пребывания", month: "мес.", start: "Планируемый месяц приезда", schoolLink: "Тарифы и условия на сайте школы ↗", courseNote: "Города взяты из каталога. Доступность кампуса, набора и курса на выбранный срок нужно подтвердить у школы. Срок пребывания не означает срок визы.",
            tuition: "Учёба и сборы за ВЕСЬ курс, ¥", tuitionNote: "Введи сумму из предложения школы: обучение, вступительный взнос, учебники и обязательные сборы. Годовую или недельную цену нельзя считать ценой всего курса. При смене школы или срока сумма очищается.",
            housing: "Жильё", housingOptions: ["Общежитие", "Шэрхаус", "Квартира", "Другое"], rent: "Аренда в месяц, ¥", living: "Жизнь без аренды в месяц, ¥", flight: "Перелёт, ¥", setup: "Разовые расходы на переезд, ¥", setupNote: "Документы, переводы, экзамены, виза, депозит / комиссия за жильё, обустройство и временное жильё. Не включай сюда уже учтённые учебные сборы и ежемесячную аренду.", funds: "Средства на весь план, ¥", reserve: "Запас на непредвиденное, %", unknown: "Уточни сумму", basic: "Настройки обучения", expenses: "Расходы и накопления", estimate: "Стартовый ориентир, не тариф жилья: аренда ¥57 000 для Tokyo, ¥41 000 для остальных городов (среднее по Японии). Прочие расходы ¥64 000 = ¥105 000 − ¥41 000. Это данные JASSO за 2023 год, не цены на дату поездки. Замени суммы своими; вид жилья сам по себе цену не подтверждает.",
            summary: "Бюджет на весь срок", partial: "Промежуточный итог — не вся стоимость", total: "Плановый бюджет с запасом", missing: "Для полного расчёта заполни: ", invalid: "Исправь выделенные поля. Суммы должны быть целыми неотрицательными числами; срок и дата — в допустимых пределах.", rentRow: "Аренда за весь срок", livingRow: "Жизнь без аренды за весь срок", reserveRow: "Резерв", monthly: "Расходы на жизнь / месяц", gap: "Осталось накопить", enough: "Введённых средств хватает на этот расчёт", savings: "В месяц до отъезда", savingsNote: "Если собрать весь бюджет до приезда. Это не график платежей школы и не требуемый остаток для визы.", past: "Дата приезда уже наступила: оставшуюся сумму нужно обеспечить сейчас.", period: "Период жизни в Японии", disclaimer: "Это редактируемый финансовый план, а не оферта или гарантия поступления и визы. Учти рост цен и расходы семьи отдельно. Подтверждённые стипендии можно включить в свои средства; доход от будущей работы не заложен.",
            timeline: "Путь по этапам", timelineNote: "Порядок подготовки, не фиксированные сроки рассмотрения. Дедлайны уточняй у школы и консульства.", stages: ["Выбор школы и курса", "Документы и подача", "Решение школы и оплата", "Оформление въезда", "Приезд и заселение", "Учёба и следующий шаг"], stageNotes: ["Подтверди кампус, набор, полный счёт, правила возврата и условия жилья.", "Получи персональный список: образование, язык, переводы и подтверждение финансирования. Проверь дедлайн подачи.", "Следуй инструкциям школы; согласуй график платежей и, если требуется, оформление COE. Не считай зачисление гарантированным.", "После получения необходимых документов проверь порядок подачи на визу в своём консульстве. Покупай невозвратные билеты с учётом риска отказа.", "Подготовь адрес, заселение и деньги на старт. Уточни регистрацию и страхование по своему статусу и месту проживания.", "Веди расходы каждый месяц. Заранее планируй продолжение учёбы, трудоустройство или возвращение и соответствующие документы."],
            print: "Распечатать / сохранить PDF", saveNote: "Кнопка «Сохранить в кабинет» ниже сохраняет настройки и этапы. До этого изменения остаются только в этом браузере.", changed: "План изменён. Сохрани обновление в кабинет.", source: "Источник расходов: Study in Japan / JASSO ↗", feesSource: "Что входит в стоимость обучения ↗", choose: "Выбрать для расчёта", selected: "Выбранная школа", storage: "Браузер не разрешил сохранить изменения. Сохрани план в кабинет, чтобы не потерять его."
        },
        en: {
            title: "Your study journey — from school choice to arrival", intro: "Choose a school and adjust your costs. All amounts are in yen, for one person; future part-time earnings and unconfirmed scholarships are excluded.", school: "School or institution", city: "Campus city / region", duration: "Length of stay", month: "months", start: "Planned arrival month", schoolLink: "School fees and conditions ↗", courseNote: "Locations come from the catalogue. Confirm the campus, intake and course duration with the school. Length of stay does not determine visa duration.", tuition: "Tuition and fees for the ENTIRE course, ¥", tuitionNote: "Enter the school's full quote, including tuition, admission, materials and mandatory fees. An annual or weekly fee is not a full-course price. Changing school or duration clears this amount.", housing: "Housing", housingOptions: ["Dormitory", "Share house", "Apartment", "Other"], rent: "Monthly rent, ¥", living: "Monthly living costs excluding rent, ¥", flight: "Flights, ¥", setup: "One-time relocation costs, ¥", setupNote: "Documents, translations, examinations, visa, housing deposit / agent fees, setup and temporary accommodation. Exclude tuition fees and monthly rent already counted.", funds: "Funds for the entire plan, ¥", reserve: "Contingency, %", unknown: "Enter a quote", basic: "Study settings", expenses: "Costs and savings", estimate: "Starting estimates, not housing quotes: rent ¥57,000 for Tokyo and ¥41,000 elsewhere (Japan average). Other costs ¥64,000 = ¥105,000 − ¥41,000. JASSO 2023 data, not prices for your travel dates. Replace with your own figures; choosing a housing type does not confirm its price.", summary: "Budget for the entire stay", partial: "Partial subtotal — costs are missing", total: "Planned total including contingency", missing: "Complete these fields: ", invalid: "Correct the highlighted fields. Costs must be non-negative whole numbers, with a valid duration and date.", rentRow: "Rent for the entire stay", livingRow: "Living costs excluding rent, entire stay", reserveRow: "Contingency", monthly: "Monthly living costs", gap: "Still to save", enough: "Your entered funds cover this estimate", savings: "Per month until departure", savingsNote: "Assuming the full budget is saved before arrival. Not the school's payment schedule or a visa funds requirement.", past: "The arrival month has been reached: the remaining amount is needed now.", period: "Stay in Japan", disclaimer: "An editable financial plan, not an offer or a guarantee of admission or a visa. Allow for inflation and family costs separately. Confirmed scholarships may be included in your funds; future job income is excluded.", timeline: "Your path, step by step", timelineNote: "A preparation sequence, not fixed processing times. Confirm deadlines with the school and consulate.", stages: ["Choose a school and course", "Documents and application", "School decision and payment", "Entry procedures", "Arrival and housing", "Study and your next step"], stageNotes: ["Confirm campus, intake, full quote, refund policy and housing conditions.", "Request your document list: education, language, translations and funding evidence. Check the application deadline.", "Follow school instructions; confirm payment dates and COE procedures if applicable. Admission is not guaranteed.", "With the required documents, check the visa process with your consulate. Consider refusal risks before buying non-refundable tickets.", "Prepare your address, housing and initial funds. Check registration and insurance for your status and municipality.", "Track expenses monthly. Plan further study, employment or return, and the corresponding documents, ahead of time."], print: "Print / save PDF", saveNote: "Use Save to account below to save settings and stages. Until then, changes stay in this browser only.", changed: "Plan changed. Save the update to your account.", source: "Living cost source: Study in Japan / JASSO ↗", feesSource: "What study fees include ↗", choose: "Use in my budget", selected: "Selected school", storage: "Your browser could not save changes. Save the plan to your account to keep it."
        },
        jp: {
            title: "学校選びから来日までの留学プラン", intro: "学校を選び、費用を調整しましょう。金額は1人分・日本円です。将来のアルバイト収入や未確定の奨学金は含めません。", school: "学校・教育機関", city: "キャンパスの都市・地域", duration: "滞在期間", month: "か月", start: "来日予定月", schoolLink: "学校の学費・条件を確認 ↗", courseNote: "所在地はカタログの情報です。キャンパス、入学時期、希望期間のコースを学校に確認してください。滞在予定期間は在留期間を保証しません。", tuition: "コース全期間の学費・諸費用（円）", tuitionNote: "授業料、入学金、教材、必須費用を含む学校の見積総額を入力。年間・週間料金は全期間の料金ではありません。学校や期間を変えると金額はクリアされます。", housing: "住居", housingOptions: ["学生寮", "シェアハウス", "アパート", "その他"], rent: "月額家賃（円）", living: "家賃以外の月額生活費（円）", flight: "航空券（円）", setup: "渡航・入居時の一時費用（円）", setupNote: "書類、翻訳、試験、査証、敷金・仲介料、家具、一時宿泊など。計上済みの学費と月額家賃は含めないでください。", funds: "プラン全体に使える資金（円）", reserve: "予備費（%）", unknown: "見積額を入力", basic: "留学の設定", expenses: "費用と貯蓄", estimate: "初期値は家賃の見積ではなく、東京57,000円・その他41,000円（全国平均）。その他生活費64,000円＝105,000円−41,000円。JASSOの2023年調査で、渡航時の価格ではありません。実際の金額に変更してください。住居の種類だけでは料金は確定しません。", summary: "全期間の予算", partial: "一部の費用が未入力です", total: "予備費を含む計画総額", missing: "入力が必要な項目：", invalid: "強調された入力欄を確認してください。金額は0以上の整数、期間と日付は有効な範囲で入力してください。", rentRow: "全期間の家賃", livingRow: "全期間の家賃以外の生活費", reserveRow: "予備費", monthly: "月額生活費", gap: "追加で必要な貯蓄", enough: "入力した資金はこの概算を満たしています", savings: "渡航までの毎月の貯蓄目標", savingsNote: "来日前に全予算を用意する場合の目標です。学校の支払日程や査証の資金要件ではありません。", past: "来日予定月になっています。残額は今用意する必要があります。", period: "日本での滞在期間", disclaimer: "編集可能な資金計画であり、料金の確約や入学・査証の保証ではありません。物価上昇や家族の費用は別途考慮してください。確定した奨学金は資金に含められますが、将来の収入は計上しません。", timeline: "準備のステップ", timelineNote: "準備の順序であり、審査期間は固定ではありません。学校と領事館に締切を確認してください。", stages: ["学校・コースを選ぶ", "書類の準備・出願", "学校の審査結果・支払い", "入国手続き", "来日・入居", "留学生活と次の進路"], stageNotes: ["キャンパス、入学時期、総費用、返金条件、住居条件を確認しましょう。", "学歴、日本語、翻訳、資金証明など、自分に必要な書類と出願締切を確認しましょう。", "学校の指示に従い、支払日程と必要に応じてCOEの手続きを確認。入学は保証されません。", "必要書類が揃ったら、自分の領事館で査証申請を確認。返金不可の航空券は不許可のリスクも考慮しましょう。", "住所、住居、当初の資金を準備。在留資格と居住地に応じて登録や保険を確認しましょう。", "毎月の支出を記録。進学、就職、帰国などの次の進路と必要書類を早めに準備しましょう。"], print: "印刷・PDF保存", saveNote: "下のアカウント保存ボタンで設定とステップを保存できます。それまではこのブラウザだけに保存されます。", changed: "プランを変更しました。アカウントに更新を保存してください。", source: "生活費の出典：Study in Japan / JASSO ↗", feesSource: "学費に含まれる費用 ↗", choose: "費用計算に選ぶ", selected: "選択した学校", storage: "ブラウザに保存できませんでした。アカウントにプランを保存してください。"
        }
    };
    const dateCopy = {
        ru: { unknownDate: "Дата пока не выбрана", dateHint: "Не знаешь дату? Оставь поле пустым — предварительный бюджет уже можно посмотреть. Календарь и накопления в месяц появятся после выбора даты.", dateLater: "Пока без даты" },
        en: { unknownDate: "Date not chosen yet", dateHint: "Unsure of the date? Leave this blank to view a preliminary budget. The calendar and monthly savings target will appear once you choose a date.", dateLater: "No date yet" },
        jp: { unknownDate: "日程は未定", dateHint: "日程が未定なら空欄のまま概算予算を確認できます。カレンダーと毎月の貯蓄目標は日程を選ぶと表示されます。", dateLater: "日程は後で選ぶ" }
    };
    const durations = [6, 12, 15, 18, 21, 24, 36, 48, 60, 72];
    const durationCopy = {
        ru: { duration: "Длительность этого этапа учёбы", languageLabel: "Срок обучения в языковой школе", period: "Период этого этапа учёбы", title: "Языковая школа — обычно до 2 лет", text: "Для обучения в языковом образовательном учреждении со статусом «留学» обычный максимальный срок — 2 года. Поэтому здесь доступны сроки не более 24 месяцев. Это не срок визы и не обещание курса такой длительности у выбранной школы.", details: "Если уже учился или планируешь продолжение", history: "Уже учился в языковой школе в Японии? Сообщи школе предыдущие периоды обучения и уточни допустимый оставшийся срок — не считай, что тебе автоматически доступны ещё 24 месяца. Ограничение не означает запрет изучать язык дольше при любом другом статусе проживания.", next: "Колледж или университет после языковой школы — отдельный этап со своей длительностью. Например, 2 года языка + 4 года университета — это не 6 лет в языковой школе.", general: "Здесь считается только выбранный этап обучения: его расходы и календарь. Для колледжа или университета укажи срок конкретной программы; последующее обучение добавляется отдельно.", source: "Ограничение срока: ISA ↗", checked: "Проверено 22.10.2026", invalid: "Для языковой школы в этом планировщике выбери срок не более 24 месяцев. Прежнее значение сохранено для проверки; бюджет и календарь по нему не рассчитываются.", revise: "— выбери срок заново", courseNote: "Города взяты из каталога. Доступность кампуса, набора и курса на выбранный срок подтверди у школы. Длительность этого учебного этапа не определяет срок визы или статус проживания." },
        en: { duration: "Duration of this study stage", languageLabel: "Language-school study duration", period: "Dates of this study stage", title: "Language school — usually up to 2 years", text: "Enrollment at a Japanese language education institution under Student status is normally limited to 2 years. This planner therefore offers no more than 24 months. This is not your visa duration or confirmation that this school offers such a course.", details: "Previous language study and further education", history: "Already studied at a Japanese language school? Tell the school about previous periods and confirm the remaining duration; do not assume another 24 months are available. This is not a ban on studying Japanese longer under every other residence status.", next: "College or university after language school is a separate stage with its own duration. Two years of language study plus four years of university do not mean six years at language school.", general: "This covers the costs and calendar of the selected study stage only. For a college or university, use the specific programme's duration; add further study separately.", source: "Duration guidance: ISA ↗", checked: "Checked 22 October 2026", invalid: "Choose no more than 24 months for language school in this planner. The previous value is retained for review; no budget or calendar is calculated from it.", revise: "— choose a duration again", courseNote: "Locations come from the catalogue. Confirm the campus, intake and course duration with the school. The duration of this study stage does not determine your visa or residence status." },
        jp: { duration: "この学習段階の期間", languageLabel: "日本語学校での学習期間", period: "この学習段階の日程", title: "日本語学校は通常最長2年間", text: "在留資格「留学」で日本語教育機関に在籍できる期間は通常最長2年間です。この計画では24か月以内を選択できます。在留期間や、この学校にその期間のコースがあることを保証するものではありません。", details: "過去の日本語学校在籍と進学について", history: "日本の日本語学校で学んだことがある場合、以前の在籍期間を学校に伝え、残りの期間を確認してください。さらに24か月在籍できると自動的には判断できません。他の在留資格を含め日本語学習全般を2年間で禁止する意味ではありません。", next: "日本語学校の後の専門学校・大学は、それぞれ別の学習段階です。日本語学校2年＋大学4年は、日本語学校6年という意味ではありません。", general: "ここでは選択した学習段階だけの費用と日程を計算します。専門学校・大学は具体的な課程の期間を入力し、その後の進学は別に追加してください。", source: "在籍期間：出入国在留管理庁 ↗", checked: "2026年10月22日確認", invalid: "この計画の日本語学校は24か月以内を選んでください。以前の値は確認用に保持し、その値では費用・日程を計算しません。", revise: "— 期間を選び直してください", courseNote: "所在地はカタログの情報です。キャンパス・入学時期・期間に対応するコースを学校に確認してください。この学習期間は査証や在留資格を決定しません。" }
    };
    const languageStage = school => typeof school === "string" ? school.startsWith("language-") : school?.type === "language";
    const durationOptions = school => root.JSGJourneyHousing?.duration(school) ? [root.JSGJourneyHousing.duration(school)] : durations.filter(months => !languageStage(school) || months <= 24);
    const validDuration = state => Boolean(state && durationOptions(state.school).includes(Number(state.months)));
    const choiceCopy = {
        ru: { city: "Сначала выбери город", school: "Выбери школу в этом городе", empty: "В этом городе нет школ в нашем каталоге. Выбери другой город самостоятельно — мы не заменяем его автоматически.", pending: "Школа ещё не выбрана. Выбери город и конкретную школу для расчёта.", confirm: "Подтвердить эту школу и город", review: "Проверь школу и город из сохранённого плана и подтверди выбор.", confirmed: "Ты выбрал эту школу и город. Наличие курса и мест нужно подтвердить у школы." },
        en: { city: "Choose a city first", school: "Choose a school in this city", empty: "Our catalogue has no schools in this city. Choose another city yourself; it will not be substituted automatically.", pending: "No school selected yet. Choose a city and a specific school for your budget.", confirm: "Confirm this school and city", review: "Review the school and city in your saved plan and confirm your choice.", confirmed: "You selected this school and city. Confirm course availability and places with the school." },
        jp: { city: "最初に都市を選んでください", school: "この都市の学校を選んでください", empty: "この都市の学校はカタログにありません。別の都市をご自身で選択してください。自動変更はしません。", pending: "学校はまだ選択されていません。費用計算の都市と学校を選んでください。", confirm: "この学校と都市を選択する", review: "保存済みプランの学校と都市を確認し、選択を確定してください。", confirmed: "この学校と都市を選択しました。コースと空き状況は学校に確認してください。" }
    };
    const moneyKeys = ["tuition", "rent", "living", "flight", "setup", "funds"];
    const limit = 100000000;
    const escape = value => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    function schools(catalog) {
        return ["language", "college", "university"].flatMap(type => (catalog?.study?.[type]?.institutions || []).map((school, index) => ({ ...school, id: `${type}-${index}`, type })));
    }
    function cities(school) {
        // Districts and online study are not independent relocation destinations.
        const excluded = /^(Shinjuku|Waseda|Shibuya|Kamata|Hachioji|Online|другие города)$/i;
        return (school?.city || "").split("/").map(x => x.trim()).filter(x => x && !excluded.test(x));
    }
    const numeric = value => ["number", "string"].includes(typeof value) && String(value).trim() !== "" && Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= limit ? Number(value) : null;
    function normalize(value, answers, catalog) {
        const list = schools(catalog);
        const locations = [...new Set(list.flatMap(cities))];
        const city = locations.includes(value?.city) ? value.city : locations.find(x => x.toLowerCase() === answers.city) || "";
        const school = list.find(x => x.id === value?.school && cities(x).includes(city));
        const state = { version: 2, confirmed: Boolean(school && value?.confirmed === true), school: school?.id || "", city, months: durations.includes(Number(value?.months)) ? Number(value.months) : 12, start: value?.start === "" || /^20\d{2}-(0[1-9]|1[0-2])$/.test(value?.start) ? value.start : /^20\d{2}-(0[1-9]|1[0-2])$/.test(answers.targetDate) ? answers.targetDate : "", housing: ["dorm", "share", "apartment", "other"].includes(value?.housing) ? value.housing : "dorm", reserve: numeric(value?.reserve) !== null && Number(value.reserve) <= 100 ? Number(value.reserve) : 15 };
        for (const key of moneyKeys) state[key] = numeric(value?.[key]);
        const fixedDuration=root.JSGJourneyHousing?.duration(school);
        if(fixedDuration){if(value?.months&&Number(value.months)!==fixedDuration){state.tuition=null;state.feeMode="";}state.months=fixedDuration;}
        state.residenceCity = root.JSGHousingData?.cityKey(value?.residenceCity) || "";
        if (!value) { state.rent = city === "Tokyo" ? 57000 : 41000; state.living = 64000; state.funds = answers.budget; }
        // Unknown or stale school identifiers must not reuse another school's quote.
        if (!school) state.tuition = null;
        state.feeOption = root.JSGSchoolFees?.list(school?.name || "", city).some(x => x.id === value?.feeOption) ? value.feeOption : "";
        state.feeMode = ["manual", "official"].includes(value?.feeMode) ? value.feeMode : "";
        if(fixedDuration&&value?.months&&Number(value.months)!==fixedDuration){state.feeMode="";state.feeOption="";}
        if (root.JSGRouteBudget) state.budgetOptions = root.JSGRouteBudget.normalize(value?.budgetOptions);
        if (root.JSGHousingData) state.housingReference = root.JSGHousingData.reference(value?.housingReference, {...state,city:state.residenceCity||state.city});
        if (root.JSGStudyContinuation) state.continuation = root.JSGStudyContinuation.normalize(value?.continuation, state, answers.studyTarget);
        if (root.JSGRouteLanguages?.considersEnglish(answers) && state.continuation) state.continuation.enabled = false;
        return state;
    }
    function calculate(state, now = new Date()) {
        if (!validDuration(state) || (state.start !== "" && !/^20\d{2}-(0[1-9]|1[0-2])$/.test(state.start)) || numeric(state.reserve) === null || Number(state.reserve) > 100) return null;
        const missing = moneyKeys.filter(key => numeric(state[key]) === null);
        const amounts = Object.fromEntries(moneyKeys.map(key => [key, numeric(state[key])]));
        const monthly = (amounts.rent || 0) + (amounts.living || 0);
        const rentTotal = (amounts.rent || 0) * state.months;
        const livingTotal = (amounts.living || 0) * state.months;
        const subtotal = rentTotal + livingTotal + (amounts.tuition || 0) + (amounts.flight || 0) + (amounts.setup || 0);
        const contingency = Math.ceil(subtotal * Number(state.reserve) / 100);
        const total = subtotal + contingency;
        const gap = Math.max(0, total - (amounts.funds || 0));
        const dateKnown = Boolean(state.start);
        const [year, month] = state.start.split("-").map(Number);
        const monthsLeft = dateKnown ? Math.max(0, (year - now.getFullYear()) * 12 + month - 1 - now.getMonth()) : null;
        const end = dateKnown ? new Date(year, month - 1 + Number(state.months), 1) : null;
        return { missing, complete: !missing.length, monthly, rentTotal, livingTotal, subtotal, contingency, total, gap, dateKnown, monthsLeft, monthlySavings: monthsLeft ? Math.ceil(gap / monthsLeft) : null, end: dateKnown ? `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}` : null };
    }
    function mount(container, answers, lang, onChange) {
        const languagePreparation = root.JSGRouteMatcher?.languagePath(answers) || false;
        if (answers.goal !== "study" && !languagePreparation) return null;
        const timing = durationCopy[lang] || durationCopy.ru;
        const c = { ...(copy[lang] || copy.ru), ...(dateCopy[lang] || dateCopy.ru), duration: timing.duration, period: timing.period, courseNote: timing.courseNote };
        const catalog = root.JSGGuideCatalog;
        const choices = choiceCopy[lang] || choiceCopy.ru;
        const schoolType = languagePreparation ? "language" : answers.languagePath === "skip" || ["college", "university"].includes(answers.studyTarget) ? root.JSGRouteMatcher?.studyType(answers) : null;
        const list = [{ id: "", name: choices.school, city: "", url: "" }, ...schools(catalog).filter(school => !schoolType || school.type === schoolType)];
        let state = normalize(answers.studyPlan, answers, catalog);
        if (!list.some(school => school.id === state.school)) { state.school = ""; state.confirmed = false; state.tuition = null; state.feeOption = ""; }
        if (!state) return null;
        const section = document.createElement("section");
        section.className = "study-plan";
        section.id = "study-plan";
        const options = (items, selected) => items.map(([value, label]) => `<option value="${escape(value)}"${String(value) === String(selected) ? " selected" : ""}>${escape(label)}</option>`).join("");
        const select = (name, items) => `<label for="study-${name}">${escape(c[name] || c.duration)}<select id="study-${name}" name="${name}">${options(items, state[name])}</select></label>`;
        const number = (name, help = "") => `<label for="study-${name}">${escape(c[name])}<input id="study-${name}" name="${name}" type="number" inputmode="numeric" min="0" max="${name === "reserve" ? 100 : limit}" step="1" value="${state[name] ?? ""}" placeholder="${escape(c.unknown)}" required${help ? ` aria-describedby="study-${name}-hint"` : ""}>${help ? `<small id="study-${name}-hint">${escape(help)}</small>` : ""}</label>`;
        section.innerHTML = `<header><span class="route-result-kicker">04 · ${escape(c.selected)}</span><h3>${escape(c.title)}</h3><p>${escape(c.intro)}</p></header><form class="study-config" novalidate><fieldset><legend>${escape(c.basic)}</legend><div class="study-fields"><div class="study-wide">${select("school", list.map(x => [x.id, x.name]))}</div>${select("city", cities(list.find(x => x.id === state.school)).map(x => [x, x]))}${select("months", durations.map(x => [x, `${x} ${c.month}`]))}<label for="study-start">${escape(c.start)}<input id="study-start" name="start" type="month" min="2000-01" max="2099-12" aria-describedby="study-start-hint" value="${escape(state.start)}"><small id="study-start-hint">${escape(c.dateHint)}</small><button type="button" class="study-date-clear" data-date-later>${escape(c.dateLater)}</button></label>${select("housing", ["dorm", "share", "apartment", "other"].map((x, i) => [x, c.housingOptions[i]]))}</div><p>${escape(c.courseNote)}</p><a class="study-school-link" target="_blank" rel="noopener noreferrer">${escape(c.schoolLink)}</a></fieldset><fieldset><legend>${escape(c.expenses)}</legend><div class="study-fields"><div class="study-wide">${number("tuition", c.tuitionNote)}</div>${number("rent")}${number("living")}</div><p class="study-hint">${escape(c.estimate)}</p><div class="study-fields">${number("flight")}${number("setup")}</div><p class="study-hint">${escape(c.setupNote)}</p><div class="study-fields">${number("funds")}${number("reserve")}</div></fieldset></form><div class="study-budget" aria-live="polite" aria-atomic="true"></div><section class="study-timeline"><h3>${escape(c.timeline)}</h3><p>${escape(c.timelineNote)}</p><ol>${c.stages.map((title, index) => `<li><span aria-hidden="true">${String(index + 1).padStart(2, "0")}</span><div><h4>${escape(title)}</h4><p>${escape(c.stageNotes[index])}</p></div></li>`).join("")}</ol></section><div class="study-sources"><a href="https://www.studyinjapan.go.jp/en/life/cost-of-living/" target="_blank" rel="noopener noreferrer">${escape(c.source)}</a><a href="https://www.studyinjapan.go.jp/en/planning/academic-fees/" target="_blank" rel="noopener noreferrer">${escape(c.feesSource)}</a></div><p>${escape(c.disclaimer)}</p><div class="study-tools"><button type="button" class="btn btn-secondary" data-print-plan>${escape(c.print)}</button><p>${escape(c.saveNote)}</p></div>`;
        container.querySelector(".route-result-grid").before(section);
        const form = section.querySelector("form");
        const durationHint = document.createElement("aside"); durationHint.className = "study-duration-hint study-wide"; durationHint.dataset.studyDuration = "";
        durationHint.id = "study-duration-hint";
        durationHint.innerHTML = `<strong data-duration-title>${escape(timing.title)}</strong><p data-duration-description></p><details><summary>${escape(timing.details)}</summary><p>${escape(timing.history)}</p><p>${escape(timing.next)}</p><a href="https://www.moj.go.jp/isa/applications/resources/nyuukokukanri07_00159.html" target="_blank" rel="noopener noreferrer">${escape(timing.source)}</a><small>${escape(timing.checked)}</small></details><p class="study-duration-error" role="status" hidden>${escape(timing.invalid)}</p>`;
        form.querySelector(".study-fields").append(durationHint);
        form.elements.months.setAttribute("aria-describedby", durationHint.id);
        function updateDuration() {
            const language = languageStage(state.school) || !state.school && schoolType === "language";
            const fixed=root.JSGJourneyHousing?.duration(state.school);
            if(fixed&&state.months!==fixed){state.months=fixed;state.tuition=null;form.elements.tuition.value="";state.feeMode="";}
            const allowed = durationOptions(language ? "language-" : state.school);
            const invalid = !allowed.includes(Number(state.months));
            const field = form.elements.months;
            // Preserve an incompatible restored value visibly, never silently shorten a paid course.
            field.innerHTML = options(allowed.map(months => [months, `${months} ${c.month}`]), state.months);
            if (invalid) {
                const previous = document.createElement("option"); previous.value = String(state.months ?? ""); previous.textContent = `${state.months ?? "—"} ${c.month} ${timing.revise}`; previous.disabled = true; field.prepend(previous); field.value = previous.value;
            }
            field.setCustomValidity(invalid ? timing.invalid : ""); field.setAttribute("aria-invalid", String(invalid));
            field.closest("label").firstChild.textContent = language ? timing.languageLabel : c.duration;
            durationHint.querySelector("[data-duration-title]").hidden = !language;
            durationHint.querySelector("[data-duration-description]").textContent = language ? timing.text : root.JSGJourneyHousing?.copy[lang]?.fixed||timing.general;
            durationHint.querySelector("details").hidden = !language;
            durationHint.querySelector(".study-duration-error").hidden = !invalid;
            durationHint.classList.toggle("is-invalid", invalid);
        }
        const quickReceipt = document.createElement("div"); quickReceipt.className = "study-quick-receipt";
        form.querySelector("fieldset").append(quickReceipt);
        const academicCalendar = document.createElement("section"); academicCalendar.className = "route-academic-calendar"; academicCalendar.setAttribute("aria-live", "polite");
        quickReceipt.after(academicCalendar);
        const currentSchool = () => list.find(x => x.id === state.school) || list[0];
        const inquiry = root.JSGSchoolInquiry?.mount(section, () => state, answers, lang);
        const continuation = root.JSGRouteLanguages?.considersEnglish(answers) ? null : root.JSGStudyContinuation?.mount(section, state, lang, onChange, answers);
        const displayName = school => school.id ? catalog.campusName(school, state.city) : choices.school;
        const picker = document.createElement("p"); picker.className = "study-selection-status"; picker.setAttribute("role", "status");
        const confirm = document.createElement("button"); confirm.type = "button"; confirm.className = "btn btn-secondary"; confirm.textContent = choices.confirm;
        form.querySelector("fieldset").append(picker, confirm);
        // City is independent and comes before school, so a school cannot change it.
        const cityLabel = form.elements.city.closest("label");
        form.querySelector(".study-fields").prepend(cityLabel);
        const availableCities = [...new Set(list.flatMap(cities))].sort();
        form.elements.city.innerHTML = options([["", choices.city], ...availableCities.map(city => [city, city])], state.city);
        function schoolOptions() {
            const available = list.filter(school => school.id && cities(school).includes(state.city));
            form.elements.school.innerHTML = options([["", choices.school], ...available.map(school => [school.id, displayName(school)])], state.school);
            form.elements.school.disabled = !available.length;
        }
        schoolOptions();
        const currency = n => new Intl.NumberFormat(lang === "jp" ? "ja-JP" : lang === "en" ? "en-US" : "ru-RU", { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(n);
        const date = value => { if (!value) return c.unknownDate; const [y, m] = value.split("-").map(Number); return new Intl.DateTimeFormat(lang === "jp" ? "ja-JP" : lang === "en" ? "en-US" : "ru-RU", { year: "numeric", month: "short" }).format(new Date(y, m - 1, 1)); };
        const budgetControls = root.JSGRouteBudget?.controls(form, state, lang);
        const housingHost = document.createElement("div");
        form.querySelectorAll("fieldset")[1].append(housingHost);
        if(answers.goal==="study"&&root.JSGJourneyPlan&&!root.JSGJourneyHousing){
            const text=root.JSGJourneyPlan.copy[lang],label=document.createElement('label'),residence=document.createElement('select');
            label.textContent=text.home;residence.name="residenceCity";residence.id="study-residenceCity";
            for(const [value,title]of [["",text.follow],...root.JSGHousingData.cities.map(city=>[city,catalog.cityLabel(city,lang)])])residence.add(new Option(title,value));
            residence.value=state.residenceCity;label.append(residence);form.querySelectorAll('fieldset')[1].querySelector('.study-fields').prepend(label);
        }
        const housingGuide = root.JSGHousingGuide?.mount(housingHost, {
            city: state.residenceCity||state.city, months: state.months, housing: state.housing, rent: state.rent, school: state.residenceCity&&state.residenceCity!==state.city?null:currentSchool(), language: lang,
            onApply(value) {
                state.housing = value.housing; state.rent = value.rent;
                state.housingReference = root.JSGHousingData.reference(value.reference, {...state,city:state.residenceCity||state.city});
                form.elements.housing.value = state.housing; form.elements.rent.value = state.rent;
                update(); onChange({ ...state }, c.changed, c.storage);
            }
        });
        const currentBudget = () => root.JSGRouteBudget ? root.JSGRouteBudget.calculate(state, currentSchool()) : calculate(state);
        const tariff = root.JSGSchoolFeesUI?.mount(form, state, () => state.school ? currentSchool().name : "", lang, () => {
            update();
            onChange({ ...state }, c.changed, c.storage);
        });
        function schoolLink() {
            const school = currentSchool();
            const link = section.querySelector(".study-school-link");
            // Only source-controlled HTTPS school links are used, never saved user URLs.
            const url = catalog.campusUrl(school, state.city);
            link.hidden = !state.school;
            link.href = /^https:\/\//.test(url) ? url : `move.html?school=${encodeURIComponent(school.id)}#study`;
        }
        form.querySelector("[data-date-later]").addEventListener("click", () => {
            form.elements.start.value = "";
            changed({ target: form.elements.start });
        });
        function update() {
            updateDuration();
            form.querySelector("[data-date-later]").hidden = !state.start;
            const chosen = Boolean(state.school);
            housingGuide?.update({ city: state.residenceCity||state.city, months: state.months, housing: state.housing, rent: state.rent, school: state.residenceCity&&state.residenceCity!==state.city?null:currentSchool() });
            inquiry?.update();
            continuation?.update();
            root.JSGRoutePath?.renderCalendar(academicCalendar, answers, state, lang, months => {
                form.elements.months.value = String(months);
                changed({ target: form.elements.months });
                form.elements.months.focus();
            });
            quickReceipt.hidden = !chosen || !root.JSGTuitionEstimate;
            if (chosen && root.JSGTuitionEstimate) root.JSGTuitionEstimate.receipt(quickReceipt, currentSchool(), state.city, state.months, lang, state);
            section.querySelector(".route-result-kicker").textContent = `04 · ${chosen ? c.selected : c.school}`;
            picker.textContent = !chosen ? (state.city && form.elements.school.options.length === 1 ? choices.empty : choices.pending) : state.confirmed ? choices.confirmed : choices.review;
            confirm.hidden = !chosen || state.confirmed;
            form.querySelectorAll("fieldset")[1].hidden = !chosen;
            section.querySelector(".study-timeline").hidden = !chosen;
            section.querySelector("[data-print-plan]").disabled = !chosen || !state.confirmed;
            if (!chosen) { section.querySelector(".study-budget").textContent = choices.pending; return; }
            const budget = currentBudget();
            const budgetInputs = [...form.querySelectorAll("input")].filter(field => !field.closest(".housing-guide"));
            const invalid = budgetInputs.filter(field => field.value !== "" && !field.validity.valid);
            for (const field of budgetInputs) field.setAttribute("aria-invalid", String(invalid.includes(field)));
            const target = section.querySelector(".study-budget");
            if (!budget || invalid.length) { target.textContent = c.invalid; return; }
            if (root.JSGRouteBudget) {
                root.JSGRouteBudget.render(target, budget, lang);
                const context = document.createElement("p"); context.className = "route-budget-context";
                context.textContent = `${displayName(currentSchool())} · ${state.city} · ${state.months} ${c.month} · ${budget.dateKnown ? `${date(state.start)} → ${date(budget.end)}` : c.unknownDate}`;
                target.prepend(context);
                return;
            }
            const rows = [[c.tuition, state.tuition], [c.rentRow, budget.rentTotal], [c.livingRow, budget.livingTotal], [c.flight, state.flight], [c.setup, state.setup], [c.reserveRow, budget.contingency]];
            target.innerHTML = `<div class="study-total"><span>${escape(budget.complete ? c.total : c.partial)}</span><strong>${escape(currency(budget.total))}</strong><p>${escape(displayName(currentSchool()))} · ${escape(state.city)} · ${state.months} ${escape(c.month)}</p><p>${escape(c.period)}: ${escape(date(state.start))} → ${escape(date(budget.end))}</p></div>${budget.missing.length ? `<p class="study-missing">${escape(c.missing + budget.missing.map(key => c[key]).join("; "))}</p>` : ""}<dl class="study-breakdown">${rows.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value === null ? c.unknown : currency(value))}</dd></div>`).join("")}</dl><div class="study-stats"><div><span>${escape(c.monthly)}</span><strong>${state.rent === null || state.living === null ? "—" : escape(currency(budget.monthly))}</strong></div>${budget.complete ? `<div><span>${escape(c.gap)}</span><strong>${escape(currency(budget.gap))}</strong></div><div><span>${escape(c.savings)}</span><strong>${budget.monthsLeft ? escape(currency(budget.monthlySavings)) : "—"}</strong></div>` : ""}</div>${budget.complete ? `<p>${escape(!budget.dateKnown ? c.dateHint : budget.gap === 0 ? c.enough : budget.monthsLeft ? c.savingsNote : c.past)}</p>` : ""}`;
        }
        function changed(event) {
            const field = event.target;
            if (!field.name) return;
            const key = field.name;
            if (["rent", "housing", "city", "school", "residenceCity"].includes(key)) state.housingReference = null;
            if (budgetControls?.change(field)) { update(); onChange({ ...state }, c.changed, c.storage); return; }
            state[key] = moneyKeys.includes(key) || ["months", "reserve"].includes(key) ? numeric(field.value) : field.value;
            if(key==="residenceCity"){state.rent=null;state.setup=null;form.elements.rent.value="";form.elements.setup.value="";}
            if (key === "school") state.confirmed = Boolean(state.school && cities(currentSchool()).includes(state.city));
            if (key === "city") {
                state.school = ""; state.confirmed = false;
                if(!state.residenceCity)state.rent = state.city === "Tokyo" ? 57000 : 41000;
                schoolOptions();
            }
            if (["school", "city"].includes(key)) schoolLink();
            if (["school", "months", "city"].includes(key)) { state.tuition = null; form.elements.tuition.value = ""; form.elements.rent.value = state.rent ?? ""; }
            if (["school", "months", "city", "start", "feeOption"].includes(key)) budgetControls?.resetFees();
            tariff?.change(key);
            update();
            onChange({ ...state }, c.changed, c.storage);
        }
        form.addEventListener("input", event => { if (event.target.tagName !== "SELECT") changed(event); });
        form.addEventListener("change", changed);
        form.addEventListener("submit", event => event.preventDefault());
        confirm.addEventListener("click", () => { state.confirmed = Boolean(state.school); update(); onChange({ ...state }, c.changed, c.storage); });
        section.querySelector("[data-print-plan]").addEventListener("click", () => root.print());
        root.JSGRouteLanguages?.guideLinks?.(section, lang, "study");
        schoolLink();
        update();
        return { state: () => ({ ...state }), selected: () => Boolean(state.school && state.confirmed), title: () => `${displayName(currentSchool())} · ${state.months} ${c.month}`.slice(0, 180), tasks: () => c.stages.map(title => `${title} — ${displayName(currentSchool())}`.slice(0, 200)), selectSchool(id) { const school = list.find(x => x.id === id && x.id); if (!school) return; section.scrollIntoView({ block: "start", behavior: "auto" }); if (!cities(school).includes(state.city)) { form.elements.city.focus(); picker.textContent = choices.city; return; } form.elements.school.value = id; changed({ target: form.elements.school }); form.elements.school.focus(); }, label: c.choose };
    }
    root.JSGStudyPlan = Object.freeze({ normalize, calculate, mount, schools, cities, durationOptions, validDuration });
})(globalThis);
