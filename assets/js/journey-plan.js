/* Study → further study → work. Extra costs are added once to the existing study models. */
(function(root){
    "use strict";
    const number=value=>["number","string"].includes(typeof value)&&String(value).trim()!==""&&Number.isSafeInteger(Number(value))&&Number(value)>=0&&Number(value)<=100000000?Number(value):null;
    const month=value=>typeof value==="string"&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(value);
    const index=value=>Number(value.slice(0,4))*12+Number(value.slice(5))-1;
    const addMonths=(value,n)=>{if(!month(value))return null;const i=index(value)+n,result=`${Math.floor(i/12)}-${String(i%12+1).padStart(2,"0")}`;return month(result)?result:null;};
    const cities=()=>[...new Set([...root.JSGHousingData.cities,...root.JSGStudyPlan.schools(root.JSGGuideCatalog).flatMap(root.JSGStudyPlan.cities)])].sort();
    const city=value=>cities().find(item=>item.toLowerCase()===String(value||"").toLowerCase())||"";
    const types=["dorm","share","apartment","other"];
    const copy={
        ru:{steps:["Учебное заведение","Сроки учёбы","Учёба и работа","Жильё и переезды","Мой план"],hints:["Выбери первый учебный этап своего пути.","Укажи срок и начало обучения. Без дат общий календарь останется предварительным.","Вот что ты уже выбрал. Добавь следующую учёбу или работу, если планируешь продолжить путь в Японии.","Для каждого этапа отдельно проверь жильё, расходы на жизнь и переезд. Город проживания не меняет выбранное учебное заведение.","Все выбранные этапы, сроки и расходы собраны вместе. Неизвестные суммы отмечены отдельно."],next:["К срокам →","Уточнить следующий шаг →","К жилью и переездам →","Посмотреть весь план →"],path:"Выбранный путь",optional:"Следующий шаг — по твоему выбору",later:"Продолжение пока не добавлено. Можно закончить план на текущей учёбе.",home:"Где жить",follow:"В городе этого этапа",housing:"Тип жилья",types:["Общежитие","Шэрхаус","Квартира","Другое"],first:"Первый учебный этап · жильё и расходы",second:"Следующая учёба · жильё и переезд",work:"После учёбы · жизнь и работа",workCity:"Город поиска работы",start:"Начало жизни после учёбы",auto:"Сразу после последней учёбы",months:"На сколько месяцев считать жизнь после учёбы",unit:"мес.",rent:"Аренда в месяц, ¥",living:"Жизнь без аренды в месяц, ¥",setup:"Въезд, депозит и обустройство, ¥",moving:"Дорога и перевозка вещей, ¥",unknown:"Уточнить",same:"Город не меняется. Если меняешь жильё, всё равно укажи расходы на переезд и въезд; если их нет — 0.",different:"Переезд между городами: ",note:"Это твой финансовый сценарий, не стоимость конкретной квартиры. В обустройство включи депозит, комиссию, мебель и другие разовые платежи; аренду считай только помесячно. В жизнь без аренды включи коммунальные платежи, страховку и дорогу на учёбу/работу. Не учитывай один расход дважды.",transitionNote:"Поле «Экзамены, подача и переход» ниже сохраняет прежние суммы. Если переезд или въезд уже включён туда, здесь укажи 0. Иначе внеси их отдельно.",workNote:"Считаем выбранный период жизни после учёбы, не гарантированное трудоустройство и не срок рабочей визы. Доход будущей работы не вычитается. Пауза до этого этапа считается по месячным расходам последнего учебного этапа; право оставаться в Японии нужно проверить отдельно.",sources:"Гид: жильё и договор аренды ↗",budgetNote:"В итог входят выбранная учёба, жильё, жизнь, паузы и переходы между этапами. Жизнь после учёбы учитывается только на указанный срок; будущая зарплата не вычитается. Цены, наборы и право на пребывание требуют отдельной проверки.",total:"На весь выбранный путь",additional:"Переезды и жизнь после учёбы",gap:"Пауза после учёбы",overlap:"Начало следующего этапа раньше окончания предыдущего. Исправь даты.",dates:"Уточни даты этапов: паузы и общий срок пока не рассчитаны.",field:"Выбери сферу будущей работы или отключи рабочий этап.",location:"Выбери рекомендуемый город работы. Если подходящих рекомендаций нет, можно вернуться к этому этапу позже.",secondRequired:"Выбери учебное заведение следующего этапа или отключи его.",costs:"Проверь выделенные суммы и даты.",review:"Уточнить жильё и переезды",profession:"Учёба и будущая профессия",rule:"Для статуса 技術・人文知識・国際業務 («гидзинкоку») проверяют содержание работы и связь с образованием либо другим допустимым основанием. Например, профильная IT-программа → разработка ПО — связанный путь, но диплом сам по себе не гарантирует статус.",ruleMore:"Для выпускников вузов связь специальности и работы оценивают гибче; для японских профессиональных колледжей обычно важна более тесная связь с пройденной программой. Для отдельных признанных программ есть исключения. Правило «только одна профессия навсегда» неверно: требования зависят от статуса и основания. Языковая школа не заменяет профессиональное образование. Выбранная сфера — пожелание, а не проверка права на работу.",guide:"Гид: рабочие статусы",afterSchool:"Что после языковой школы?",official:"ISA: связь образования и работы ↗",checked:"Проверено по официальным источникам: 22.10.2026",selectedWork:"Выбранная деятельность",budgetPeriod:"Период расчёта",notJob:"План жизни после учёбы, не дата гарантированного трудоустройства",save:"План жизни и переездов изменён. Сохрани маршрут в кабинет."},
        en:{steps:["Institution","Study dates","Study and work","Housing and moves","My plan"],hints:["Choose the first study stage.","Set study duration and start. Without dates, the combined timeline stays provisional.","These are your choices. Add further study or work if you want to continue in Japan.","Check housing, living costs and moves separately for each stage. A home city does not change your institution.","All selected stages, dates and costs together. Unknown costs are marked."],next:["Study dates →","Choose the next stage →","Housing and moves →","View the whole plan →"],path:"Your selected path",optional:"Choose what comes next",later:"No next stage added. You can finish your plan with the current study stage.",home:"Where to live",follow:"In this stage’s city",housing:"Housing type",types:["Dormitory","Share house","Apartment","Other"],first:"First study stage · housing and costs",second:"Further study · housing and move",work:"After study · living and work",workCity:"Job-search city",start:"Start of post-study living",auto:"Immediately after the last study stage",months:"Months of post-study living to budget for",unit:"months",rent:"Monthly rent, JPY",living:"Monthly living costs excluding rent, JPY",setup:"Move-in fees, deposit and setup, JPY",moving:"Travel and moving belongings, JPY",unknown:"Confirm amount",same:"Same city. If changing accommodation, enter moving and move-in costs; enter 0 only if none.",different:"Moving between cities: ",note:"Your budget scenario, not a property quote. Setup includes deposit, agent fees and furniture; rent is counted monthly only. Include utilities, insurance and commuting in living costs. Do not count a cost twice.",transitionNote:"Existing exams/application/transition costs are preserved below. If they already include moving or setup, enter 0 here; otherwise enter those costs separately.",workNote:"This covers a chosen period of post-study living, not guaranteed employment or a work status duration. No future salary is deducted. Gaps use the last study stage’s monthly living costs; residence rights need a separate check.",sources:"Guide: housing and rental contracts ↗",budgetNote:"The total includes selected study stages, housing, living, gaps and transitions. Post-study living covers only the selected period. Future salary is not deducted. Confirm prices, intakes and residence rights separately.",total:"For the entire selected path",additional:"Moves and post-study living",gap:"Gap after study",overlap:"The next stage starts before the previous stage ends. Correct the dates.",dates:"Confirm stage dates: gaps and total duration are not calculated yet.",field:"Choose a work field or disable the work stage.",location:"Choose a recommended work city. If there is no suitable recommendation, return to this stage later.",secondRequired:"Choose the next institution or disable that stage.",costs:"Check the highlighted amounts and dates.",review:"Review housing and moves",profession:"Study and future work",rule:"For Engineer/Specialist in Humanities/International Services (技術・人文知識・国際業務), actual duties and their relationship to education or another accepted basis matter. IT studies → software development is a related example, not a guarantee of status.",ruleMore:"University graduates are assessed more flexibly; Japanese vocational graduates generally need a closer link to their programme. Some accredited programmes have exceptions. It is not a rule of one occupation forever: criteria depend on status and basis. Language school is not professional education. Your chosen field is an intention, not an eligibility decision.",guide:"Guide: work statuses",afterSchool:"After language school",official:"ISA: study and work relevance ↗",checked:"Official sources checked: 22 Oct 2026",selectedWork:"Selected activity",budgetPeriod:"Budget period",notJob:"Post-study living plan, not a guaranteed job start",save:"Living and moving plan changed. Save the route to your account."},
        jp:{steps:["教育機関","留学期間","進学・就職","住居・引越し","マイプラン"],hints:["最初の留学先を選びましょう。","期間と開始月を選択。未定なら全体日程は仮の計画です。","選んだ内容を確認し、希望する場合は進学・就職を追加。","各段階の住居・生活費・引越し費用を確認。居住地を変えても学校は変わりません。","選択した段階・日程・費用の一覧。不明額は別に表示します。"],next:["留学期間へ →","次の段階を選ぶ →","住居・引越しへ →","全プランを見る →"],path:"選択したルート",optional:"次の段階を選択",later:"次の段階は未追加。この留学だけで保存することもできます。",home:"住む都市",follow:"この段階と同じ都市",housing:"住居形態",types:["寮","シェアハウス","アパート","その他"],first:"第1留学段階・住居と費用",second:"進学・住居と引越し",work:"卒業後・生活と就職",workCity:"就職希望都市",start:"卒業後の生活開始月",auto:"最後の留学段階の直後",months:"卒業後の生活費を計算する月数",unit:"か月",rent:"月額家賃（円）",living:"家賃以外の月額生活費（円）",setup:"入居費・敷金・生活準備（円）",moving:"移動・荷物の運送（円）",unknown:"要確認",same:"同じ都市でも住居変更には費用がかかる場合があります。不要な項目のみ0を入力。",different:"都市間の引越し：",note:"物件見積ではなく計画用です。初期費用には敷金・仲介料・家具を、生活費には光熱費・保険・通学通勤費を含め、二重計上しないでください。",transitionNote:"既存の試験・出願・移行費用は保持します。引越し・入居費が既に含まれていればここは0、含まれなければ別途入力。",workNote:"選んだ期間の卒業後生活費で、就職や在留期間の保証ではありません。将来の給与は控除しません。空白期間は最後の留学段階の月額生活費で計算。在留条件は別途確認。",sources:"ガイド：住居・賃貸契約 ↗",budgetNote:"留学・住居・生活・空白期間・移行費を合計。卒業後は指定期間のみ計上し、将来の給与は差し引きません。料金・募集・在留資格は別途確認してください。",total:"選択した全ルート",additional:"引越し・卒業後の生活費",gap:"留学後の空白期間",overlap:"次の開始が前段階の終了より早くなっています。日程を修正。",dates:"日程を確認してください。空白期間と全期間は未計算です。",field:"就職分野を選ぶか、就職段階を無効にしてください。",location:"推奨都市を選択。候補がなければ後でこの段階を追加できます。",secondRequired:"次の教育機関を選ぶか、進学段階を無効にしてください。",costs:"金額・日付を確認してください。",review:"住居・引越しを確認",profession:"学んだ分野と仕事",rule:"「技術・人文知識・国際業務」では業務内容と学歴などの基準を確認します。IT専攻からソフト開発は関連する例ですが、卒業だけで許可されるわけではありません。",ruleMore:"大学卒は関連性を柔軟に判断し、専門学校卒は原則として履修内容との関連性を重視します。一部の認定課程には特例があります。「一生一つの職種だけ」という規則ではなく、資格や根拠で条件が異なります。日本語学校は専門教育の代わりになりません。希望分野の選択は資格審査ではありません。",guide:"ガイド：就労資格",afterSchool:"日本語学校の後",official:"ISA：専攻と業務の関連性 ↗",checked:"公式出典確認：2026年10月22日",selectedWork:"希望する業務",budgetPeriod:"試算期間",notJob:"卒業後の生活計画・就職日の保証ではありません",save:"住居・引越しプランを変更。アカウントに保存してください。"}
    };
    function normalize(value){
        const home=(v,work=false)=>({city:city(v?.city),housing:types.includes(v?.housing)?v.housing:work?"apartment":"dorm",moving:number(v?.moving),setup:number(v?.setup),...(work?{start:month(v?.start)?v.start:"",months:[1,3,6,12,24].includes(Number(v?.months))?Number(v.months):3,rent:number(v?.rent),living:number(v?.living)}:{})});
        return {version:2,first:{housing:types.includes(value?.first?.housing)?value.first.housing:""},second:home(value?.second),work:home(value?.work,true)};
    }
    function calculate(answers){
        if(answers?.goal!=="study"||!answers.studyPlan?.confirmed)return null;
        const projected=root.JSGJourneyHousing?.project(answers);
        const first=projected?.first||answers.studyPlan,school=root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s=>s.id===first.school);
        const budget=school&&root.JSGRouteBudget.calculate(first,school),path=root.JSGStudyContinuation.calculate(first);
        if(!budget)return null;
        const state=normalize(answers.journeyPlan),career=root.JSGStudyCareer.normalize(answers.careerPlan),hasSecond=Boolean(path);
        const last=hasSecond?first.continuation:first,lastEnd=hasSecond?path.end:budget.end;
        const homes=projected?.stages||[],secondHousing=homes.find(h=>h.key==="second"),workHousing=homes.find(h=>h.key==="work");
        if(projected){
            state.second.city="";state.work.city="";state.work.start="";
            state.second.moving=secondHousing?.moving?.total??null;state.second.setup=secondHousing?secondHousing.setup+secondHousing.renewal:null;
            state.work.moving=workHousing?.moving?.total??null;state.work.setup=workHousing?workHousing.setup+workHousing.renewal:null;
            state.work.rent=workHousing?workHousing.rent+workHousing.management:null;state.work.living=workHousing?56000+workHousing.utilities:null;
        }
        const firstHome=projected?first.city:first.residenceCity||first.city,secondHome=projected?first.continuation?.city:state.second.city||first.continuation?.city;
        const workCity=city(career.city),workHome=projected?workCity:state.work.city||workCity;
        const missing=[],lines=[],transitions=[];
        let datesReady=Boolean(!hasSecond&&!career.enabled||budget.dateKnown&&(!path||path.status==="ready")),overlap=path?.status==="overlap";
        const add=(key,value,group,stage)=>{lines.push({key,low:value,high:value,group,stage});if(value===null)missing.push({key,stage});};
        if(hasSecond){
            add("moving",state.second.moving,"arrival","second");add("setup",state.second.setup,"arrival","second");
            transitions.push({from:firstHome,to:secondHome,start:first.continuation.start,moving:state.second.moving,setup:state.second.setup,stage:"second"});
        }
        let work=null;
        if(career.enabled){
            const start=state.work.start||lastEnd,end=addMonths(start,state.work.months);
            const gapMonths=month(start)&&month(lastEnd)?index(start)-index(lastEnd):null;
            overlap ||= gapMonths!==null&&gapMonths<0;
            datesReady &&= gapMonths!==null&&gapMonths>=0&&Boolean(end)&&Boolean(workCity);
            if(!workCity)missing.push({key:"location",stage:"work"});
            if(career.regions.field==="undecided")missing.push({key:"field",stage:"work"});
            add("rent",state.work.rent===null?null:state.work.rent*state.work.months,"rent","work");
            add("living",state.work.living===null?null:state.work.living*state.work.months,"living","work");
            add("moving",state.work.moving,"arrival","work");add("setup",state.work.setup,"arrival","work");
            const monthly=hasSecond?path.monthly:budget.monthly;
            const gap=gapMonths===0?0:gapMonths>0&&monthly!==null&&monthly!==undefined?monthly*gapMonths:null;
            if(gapMonths!==0)add("gap",gap,"gap","work");
            work={...state.work,start,end,gapMonths,gap,city:workCity,home:workHome};
            transitions.push({from:hasSecond?secondHome:firstHome,to:workHome,start,moving:state.work.moving,setup:state.work.setup,stage:"work"});
        }
        if(!datesReady)missing.push({key:overlap?"overlap":"dates"});
        const extraBase=lines.reduce((sum,line)=>sum+(line.high??0),0),reserve=Math.ceil(extraBase*Number(first.reserve)/100);
        const studyTotal=path?.status==="ready"?path.total:budget.total,studyLow=path?.status==="ready"?path.totalLow:budget.totalLow;
        const knownTotal=studyTotal+extraBase+reserve,knownLow=studyLow+extraBase+reserve;
        const complete=Boolean((path?path.status==="ready"&&path.complete:budget.complete)&&!missing.length);
        const fundingGap=complete&&number(first.funds)!==null?Math.max(0,knownTotal-number(first.funds)):null;
        return {version:2,state,budget,path,work,housing:homes,lines,transitions,missing,datesReady,overlap,complete,extraBase,reserve,knownTotal,knownLow,fundingGap,monthlySavings:fundingGap!==null&&budget.monthsLeft?Math.ceil(fundingGap/budget.monthsLeft):null,total:datesReady?knownTotal:null,totalLow:datesReady?knownLow:null,start:first.start,end:work?.end||lastEnd,months:month(first.start)&&month(work?.end||lastEnd)?index(work?.end||lastEnd)-index(first.start):null};
    }
    const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
    const link=(title,url)=>{const a=node("a",title);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;};
    const answerCopy={
        ru:{language:"Языковая школа",college:"Колледж",university:"Университет",work:"Работа",city:"Город",start:"Начало учёбы",end:"Окончание учёбы",workStart:"Ориентировочное начало работы",buffer:"Период расчёта жилья после учёбы",pending:"Дата ещё не выбрана",unknownCity:"Город ещё не выбран",note:"Это плановые даты: поступление, выпуск и начало работы нужно подтвердить. Период расчёта жилья не означает дату окончания работы."},
        en:{language:"Language school",college:"College",university:"University",work:"Work",city:"City",start:"Study starts",end:"Study ends",workStart:"Estimated work start",buffer:"Post-study housing budget period",pending:"Date not chosen yet",unknownCity:"City not chosen yet",note:"Planned dates: confirm admission, graduation and employment separately. The housing budget period is not an employment end date."},
        jp:{language:"日本語学校",college:"専門学校",university:"大学",work:"仕事",city:"都市",start:"学習開始",end:"学習終了",workStart:"就職開始の目安",buffer:"卒業後の住居費計算期間",pending:"日程未定",unknownCity:"都市未選択",note:"計画上の日程です。入学・卒業・就職は別途確認してください。住居費の計算期間は雇用終了日ではありません。"}
    };
    function itinerary(answers){
        const value=calculate(answers);if(!value)return [];
        const first=answers.studyPlan,schools=root.JSGStudyPlan.schools(root.JSGGuideCatalog),items=[];
        const school=schools.find(s=>s.id===first.school);
        if(school)items.push({key:"first",type:school.type,title:root.JSGGuideCatalog.campusName(school,first.city),city:first.city,start:first.start,end:value.budget.end,months:value.budget.months||first.months});
        if(value.path){
            const next=root.JSGStudyContinuation.normalize(first.continuation,first),institution=schools.find(s=>s.id===next.school);
            if(institution)items.push({key:"second",type:next.type,title:root.JSGGuideCatalog.campusName(institution,next.city),city:next.city,start:next.start,end:addMonths(next.start,next.months),months:next.months});
        }
        if(value.work)items.push({key:"work",type:"work",city:value.work.city,start:value.work.start,end:null,bufferEnd:value.work.end,months:value.work.months});
        return items;
    }
    function mount(result,controller,getAnswers,language,notify,busy=()=>false){
        if(getAnswers().goal!=="study"||!controller)return null;
        const c=copy[language]||copy.ru;let state=normalize(getAnswers().journeyPlan);
        const future=result.querySelector(".flow-future"),career=result.querySelector("#study-career"),continuation=result.querySelector(".study-continuation");
        const path=node("section",undefined,"journey-path");path.append(node("h3",c.path));const list=node("ol");path.append(list);
        const answersOnly=Boolean(root.JSGJourneyHousing),a=answerCopy[language]||answerCopy.ru;
        if(answersOnly){path.dataset.answerItinerary="";result.querySelector(".route-facts").closest("details").append(path);}
        else{path.dataset.flowAt="2";future.before(path);}
        const legal=node("aside",undefined,"journey-profession");legal.append(node("h4",c.profession),node("p",c.rule));
        const more=node("details");more.append(node("summary",c.guide),node("p",c.ruleMore));const links=node("div",undefined,"work-links");links.append(link(c.guide,"guide.html#visa-work"),link(c.afterSchool,"guide.html#after-school"),link(c.official,"https://www.moj.go.jp/isa/applications/resources/nyukan_nyukan69.html"));more.append(links,node("small",c.checked));legal.append(more);career.querySelector(".career-content").prepend(legal);
        const work=node("section",undefined,"journey-home journey-work-home");work.dataset.flowAt="3";work.append(node("h3",c.work));future.after(work);
        const second=node("section",undefined,"journey-home");second.append(node("h4",c.second));continuation?.querySelector(".continuation-costs").prepend(second);
        const entries=[];
        function field(host,stage,key,options){
            const label=node("label",c[key]||key),input=node(options?"select":"input");input.dataset.journeyField=`${stage}.${key}`;
            if(options)for(const [value,title]of options)input.add(new Option(title,value));
            else{input.type=key==="start"?"month":"number";input.min=key==="start"?"2000-01":"0";input.max=key==="start"?"2099-12":"100000000";if(key!=="start"){input.step="1";input.inputMode="numeric";}input.placeholder=c.unknown;}
            label.append(input);host.append(label);entries.push({stage,key,input});
            input.addEventListener("change",()=>{if(busy())return;const value=input.value;
                state=normalize(getAnswers().journeyPlan);
                state[stage][key]=["rent","living","moving","setup","months"].includes(key)?number(value):value;
                if(key==="city"||key==="housing"){
                    state[stage].setup=null;state[stage].moving=null;
                    if(stage==="work")state.work.rent=null;
                    else {state.work.moving=null;const rent=continuation.querySelector('[name="continuation-rent"]');rent.value="";rent.dispatchEvent(new Event("change",{bubbles:true}));}
                }
                notify(normalize(state),c.save);update();
            });return input;
        }
        const cityOptions=[["",c.follow],...cities().map(name=>[name,root.JSGGuideCatalog.cityLabel(name,language)])];
        for(const [host,stage]of [[second,"second"],[work,"work"]]){
            const fields=node("div",undefined,"study-fields");host.append(fields);
            const home=field(fields,stage,"city",cityOptions);home.parentElement.firstChild.textContent=c.home;
            field(fields,stage,"housing",types.map((type,i)=>[type,c.types[i]]));
            if(stage==="work"){
                const start=field(fields,stage,"start");const hint=node("small",c.auto);start.after(hint);
                field(fields,stage,"months",[1,3,6,12,24].map(n=>[n,`${n} ${c.unit}`]));
                field(fields,stage,"rent");field(fields,stage,"living");
            }
            field(fields,stage,"moving");field(fields,stage,"setup");
            const route=node("p",undefined,"journey-move");route.dataset.journeyMove=stage;host.append(route,node("p",c.note,"work-note"));
            host.append(node("p",stage==="second"?c.transitionNote:c.workNote,"work-note"),link(c.sources,"guide.html#rental-help"));
        }
        const summary=node("p",undefined,"journey-period");work.prepend(summary);
        let signature="";
        function update(){
            const answers=getAnswers(),first=controller.state(),value=calculate({...answers,studyPlan:first});state=normalize(answers.journeyPlan);
            const enabled=Boolean(answers.careerPlan?.enabled);work.hidden=!enabled;second.hidden=!value?.path;
            for(const {stage,key,input}of entries){input.disabled=busy();if(document.activeElement!==input&&(input.value===""||input.checkValidity()))input.value=state[stage][key]??"";input.setAttribute("aria-invalid",String(input.value!==""&&!input.checkValidity()));}
            for(const transition of value?.transitions||[]){const el=result.querySelector(`[data-journey-move="${transition.stage}"]`);if(el)el.textContent=transition.from===transition.to?c.same:`${c.different}${transition.from||"—"} → ${transition.to||"—"}`;}
            summary.textContent=value?.work?`${c.workCity}: ${root.JSGGuideCatalog.cityLabel(value.work.city,language)||"—"} · ${c.budgetPeriod}: ${value.work.start||"—"} → ${value.work.end||"—"} · ${value.work.months} ${c.unit}`:"";
            const nextSignature=JSON.stringify([first,answers.careerPlan,state]);if(signature!==nextSignature){signature=nextSignature;list.replaceChildren();
                if(answersOnly){
                    const date=value=>month(value)?new Intl.DateTimeFormat(language==="jp"?"ja-JP":language==="en"?"en-US":"ru-RU",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(`${value}-01T12:00:00Z`)):a.pending;
                    const stages=itinerary({...answers,studyPlan:first});path.hidden=!stages.length;
                    for(const item of stages){
                        const li=node("li");li.dataset.answerStage=item.key;
                        const title=item.type==="work"?root.JSGRouteLanguages.workLabel(answers.careerPlan.regions,language)||a.work:item.title;
                        li.append(node("small",a[item.type]),node("strong",title),node("span",`${a.city}: ${root.JSGGuideCatalog.cityLabel(item.city,language)||a.unknownCity}`));
                        if(item.type==="work"){
                            li.append(node("span",`${a.workStart}: ${date(item.start)}`));
                            if(item.start&&item.bufferEnd)li.append(node("small",`${a.buffer}: ${date(item.start)} → ${date(item.bufferEnd)} · ${item.months} ${c.unit}`));
                        }else li.append(node("span",`${a.start}: ${date(item.start)}`),node("span",`${a.end}: ${date(item.end)} · ${item.months} ${c.unit}`));
                        list.append(li);
                    }
                    let note=path.querySelector(".journey-answer-note");if(!note){note=node("p",a.note,"journey-answer-note work-note");path.append(note);}
                    return;
                }
                const add=(title,context)=>{const li=node("li");li.append(node("strong",title),node("span",context));list.append(li);};
                const school=root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s=>s.id===first.school);
                if(school)add(root.JSGGuideCatalog.campusName(school,first.city),`${first.city} · ${first.start||"—"} → ${value?.budget.end||"—"} · ${first.months} ${c.unit}`);
                if(value?.path){const next=first.continuation,s=root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s=>s.id===next.school);add(s?root.JSGGuideCatalog.campusName(s,next.city):c.secondRequired,`${next.city||"—"} · ${next.start||"—"} → ${value.path.end||"—"} · ${next.months} ${c.unit}`);}
                if(enabled)add(root.JSGRouteLanguages.workLabel(answers.careerPlan.regions,language)||c.work,`${root.JSGGuideCatalog.cityLabel(city(answers.careerPlan.city),language)||"—"} · ${c.notJob}`);
                if(!value?.path&&!enabled)add(c.optional,c.later);
            }
        }
        update();
        const automatic=root.JSGJourneyHousing?.mount(result,controller,getAnswers,language,notify,busy);
        return {update(){update();automatic?.update();root.JSGJourneyNext?.update(result);},element:automatic?.element||work};
    }
    root.JSGJourneyPlan=Object.freeze({normalize,calculate,mount,copy,addMonths,itinerary});
})(globalThis);
