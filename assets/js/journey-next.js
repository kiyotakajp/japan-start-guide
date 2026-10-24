/* Step-three presentation. Existing controllers own all answers, validation and saving. */
(function(root){
    "use strict";
    const views=new WeakMap();
    const flow=Object.freeze({school:0,dates:1,study:2,work:3,housing:4,plan:5});
    const pageCopy={
        ru:{study:"Учёба",work:"Работа",studyHint:"Добавь колледж или университет после языковой школы. Если дополнительная учёба не нужна, переходи к работе.",workHint:"Выбери сферу будущей работы и подходящий город. Если работа пока не входит в план, отключи этот этап и продолжай.",studyNext:"К учёбе →",workNext:"К работе →",studyEmpty:"Первый учебный этап уже выбран. Дополнительный колледж или университет здесь добавляется только после языковой школы.",skip:"Не добавлено · можно пропустить"},
        en:{study:"Study",work:"Work",studyHint:"Add college or university after language school. If you do not need further study, continue to work.",workHint:"Choose a work field and a suitable city. If work is not part of your plan yet, disable this stage and continue.",studyNext:"Continue to study →",workNext:"Continue to work →",studyEmpty:"Your first study stage is already selected. An extra college or university stage can be added here only after language school.",skip:"Not added · optional"},
        jp:{study:"進学",work:"就職",studyHint:"日本語学校の後の専門学校・大学を追加。進学が不要なら就職へ進みましょう。",workHint:"希望する仕事の分野と都市を選択。まだ就職を計画しない場合は、この段階を無効にして進めます。",studyNext:"進学へ →",workNext:"就職へ →",studyEmpty:"最初の留学先は選択済みです。ここで専門学校・大学を追加できるのは日本語学校の後だけです。",skip:"未追加・任意"}
    };
    function flowCopy(base,language){
        const c=pageCopy[language]||pageCopy.ru,steps=[...base.steps],hints=[...base.hints],next=[...base.next];
        steps.splice(2,1,c.study,c.work);hints.splice(2,1,c.studyHint,c.workHint);
        next[1]=c.studyNext;next.splice(2,0,c.workNext);return {...base,steps,hints,next};
    }
    const copy={
        ru:{route:"Твой маршрут",draft:"Это план, а не подтверждённые даты поступления или работы. Выборы можно изменить.",study:"Колледж или университет",work:"Работа в Японии",other:"Другой путь ↗",choose:"Добавить следующий этап",language:"Языковая школа",college:"Колледж",university:"Университет",pending:"Нужно уточнить",city:"Город пока не выбран",unit:"мес.",workStart:"Ориентир старта",next:"Следующий шаг",optional:"Учёба и работа — по желанию",optionalHint:"Можно перейти к жилью без дополнительных этапов.",housing:"Жильё и переезды",housingHint:"Тип жилья и расходы на каждый этап",plan:"Мой план",planHint:"Общий маршрут, сроки и расчёт",continue:"Продолжить →",save:"Сохранить черновик в кабинет",saving:"Сохраняем…",saved:"План сохранён",dream:"Большие мечты начинаются с плана",dreamHint:"Шаг за шагом — к твоей жизни в Японии.",selected:"Выбрано"},
        en:{route:"Your route",draft:"A plan, not confirmed admission or employment dates. You can change your choices.",study:"College or university",work:"Work in Japan",other:"Another path ↗",choose:"Add a next stage",language:"Language school",college:"College",university:"University",pending:"To be confirmed",city:"City not selected",unit:"months",workStart:"Planned start",next:"Next step",optional:"Further study and work are optional",optionalHint:"You can go to housing without adding another stage.",housing:"Housing and moves",housingHint:"Housing type and costs for each stage",plan:"My plan",planHint:"Your whole route, dates and estimate",continue:"Continue →",save:"Save draft to account",saving:"Saving…",saved:"Plan saved",dream:"Big dreams start with a plan",dreamHint:"Step by step towards your life in Japan.",selected:"Selected"},
        jp:{route:"あなたのルート",draft:"入学・就職が確定した日程ではなく、計画です。選択は変更できます。",study:"専門学校・大学",work:"日本で働く",other:"別の道 ↗",choose:"次のステップを追加",language:"日本語学校",college:"専門学校",university:"大学",pending:"要確認",city:"都市未選択",unit:"か月",workStart:"開始の目安",next:"次のステップ",optional:"進学・就職は任意",optionalHint:"追加せずに住居の設定へ進むこともできます。",housing:"住居・引越し",housingHint:"各段階の住居タイプと費用",plan:"マイプラン",planHint:"ルート全体・日程・試算",continue:"次へ →",save:"下書きをアカウントに保存",saving:"保存中…",saved:"保存済み",dream:"大きな夢は計画から",dreamHint:"日本での暮らしへ、一歩ずつ。",selected:"選択済み"}
    };
    const paths={
        study:"M2 9 12 4l10 5-10 5L2 9Zm4 2v6c4 3 8 3 12 0v-6M22 9v8",
        work:"M8 7V4h8v3M3 7h18v13H3V7Zm0 5c6 3 12 3 18 0M10 13v3h4v-3",
        book:"M12 5c-3-2-7-2-10-1v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1Zm0 0v15",
        school:"M5 3h14v18H5V3Zm4 4h6M9 11h6M9 15h6M9 19h6",
        home:"m2 11 10-8 10 8M5 9v12h5v-7h4v7h5V9",
        flag:"M5 22V3c5-3 9 3 14 0v10c-5 3-9-3-14 0",
        route:"M5 4h14v16H5V4Zm3 4h8M8 12h5M8 16h8",
        bookmark:"M6 3h12v18l-6-4-6 4V3Z"
    };
    const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;};
    // Convert only the presentation wrapper; retain the inputs and their listeners.
    function staticPanel(details,level="h3"){
        if(!details||details.tagName!=="DETAILS")return details;
        const panel=node("section"),summary=details.querySelector(":scope > summary"),heading=node(level,undefined,"next-panel-heading");
        for(const {name,value}of details.attributes)if(name!=="open")panel.setAttribute(name,value);
        panel.classList.add("next-static-panel");heading.append(...summary.childNodes);summary.remove();
        panel.append(heading,...details.childNodes);details.replaceWith(panel);return panel;
    }
    function icon(name){const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","1.6");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");svg.setAttribute("aria-hidden","true");svg.classList.add("next-icon");const path=document.createElementNS(svg.namespaceURI,"path");path.setAttribute("d",paths[name]||paths.route);svg.append(path);return svg;}
    function prepare(result,future,controller,getAnswers,language,busy){
        if(!root.JSGJourneyHousing)return null;
        const c=copy[language]||copy.ru,pages=pageCopy[language]||pageCopy.ru,main=node("div",undefined,"next-main next-study-main"),workMain=node("div",undefined,"next-main next-work-main"),sidebar=node("aside",undefined,"next-sidebar"),controls=node("div"),cities=node("div",undefined,"next-cities");
        result.classList.add("journey-next-design");
        // The save action lives inside .study-plan, so the legacy insertion
        // point also nested this entire step there. Step 3 hides .study-plan;
        // its own content must be a sibling, not a hidden descendant.
        result.insertBefore(future,result.querySelector(":scope > .flow-controls"));
        main.append(...future.children);future.append(main,sidebar);
        // Keep the entire left column in normal flow. A sidebar spanning the
        // heading/answer grid rows makes those rows grow when details collapse.
        // The wrapper is display:contents on other steps so shared UI stays usable.
        const left=node("div",undefined,"next-left"),heading=result.querySelector(".flow-heading");
        heading.before(left);
        left.append(heading,result.querySelector(".flow-hint"),result.querySelector(".flow-status"),result.querySelector(".route-facts").closest("details"),main,workMain,cities);
        future.dataset.flowAt="2 3";main.dataset.flowAt="2";workMain.dataset.flowAt=controls.dataset.flowAt=cities.dataset.flowAt="3";
        const panel=node("section",undefined,"next-route-panel"),title=node("h3",c.route);title.prepend(icon("route"));panel.append(title,node("p",c.draft,"next-route-note"));
        const timeline=node("ol",undefined,"next-timeline");panel.append(timeline);
        const advance=node("button",c.continue,"btn btn-primary next-continue");advance.type="button";advance.dataset.nextContinue="";
        advance.addEventListener("click",()=>{if(!busy())root.JSGRouteFlow.go(Number(result.dataset.flowStage)+1);});
        const save=node("button",undefined,"btn btn-secondary next-save");save.type="button";save.dataset.nextSave="";save.append(icon("bookmark"),node("span",c.save));
        const saveStatus=node("p",undefined,"next-save-status");saveStatus.setAttribute("role","status");
        const login=node("a",undefined,"next-login");login.hidden=true;
        save.addEventListener("click",()=>{if(!busy()){result.querySelector("[data-save-route]").click();update();}});
        panel.append(advance,save,saveStatus,login);
        sidebar.append(panel,controls);
        const selectors=node("div",undefined,"next-choices");selectors.setAttribute("role","group");selectors.setAttribute("aria-label",c.choose);
        const study=node("button",undefined,"next-choice"),work=node("button",undefined,"next-choice");
        for(const [button,kind,label]of [[study,"study",c.study],[work,"work",c.work]]){button.type="button";button.dataset.nextChoice=kind;button.append(icon(kind),node("span",label));selectors.append(button);}
        const other=node("a",undefined,"next-choice");other.href="guide.html#after-school";other.target="_blank";other.rel="noopener noreferrer";other.append(icon("book"),node("span",c.other));selectors.append(other);
        main.querySelector(":scope > p").after(selectors);
        main.querySelector(":scope > h3").textContent=pages.study;
        main.querySelector(":scope > p").textContent=pages.studyHint;
        const workChoices=node("div",undefined,"next-choices next-work-choices");workChoices.append(work);workMain.append(workChoices);
        const studyEmpty=node("p",pages.studyEmpty,"next-study-empty");main.append(studyEmpty);
        const continuation=result.querySelector(".study-continuation"),studyWrapper=continuation?.closest(".next-static-panel,details"),career=result.querySelector("#study-career");
        studyWrapper?.classList.add("next-study-panel");
        if(studyWrapper){studyWrapper.dataset.flowAt="2";for(const el of studyWrapper.querySelectorAll('[data-flow-at]'))el.dataset.flowAt="2";}
        workMain.append(career);career.dataset.flowAt="3";
        const costs=staticPanel(result.querySelector(".continuation-costs"),"h4");
        for(const [panel,kind]of [[studyWrapper,"study"],[career,"work"],[costs,"route"]])panel?.querySelector(":scope > .next-panel-heading, :scope > summary")?.prepend(icon(kind));
        // Keep the work explanations in the guide instead of nested accordions.
        // Existing controllers retain their references; route answers stay intact.
        career.querySelectorAll(".career-choices,.career-context,.career-guide-details").forEach(element=>element.remove());
        const guideCopy={
            ru:{title:"Полезное о работе",links:["Рабочие статусы и требования","Варианты после учёбы","Где искать работу в Японии"]},
            en:{title:"Work guides",links:["Work statuses and requirements","Options after study","Where to find work in Japan"]},
            jp:{title:"就職ガイド",links:["就労資格と条件","卒業後の選択肢","日本での仕事の探し方"]}
        }[language]||{title:"Work guides",links:["Work statuses and requirements","Options after study","Where to find work in Japan"]};
        const guides=node("nav",undefined,"next-work-links");guides.setAttribute("aria-label",guideCopy.title);
        ["visa-work","after-school","job-search"].forEach((id,index)=>{
            const link=node("a",`${guideCopy.links[index]} ↗`);link.href=`guide.html#${id}`;link.target="_blank";link.rel="noopener noreferrer";guides.append(link);
        });
        career.querySelector(".career-content").append(guides);
        function choose(kind){
            if(busy())return;
            const target=kind==="study"?continuation?.querySelector('[name="continuation-enabled"]'):career.querySelector('[data-career-enabled]');
            if(!target||target.disabled||target.closest("[hidden]"))return;
            const panel=kind==="study"?studyWrapper:career;if(panel.tagName==="DETAILS")panel.open=true;
            if(!target.checked)target.click();
            const focus=target.checked?(kind==="study"?continuation.querySelector('[name="continuation-type"]'):controls.querySelector('[data-work-field][aria-pressed="true"]')):target;
            (focus||target).focus({preventScroll:true});(focus||target).scrollIntoView({block:"nearest",behavior:"auto"});
        }
        study.addEventListener("click",()=>choose("study"));work.addEventListener("click",()=>choose("work"));
        let signature="";
        const currentLabel={ru:"Сейчас настраиваешь",en:"Editing now",jp:"現在設定中"}[language]||"Editing now";
        function highlightCurrent(){
            const rows=Array.from(timeline.children),has=key=>rows.some(row=>row.dataset.nextRoute===key);
            const page=result.dataset.flowPage;
            const current=page==="school"||page==="dates"?"first":page==="housing"?"housing":page==="plan"?"plan"
                :page==="work"?"work":has("second")?"second":"optional";
            for(const row of rows){
                const selected=row.dataset.nextRoute===current;
                if(selected)row.setAttribute("aria-current","step");else row.removeAttribute("aria-current");
                let label=row.querySelector(".next-current-label");
                if(selected&&!label){label=node("small",currentLabel,"next-current-label");row.querySelector("strong").after(label);}
                if(label&&!selected)label.remove();
            }
        }
        function update(){
            const answers={...getAnswers(),studyPlan:controller.state()},careerEnabled=Boolean(answers.careerPlan?.enabled),studyEnabled=Boolean(answers.studyPlan.continuation?.enabled&&root.JSGStudyContinuation.eligible(answers.studyPlan));
            controls.hidden=cities.hidden=!careerEnabled;
            study.hidden=!root.JSGStudyContinuation.eligible(answers.studyPlan);
            studyEmpty.hidden=!study.hidden;
            const pageFlow=flowCopy(root.JSGJourneyPlan.copy[language]||root.JSGJourneyPlan.copy.ru,language);
            advance.textContent=pageFlow.next[flow[result.dataset.flowPage]]||c.continue;
            study.setAttribute("aria-pressed",String(studyEnabled));work.setAttribute("aria-pressed",String(careerEnabled));
            for(const button of [advance,study,work])button.disabled=busy();
            const actualSave=result.querySelector("[data-save-route]"),actualStatus=result.querySelector(".route-save-status"),actualLogin=result.querySelector(".route-login-link");
            save.disabled=busy()||actualSave.disabled;save.querySelector("span").textContent=busy()?c.saving:actualSave.disabled?c.saved:c.save;
            saveStatus.textContent=actualStatus.textContent;login.hidden=actualLogin.hidden;
            if(!login.hidden){login.href=actualLogin.href;login.textContent=actualLogin.textContent;}
            const stages=root.JSGJourneyPlan.itinerary(answers),nextSignature=JSON.stringify([stages,answers.careerPlan]);
            if(nextSignature===signature){highlightCurrent();return;}signature=nextSignature;timeline.replaceChildren();
            const date=value=>value?new Intl.DateTimeFormat(language==="jp"?"ja-JP":language==="en"?"en-US":"ru-RU",{month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(`${value}-01T12:00:00Z`)):c.pending;
            function row(key,heading,description,detail,kind){
                const li=node("li"),symbol=node("span",undefined,"next-route-symbol"),body=node("div");li.dataset.nextRoute=key;
                symbol.append(icon(kind));body.append(node("strong",heading));if(description)body.append(node("span",description));if(detail)body.append(node("small",detail));li.append(symbol,body);timeline.append(li);return li;
            }
            for(const item of stages){
                const isWork=item.type==="work",city=root.JSGGuideCatalog.cityLabel(item.city,language)||c.city;
                const heading=isWork?c.work:c[item.type]||c.study,description=isWork?root.JSGRouteLanguages.workLabel(answers.careerPlan.regions,language)||c.pending:item.title;
                const detail=isWork?`${city} · ${c.workStart}: ${date(item.start)}`:`${city} · ${date(item.start)} → ${date(item.end)} · ${item.months} ${c.unit}`;
                const li=row(item.key,heading,description,detail,isWork?"work":item.key==="first"?"school":"study");
                if(item.key==="first")li.querySelector("strong").append(node("small",c.selected,"next-selected"));
            }
            if(!stages.some(item=>item.key==="first")){
                const empty={ru:["Учебное заведение","Выбери город и школу"],en:["Institution","Choose a city and school"],jp:["留学先","都市と学校を選択"]}[language];
                const firstRow=row("first",empty[0],empty[1],"","school");timeline.prepend(firstRow);
            }
            if(studyEnabled&&!stages.some(item=>item.key==="second"))row("second",c.next,c.study,c.pending,"study");
            if(!studyEnabled){const optional=row("optional",pages.study,pages.skip,"","study");const workRow=timeline.querySelector('[data-next-route="work"]');if(workRow)workRow.before(optional);}
            if(!careerEnabled)row("work",pages.work,pages.skip,"","work");
            row("housing",c.housing,c.housingHint,"","home");row("plan",c.plan,c.planHint,"","flag");
            highlightCurrent();
        }
        const view={targets:{controls,results:cities},update};views.set(result,view);update();return view;
    }
    root.JSGJourneyNext=Object.freeze({flow,flowCopy,staticPanel,prepare,update(result){views.get(result)?.update();}});
})(globalThis);
