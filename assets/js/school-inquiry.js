/* A local letter generator. No mail is sent and no private account data is read. */
(function (root) {
    "use strict";
    const copy = {
        ru: { title: "Запросить условия у школы", intro: "Проверь письмо, скопируй и отправь через контакты на официальном сайте школы. Сайт ничего не отправляет автоматически.", language: "Язык письма", subject: "Тема", body: "Текст письма", copy: "Скопировать письмо", copied: "Тема и текст скопированы. Перед отправкой добавь своё имя и проверь условия.", failed: "Не удалось скопировать автоматически. Текст выделен — скопируй его вручную.", website: "Открыть сайт школы", note: "В письмо включены только школа, город, срок, месяц начала и выбранный уровень языка. Имя, почта, накопления и документы не передаются. Письмо не сохраняется отдельно: его можно снова собрать из маршрута.", prepare: "Выбери и подтверди школу, срок и месяц начала.", changed: "Письмо обновлено по условиям маршрута.", combined: "Тема и текст для копирования" },
        en: { title: "Ask the school about admission and fees", intro: "Review and copy the letter, then send it using the school's official contact details. This site does not send it automatically.", language: "Letter language", subject: "Subject", body: "Letter", copy: "Copy letter", copied: "Subject and letter copied. Add your name and review the details before sending.", failed: "Automatic copying failed. The text is selected; copy it manually.", website: "Open school website", note: "Only the school, city, duration, start month and selected language level are included. Your name, email, savings and documents are not shared. The letter is not saved separately; generate it again from your route.", prepare: "Choose and confirm a school, duration and start month.", changed: "Letter updated from your route settings.", combined: "Subject and letter to copy" },
        jp: { title: "学校に入学条件と費用を問い合わせる", intro: "内容を確認してコピーし、学校公式サイトの連絡先から送信してください。このサイトから自動送信はしません。", language: "手紙の言語", subject: "件名", body: "本文", copy: "手紙をコピー", copied: "件名と本文をコピーしました。送信前にお名前を追加し、内容を確認してください。", failed: "自動コピーできませんでした。選択された文章を手動でコピーしてください。", website: "学校公式サイトを開く", note: "学校・都市・期間・開始月・選択した日本語レベルのみ記載します。氏名・メール・貯蓄・書類は共有しません。手紙は別途保存せず、ルートから再作成できます。", prepare: "学校・期間・開始月を選択し、学校を確定してください。", changed: "ルートの設定に合わせて手紙を更新しました。", combined: "コピー用の件名と本文" }
    };
    function build(state, answers, language = "en") {
        const school = root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(item => item.id === state?.school);
        if (!school || !state.confirmed || !root.JSGStudyPlan.cities(school).includes(state.city) || !root.JSGStudyPlan.calculate(state)) return null;
        const lang = ["ru", "en", "jp"].includes(language) ? language : "en";
        const name = root.JSGGuideCatalog.campusName(school, state.city);
        const website = root.JSGGuideCatalog.campusUrl(school, state.city);
        const date = state.start ? new Intl.DateTimeFormat(lang === "jp" ? "ja-JP" : lang === "ru" ? "ru-RU" : "en-US", { year: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${state.start}-01T12:00:00Z`)) : ({ ru: "пока не определено — прошу предложить доступные наборы", en: "not decided yet — please suggest available intakes", jp: "未定です。入学可能な時期を教えてください" })[lang];
        const levels = {
            ru: { none: "ещё не изучал(а)", n5: "начальный, примерно N5", n4: "базовый, примерно N4", n3: "средний, примерно N3", n2: "продвинутый, примерно N2–N1" },
            en: { none: "not studied yet", n5: "beginner, approximately N5", n4: "basic, approximately N4", n3: "intermediate, approximately N3", n2: "advanced, approximately N2–N1" },
            jp: { none: "未学習", n5: "初級（N5程度）", n4: "基礎（N4程度）", n3: "中級（N3程度）", n2: "上級（N2～N1程度）" }
        };
        const level = Object.hasOwn(levels[lang], answers?.japanese) ? levels[lang][answers.japanese] : null;
        let subject, body;
        if (lang === "ru") {
            subject = `Вопрос о поступлении и полной стоимости — ${name}, ${date}`;
            body = `Здравствуйте, приёмная комиссия ${name}!\n\nРассматриваю обучение в вашем учебном заведении. Мои пожелания:\n— Город / кампус: ${state.city}.\n— Планируемое начало: ${date}.\n— Планируемый срок пребывания: ${state.months} мес.${level ? `\n— Японский: ${level} (самооценка, не подтверждение сертификата JLPT).` : ""}\n\nПожалуйста, подскажите:\n1. Есть ли подходящая программа и набор в этот период? Соответствует ли указанный срок длительности курса? Если нет, какие даты и сроки возможны?\n2. Какова полная стоимость за выбранный период: обучение, регистрация, вступительный взнос, учебники, материалы, оборудование, страхование и другие обязательные сборы? Что оплачивается отдельно? Для многолетней программы прошу указать стоимость каждого года и общую сумму.\n3. Каковы график оплаты, размер первого платежа, правила отмены и возврата средств?\n4. Какие требования к образованию и японскому языку, экзамены и документы нужны иностранному заявителю? Каков крайний срок подачи на этот набор?\n5. Есть ли общежитие или помощь с жильём? Сколько стоят проживание в месяц и первоначальные платежи, входят ли коммунальные услуги?\n6. Какова дата окончания подходящего курса и, если после него я планирую дальнейшую учёбу, как согласовать её с последующим поступлением?\n\nБуду благодарен(на) за актуальную таблицу тарифов, перечень документов и ссылку на форму подачи. Пока это запрос информации, не заявление на поступление.\n\nСпасибо!\n[Ваше имя]`;
        } else if (lang === "jp") {
            subject = `入学条件・総費用のお問い合わせ — ${name}・${date}`;
            body = `${name}\n入学ご担当者様\n\n貴校への留学を検討しております。希望条件は以下の通りです。\n・希望都市／キャンパス：${state.city}\n・希望開始時期：${date}\n・希望滞在期間：${state.months}か月${level ? `\n・日本語レベル：${level}（自己評価であり、JLPT合格資格を示すものではありません）` : ""}\n\n以下についてご教示いただけますでしょうか。\n1. 希望時期に入学可能なコースと募集はありますか。希望滞在期間はコースの修業期間と一致しますか。一致しない場合、可能な開始時期と期間を教えてください。\n2. 希望期間の総費用（授業料、選考料、入学金、教材費、設備費、保険料、その他の必須費用）と、別途必要な費用を教えてください。複数年の課程の場合は、各年度の金額と総額をお願いします。\n3. 支払日程、初回納入額、キャンセル・返金条件を教えてください。\n4. 外国人志願者に必要な学歴・日本語力、試験、提出書類と、この募集期の出願締切を教えてください。\n5. 寮や住居紹介はありますか。月額、初期費用、光熱費が含まれるかについて教えてください。\n6. 適したコースの修了予定日と、修了後に進学を希望する場合の次の入学時期との調整について教えてください。\n\n最新の料金表、必要書類一覧、出願フォームのURLをお送りいただけますと幸いです。現時点では情報のお問い合わせであり、正式な出願ではありません。\n\nどうぞよろしくお願いいたします。\n［お名前］`;
        } else {
            subject = `Admission and full fee enquiry — ${name}, ${date}`;
            body = `Dear ${name} Admissions Team,\n\nI am considering studying at your institution with the following preferences:\n- City / campus: ${state.city}.\n- Planned start: ${date}.\n- Planned length of stay: ${state.months} months.${level ? `\n- Japanese: ${level} (self-assessed, not a claim of JLPT certification).` : ""}\n\nCould you please confirm:\n1. Is a suitable programme and intake available at that time? Does my planned stay match the course length? If not, which start dates and durations are available?\n2. What is the full cost for this period, including tuition, application and admission fees, textbooks, materials, facilities, insurance and other mandatory charges? What is excluded? For a multi-year programme, please provide each year's fees and the overall total.\n3. What are the payment schedule, first payment amount, cancellation and refund conditions?\n4. What education and Japanese proficiency requirements, exams and documents apply to an international applicant? What is the application deadline for this intake?\n5. Do you offer a dormitory or housing support? What are the monthly and initial costs, and are utilities included?\n6. When would the suitable course finish, and how could this align with a subsequent admission if I plan to continue studying?\n\nPlease share the current fee table, document checklist and application form link. This is an information enquiry, not an application.\n\nThank you.\n[Your name]`;
        }
        return { subject, body, website: /^https:\/\//.test(website) ? website : null, language: lang };
    }
    function mount(section, readState, answers, language) {
        const c = copy[language] || copy.ru;
        const host = document.createElement("details"); host.className = "school-inquiry"; host.id = "school-inquiry";
        const node = (tag, text) => { const el = document.createElement(tag); if (text) el.textContent = text; return el; };
        const summary = node("summary", c.title); host.append(summary, node("p", c.intro));
        const languageLabel = node("label", c.language), select = node("select"); select.setAttribute("aria-label", c.language);
        for (const [value, text] of [["en", "English"], ["jp", "日本語"], ["ru", language === "ru" ? "Русский" : language === "jp" ? "ロシア語" : "Russian"]]) { const option = node("option", text); option.value = value; select.append(option); }
        languageLabel.append(select); host.append(languageLabel);
        const label = node("label", c.combined), letter = node("textarea"); letter.readOnly = true; letter.rows = 14; letter.spellcheck = false; label.append(letter); host.append(label);
        const actions = node("div"); actions.className = "school-inquiry-actions";
        const button = node("button", c.copy); button.type = "button"; button.className = "btn btn-primary";
        const link = node("a", c.website); link.className = "btn btn-secondary"; link.target = "_blank"; link.rel = "noopener noreferrer";
        actions.append(button, link); host.append(actions);
        const status = node("p"); status.setAttribute("role", "status"); host.append(status, node("p", c.note));
        section.querySelector(".study-budget").after(host);
        let last = "", generation = 0;
        function update() {
            const draft = build(readState(), answers, select.value);
            host.hidden = !draft; button.disabled = !draft;
            if (!draft) { letter.value = ""; last = ""; link.removeAttribute("href"); host.open = false; generation++; return; }
            const headers = copy[select.value];
            const value = `${headers.subject}: ${draft.subject}\n\n${draft.body}`;
            if (value !== last) { generation++; letter.value = value; last = value; status.textContent = host.open ? c.changed : ""; }
            letter.lang = draft.language === "jp" ? "ja" : draft.language;
            link.hidden = !draft.website;
            if (draft.website) link.href = draft.website; else link.removeAttribute("href");
        }
        select.addEventListener("change", update);
        button.addEventListener("click", async () => {
            const version = generation, value = letter.value;
            button.disabled = true;
            try {
                if (!root.navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
                await root.navigator.clipboard.writeText(value);
                if (version === generation) status.textContent = c.copied;
            } catch {
                if (version === generation) { letter.focus(); letter.select(); status.textContent = c.failed; }
            } finally { button.disabled = host.hidden; }
        });
        update();
        return { update };
    }
    root.JSGSchoolInquiry = Object.freeze({ build, mount });
})(globalThis);
