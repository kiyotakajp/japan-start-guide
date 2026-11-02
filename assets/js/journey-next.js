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
        const panel=node("section",undefined,"next-route-panel");sidebar.append(panel,controls);
        const selectors=node("div",undefined,"next-choices");selectors.setAttribute("role","group");selectors.setAttribute("aria-label",c.choose);
        const headingSlot=main.querySelector(":scope > h3"),hintSlot=main.querySelector(":scope > p");
        headingSlot.replaceChildren();hintSlot.replaceChildren();hintSlot.after(selectors);
        const workChoices=node("div",undefined,"next-choices next-work-choices");workMain.append(workChoices);
        const studyEmpty=node("p",undefined,"next-study-empty");main.append(studyEmpty);
        const continuation=result.querySelector(".study-continuation"),studyWrapper=continuation?.closest(".next-static-panel,details"),career=result.querySelector("#study-career");
        studyWrapper?.classList.add("next-study-panel");
        if(studyWrapper){studyWrapper.dataset.flowAt="2";for(const el of studyWrapper.querySelectorAll('[data-flow-at]'))el.dataset.flowAt="2";}
        workMain.append(career);career.dataset.flowAt="3";
        const costs=staticPanel(result.querySelector(".continuation-costs"),"h4");
        for(const [panel,kind]of [[studyWrapper,"study"],[career,"work"],[costs,"route"]])!panel?.closest("[data-continuation-root]")&&panel?.querySelector(":scope > .next-panel-heading, :scope > summary")?.prepend(icon(kind));
        // Keep the work explanations in the guide instead of nested accordions.
        // Existing controllers retain their references; route answers stay intact.
        career.querySelectorAll(".career-choices,.career-context,.career-guide-details").forEach(element=>element.remove());
        const guideHost=node("div");guideHost.style.display="contents";career.querySelector(".career-content").append(guideHost);
        function choose(kind){
            if(busy())return;
            const target=kind==="study"?continuation?.querySelector('[name="continuation-enabled"]'):career.querySelector('[data-career-enabled]');
            if(!target||target.disabled||target.closest("[hidden]"))return;
            const panel=kind==="study"?studyWrapper:career;if(panel.tagName==="DETAILS")panel.open=true;
            if(!target.checked)target.click();
            const focus=target.checked?(kind==="study"?continuation.querySelector('[name="continuation-type"]'):controls.querySelector('[data-work-field][aria-pressed="true"]')):target;
            (focus||target).focus({preventScroll:true});(focus||target).scrollIntoView({block:"nearest",behavior:"auto"});
        }
        const currentLabel={ru:"Сейчас настраиваешь",en:"Editing now",jp:"現在設定中"}[language]||"Editing now";
        function packet(){
            const answers={...getAnswers(),studyPlan:controller.state()},pageFlow=flowCopy(root.JSGJourneyPlan.copy[language]||root.JSGJourneyPlan.copy.ru,language);
            return {language,copy:c,pages,currentLabel,page:result.dataset.flowPage||"study",next:pageFlow.next[flow[result.dataset.flowPage]]||c.continue,
                eligible:root.JSGStudyContinuation.eligible(answers.studyPlan),studyEnabled:Boolean(answers.studyPlan.continuation?.enabled&&root.JSGStudyContinuation.eligible(answers.studyPlan)),careerEnabled:Boolean(answers.careerPlan?.enabled),
                stages:root.JSGJourneyPlan.itinerary(answers).map(item=>({...item,cityLabel:root.JSGGuideCatalog.cityLabel(item.city,language)||c.city,description:item.type==="work"?root.JSGRouteLanguages.workLabel(answers.careerPlan.regions,language)||c.pending:undefined}))};
        }
        const navigation=root.JSGRouteLanguages.mountJourneyNavigation(result,{heading:headingSlot,hint:hintSlot,choices:selectors,workChoice:workChoices,empty:studyEmpty,panel,guides:guideHost},packet(),{
            editable:()=>!busy(),onChoose:choose,onAdvance:()=>{if(!busy())root.JSGRouteFlow.go(Number(result.dataset.flowStage)+1);}
        });
        function update(){
            const value=packet();controls.hidden=cities.hidden=!value.careerEnabled;studyEmpty.hidden=value.eligible;
            navigation?.update(value);
        }
        const view={targets:{controls,results:cities},update};views.set(result,view);update();return view;
    }
    root.JSGJourneyNext=Object.freeze({flow,flowCopy,staticPanel,prepare,update(result){views.get(result)?.update();}});
})(globalThis);
