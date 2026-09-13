/* Beginner-facing explanations. Source list and review policy: docs/WORK_GUIDE.md. */
(function (root) {
    "use strict";
    const tr = (value, lang) => value[{ru:0,en:1,jp:2}[lang] ?? 0];
    const sectors = [
        {id:"care",group:0,page:"nursing_care_1",title:["Уход за людьми","Nursing care","介護"],example:["Помощь в повседневной жизни: питание, передвижение, уход.","Assisting people with meals, movement and daily care.","食事・移動など日常生活の介助。"]},
        {id:"cleaning",group:0,page:"building_cleaning_management_1",title:["Уборка зданий","Building cleaning","ビルクリーニング"],example:["Профессиональная уборка внутренних помещений зданий.","Professional cleaning of building interiors.","建物内部の専門的な清掃。"]},
        {id:"accommodation",group:0,page:"accommodation_1",title:["Гостиницы","Accommodation","宿泊"],example:["Приём гостей, работа на стойке регистрации и обслуживание в отеле.","Hotel reception and guest services.","ホテルのフロントや接客。"]},
        {id:"food",group:0,page:"food_service_1",title:["Рестораны и общепит","Food service","外食業"],example:["Приготовление и подача еды, обслуживание гостей ресторана.","Preparing and serving meals, restaurant customer service.","飲食店での調理や接客。"]},
        {id:"linen",group:0,pending:true,title:["Прачечные и прокат белья","Linen services","リネンサプライ"],example:["Обработка и стирка арендного белья для гостиниц и больниц.","Laundering rental linen for hotels and hospitals.","ホテルや病院向け貸出リネンの洗濯・処理。"]},
        {id:"construction",group:1,page:"construction_1",title:["Строительство","Construction","建設"],example:["Строительные работы, инфраструктура и инженерные сети.","Building, civil engineering and infrastructure installation.","建築・土木・設備の施工。"]},
        {id:"manufacturing",group:1,page:"industrial_product_manufacturing_1",title:["Промышленное производство","Industrial manufacturing","工業製品製造業"],example:["Работа с деталями и промышленной продукцией на производстве.","Making components and industrial products.","部品や工業製品の製造。"]},
        {id:"shipbuilding",group:1,page:"shipbuilding_and_ship_machinery_1",title:["Судостроение","Shipbuilding and marine equipment","造船・舶用工業"],example:["Строительство судов и изготовление судового оборудования.","Building ships and marine equipment.","船や船舶用機器の製造。"]},
        {id:"autorepair",group:1,page:"automobile_repair_and_maintenance_1",title:["Ремонт автомобилей","Vehicle repair and maintenance","自動車整備"],example:["Осмотр, техническое обслуживание и ремонт автомобилей.","Inspecting, maintaining and repairing vehicles.","自動車の点検・整備・修理。"]},
        {id:"foodproduction",group:1,page:"food_and_beverage_manufacturing_1",title:["Производство еды и напитков","Food and beverage manufacturing","飲食料品製造業"],example:["Изготовление продуктов и напитков. Это не работа официантом.","Producing food and beverages, not waiting tables.","食品や飲料の製造。飲食店の接客とは別の分野。"]},
        {id:"wood",group:1,page:"wood_industry_1",title:["Деревообработка","Wood industry","木材産業"],example:["Обработка древесины и изготовление изделий из неё.","Processing timber and manufacturing wood products.","木材の加工や製品製造。"]},
        {id:"aviation",group:2,page:"aviation_1",title:["Авиация и наземное обслуживание","Aviation and ground handling","航空"],example:["Наземное обслуживание самолётов и их техническое обслуживание — не работа пилотом.","Aircraft ground handling and maintenance, not a pilot route.","空港グランドハンドリングや航空機整備。操縦士のルートではありません。"]},
        {id:"driving",group:2,page:"automobile_transportation_business_1",title:["Автоперевозки: грузовики, такси, автобусы","Trucks, taxis and buses","自動車運送業"],example:["Перевозка грузов или пассажиров. Язык и права зависят от вида транспорта.","Transporting goods or passengers; language and licences depend on vehicle type.","貨物・旅客の輸送。車種により日本語や免許の条件が異なります。"]},
        {id:"rail",group:2,page:"railway_1",title:["Железная дорога","Railway","鉄道"],example:["Пути, электроснабжение, производство и обслуживание вагонов, эксплуатация поездов.","Tracks, electrical systems, rolling-stock manufacturing, maintenance and train operation.","軌道・電気設備・車両製造・整備・運輸係員。"]},
        {id:"warehouse",group:2,pending:true,title:["Логистические склады","Logistics warehouses","物流倉庫"],example:["Приём, хранение и отправка товаров на складах.","Receiving, storing and dispatching warehouse goods.","倉庫での入出庫や保管。"]},
        {id:"agriculture",group:3,page:"agriculture_1",title:["Сельское хозяйство","Agriculture","農業"],example:["Выращивание и сбор урожая, работа с сельскохозяйственными животными.","Growing and harvesting crops, or livestock farming.","作物の栽培・収穫や畜産。"]},
        {id:"fishery",group:3,page:"fishery_and_aquaculture_1",title:["Рыболовство и аквакультура","Fishing and aquaculture","漁業"],example:["Ловля рыбы и выращивание водных организмов.","Fishing and farming aquatic species.","漁業や養殖。"]},
        {id:"forestry",group:3,page:"forestry_1",title:["Лесное хозяйство","Forestry","林業"],example:["Посадка деревьев и работы по уходу за лесом.","Planting trees and managing forests.","植林や森林の管理。"]},
        {id:"recycling",group:3,pending:true,title:["Переработка ресурсов","Resource recycling","資源循環"],example:["Переработка и надлежащее обращение с отходами на предприятиях.","Recycling and appropriate waste processing at facilities.","施設での資源再生や適切な廃棄物処理。"]}
    ];
    const words = {
        intro:["Сначала разберёмся, чем отличаются пути","First, understand the different routes","まず、ルートの違いを知ろう"],
        lead:["Не нужно знать названия виз. Ниже — пять разных ситуаций. Прочитай короткое описание, раскрой подходящую и только потом выбирай. Это выбор для плана, а не заявление на визу.","No visa terminology needed. These five routes describe different situations. Read the short descriptions, expand an interesting one, then choose. This is a planning choice, not a visa application.","ビザの名前を知らなくても大丈夫。5つの状況を読み、気になるものを開いてから選びましょう。計画のための選択で、ビザ申請ではありません。"],
        choose:["Выбрать этот путь","Choose this route","このルートを選ぶ"], chooseField:["Выбрать эту сферу","Choose this field","この分野を選ぶ"],
        unknown:["Пока не знаю — помоги сравнить","Not sure — help me compare","まだ分からないので比較したい"],
        unknownHint:["Ответишь про язык и опыт — получишь отправные точки, без автоматического выбора за тебя.","Your language and experience answers will suggest starting points, without choosing for you.","日本語や職歴の回答から検討の出発点を示します。自動で決定はしません。"],
        audience:["Кому стоит рассмотреть","Worth exploring if","検討の目安"], example:["Пример ситуации","An example","状況の例"], start:["С чего начать","Where to start","最初にすること"], caution:["Важно понимать","Keep in mind","注意したい点"],
        requirements:["Что потребуется проверить","Requirements to check","確認する条件"], terms:["Непонятные слова — простыми словами","Unfamiliar words, explained","用語をやさしく説明"],
        fieldIntro:["Не нужно просматривать все профессии. Открой интересную группу: в ней есть описание занятий и условий. Можно пока не выбирать.","You do not need to review every occupation. Open an interesting group for examples and requirements, or leave the field undecided.","すべての職種を読む必要はありません。気になるグループを開くと仕事内容や条件が分かります。未定でも進めます。"],
        groups:[["Люди и сервис","People and services","人を支えるサービス"],["Производство и стройка","Making and building","製造・建設"],["Транспорт и склады","Transport and warehouses","交通・倉庫"],["Природа и ресурсы","Nature and resources","自然・資源"]],
        pending:["Подробности уточняются","Details to check","詳細を確認"], limited:["Есть ограничения","Restrictions apply","制限あり"],
        pendingNote:["Сфера уже указана в перечне ISA, но её страница с подробностями на портале ещё готовится. Перед подготовкой проверь запуск экзаменов, условия и приём заявлений. Упоминание в списке не подтверждает открытый набор.","ISA lists this field, but its detailed portal page is still being prepared. Before preparing, verify tests, requirements and application availability. Being listed does not confirm open recruitment.","ISAの一覧には掲載されていますが、詳細ページは準備中です。準備の前に試験・条件・申請受付を確認してください。掲載は募集開始の保証ではありません。"],
        standard:["Обычно: экзамен навыков этой сферы и JFT-Basic или JLPT N4+. Освобождения и точные условия проверь в официальном источнике. Работодатель всё равно нужен.","Usually: a field skills test and JFT-Basic or JLPT N4+. Check exemptions and exact conditions in the official source. An accepting employer is still needed.","通常は分野の技能試験とJFT-BasicまたはJLPT N4以上。免除や詳細条件は公式資料で確認し、受入れ企業も必要です。"],
        driving:["Грузовики: обычно JFT-Basic или JLPT N4+. Такси и автобусы: JLPT N3+. Для каждого вида нужны соответствующие японские водительские права; у такси и автобусов также проверь обучение. Одного языка недостаточно.","Trucks: usually JFT-Basic or JLPT N4+. Taxis and buses: JLPT N3+. Each requires the relevant Japanese driving licence; also check training for taxis and buses. Language alone is insufficient.","トラックは通常JFT-BasicまたはJLPT N4以上。タクシー・バスはJLPT N3以上。車種に合う日本の免許が必要で、タクシー・バスでは研修も確認します。日本語だけでは足りません。"],
        rail:["Для 運輸係員 (эксплуатация поездов) — JLPT N3+. Для остальных указанных категорий обычно JFT-Basic или JLPT N4+. Профильный экзамен зависит от конкретной работы; железная дорога — не одна профессия.","Train operation (運輸係員): JLPT N3+. Other listed categories usually require JFT-Basic or JLPT N4+. The skills test depends on the actual work; railway is not a single occupation.","運輸係員はJLPT N3以上。他の掲載区分は通常JFT-BasicまたはJLPT N4以上。技能試験は仕事内容ごとに異なり、鉄道は一つの職種ではありません。"],
        reviewed:["19 сфер из перечня ISA · проверено 13.09.2026. Список не означает, что во всех сферах сейчас открыт приём.","19 fields on ISA’s list · reviewed 13 Sep 2026. This does not mean applications are open in every field.","ISA掲載の19分野・2026年9月13日確認。全分野で申請受付中という意味ではありません。"],
        official:["Официальные условия и экзамены","Official conditions and tests","公式の条件・試験"], selected:["Выбрано для плана","Selected for your plan","プラン用に選択済み"],
        overview:["Этот путь простыми словами","This route in plain language","このルートをやさしく説明"],
        fieldHeading:["Какая работа в этой сфере","What the work involves","この分野の仕事"],
        termsList:[
            ["Статус пребывания — какие занятия разрешены в Японии. Его выбирают по реальной деятельности.","Residence status sets out your permitted activities in Japan; it must fit the actual work.","在留資格は、日本で認められる活動の種類です。実際の仕事内容に合わせます。"],
            ["Виза — документ для въезда. Рабочий договор сам по себе не разрешает начать работу.","A visa is part of the entry process. An employment contract alone does not authorise you to start working.","査証（ビザ）は入国手続きのためのものです。雇用契約だけで就労できるわけではありません。"],
            ["COE — Certificate of Eligibility: документ для оформления въезда, который обычно готовят с принимающей стороной. Он не гарантирует визу.","COE means Certificate of Eligibility, usually arranged with the receiving organisation for entry. It does not guarantee a visa.","COEは在留資格認定証明書。通常は受入れ側と準備する入国手続きの書類で、査証を保証しません。"],
            ["JLPT — экзамен по японскому: N5 — начальный уровень, N1 — самый высокий. JFT-Basic — другой тест базового японского; не любой языковой тест заменяет нужный сертификат.","JLPT tests Japanese from beginner N5 to highest N1. JFT-Basic is a separate basic Japanese test. Tests are not universally interchangeable.","JLPTは初級N5から最も高いN1までの日本語試験。JFT-Basicは別の基礎日本語テストで、すべての試験を相互に代用できるわけではありません。"]
        ]
    };
    // Examples explain the kind of situation, never certify eligibility.
    const paths = {
        company:{title:["Работа по своей профессии","Work in your profession","専門分野で就職"],short:["Например, IT, инженерия, международные услуги.","For example, IT, engineering or international services.","IT・技術・国際業務など。"],audience:["У тебя есть специальность и ты хочешь найти работодателя в Японии. Нужно сопоставить будущие обязанности с образованием или подтверждённым опытом.","You have a professional background and want an employer in Japan. Compare the proposed duties with your education or documented experience.","専門性を生かして日本の雇用主を探したい人。予定業務と学歴・職歴を照合します。"],example:["Разработчик ищет IT-компанию. Сначала проверяет вакансии и требования к квалификации, а не покупает «любую рабочую визу».","A developer looks for an IT company, checking vacancies and qualifications rather than buying a generic work visa.","開発者がIT企業の求人と資格条件を確認する例。「何でも働けるビザ」を買うルートではありません。"],start:["Выпиши свою профессию, диплом и опыт. Открой несколько реальных вакансий и сравни язык, задачи и поддержку оформления.","List your profession, qualifications and experience. Compare real vacancies by language, duties and immigration support.","専門・学歴・職歴を整理し、実際の求人の言語・業務・手続き支援を比較しましょう。"],caution:["Не любая работа в офисе подходит под этот статус. N2–N1 — полезная цель для многих вакансий, а не единый закон для всех профессий.","Not every office job qualifies. N2–N1 is a useful target for many vacancies, not a universal legal rule.","すべての事務職が対象ではありません。N2～N1は多くの求人で役立つ目標で、共通の法的条件ではありません。"]},
        ssw:{title:["Практическая работа · токутэй гино","Practical work · SSW","実務の仕事・特定技能"],short:["Отели, производство, строительство и другие конкретные сферы.","Hotels, manufacturing, construction and other designated fields.","宿泊・製造・建設など指定された分野。"],audience:["Хочешь работать в одной из разрешённых практических сфер и готовиться к её экзаменам. Это отдельный путь, не «любая работа без требований».","You want a designated practical occupation and can prepare for its tests. It is a specific route, not any job without requirements.","指定分野の実務を希望し、その試験に備えたい人。条件なしで何でも働ける制度ではありません。"],example:["Тебе интересны гостиницы: изучаешь обязанности, язык и экзамен гостиничной сферы, затем ищешь принимающую компанию.","Interested in hotels? Learn the duties, Japanese and accommodation test, then look for an accepting company.","宿泊に興味があれば、業務・日本語・分野の試験を確認し、受入れ企業を探します。"],start:["Сначала выбери сферу, а не посредника. Проверь язык, навыки и ограничения; затем обсуди договор и поддержку работодателя.","Choose a field before choosing an agent. Check language, skills and restrictions, then the employer’s contract and support.","仲介業者より先に分野を検討。言語・技能・制限を確認してから契約と支援を確認します。"],caution:["SSW (i) обычно ограничен пятью годами суммарно. Переход на SSW (ii) и семейный переезд не происходят автоматически.","SSW (i) generally has a five-year total limit. Progression to SSW (ii) and family relocation are not automatic.","1号は原則通算5年まで。2号への移行や家族帯同は自動ではありません。"]},
        transfer:{title:["Переезд через свою компанию","Move through your current company","今の会社から転勤"],short:["Уже работаешь в компании с подразделением в Японии.","You already work for a company with an office in Japan.","日本に事業所がある会社で働いている場合。"],audience:["Ты уже сотрудник зарубежного офиса, и компания готова рассмотреть перевод в японское подразделение.","You work at an overseas office and the company may transfer you to Japan.","海外事業所に勤務し、会社が日本への転勤を検討できる人。"],example:["Сотрудник международной компании обсуждает японскую команду с HR. Это отличается от самостоятельного отклика на новую вакансию.","An employee discusses the Japan team with HR, rather than applying independently for a new job.","従業員が人事と日本チームへの異動を相談する例。別会社の求人への応募とは異なります。"],start:["Узнай у HR, есть ли подходящая позиция и кто проверяет условия перевода. Подготовь сведения о своей работе в компании.","Ask HR about a suitable assignment and who checks transfer conditions. Prepare evidence of your employment.","人事に配属先と条件確認の担当者を相談し、勤務実績の資料を準備しましょう。"],caution:["Одного японского филиала недостаточно: важны связи компаний, предшествующая работа и обязанности после перевода.","A Japanese branch alone is insufficient: corporate relationships, prior employment and duties matter.","日本支店があるだけでは足りず、企業関係・転勤前の勤務・転勤後の業務を確認します。"]},
        hsp:{title:["Путь для опытного специалиста · HSP","Experienced professional · HSP","高度な専門性を生かす・HSP"],short:["Есть профильная работа, образование и основания проверить баллы.","You have professional work and qualifications to assess for points.","専門の仕事や学歴をもとにポイントを確認する場合。"],audience:["Есть подходящая профессиональная деятельность и подтверждения образования, опыта и дохода. Сначала проверяется работа, затем баллы.","You have qualifying professional activity and evidence of education, experience and income. Check the job before the points.","対象の専門活動と学歴・職歴・年収の証明がある人。仕事の適合を確認してからポイントを見ます。"],example:["Опытный специалист получил подходящее предложение и вместе с компанией проверяет официальную балльную таблицу.","An experienced professional has a suitable offer and reviews the official points table with the company.","経験ある専門職が適切な内定を得て、会社と公式ポイント表を確認する例。"],start:["Собери подтверждаемые данные и открой официальную таблицу. Этот сайт не считает баллы и не выдаёт заключение о соответствии.","Gather evidence and open the official points table. This site neither calculates points nor decides eligibility.","証明できる情報を集めて公式表を確認。このサイトはポイント計算や適合判断をしません。"],caution:["Это не способ приехать без работы только благодаря диплому. Даже нужное число баллов не отменяет остальные условия.","A degree alone is not a route to arrive without work. Enough points do not remove other conditions.","学位だけで仕事なしに来日するルートではなく、必要点数を満たしても他の条件があります。"]},
        baito:{title:["Учёба с подработкой","Study with a part-time job","留学しながらアルバイト"],short:["Главная цель — учиться; работа дополняет учебный путь.","Study is the main activity; work is supplementary.","主な目的は学業で、仕事は補助です。"],audience:["Сначала выбираешь учёбу и можешь оплачивать её без обещанного будущего заработка. Подработка рассматривается после проверки разрешения.","You first choose study and can fund it without promised future earnings. Consider part-time work after checking permission.","まず留学を選び、将来の収入の約束に頼らず費用を準備する人。許可を確認してから仕事を検討します。"],example:["Студент языковой школы узнаёт про разрешение и подходящий график. Работа не заменяет посещение занятий.","A language-school student checks permission and a compatible schedule. Work does not replace attending classes.","日本語学校の学生が許可と授業に合う勤務時間を確認。仕事で授業を置き換えることはできません。"],start:["Начни с учебного плана и бюджета. Затем уточни разрешение и ищи график, совместимый с занятиями.","Start with a study plan and budget, then check permission and a timetable compatible with classes.","留学計画と予算から始め、許可と授業に合う勤務時間を確認しましょう。"],caution:["Это не отдельная рабочая виза. Ограничения относятся ко всем подработкам суммарно, а будущий заработок не гарантирован.","This is not a separate work visa. Limits apply across all part-time jobs, and future earnings are not guaranteed.","独立した就労ビザではありません。制限は全アルバイトの合計で、将来の収入は保証されません。"]}
    };
    const node=(tag,value,cls)=>{const n=document.createElement(tag);if(value)n.textContent=value;if(cls)n.className=cls;return n;};
    const label=(key,lang)=>tr(words[key],lang);
    const external=(url,title)=>{const a=node("a",title);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;};
    const source=field=>field.page?`https://www.ssw.go.jp/en/about/visa/${field.page}/`:root.JSGWorkGuide.sources.ssw[1];
    function accordion(parent) {
        parent.querySelectorAll(":scope > details").forEach(d=>d.addEventListener("toggle",()=>{
            if(d.open)for(const other of parent.querySelectorAll(":scope > details"))if(other!==d)other.open=false;
        }));
    }
    function terms(parent,lang) {
        const d=node("details",undefined,"work-glossary");d.append(node("summary",label("terms",lang)));
        for(const value of words.termsList)d.append(node("p",tr(value,lang)));
        d.append(external(root.JSGWorkGuide.sources.statuses[1],"MOFA"),external(root.JSGWorkGuide.sources.tests[1],"ISA"),external("https://www.jlpt.jp/e/about/levelsummary.html","JLPT"));parent.append(d);
    }
    function pathBody(parent,id,lang) {
        const p=paths[id];
        for(const key of ["audience","example","start","caution"]) {
            const block=node("div",undefined,"work-explanation");block.append(node("h4",label(key,lang)),node("p",tr(p[key],lang)));parent.append(block);
        }
    }
    function fieldBody(parent,id,lang) {
        const field=sectors.find(f=>f.id===id);if(!field)return;
        parent.append(node("p",tr(field.example,lang)));
        if(field.pending)parent.append(node("p",label("pendingNote",lang),"work-caution"));
        else {
            parent.append(node("p",label(id==="driving"?"driving":id==="rail"?"rail":"standard",lang)));
            if(id==="care")parent.append(node("p",root.JSGWorkGuide.copy[lang].careLanguage));
            if(id==="food")parent.append(node("p",root.JSGWorkGuide.copy[lang].foodWarning,"work-caution"));
        }
        parent.append(external(source(field),label("official",lang)));
    }
    function quizOptions(group,select,lang,onSelect,settings={}) {
        if(!["workTarget","workSector"].includes(select.name))return false;
        const value=select.value, wasBuilt=group.classList.contains("work-explorer"), oldOpen=[...group.querySelectorAll("details[open][data-work-option]")].map(d=>d.dataset.workOption);
        const isOpen=id=>oldOpen.includes(id)||!wasBuilt&&value===id;
        group.replaceChildren();group.classList.add("work-explorer");
        const choose=(id,title)=>{const b=node("button",title,"quiz-option");b.type="button";b.dataset.quizValue=id;b.addEventListener("click",()=>onSelect(id));return b;};
        const beginner=select.name==="workTarget";
        if(beginner)group.append(node("h3",label("intro",lang)));
        const lead=settings.excludeTargets?.length?({ru:"Прочитай описание, раскрой подходящую ситуацию и выбери путь для своего плана.",en:"Read the descriptions, expand a relevant situation and choose a route for your plan.",jp:"説明を読み、気になる状況を開いてからプランのルートを選びましょう。"}[lang]):label(beginner?"lead":"fieldIntro",lang);
        group.append(node("p",lead,"work-explorer-intro"));
        const undecided=node("div",undefined,"work-undecided");undecided.append(choose("undecided",beginner?label("unknown",lang):root.JSGWorkGuide.copy[lang].sectorLabels[0]));
        if(beginner)undecided.append(node("p",settings.excludeTargets?.length?({ru:"Можно пока оставить выбор открытым, изучить варианты ниже и вернуться к нему позже.",en:"You can leave this open, explore the options below and decide later.",jp:"今は未定のまま、下の選択肢を調べてから後で決めることもできます。"}[lang]):label("unknownHint",lang)));group.append(undecided);
        const selected=node("p",undefined,"work-current-choice");selected.dataset.workSelection="";selected.setAttribute("role","status");group.append(selected);
        if(beginner) {
            const options=node("div",undefined,"work-explorer-paths");group.append(options);
            for(const [id,p] of Object.entries(paths)) {
                if(settings.excludeTargets?.includes(id))continue;
                const d=node("details",undefined,"work-explorer-card");d.dataset.workOption=id;d.open=isOpen(id);
                const summary=node("summary");summary.append(node("strong",tr(p.title,lang)),node("span",tr(p.short,lang)));d.append(summary);
                const body=node("div",undefined,"work-explorer-body");pathBody(body,id,lang);
                const req=node("details",undefined,"work-mini-requirements");req.append(node("summary",label("requirements",lang)));
                for(const line of root.JSGWorkGuide.copy[lang].paths[id][2])req.append(node("p",line));
                const refs=node("div",undefined,"work-links");
                for(const key of {company:["company"],ssw:["ssw","tests"],transfer:["company","statuses"],hsp:["hsp","hspQa"],baito:["baito"]}[id]) {
                    const [title,url]=root.JSGWorkGuide.sources[key];refs.append(external(url,title));
                }
                req.append(refs);body.append(req);
                body.append(choose(id,label("choose",lang)));d.append(body);options.append(d);
            }
            accordion(options);terms(group,lang);
        } else {
            group.append(node("p",label("reviewed",lang),"work-reviewed"));
            const groups=node("div",undefined,"work-field-groups");group.append(groups);
            for(let index=0;index<words.groups.length;index++) {
                const items=sectors.filter(f=>f.group===index),d=node("details",undefined,"work-field-group");d.dataset.workOption=`group-${index}`;
                d.open=oldOpen.includes(d.dataset.workOption)||!wasBuilt&&items.some(f=>f.id===value);
                d.append(node("summary",`${tr(words.groups[index],lang)} · ${items.length}`));
                const list=node("div",undefined,"work-field-list");d.append(list);
                for(const field of items) {
                    const detail=node("details",undefined,"work-explorer-card");detail.dataset.workOption=field.id;detail.open=isOpen(field.id);
                    const summary=node("summary");summary.append(node("strong",tr(field.title,lang)),node("span",tr(field.example,lang)));
                    if(field.pending||field.id==="food")summary.append(node("small",label(field.pending?"pending":"limited",lang),"work-field-flag"));
                    detail.append(summary);const body=node("div",undefined,"work-explorer-body");fieldBody(body,field.id,lang);
                    body.append(choose(field.id,label("chooseField",lang)));detail.append(body);list.append(detail);
                }
                accordion(list);groups.append(d);
            }
            accordion(groups);
        }
        return true;
    }
    function explainResult(parent,id,lang) {
        if(paths[id]) {const d=node("details",undefined,"work-fold work-beginner-result");d.append(node("summary",label("overview",lang)));pathBody(d,id,lang);parent.append(d);}
        terms(parent,lang);
    }
    root.JSGWorkExplorer=Object.freeze({sectors,paths,label,quizOptions,fieldBody,explainResult,fieldOptions:lang=>sectors.map(f=>[f.id,tr(f.title,lang)]),pathLabel:(id,lang)=>paths[id]?tr(paths[id].title,lang):label("unknown",lang)});
})(globalThis);
