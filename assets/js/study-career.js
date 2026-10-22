/* Optional career destination; planned study is never a qualification already held. */
(function(root){
    "use strict";
    const copy={
        ru:{title:"Дальше: работа после учёбы",enable:"Добавить рабочий этап в мой маршрут",intro:"Можно запланировать работу после языковой школы, колледжа или университета. Учебные настройки останутся прежними. Выбор здесь — намерение, не подтверждение права на работу.",choice:"Выбрать рабочий путь",change:"Изменить рабочий путь",city:"Где хотелось бы искать работу",any:"Город пока не выбран",field:"Сфера токутэй гино",details:"Требования, вакансии и документы",after:"Ориентир завершения учёбы",unknownDate:"Сначала уточни учебные даты и следующий этап",timing:"Это граница выбранного учебного периода, не дата трудоустройства. Начинай изучать вакансии и готовиться ещё во время учёбы; сроки набора уточняй у компаний и карьерного центра.",planned:"Выбранный колледж или университет — пока план, а не уже полученный диплом. В требованиях учитывается только образование, которое ты указал как имеющееся. Выпуск не гарантирует работу или подходящий статус.",budget:"Сумма выше относится к учебной части маршрута. Поиск работы, жизнь после выпуска и возможный переезд к работодателю пока не рассчитаны; будущая зарплата не вычитается из бюджета.",changeStatus:"Перед началом полной занятости проверь смену статуса «Студент» на подходящий рабочий статус. Если к выпуску работы нет, условия продолжения поиска и пребывания нужно уточнить отдельно — автоматического продления здесь нет.",languageOnly:"Окончание языковой школы само по себе не заменяет профильный диплом, опыт или экзамены рабочего пути. Проверь, что потребуется именно тебе.",partTime:"Подработка во время занятий — отдельный вопрос учебного периода, а не рабочий этап после выпуска.",saved:"Рабочий этап изменён. Сохрани весь маршрут в кабинет.",storage:"Не удалось сохранить в браузере. Сохрани маршрут в кабинет.",summary:"Работа после учёбы",studyMoney:"На учебную часть маршрута",tasks:["Во время учёбы уточнить требования выбранного рабочего пути и план подготовки","Подготовить резюме и искать работодателей до выпуска","Проверить договор и разрешённый статус до начала полной занятости"],sources:"Официально: трудоустройство выпускников",statusSource:"Переход с учёбы на рабочий статус",accountSaved:"Учебный маршрут и подготовка к работе добавлены в кабинет.",chooseSchool:"Сначала выбери школу в учебной части маршрута."},
        en:{title:"Next: work after study",enable:"Add a work stage to my route",intro:"Plan work after language school, vocational college or university without changing your study settings. This is an intention, not confirmation of work eligibility.",choice:"Choose a work route",change:"Change work route",city:"Where would you like to look for work?",any:"City not chosen yet",field:"Specified Skilled Worker field",details:"Requirements, job search and documents",after:"Planned end of study",unknownDate:"Confirm study dates and the next stage first",timing:"This is the boundary of your planned study period, not a job start date. Explore vacancies and prepare while studying; check recruitment timelines with companies and your career centre.",planned:"A selected college or university is a plan, not a degree already earned. Requirements use only the education you entered as currently held. Graduation guarantees neither employment nor a qualifying residence status.",budget:"The amount above covers the study portion of your route. Job hunting, living after graduation and a possible move for work are not calculated; future salary is not deducted from your budget.",changeStatus:"Before full-time employment, check the change from Student to an appropriate work status. If there is no job at graduation, confirm job-search and residence conditions separately; no automatic extension is assumed.",languageOnly:"Completing language school alone does not replace a relevant qualification, experience or work-route tests. Check what your situation requires.",partTime:"Part-time work during classes belongs to the study period, not the post-graduation work stage.",saved:"Work stage changed. Save the whole route to your account.",storage:"Could not save in this browser. Save the route to your account.",summary:"Work after study",studyMoney:"For the study portion",tasks:["During study, check work-route requirements and preparation","Prepare a resume and look for employers before graduation","Check the contract and permitted status before full-time work"],sources:"Official graduate employment guidance",statusSource:"Changing from study to a work status",accountSaved:"Study route and work preparation saved to your account.",chooseSchool:"Choose a school in your study route first."},
        jp:{title:"次の段階：留学後の就職",enable:"マイルートに就職の段階を追加",intro:"日本語学校・専門学校・大学の後の就職を、留学設定を変えずに計画できます。ここでの選択は希望であり、就労資格の確認ではありません。",choice:"就職ルートを選ぶ",change:"就職ルートを変更",city:"仕事を探したい都市",any:"都市は未定",field:"特定技能の分野",details:"条件・求人探し・書類",after:"学習期間の終了目安",unknownDate:"まず留学日程と次の段階を確認",timing:"選択した学習期間の境界で、就職日ではありません。在学中から求人を調べて準備し、採用日程は企業やキャリアセンターで確認しましょう。",planned:"選択した専門学校や大学は予定で、取得済みの学位ではありません。条件には現在持っていると回答した学歴だけを使います。卒業は就職や在留資格を保証しません。",budget:"上の金額は留学部分の費用です。就職活動・卒業後の生活・勤務地への転居は未計算で、将来の給与を予算から差し引きません。",changeStatus:"フルタイム勤務の前に「留学」から適切な就労資格への変更を確認してください。卒業時に未内定なら、就職活動や在留の条件を別途確認。自動更新は想定しません。",languageOnly:"日本語学校の修了だけで、専門の学歴・職歴・就労ルートの試験を代用できるわけではありません。自分の条件を確認してください。",partTime:"在学中のアルバイトは留学期間の話で、卒業後の就職段階とは別です。",saved:"就職の段階を変更しました。ルート全体をアカウントに保存してください。",storage:"このブラウザに保存できません。アカウントに保存してください。",summary:"留学後の就職",studyMoney:"留学部分の費用",tasks:["在学中に就職ルートの条件と準備を確認","履歴書を用意して卒業前から企業を探す","フルタイム勤務前に契約と在留資格を確認"],sources:"卒業後の就職の公式案内",statusSource:"留学から就労資格への変更",accountSaved:"留学ルートと就職準備をアカウントに保存しました。",chooseSchool:"まず留学ルートで学校を選択してください。"}
    };
    const cityMap=Object.fromEntries(root.JSGHousingData.cities.map(city=>[city.toLowerCase(),city]));
    const targets=["undecided","company","ssw","transfer","hsp"];
    const contextTitles={ru:"Как связаны учёба и работа: сроки и важные условия",en:"How study connects to work: timing and important conditions",jp:"留学から就職へ：日程と大切な条件"};
    const nextCopy={
        ru:{title:"Что после этой учёбы?",hint:"Необязательно решать всё сейчас. Можно сохранить первый этап, а потом добавить продолжение.",study:"Колледж или университет после языковой школы",career:"Работа после учёбы",sector:"Выбери сферу, затем открой требования ниже. Пока не определился? Оставь «Пока выбираю сферу».",details:"Посмотреть требования и где искать работу"},
        en:{title:"What comes after this study?",hint:"You do not have to decide everything now. Save the first stage and add the next steps later.",study:"College or university after language school",career:"Work after study",sector:"Choose a field, then open the requirements below. You can leave it undecided for now.",details:"View requirements and where to find work"},
        jp:{title:"この留学の次は？",hint:"今すべてを決める必要はありません。最初の段階を保存してから、後で続きを追加できます。",study:"日本語学校の後に専門学校・大学へ",career:"留学後の就職",sector:"分野を選び、下で条件を確認してください。今は未定のままでも構いません。",details:"条件と求人の探し方を見る"}
    };
    const sources={employment:"https://www.studyinjapan.go.jp/en/work-in-japan/employment/",status:"https://www.studyinjapan.go.jp/en/work-in-japan/immigration-procedures/"};
    const text=lang=>copy[lang]||copy.ru;
    function normalize(value) {
        const workTarget=targets.includes(value?.workTarget)?value.workTarget:"undecided";
        return {version:1,enabled:value?.enabled===true,...root.JSGWorkGuide.normalize({workTarget,workSector:value?.workSector}),city:Object.hasOwn(cityMap,value?.city)?value.city:"any",regions:root.JSGRouteLanguages?.normalizeWorkRegions(value?.regions)??{field:"undecided",specialty:"any"}};
    }
    const month=value=>/^20\d{2}-(0[1-9]|1[0-2])$/.test(value||"");
    function summary(first,answers,lang) {
        const career=normalize(answers?.careerPlan);if(answers?.goal!=="study"||!career.enabled)return null;
        const c=text(lang), school=root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s=>s.id===first?.school);
        let end=first?.confirmed?root.JSGStudyPlan.calculate(first)?.end:null, finalSchool=school;
        if(root.JSGStudyContinuation.eligible(first)&&first.continuation?.enabled) {
            const path=root.JSGStudyContinuation.calculate(first);
            end=path?.status==="ready"?path.end:null;
            finalSchool=path?.status==="ready"?root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s=>s.id===path.schoolId):null;
        }
        return {career,end:month(end)?end:null,title:c.summary,path:root.JSGWorkExplorer.pathLabel(career.workTarget,lang),sector:career.workTarget==="ssw"?root.JSGWorkGuide.options(lang).workSector.find(([id])=>id===career.workSector)?.[1]:null,city:career.city==="any"?c.any:root.JSGGuideCatalog.cityLabel(cityMap[career.city],lang),languageOnly:finalSchool?.type==="language",note:root.JSGJourneyPlan?root.JSGJourneyPlan.copy[lang].budgetNote:c.budget};
    }
    function accountNote(answers,lang) {
        const value=summary(answers.studyPlan,answers,lang);if(!value)return "";
        const profession=root.JSGRouteLanguages?.workLabel(value.career.regions,lang);
        return `${value.title}: ${value.path}${value.sector?` · ${value.sector}`:""}${profession?` · ${profession}`:""} · ${value.city}. ${value.note}`;
    }
    function tasks(answers,lang) {
        const career=normalize(answers?.careerPlan);if(answers?.goal!=="study"||!career.enabled)return [];
        // These actions apply to every career destination. Stable keys avoid
        // duplicate tasks when the user changes a sector; completed tasks stay intact.
        return text(lang).tasks.map((line,index)=>({category:"personal-route",itemKey:`personal-route:study:career:stage:${index+1}`,title:line,completed:false,dueDate:null}));
    }
    const node=(tag,value,cls)=>{const n=document.createElement(tag);if(value)n.textContent=value;if(cls)n.className=cls;return n;};
    const external=(url,title)=>{const a=node("a",title);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;};
    function mount(result,controller,getAnswers,lang,notify,busy=()=>false) {
        if(getAnswers().goal!=="study"||!controller)return null;
        const c=text(lang), next=nextCopy[lang]||nextCopy.ru;let state=normalize(getAnswers().careerPlan);
        const fixedPanels=Boolean(root.JSGJourneyNext&&root.JSGJourneyHousing);
        const host=node(fixedPanels?"section":"details",undefined,"study-career flow-details");host.id="study-career";host.dataset.flowAt="2";
        host.classList.toggle("flow-off",result.dataset.flowStage!=="2");if(!fixedPanels)host.open=state.enabled;
        if(fixedPanels)host.classList.add("next-static-panel");
        host.append(node(fixedPanels?"h3":"summary",next.career,fixedPanels?"next-panel-heading":undefined));
        const body=node("div",undefined,"study-career-body");host.append(body);
        const label=node("label",undefined,"career-toggle"),toggle=node("input");toggle.type="checkbox";toggle.dataset.careerEnabled="";toggle.checked=state.enabled;
        label.append(toggle,node("span",c.enable));body.append(label,node("p",c.intro));
        const content=node("div",undefined,"career-content");body.append(content);
        const after=node("p",undefined,"career-after"), timing=node("p",c.timing);content.append(after);
        const select=node("select");select.name="workTarget";for(const [id,title] of root.JSGWorkGuide.options(lang).workTarget.filter(([id])=>targets.includes(id)))select.add(new Option(title,id));select.value=state.workTarget;
        const choices=node("details",undefined,"career-choices");choices.append(node("summary",c.choice));content.append(choices);
        const group=node("div",undefined,"quiz-options");group.dataset.careerChoices="";group.setAttribute("role","group");group.setAttribute("aria-label",c.choice);choices.append(group);
        root.JSGWorkExplorer.quizOptions(group,select,lang,id=>{
            if(busy())return;state=normalize({...state,workTarget:id,workSector:id===state.workTarget?state.workSector:"undecided"});select.value=id;choices.open=false;guideDetails.open=false;changed();
            (state.workTarget==="ssw"?sector:choices.querySelector("summary")).focus();
        },{excludeTargets:["baito"]});
        // Required choices stay visible; explanations do not unfold a long page by themselves.
        const sectorLabel=node("label",c.field),sector=node("select");sector.dataset.workSector="";
        for(const [id,title]of root.JSGWorkGuide.options(lang).workSector)sector.add(new Option(title,id));
        sectorLabel.append(sector);content.append(sectorLabel);
        const sectorHint=node("p",next.sector,"work-note");content.append(sectorHint);
        // Choose a work location through the field-based region cards, not a
        // second, disconnected city list. Keep saved cities for existing routes.
        const regionHost=node("div",undefined,"career-region-host");content.append(regionHost);
        const context=node("details",undefined,"career-context");context.append(node("summary",contextTitles[lang]||contextTitles.ru));
        const note=node("p",c.planned,"work-note"), qualification=node("p",c.languageOnly,"work-caution");context.append(timing,note,qualification,node("p",root.JSGJourneyPlan?.copy[lang].budgetNote||c.budget,"work-note"),node("p",c.changeStatus));
        const refs=node("div",undefined,"work-links");refs.append(external(sources.employment,c.sources),external(sources.status,c.statusSource));context.append(refs);content.append(context);
        const guideDetails=node("details",undefined,"career-guide-details");guideDetails.append(node("summary",next.details));content.append(guideDetails);
        const guide=node("div");guideDetails.append(guide);
        const partTime=node("p",c.partTime,"work-note");partTime.append(" ",external(root.JSGWorkGuide.sources.baito[1],"JASSO"));context.append(partTime);
        // Place after the existing optional college/university stage, not inside
        // that stage: direct college and university routes can also add work.
        let continuation=result.querySelector(".study-continuation")?.closest("details")||result.querySelector(".study-continuation");
        if(fixedPanels)continuation=root.JSGJourneyNext.staticPanel(continuation);
        const future=node("section",undefined,"flow-future");future.dataset.flowAt="2";future.classList.toggle("flow-off",result.dataset.flowStage!=="2");
        future.append(node("h3",next.title),node("p",next.hint));
        if(root.JSGJourneyPlan){
            future.dataset.flowAt="2 3";
            for(const child of future.children)child.dataset.flowAt="2";
        }
        result.querySelector(".route-result-actions").after(future);
        if(continuation){continuation.querySelector(":scope > .next-panel-heading, :scope > summary").textContent=next.study;future.append(continuation);
            if(root.JSGJourneyPlan){
                continuation.dataset.flowAt="2 3";if(!fixedPanels)continuation.open=true;
                const inner=continuation.querySelector(".study-continuation");inner.dataset.flowAt="2 3";
                for(const el of [...inner.children,...inner.querySelector('[data-continuation-content]').children])el.dataset.flowAt="2";
                const content=inner.querySelector('[data-continuation-content]');content.dataset.flowAt="2 3";
                const fields=content.querySelector('fieldset');fields.dataset.flowAt="2 3";
                for(const el of fields.children)el.dataset.flowAt=el.classList.contains('continuation-costs')?"3":"2";
                fields.querySelector('.continuation-costs').open=true;
            }
        }
        future.append(host);
        const layout=root.JSGJourneyNext?.prepare(result,future,controller,getAnswers,lang,busy);
        let guideKey="";
        function changed() {notify({...state});update();}
        function update() {
            state=normalize(getAnswers().careerPlan);toggle.checked=state.enabled;toggle.disabled=busy()||!controller.selected();content.hidden=!state.enabled;
            host.hidden=!controller.selected();select.value=state.workTarget;
            root.JSGRouteLanguages.workRegions(regionHost,{
                language:lang,value:state.regions,city:cityMap[state.city]||"",profile:getAnswers(),study:true,disabled:busy(),targets:layout?.targets,
                rents:root.JSGHousingData.cities.flatMap(city=>root.JSGHousingData.get(city).examples).filter(item=>item.type==="apartment"&&item.high!==null).map(item=>({...item,area:item.area[{ru:0,en:1,jp:2}[lang]]})),
                onChange:value=>{if(busy())return;state=normalize({...state,regions:value});changed();},
                onPick:(region,preferences)=>{if(busy())return;state=normalize({...state,city:region.cityId,regions:preferences});changed();}
            });
            const hasNextStudy=root.JSGStudyContinuation.eligible(controller.state());
            if(continuation)continuation.hidden=!hasNextStudy;
            future.hidden=!controller.selected();
            sectorLabel.hidden=sectorHint.hidden=state.workTarget!=="ssw";sector.disabled=busy();sector.value=state.workSector;
            const value=summary(controller.state(),{...getAnswers(),careerPlan:state},lang);
            const date=value?.end?new Intl.DateTimeFormat(lang==="jp"?"ja-JP":lang==="en"?"en-US":"ru-RU",{year:"numeric",month:"long"}).format(new Date(`${value.end}-01T12:00:00`)):c.unknownDate;
            after.textContent=`${c.after}: ${date}`;qualification.hidden=!value?.languageOnly;
            choices.querySelector("summary").textContent=state.workTarget==="undecided"?c.choice:`${c.change}: ${root.JSGWorkExplorer.pathLabel(state.workTarget,lang)}`;
            for(const b of group.querySelectorAll("button[data-quiz-value]")){b.disabled=busy();b.setAttribute("aria-pressed",String(b.dataset.quizValue===state.workTarget));}
            for(const card of group.querySelectorAll("[data-work-option]"))card.dataset.selected=String(card.dataset.workOption===state.workTarget);
            const selected=group.querySelector("[data-work-selection]");selected.hidden=state.workTarget==="undecided";selected.textContent=`${root.JSGWorkExplorer.label("selected",lang)}: ${root.JSGWorkExplorer.pathLabel(state.workTarget,lang)}`;
            const key=JSON.stringify([state,getAnswers().education,getAnswers().japanese,getAnswers().companions,busy()]);
            if(key!==guideKey){guideKey=key;guide.replaceChildren();
                root.JSGWorkGuide.mount(guide,{...getAnswers(),goal:"work",workTarget:state.workTarget,workSector:state.workSector,city:state.city},lang,patch=>{
                    if(busy())return;state=normalize({...state,...patch});changed();guide.querySelector("h3")?.focus();
                },busy,{container:guide,excludeTargets:["baito"],externalSectorPicker:true});
            }
            layout?.update();
        }
        toggle.addEventListener("change",()=>{if(busy())return;state.enabled=toggle.checked;changed();if(state.enabled){choices.open=!layout&&state.workTarget==="undecided";guideDetails.open=false;}});
        sector.addEventListener("change",()=>{if(busy())return;state=normalize({...state,workSector:sector.value});changed();});
        update();choices.open=!layout&&state.enabled&&state.workTarget==="undecided";
        return {update,element:host,copy:c};
    }
    root.JSGStudyCareer=Object.freeze({copy,normalize,summary,accountNote,tasks,mount});
})(globalThis);
