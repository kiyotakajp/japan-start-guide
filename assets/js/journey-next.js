/* Step-three presentation. Existing controllers own all answers, validation and saving. */
(function(root){
    "use strict";
    const views=new WeakMap();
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
        const c=copy[language]||copy.ru,main=node("div",undefined,"next-main"),sidebar=node("aside",undefined,"next-sidebar"),controls=node("div"),cities=node("div",undefined,"next-cities");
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
        left.append(heading,result.querySelector(".flow-hint"),result.querySelector(".flow-status"),result.querySelector(".route-facts").closest("details"),main,cities);
        main.dataset.flowAt=cities.dataset.flowAt="2";
        const panel=node("section",undefined,"next-route-panel"),title=node("h3",c.route);title.prepend(icon("route"));panel.append(title,node("p",c.draft,"next-route-note"));
        const timeline=node("ol",undefined,"next-timeline");panel.append(timeline);
        const advance=node("button",c.continue,"btn btn-primary next-continue");advance.type="button";advance.dataset.nextContinue="";
        advance.addEventListener("click",()=>{if(!busy())root.JSGRouteFlow.go(3);});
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
        const continuation=result.querySelector(".study-continuation"),studyWrapper=continuation?.closest(".next-static-panel,details"),career=result.querySelector("#study-career");
        studyWrapper?.classList.add("next-study-panel");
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
            editing=kind==="study"?"second":"work";
            const panel=kind==="study"?studyWrapper:career;if(panel.tagName==="DETAILS")panel.open=true;
            if(!target.checked)target.click();
            const focus=target.checked?(kind==="study"?continuation.querySelector('[name="continuation-type"]'):controls.querySelector('[data-work-field][aria-pressed="true"]')):target;
            (focus||target).focus({preventScroll:true});(focus||target).scrollIntoView({block:"nearest",behavior:"auto"});
        }
        study.addEventListener("click",()=>choose("study"));work.addEventListener("click",()=>choose("work"));
        let signature="",editing=null;
        const currentLabel={ru:"Сейчас настраиваешь",en:"Editing now",jp:"現在設定中"}[language]||"Editing now";
        function highlightCurrent(){
            const rows=Array.from(timeline.children),has=key=>rows.some(row=>row.dataset.nextRoute===key);
            const stage=result.dataset.flowStage;
            const current=stage==="0"||stage==="1"?"first":stage==="3"?"housing":stage==="4"?"plan"
                :has(editing)?editing:has("second")?"second":has("work")?"work":"optional";
            for(const row of rows){
                const selected=row.dataset.nextRoute===current;
                if(selected)row.setAttribute("aria-current","step");else row.removeAttribute("aria-current");
                let label=row.querySelector(".next-current-label");
                if(selected&&!label){label=node("small",currentLabel,"next-current-label");row.querySelector("strong").after(label);}
                if(label&&!selected)label.remove();
            }
        }
        // UI-only state: follow mouse, keyboard and validation focus without changing answers.
        for(const [area,key]of [[studyWrapper,"second"],[career,"work"],[controls,"work"],[cities,"work"]]){
            for(const event of ["focusin","click","change"])area?.addEventListener(event,()=>{
                if(busy()||result.dataset.flowStage!=="2")return;
                editing=key;highlightCurrent();
            },true);
        }
        function update(){
            const answers={...getAnswers(),studyPlan:controller.state()},careerEnabled=Boolean(answers.careerPlan?.enabled),studyEnabled=Boolean(answers.studyPlan.continuation?.enabled&&root.JSGStudyContinuation.eligible(answers.studyPlan));
            controls.hidden=cities.hidden=!careerEnabled;
            study.hidden=!root.JSGStudyContinuation.eligible(answers.studyPlan);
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
            if(studyEnabled&&!stages.some(item=>item.key==="second"))row("second",c.next,c.study,c.pending,"study");
            if(!studyEnabled&&!careerEnabled)row("optional",c.optional,c.optionalHint,"","study");
            row("housing",c.housing,c.housingHint,"","home");row("plan",c.plan,c.planHint,"","flag");
            highlightCurrent();
        }
        const view={targets:{controls,results:cities},update};views.set(result,view);update();return view;
    }
    root.JSGJourneyNext=Object.freeze({staticPanel,prepare,update(result){views.get(result)?.update();}});
})(globalThis);
