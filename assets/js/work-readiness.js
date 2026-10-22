/* Planning priorities from self-reported answers, never an eligibility score. */
(function(root){
    "use strict";
    const copy={
        ru:{
            title:"Что важно именно для тебя", note:"По ответам анкеты, без проверки документов. Ни один пункт не означает одобрение визы или трудоустройство.", answers:"Мои ответы", guide:"Подробные условия и другие рабочие пути", open:"Что сделать", check:"Нужно сверить", language:"Японский", qualifications:"Квалификация", employer:"Работодатель", next:"Твой первый шаг", details:"Условия выбранного пути", jobs:"Открыть поиск и советы", costs:"Уточнить расходы", revise:"Уточнить", tasks:"Открыть подсказку",
            unknownLanguage:["Определить уровень японского", "Уровень пока неизвестен. Сначала оцени его и сравни с выбранным направлением. Школа — один из способов подготовки, не обязательная покупка."],
            basicLanguage:["Составить план подготовки языка", "Ты указал начальный или средний уровень. Посмотри язык реальных вакансий и что нужно подтянуть. Для многих позиций ориентир — N2–N1, но единого порога для всей работы нет."],
            higherLanguage:["Сверить язык конкретной вакансии", "Ты указал N2–N1. Это самооценка, не проверенный сертификат. Работодатель может отдельно оценить речь, профильную лексику и собеседование."],
            sswLanguage:["Проверить языковой экзамен своей сферы", "Ответ в анкете не подтверждает сдачу экзамена. Для SSW (i) обычно нужен JFT-Basic или JLPT N4+. У отдельных работ требования отличаются — открой условия своей сферы."],
            sswBasic:["Подготовиться к языковому экзамену SSW", "N5 ниже базового ориентира N4. Если старый маршрут сохранял объединённый ответ N5–N4, уточни уровень. Самооценка не подтверждает условие: проверь сертификат, сферу и допустимые исключения."],
            degree:["Сопоставить диплом и будущие обязанности", "Высшее образование указано, но специальность и документы мы не проверяли. Сравни реальные обязанности вакансии с квалификацией и требованиями статуса."],
            noDegree:["Проверить основание работы по специальности", "Высшее образование не указано. Уточни, подходят ли твоя квалификация, подтверждённый опыт или предусмотренное исключение. Это не автоматический отказ."],
            experience:"Ответ «3 года и больше» не устанавливает точный стаж и не доказывает выполнение критерия.",
            noExperience:"Если опыта нет, сравни требования начальных позиций; не приписывай себе подтверждённый стаж.",
            sswSkills:["Сверить профессиональный экзамен", "Выбери точные обязанности и проверь экзамен навыков, его расписание и условия освобождения. Диплом сам по себе не подтверждает выполнение требований SSW."],
            chooseField:["Выбрать сферу токутэй гино", "Без сферы нельзя определить набор экзаменов. Открой список занятий и выбери то, чем действительно хочешь заниматься."],
            fieldCheck:["Сначала проверить доступность сферы", "У выбранного направления есть оговорки в справочнике. До оплаты экзамена или посредника проверь действующие условия в официальном источнике."],
            hr:["Обсудить перевод с HR", "Сначала выясни, возможен ли перевод из твоей компании в японское подразделение. Обычная вакансия в другой компании — другой путь."],
            points:["Проверить официальную таблицу HSP", "Анкета не считает баллы и не проверяет доход. Сопоставь свою деятельность с категорией и подготовь подтверждения каждого заявляемого основания."],
            student:["Проверить учебный путь и разрешение", "Подработка — дополнение к учёбе, не самостоятельный путь переезда. Сначала уточни учебный статус, разрешение и допустимый график."],
            choosePath:["Выбрать подходящий рабочий путь", "Пока ты сравниваешь варианты. Начни с деятельности: работа по профессии, практическая сфера, перевод в компании или другой путь."],
            employerCheck:["Проверить работодателя и условия", "Наличие работодателя в анкете не спрашивалось — считаем его неподтверждённым. Если предложение уже есть, проверь договор, место работы и помощь с оформлением; иначе начни поиск."],
            hrEmployer:["Уточнить условия перевода", "Согласуй с HR обязанности в Японии, срок назначения, документы обеих компаний и личные расходы на переезд."]
        },
        en:{
            title:"What matters for your situation",note:"Based on your answers, without checking documents. No item confirms visa approval or employment.",answers:"My answers",guide:"Detailed conditions and other work routes",open:"What to do",check:"To verify",language:"Japanese",qualifications:"Qualifications",employer:"Employer",next:"Your first step",details:"Selected route requirements",jobs:"Open job-search guidance",costs:"Refine costs",revise:"Refine",tasks:"Open guidance",
            unknownLanguage:["Identify your Japanese level","Your level is unknown. Assess it and compare it with the selected route. A language school is one preparation option, not a mandatory purchase."],
            basicLanguage:["Plan your language preparation","You reported beginner or intermediate Japanese. Check actual vacancies and the skills to improve. N2–N1 is useful for many jobs, but there is no single threshold for all work."],
            higherLanguage:["Check the language of each vacancy","You reported N2–N1. This is self-assessment, not a verified certificate. Employers may assess speaking, professional vocabulary and interview skills separately."],
            sswLanguage:["Check your field's language test","Your answer does not prove a passed exam. SSW (i) generally uses JFT-Basic or JLPT N4+. Some activities have different requirements; open your field's conditions."],
            sswBasic:["Prepare for the SSW language test","N5 is below the basic N4 target. If an older route stored a combined N5–N4 answer, reassess your level. Self-assessment does not establish eligibility: check your certificate, field and applicable exemptions."],
            degree:["Match your degree to the duties","You reported higher education, but the subject and documents are unverified. Match the actual job duties with your qualifications and the status requirements."],
            noDegree:["Check the basis for professional work","Higher education is not specified. Check relevant qualifications, documented experience or an applicable exception. This is not an automatic rejection."],
            experience:"‘Three years or more’ is not an exact history and does not prove the experience criterion.",noExperience:"Without experience, check entry-level vacancies; do not assume documented work history.",
            sswSkills:["Check the field skills test","Identify the actual duties and check the skills exam, schedule and exemptions. A degree alone does not demonstrate SSW eligibility."],
            chooseField:["Choose your SSW field","The tests depend on the field. Open the activity list and choose what you actually want to do."],
            fieldCheck:["Check current availability first","The selected field has caveats in the guide. Check official current conditions before paying for an exam or intermediary."],
            hr:["Discuss a transfer with HR","First establish whether your company can transfer you to its Japanese office. A vacancy at a different company is another route."],
            points:["Check the official HSP points table","This questionnaire does not calculate points or verify income. Match your activities to the category and prepare evidence for every claimed factor."],
            student:["Check your study route and permission","Part-time work supplements study, not an independent relocation route. Check your study status, permission and permitted schedule first."],
            choosePath:["Choose a suitable work route","You are still comparing options. Start with the activities: professional work, practical fields, an internal transfer or another route."],
            employerCheck:["Verify the employer and terms","The questionnaire did not ask whether you have an employer, so this is unconfirmed. If you have an offer, check the contract, workplace and immigration support; otherwise start searching."],
            hrEmployer:["Clarify the transfer terms","Agree with HR on duties in Japan, the assignment period, both companies' documents and your own moving costs."]
        },
        jp:{
            title:"あなたの回答から確認したいこと",note:"書類確認を伴わない回答ベースの案内です。在留資格の許可や採用を意味しません。",answers:"回答内容",guide:"詳しい条件と他の就労ルート",open:"取り組み方",check:"要確認",language:"日本語",qualifications:"資格・経歴",employer:"雇用主",next:"最初の一歩",details:"選んだルートの条件",jobs:"仕事探しの案内",costs:"費用を調整",revise:"確認する",tasks:"案内を開く",
            unknownLanguage:["日本語レベルを確認する","レベルが未確定です。まず実力を確認して希望する仕事と比べましょう。日本語学校は準備方法の一つで、必須の購入ではありません。"],
            basicLanguage:["日本語の準備計画を立てる","初級・中級と回答しています。実際の求人を見て補う技能を確認しましょう。多くの仕事ではN2〜N1が目安ですが、すべての仕事に共通する基準ではありません。"],
            higherLanguage:["求人ごとの日本語条件を確認","N2〜N1との回答は自己評価であり、証明書の確認ではありません。会話・専門用語・面接を企業が別途評価する場合があります。"],
            sswLanguage:["分野の日本語試験を確認","回答だけでは試験合格を証明できません。特定技能1号は通常JFT-BasicまたはJLPT N4以上を用います。業務別の条件は分野の説明で確認してください。"],
            sswBasic:["特定技能の日本語試験を準備","N5は基本的な目安のN4に達していません。以前のプランでN5～N4をまとめて回答した場合はレベルを確認してください。自己評価だけで資格要件は確認できません。証明書・分野・免除条件を確認しましょう。"],
            degree:["学位と業務内容を照合","大学等の修了と回答していますが、専攻や書類は未確認です。実際の業務と資格・在留資格の条件を照合してください。"],
            noDegree:["専門職の根拠となる資格等を確認","大学等の学歴は未設定です。資格・証明可能な経験・適用可能な例外を確認しましょう。自動的な不許可という意味ではありません。"],
            experience:"「3年以上」は正確な年数ではなく、経験要件を満たす証明ではありません。",noExperience:"未経験なら初級向け求人の条件を確認。証明済みの職歴があるとは扱いません。",
            sswSkills:["分野の技能試験を確認","実際の業務を特定し、技能試験・日程・免除条件を確認。学位だけでは特定技能の条件を満たす証明にはなりません。"],
            chooseField:["特定技能の分野を選ぶ","試験は分野によって異なります。業務一覧を開き、実際にしたい仕事を選びましょう。"],
            fieldCheck:["現在の受入条件を先に確認","選んだ分野には資料上の注意点があります。試験や仲介への支払い前に公式情報を確認してください。"],
            hr:["人事に転勤を相談","まず勤務先から日本拠点への転勤が可能か確認。別会社の求人への応募とは異なるルートです。"],
            points:["高度人材の公式ポイント表を確認","このアンケートは点数や年収を確認しません。活動と区分を照合し、申告する項目の証拠を準備してください。"],
            student:["留学ルートと就労許可を確認","アルバイトは留学を補うもので、独立した移住ルートではありません。在留資格・許可・勤務時間を先に確認しましょう。"],
            choosePath:["適切な就労ルートを選ぶ","まだ比較中です。専門職・実務分野・企業内転勤など、実際の活動から考えましょう。"],
            employerCheck:["雇用主と労働条件を確認","雇用主の有無はアンケートで質問していないため未確認です。内定があれば契約・勤務地・手続き支援を確認。なければ求人探しから始めましょう。"],
            hrEmployer:["転勤条件を確認","日本での業務・期間・両社の書類・自己負担の来日費用を人事と確認しましょう。"]
        }
    };
    function assess(answers={},lang="ru"){
        const c=copy[lang]||copy.ru,{workTarget,workSector}=root.JSGWorkGuide.normalize(answers);
        const field=root.JSGWorkExplorer.sectors.find(item=>item.id===workSector);
        const beginner=answers.japanese!=="n2";
        let language=answers.japanese==="n2"?c.higherLanguage:answers.japanese==="unknown"||!answers.japanese?c.unknownLanguage:c.basicLanguage;
        if(workTarget==="ssw")language=answers.japanese==="n5"?c.sswBasic:answers.japanese==="unknown"||!answers.japanese?c.unknownLanguage:c.sswLanguage;
        let qualification=["bachelor","master"].includes(answers.education)?c.degree:c.noDegree;
        const pending = {
            ru: ['Уточнить образование и опыт', 'Ты пока не сопоставил(а) образование со списком. Это не означает отсутствие диплома: уточни свой документ и требования выбранной работы.', 'Стаж не указан — это не значит, что опыта нет. Уточни длительность, обязанности и документы, которыми сможешь его подтвердить.'],
            en: ['Clarify qualifications and experience', 'Your education has not been matched to the list. This does not mean you have no qualification: identify your document and the job requirements.', 'Experience is unspecified, not necessarily absent. Clarify the duration, duties and available evidence.'],
            jp: ['学歴と経験を確認', '学歴が一覧と照合されていません。資格がないという意味ではなく、持っている書類と仕事の条件を確認してください。', '職歴は未回答であり、未経験とは限りません。期間・業務・証明書類を確認しましょう。']
        }[lang] || ['Clarify qualifications', 'Check your qualification.', 'Check your experience.'];
        if(['unknown','other','studying'].includes(answers.education))qualification=[pending[0],pending[1]];
        if(answers.experience==='unknown')qualification=[qualification[0],`${qualification[1]} ${pending[2]}`];
        if(workTarget==="company"&&!["bachelor","master"].includes(answers.education))qualification=[qualification[0],`${qualification[1]} ${answers.experience==="3plus"?c.experience:answers.experience==="none"?c.noExperience:""}`.trim()];
        let target="requirements";
        if(workTarget==="ssw"){
            qualification=!field?c.chooseField:field.pending||workSector==="food"?c.fieldCheck:c.sswSkills;target="field";
        }else if(workTarget==="transfer")qualification=c.hr;
        else if(workTarget==="hsp")qualification=c.points;
        else if(workTarget==="baito")qualification=c.student;
        else if(workTarget==="undecided")qualification=c.choosePath;
        const row=(id,label,content,action)=>({id,label,title:content[0],body:content[1],target:action});
        const items=[row("language",c.language,language,"language"),row("qualifications",c.qualifications,qualification,target),row("employer",c.employer,workTarget==="transfer"?c.hrEmployer:c.employerCheck,workTarget==="transfer"?"documents":"search")];
        // First choose a viable activity/field. Only then prioritize language preparation.
        const chooseFirst=["undecided","transfer","hsp","baito"].includes(workTarget)||workTarget==="ssw"&&(!field||field.pending||workSector==="food");
        const first=chooseFirst?items[1]:beginner?items[0]:items[1];
        return {items,first};
    }
    const node=(tag,value,cls)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;if(cls)e.className=cls;return e;};
    function mount(host,answers,lang,onOpen){
        const c=copy[lang]||copy.ru,data=assess(answers,lang),list=node("div",undefined,"work-readiness-list");
        host.classList.add("work-readiness");host.append(node("h3",c.title),node("p",c.note,"trip-note"));
        for(const item of data.items){const card=node("article");card.dataset.workCheck=item.id;card.append(node("span",`${item.label} · ${c.check}`,"work-readiness-label"),node("h4",item.title),node("p",item.body));
            const button=node("button",c.open,"btn btn-secondary");button.type="button";button.dataset.workOpen=item.target;button.addEventListener("click",()=>onOpen(item.target));card.append(button);list.append(card);}
        host.append(list);return data;
    }
    root.JSGWorkReadiness=Object.freeze({copy,assess,mount});
})(globalThis);
