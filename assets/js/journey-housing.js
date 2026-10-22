/* Derived housing scenarios. Cities/dates are route data, never independent answers. */
(function (root) {
    "use strict";
    const month = value => /^20\d{2}-(0[1-9]|1[0-2])$/.test(value || "");
    const duration = school => String(school?.id || school).startsWith("college-") ? 24 : String(school?.id || school).startsWith("university-") ? 48 : null;
    const source = "https://hikkoshi.suumo.jp/soba/type_tanshin/";
    const groups = { Tokyo:1,Yokohama:1,Chiba:1,Saitama:1,Kyoto:2,Osaka:2,Kobe:2,Nara:2,Shiga:2,Hyogo:2,Nagoya:3,Aichi:3,Okazaki:3,Nagano:3,Fukuoka:4,Kumamoto:4 };
    // An editorial planning proxy, not a measured Osaka dormitory average or an
    // ISI quote. JASSO's 2023 Kinki student-housing reference is 40,000 JPY.
    const osakaDorm = {
        rent:40000, checked:"2026-10-22",
        label:{ru:"Общежитие в Осаке: плановый ориентир, не тариф выбранной школы.",en:"Osaka dormitory: planning estimate, not your school's accommodation quote.",jp:"大阪の学生寮：計画用の目安で、選択した学校の寮費ではありません。"},
        basis:{ru:"40 000 ¥/мес. — плановый ориентир на основе JASSO 2023 для жилья студентов в регионе Кинки. Это не статистическая средняя именно по общежитиям Осаки. Коммуналка, связь и въезд рассчитаны отдельно по общему сценарию. Доступность общежития и фактические платежи уточни у школы.",en:"40,000 JPY/month is a planning proxy based on JASSO's 2023 Kinki student-housing reference, not a measured average of Osaka dormitories. Utilities, communications and move-in costs use separate generic allowances. Confirm availability and actual charges with the school.",jp:"月40,000円はJASSO 2023の近畿の留学生住居費を基にした計画値で、大阪の学生寮だけの統計平均ではありません。光熱・通信・入居費は別の一般的な想定です。空室と実際の料金は学校に確認してください。"}
    };
    function moving(from, to, start) {
        if (!from || !to) return null;
        if (from === to) return { total:0, shipment:0, ticket:0, peak:false, source };
        const near = groups[from] && groups[from] === groups[to];
        const peak = !month(start) || [2,3,4].includes(Number(start.slice(5)));
        // Rounded planning allowances, not quotations or guaranteed maxima. A long-distance
        // allowance is intentionally used for unclassified routes. Passenger travel is separate.
        const shipment = near ? (peak ? 60000 : 50000) : (peak ? 115000 : 100000);
        const ticket = near ? 5000 : 30000;
        return { total:shipment+ticket, shipment, ticket, peak, source };
    }
    function stage({ key, city, type, months, start, school, previousCity }) {
        const data = root.JSGHousingData.get(city, school?.name);
        type = ["dorm","share","apartment"].includes(type) ? type : "apartment";
        const cityDormPlan = city === "Osaka" && type === "dorm";
        const example = cityDormPlan ? null : data.examples.find(item => item.type === type && item.applicable);
        const baseline = data.statistic?.amount ?? 41000;
        // Operator examples are labelled as examples, never as the selected school's offer.
        // Otherwise use an explicit editorial scenario around the student regional reference.
        const rent = cityDormPlan ? osakaDorm.rent : example && type !== "apartment" ? example.low : Math.ceil(baseline * ({dorm:1,share:1.2,apartment:1.6}[type]) / 1000) * 1000;
        const costs = root.JSGHousingData.planning({type,rent,city,school:school?.name}).costs;
        const utilities = costs.utilities.value, management = costs.management.value;
        const fees = costs.fees.value, deposit = costs.deposit.value, setup = fees+deposit;
        const monthly = rent+utilities+management;
        const renewals = type === "apartment" ? Math.max(0, Math.ceil(months/24)-1) : 0;
        const renewal = renewals * (rent+15000);
        const move = previousCity ? moving(previousCity,city,start) : null;
        return {key,city,type,months,start:month(start)?start:"",end:root.JSGJourneyPlan.addMonths(start,months),rent,utilities,management,fees,deposit,setup,monthly,renewal,upfront:setup+monthly,total:setup+monthly*months+renewal,moving:move,source:example&&type!=="apartment"?example.url:root.JSGHousingData.statisticsUrl,example:Boolean(example&&type!=="apartment"),regional:Boolean(data.statistic),rentBasis:cityDormPlan?"osaka-dorm-plan":"",checked:cityDormPlan?osakaDorm.checked:example?.checked||root.JSGHousingData.checked};
    }
    function project(answers) {
        const original = answers.studyPlan, first = {...original, budgetOptions:{...original.budgetOptions}};
        const settings = answers.journeyPlan || {}, stages = [];
        const schools = root.JSGStudyPlan.schools(root.JSGGuideCatalog);
        const institution = schools.find(item=>item.id===first.school);
        const fixed=duration(institution);if(fixed&&first.months!==fixed){first.months=fixed;first.tuition=null;first.feeMode="";first.feeOption="";}
        const firstHome = stage({key:"first",city:first.city,type:settings.first?.housing||first.housing,months:first.months,start:first.start,school:institution});
        stages.push(firstHome);
        const apply = (target, housing) => {
            target.rent = housing.rent+housing.management;
            // The old all-in living allowance includes utilities; replace its utility part,
            // never add the entire housing allowance on top of that same money.
            const parts = target.budgetOptions?.livingParts;
            if (parts) target.budgetOptions = {...target.budgetOptions,livingParts:{...parts,utilities:housing.utilities}};
            else target.living = Math.max(0,(root.JSGHousingData.money(target.living)??64000)-8000)+housing.utilities;
        };
        apply(first,firstHome); first.setup=firstHome.setup+firstHome.renewal; first.residenceCity="";
        let previous=firstHome;
        if(root.JSGStudyContinuation.eligible(first)&&original.continuation?.enabled){
            first.continuation={...root.JSGStudyContinuation.normalize(original.continuation,first)};
            const next=first.continuation;
            // Old transition amounts may already contain a move. Retain the original answer,
            // but do not count it with the automatic move until its new scope is confirmed.
            if(next.transitionScope!=="exams")next.transition=null;
            if(next.school){
                const second=stage({key:"second",city:next.city,type:settings.second?.housing||"dorm",months:next.months,start:next.start,school:schools.find(item=>item.id===next.school),previousCity:previous.city});
                stages.push(second);apply(next,second);previous=second;
            }
        }
        if(answers.careerPlan?.enabled){
            const city=root.JSGHousingData.cityKey(answers.careerPlan.city);
            if(city){
                const months=[1,3,6,12,24].includes(Number(settings.work?.months))?Number(settings.work.months):3;
                stages.push(stage({key:"work",city,type:settings.work?.housing||"apartment",months,start:original.continuation?.enabled&&previous.key==="first"?"":previous.end,previousCity:previous.city}));
            }
        }
        return {first,stages};
    }
    const copy={
        ru:{title:"Жильё по твоему маршруту",intro:"Города, даты и сроки уже взяты из твоих ответов. Выбери только тип жилья для каждого этапа. Здесь — жильё и переезды, без стоимости обучения.",names:["Языковая школа / первая учёба","Колледж или университет","Жизнь после учёбы"],types:["Общежитие","Шерхаус","Квартира"],type:"Тип жилья",months:"мес.",rent:"Аренда в месяц",utilities:"Коммуналка и связь в месяц",management:"Обслуживание дома в месяц",monthly:"Всего за месяц",setup:"Разовые платежи и депозит",upfront:"К въезду, включая первый месяц",renewal:"Продление договора за весь период",total:"Жильё за весь этап",move:"Переезд",shipment:"Перевозка вещей",ticket:"Дорога для одного человека",noMove:"Другой город не выбран — межгородской переезд не добавляем.",formula:"Итог = разовые платежи + ежемесячная сумма × срок + продления. Первый месяц уже внутри срока, сумма «к въезду» не прибавляется повторно. Депозит включён как необходимые деньги; возможный возврат не вычитаем.",note:"Это плановый сценарий для одного человека, не предложение аренды и не гарантированный максимум. Каждый этап предполагает новое заселение; наличие и допустимый срок общежития надо уточнить. Еда, страховка и обучение здесь не включены.",basis:"Как получена оценка",method:"Аренда: пример оператора, если подходит, иначе региональный ориентир JASSO 2023 × 1 для общежития, × 1,2 для шерхауса, × 1,6 для квартиры, с округлением. Это наши плановые коэффициенты, не статистика типов жилья. Коммуналка, комиссии и депозит — сценарии из справочника жилья. Продление квартиры: один месяц аренды + 15 000 ¥ каждые 24 месяца, если проживание продолжается. Реальный договор может отличаться.",movingNote:"Переезд: округлённый резерв по обзору SUUMO для одного человека с вещами, плюс отдельный запас на дорогу. Февраль–апрель или неизвестная дата — сезонный сценарий. Для разных регионов: 100–115 тыс. ¥ на вещи + 30 тыс. ¥ на дорогу; внутри группы соседних городов: 50–60 тыс. + 5 тыс. ¥. Острова, объём вещей и услуги могут потребовать больше; запроси смету.",source:"Основание аренды ↗",moveSource:"Ориентиры перевозки · SUUMO ↗",feesSource:"Из чего складываются платежи за жильё ↗",work:"После учёбы считаем выбранный запас на жизнь, по умолчанию 3 месяца, а не всю будущую работу. Старт — окончание последней учёбы. Зарплата не вычитается.",adjust:"Изменить запас после учёбы — необязательно",period:"Запас на жизнь после учёбы",pending:"Дата ещё не выбрана",legacy:"Города жилья теперь следуют маршруту. Ранее введённые вручную цены жилья заменены автоматическим сценарием; перепроверь итог. Дополнительные расходы второго этапа должны содержать только экзамены и документы, без повторного переезда.",fixed:"Плановый срок: колледж — 24 месяца, университет — 48. Это стандартный сценарий; длительность и набор конкретной программы надо подтвердить.",grand:"Жильё и переезды · все выбранные этапы",missing:"Выбери учреждение и город в предыдущем шаге, чтобы добавить его жильё в расчёт.",gap:"Пауза до следующей учёбы · жильё в прежнем городе"},
        en:{title:"Housing along your route",intro:"Cities, dates and durations come from your answers. Only choose a housing type for each stage. These totals cover housing and moves, not tuition.",names:["First study stage","College or university","Life after study"],types:["Dormitory","Share house","Apartment"],type:"Housing type",months:"months",rent:"Monthly rent",utilities:"Monthly utilities and connectivity",management:"Monthly management fee",monthly:"Monthly housing total",setup:"One-off fees and deposit",upfront:"Before move-in, including month one",renewal:"Renewals over this period",total:"Housing for this entire stage",move:"Move",shipment:"Shipping belongings",ticket:"Travel for one person",noMove:"Same city — no intercity moving allowance.",formula:"Total = one-off costs + monthly costs × duration + renewals. Month one is already included; do not add the move-in amount again. Deposit is cash needed; no assumed refund is deducted.",note:"A one-person planning scenario, not a rental offer or price ceiling. Each stage assumes a new tenancy. Confirm dorm availability and maximum stay. Food, insurance and tuition are separate.",basis:"Estimate assumptions",method:"Rent uses an applicable operator example or the JASSO 2023 regional reference × 1 for dorms, × 1.2 for shares, × 1.6 for apartments, rounded up. These are editorial factors, not housing-type statistics. Fees and utilities follow our housing scenarios. Apartment renewal allowance: one rent plus ¥15,000 after each 24 months if staying longer. Actual contracts differ.",movingNote:"Rounded one-person moving allowance informed by SUUMO, plus passenger travel. February–April or an unknown date uses peak season. Different regions: ¥100–115k for belongings + ¥30k travel; neighbouring-city groups: ¥50–60k + ¥5k. Islands, load and services may cost more; get a quote.",source:"Rent reference ↗",moveSource:"Moving references · SUUMO ↗",feesSource:"Housing cost assumptions ↗",work:"Post-study costs cover your buffer, initially 3 months, not your whole career. It starts after the final study stage. Future salary is not deducted.",adjust:"Adjust post-study buffer — optional",period:"Post-study living buffer",pending:"Date not chosen",legacy:"Housing now follows route cities. Previous manual housing figures are replaced by the automatic scenario; review the result. Second-stage extras should only cover exams/documents, not moving again.",fixed:"Planning duration: college 24 months, university 48. Confirm the specific programme and intake; this is a standard scenario.",grand:"Housing and moves · all selected stages",missing:"Choose the next institution and city to include its housing.",gap:"Gap before further study · housing in the previous city"},
        jp:{title:"ルート別の住居費",intro:"都市・日程・期間は回答から自動反映。各段階の住居形態だけ選択してください。ここは住居・引越し費のみで、学費は別です。",names:["最初の留学","専門学校・大学","卒業後の生活"],types:["寮","シェアハウス","アパート"],type:"住居形態",months:"か月",rent:"毎月の家賃",utilities:"毎月の光熱・通信費",management:"毎月の管理費",monthly:"毎月の住居費合計",setup:"初期費用・敷金",upfront:"入居時の資金・初月込み",renewal:"期間中の更新費",total:"この段階の住居費総額",move:"引越し",shipment:"荷物の輸送",ticket:"1人分の移動費",noMove:"同じ都市のため都市間の移動費は追加しません。",formula:"合計＝初期費用＋毎月の金額×期間＋更新費。初月は期間に含まれ、入居時資金は再加算しません。敷金の返金は仮定しません。",note:"1人用の計画例で、賃貸の提示価格や上限ではありません。各段階で新規入居を想定。寮の空室・滞在可能期間は別途確認。食費・保険・学費は別です。",basis:"試算の前提",method:"家賃は適用可能な事業者例、またはJASSO 2023地域値×寮1・シェア1.2・アパート1.6の切上げです。独自の計画係数で、種類別統計ではありません。更新は24か月後も住む場合、家賃1か月＋15,000円を計上。契約ごとに異なります。",movingNote:"SUUMOを参考にした単身の輸送予算＋本人の移動費。2〜4月・日程未定は繁忙期想定。地域間10〜11.5万円＋3万円、近隣都市群5〜6万円＋5千円。離島・荷物量等で増えるため見積もりが必要です。",source:"家賃の参考 ↗",moveSource:"SUUMO・引越し参考 ↗",feesSource:"住居費の前提 ↗",work:"卒業後は予備期間（初期値3か月）のみ試算。最後の学習段階の直後から開始し、将来の給与は控除しません。",adjust:"卒業後の予備期間を調整（任意）",period:"卒業後の生活予備期間",pending:"日程未定",legacy:"住居の都市はルートから反映。以前の手入力住居費を自動シナリオで置換したため確認してください。進学の追加費用は試験・書類のみとし、引越しを再計上しないでください。",fixed:"標準シナリオは専門学校24か月・大学48か月。具体的な課程・募集時期は確認が必要です。",grand:"選択した全段階の住居・引越し費",missing:"前の段階で学校と都市を選んでください。",gap:"進学までの空白期間・前の都市の住居費"}
    };
    const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
    // Presentation only: every amount and date below comes from calculate().
    const designCopy = {
        ru: { convert:"В другой валюте", stage:"Этап", answers:"Проверь свои ответы перед расчётом. Разверни, чтобы посмотреть.", estimate:"Это плановый расчёт", caution:"Цены зависят от города, типа жилья и сезона. Это ориентир для подготовки бюджета, а не предложение аренды.", housing:"Жильё и переезды — все выбранные этапы" },
        en: { convert:"In another currency", stage:"Stage", answers:"Review your answers before budgeting. Expand to see your route.", estimate:"A planning estimate", caution:"Prices depend on the city, housing type and season. Use this to plan your budget, not as a rental offer.", housing:"Housing and moves — all selected stages" },
        jp: { convert:"他の通貨で", stage:"ステップ", answers:"計算前に回答を確認しましょう。開くとルートを表示します。", estimate:"計画用の概算です", caution:"費用は都市・住居の種類・時期で変わります。予算準備の目安であり、賃貸の見積もりではありません。", housing:"住居と引越し — 選択した全ステップ" }
    };
    function icon(name) {
        const paths = {
            home:"M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10",
            utilities:"m13 2-8 12h6l-1 8 9-12h-6l1-8",
            management:"M5 21V5l7-3 7 3v16M9 7h.01M15 7h.01M9 11h.01M15 11h.01M10 21v-6h4v6",
            receipt:"M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9 7h6M9 11h6M9 15h3",
            renewal:"M20 8a8 8 0 1 0 0 8M20 3v5h-5",
            calculator:"M6 2h12a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1ZM8 6h8v4H8ZM8 14h1M15 14h1M8 18h1M15 18h1",
            flower:"M12 11C3-3 1 11 10 12c-14 3-5 13 2 2 3 14 13 5 2-2 14-3 5-13-2-2C9-2 1 5 12 11Z",
            truck:"M2 5h12v12H2ZM14 9h5l3 4v4h-8M7 19a2 2 0 1 0-4 0 2 2 0 0 0 4 0ZM21 19a2 2 0 1 0-4 0 2 2 0 0 0 4 0Z",
            info:"M12 11v6M12 7h.01M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0Z"
        };
        const svg=document.createElementNS("http://www.w3.org/2000/svg","svg"),path=document.createElementNS(svg.namespaceURI,"path");
        svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","1.7");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");svg.setAttribute("aria-hidden","true");svg.setAttribute("class","housing-icon");path.setAttribute("d",paths[name]||paths.receipt);svg.append(path);return svg;
    }
    function mount(result,controller,getAnswers,language,notify,busy){
        const c=copy[language]||copy.ru, host=node("section",undefined,"journey-auto-housing");host.dataset.flowAt=String(root.JSGJourneyNext?.flow.housing??3);
        const design=designCopy[language]||designCopy.ru;
        host.dataset.housingCurrencyRoot="";host.setAttribute("aria-label",c.title);
        const facts=result.querySelector(".route-facts")?.closest("details");
        if(facts){facts.classList.add("housing-answers");const summary=facts.querySelector("summary"),label=node("span",summary.textContent);label.append(node("small",design.answers));summary.replaceChildren(icon("receipt"),label);}
        const cards=node("div",undefined,"journey-housing-cards"),total=node("section",undefined,"journey-housing-total");host.append(cards,total);
        const details=node("details"),summary=node("summary",c.basis);details.append(summary,node("p",c.method),node("p",c.movingNote),node("p",c.note));
        for(const [title,url]of [[c.moveSource,source],[c.feesSource,"guide.html#rental-help"]]){const a=node("a",title);a.href=url;a.target="_blank";a.rel="noopener noreferrer";details.append(a);}
        details.append(node("p",c.legacy));details.className="housing-method";host.append(details);
        const future=result.querySelector(".flow-future");
        // Every editor in this old wrapper belongs to Next stage now. Keeping its
        // outer frame on Housing would display an empty college/university box.
        future.dataset.flowAt=root.JSGJourneyNext?"2 3":"2";future.after(host);
        const report=node("details",undefined,"journey-housing-report"),reportBody=node("div");report.append(node("summary",c.grand),reportBody);result.querySelector("#route-overview").append(report);
        result.querySelectorAll(".journey-home").forEach(el=>el.remove());
        const expenses=result.querySelector("[data-flow-expenses]");expenses.dataset.flowAt=String(root.JSGJourneyNext?.flow.plan??4);expenses.open=false;
        expenses.querySelector("summary").textContent=({ru:"Уточнить обучение, перелёт и остальные расходы",en:"Refine tuition, flights and other costs",jp:"学費・航空券・その他の費用を調整"})[language];
        const guide=result.querySelector("[data-flow-housing]");if(guide)guide.remove();
        for(const name of ["residenceCity","housing","rent","setup"]){const label=result.querySelector(`.study-config [name="${name}"]`)?.closest("label");if(label)label.hidden=true;}
        // The remaining second-stage fields are tuition/exam estimates, not housing questions.
        const costs=result.querySelector(".continuation-costs");if(costs){costs.dataset.flowAt="2";for(const key of ["rent","living"]){const label=costs.querySelector(`[name="continuation-${key}"]`)?.closest("label");if(label)label.hidden=true;}}
        if(costs){
            const text=({ru:"Дополнительно: экзамены и документы, ¥ (без жилья и переезда)",en:"Extra exams and documents, ¥ (excluding housing and moving)",jp:"追加の試験・書類費（円、住居・引越しを除く）"})[language];
            const input=costs.querySelector('[name="continuation-transition"]');input.closest("label").firstChild.textContent=text;
            costs.querySelector(":scope > p").textContent=c.legacy;
            const confirm=node("button",({ru:"Подтвердить дополнительные расходы без переезда",en:"Confirm extras exclude moving",jp:"引越しを除く追加費用を確認"})[language],"btn btn-secondary");confirm.type="button";confirm.dataset.housingConfirmExtras="";input.after(confirm);
            confirm.addEventListener("click",()=>{if(busy())return;input.dispatchEvent(new Event("change",{bubbles:true}));});
        }
        let signature="";
        function update(){
            const answers={...getAnswers(),studyPlan:controller.state()},value=root.JSGJourneyPlan.calculate(answers);
            if(!value)return;
            const budget=result.querySelector(".study-budget");if(budget)root.JSGRouteBudget.render(budget,value.budget,language);
            const confirm=result.querySelector('[data-housing-confirm-extras]');if(confirm){confirm.hidden=answers.studyPlan.continuation?.transitionScope==="exams";confirm.disabled=busy();}
            const sig=JSON.stringify([value.housing,busy(),value.path?.gapMonths]);if(sig===signature)return;signature=sig;cards.replaceChildren();
            const money=n=>new Intl.NumberFormat(language==="jp"?"ja-JP":language==="en"?"en-US":"ru-RU",{style:"currency",currency:"JPY",maximumFractionDigits:0}).format(n);
            const convert=(amount,caption)=>{
                const button=node("button",design.convert,"housing-convert");button.type="button";button.disabled=busy();button.dataset.yen=amount;
                button.setAttribute("aria-label",`${caption}: ${money(amount)} — ${design.convert}`);
                button.addEventListener("click",()=>{if(!busy())root.dispatchEvent(new CustomEvent("jsg:convert-yen",{detail:{text:`${amount} JPY`,trigger:button}}));});return button;
            };
            for(const h of value.housing){
                const article=node("article",undefined,"journey-housing-card");article.dataset.housingStage=h.key;
                article.dataset.housingCity=h.city;
                const index=value.housing.indexOf(h)+1,header=node("header",undefined,"housing-stage-header"),heading=node("div",undefined,"housing-stage-heading");
                heading.append(node("h4",`${c.names[["first","second","work"].indexOf(h.key)]} — ${root.JSGGuideCatalog.cityLabel(h.city,language)}`),node("p",`${h.start||c.pending} → ${h.end||"—"} · ${h.months} ${c.months}`,"journey-period"));
                const number=node("span",String(index).padStart(2,"0"),"housing-stage-number");number.setAttribute("aria-hidden","true");header.append(number,heading,node("span",`${design.stage} ${index}`,"housing-stage-badge"));article.append(header);
                const label=node("label",c.type,"housing-type"),select=node("select");select.dataset.housingType=h.key;
                for(const [i,type]of ["dorm","share","apartment"].entries())select.add(new Option(c.types[i],type));select.value=h.type;select.disabled=busy();label.append(select);article.append(label);
                if(h.rentBasis==="osaka-dorm-plan"){const note=node("p",osakaDorm.label[language],"work-note housing-rent-note");note.dataset.housingRentNote="";article.append(note);}
                select.addEventListener("change",()=>{if(busy())return;const latest=root.JSGJourneyPlan.normalize(getAnswers().journeyPlan);latest[h.key]={...latest[h.key],housing:select.value};notify(latest,c.title);update();host.querySelector(`[data-housing-type="${h.key}"]`)?.focus({preventScroll:true});});
                const columns=node("div",undefined,"housing-cost-columns");
                for(const keys of [["rent","utilities","management","monthly"],["setup","upfront","renewal","total"]]){
                    const dl=node("dl",undefined,"housing-breakdown");
                    for(const key of keys){
                        const row=node("div",undefined,`housing-cost-row${["monthly","total"].includes(key)?" housing-cost-highlight":""}`);row.dataset.housingCost=key;
                        const term=node("dt"),amount=node("dd");term.append(icon(({rent:"home",monthly:"calculator",total:"flower"})[key]||key),node("span",c[key]));
                        amount.append(node("strong",money(h[key]),"housing-money"));if(!["monthly","total"].includes(key))amount.append(convert(h[key],c[key]));
                        row.append(term,amount);dl.append(row);
                    }
                    columns.append(dl);
                }
                article.append(columns);
                const basis=({ru:h.example?"Пример оператора, в том числе цена «от»; не подтверждённый тариф твоего общежития.":`${h.regional?"Региональный":"Общенациональный"} ориентир JASSO 2023 + плановый коэффициент типа жилья.`,en:h.example?"Operator example, possibly a starting rate; not your dormitory's confirmed quote.":`${h.regional?"Regional":"National"} JASSO 2023 reference with a planning factor.`,jp:h.example?"事業者の例・最低表示料金の場合があります。選択した寮の確定料金ではありません。":`JASSO 2023の${h.regional?"地域":"全国"}値＋計画係数。`})[language];
                const sources=node("details",undefined,"housing-stage-source");sources.append(node("summary",c.basis),node("p",`${h.rentBasis==="osaka-dorm-plan"?osakaDorm.basis[language]:basis} · ${h.checked}`,"work-note"));
                const a=node("a",c.source);a.href=h.source;a.target="_blank";a.rel="noopener noreferrer";sources.append(a);article.append(sources);
                cards.append(article);
                if(h.moving){
                    const move=node("section",undefined,"housing-moving"),description=node("div",undefined,"housing-moving-copy");move.dataset.housingMove=h.key;
                    const from=value.transitions.find(t=>t.stage===h.key)?.from||"";
                    description.append(node("h4",`${c.move}: ${h.moving.total?`${root.JSGGuideCatalog.cityLabel(from,language)} → ${root.JSGGuideCatalog.cityLabel(h.city,language)}`:c.noMove}`));
                    if(h.moving.total)description.append(node("p",`${c.shipment}: ${money(h.moving.shipment)} + ${c.ticket}: ${money(h.moving.ticket)}`));
                    move.append(icon("truck"),description);
                    if(h.moving.total){const price=node("div",undefined,"housing-moving-amount");price.append(node("strong",money(h.moving.total)),convert(h.moving.total,c.move));move.append(price);}
                    cards.append(move);
                }
                if(h.key==="work"){
                    const workNote=node("div",undefined,"housing-work-note");workNote.append(node("p",c.work,"work-note"));const extra=node("details");extra.append(node("summary",c.adjust));const buffer=node("label",c.period),input=node("select");input.dataset.housingBuffer="";
                    for(const n of [1,3,6,12,24])input.add(new Option(`${n} ${c.months}`,n));input.value=h.months;input.disabled=busy();buffer.append(input);extra.append(buffer);workNote.append(extra);cards.append(workNote);
                    input.addEventListener("change",()=>{if(busy())return;const latest=root.JSGJourneyPlan.normalize(getAnswers().journeyPlan);latest.work.months=Number(input.value);notify(latest,c.title);update();});
                }
            }
            const incomplete=answers.studyPlan.continuation?.enabled&&!value.housing.some(h=>h.key==="second")||answers.careerPlan?.enabled&&!value.housing.some(h=>h.key==="work");
            if(incomplete)cards.append(node("p",c.missing));
            const gap=value.path?.status==="ready"?value.path.gapMonths*value.housing[0].monthly:0;
            if(gap)cards.append(node("p",`${c.gap}: ${value.path.gapMonths} ${c.months} · ${money(gap)}`));
            const totalAmount=value.housing.reduce((sum,h)=>sum+h.total+(h.moving?.total||0),0)+gap;
            total.replaceChildren();const totalTop=node("div",undefined,"housing-total-top"),totalCopy=node("div");totalCopy.append(node("h4",design.housing),node("p",c.formula));totalTop.append(icon("calculator"),totalCopy);
            const totalPrice=node("div",undefined,"housing-total-price");totalPrice.append(node("strong",value.overlap?root.JSGJourneyPlan.copy[language].overlap:`${incomplete||!value.datesReady?"≈ ":""}${money(totalAmount)}`));if(!value.overlap)totalPrice.append(convert(totalAmount,design.housing));totalTop.append(totalPrice);
            const warning=node("aside",undefined,"housing-estimate-note"),warningCopy=node("div");warningCopy.append(node("strong",design.estimate),node("p",design.caution),node("small",c.note));warning.append(icon("info"),warningCopy);total.append(totalTop,warning);
            const receipt=cards.cloneNode(true);receipt.querySelectorAll("label,details,button").forEach(el=>el.remove());
            reportBody.replaceChildren(node("p",c.note),receipt,total.cloneNode(true),node("p",c.formula));
            reportBody.querySelectorAll("button").forEach(el=>el.remove());
        }
        update();return {update,element:host};
    }
    for(const language of ["ru","en","jp"])root.JSGJourneyPlan.copy[language].hints[3]=copy[language].intro;
    root.JSGJourneyHousing=Object.freeze({duration,moving,stage,project,mount,copy});
})(globalThis);
