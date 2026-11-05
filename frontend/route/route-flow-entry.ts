import type {Language} from './languages';
import type {StudyRuntimeState} from './study-runtime';
import type {StudyFieldSchool} from './study-fields-data';
import type {PlannerPages} from './planner-navigation';
import {copy,feeCopy,beginner} from './route-flow-copy';

export interface RouteFlowAnswers {[key:string]:unknown;goal?:string;careerPlan?:unknown}
export interface RouteFlowCopy {steps:readonly string[];hints:readonly string[];next:readonly string[];first:string;secondRequired:string;overlap:string;field:string;costs:string}
export interface RouteFlowController {selected:()=>boolean;state:()=>StudyRuntimeState&{continuation?:{school?:string;enabled?:boolean}}}
type RouteFlowViews=Pick<typeof import('./language-entry'),'createPlannerNavigation'|'resultFlowLayoutFor'|'mountFlowNavigation'|'studyPlanShellFor'|'budgetReportFor'|'resultCatalogueFor'|'tuitionReceiptFor'|'studyCareerFor'|'journeyHousingFor'|'journeyIntegrationFor'|'overviewFor'>;
interface Overview {section:HTMLElement;copy:{details:string;continuation:string};update:(answers?:RouteFlowAnswers)=>void}
export interface RouteFlowModels {
 document:Document;addEventListener:Window['addEventListener'];JSGRouteLanguages:RouteFlowViews;
 JSGJourneyPlan?:{copy:Record<Language,RouteFlowCopy>;calculate:(answers:RouteFlowAnswers)=>{overlap?:boolean}|null};
 JSGJourneyNext?:{flow:PlannerPages;flowCopy:(copy:RouteFlowCopy,language:Language)=>RouteFlowCopy};
 JSGRouteOverview?:{mount:(result:HTMLElement,controller:RouteFlowController|null,language:Language,answers:RouteFlowAnswers,busy:()=>boolean,alternative?:unknown)=>Overview|null};
 JSGStudyContinuation:{calculate:(state:ReturnType<RouteFlowController['state']>)=>{status:string}|null};
 JSGStudyCareer:{normalize:(value:unknown)=>{enabled:boolean;regions:{field:string}}};
 JSGRouteMatcher?:{languagePath:(answers:RouteFlowAnswers)=>unknown};
 JSGStudyPlan:{schools:(catalogue:unknown)=>readonly StudyFieldSchool[]};JSGGuideCatalog:unknown;
 JSGSchoolFees?:{quote:(name:string,state:StudyRuntimeState)=>{status:string}};
 JSGTuitionEstimate?:{get:(name:string,city:string,months:number|null)=>{status:string}};
 JSGJourneyDates?:{update:(result:HTMLElement,controller:RouteFlowController,language:Language)=>void};
 JSGJourneySummary?:{update:(result:HTMLElement,language:Language)=>void};
 JSGJourneySchool?:{update:(result:HTMLElement,controller:RouteFlowController,language:Language,answers:RouteFlowAnswers)=>void};
 JSGRouteFlow?:ReturnType<typeof installRouteFlow>;
}
function required<T extends HTMLElement>(scope:ParentNode,selector:string):T {const element=scope.querySelector<T>(selector);if(!element)throw Error('Missing flow target: '+selector);return element;}
/** Navigation/layout coordination only. Canonical controllers retain all answers,
 * validation rules and calculations; the existing result root owns the JSX. */
export function installRouteFlow(root:RouteFlowModels) {
 const document=root.document;
    let navigationState:ReturnType<RouteFlowViews['createPlannerNavigation']>|null = null;
    let navigate:((value:unknown)=>void)|null = null;
    const planner = () => navigationState ||= root.JSGRouteLanguages.createPlannerNavigation();
    function mount(result:HTMLElement, controller:RouteFlowController|null, language:Language, busy:()=>boolean = () => false, answers:RouteFlowAnswers = {}, applyAlternative?:unknown) {
        const layout=(()=>{const value=root.JSGRouteLanguages.resultFlowLayoutFor(result);if(!value)throw Error("Result layout is not mounted");return value;})();
        const fold=(element:HTMLElement|null,label:string)=>layout.fold(element,label);
        const journeyMode = answers.goal === "study" && Boolean(controller) && Boolean(root.JSGJourneyPlan);
        const baseJourneyCopy = root.JSGJourneyPlan?.copy[language];
        if(journeyMode&&!baseJourneyCopy)throw Error("Journey copy is unavailable");
        const journeyCopy = journeyMode&&root.JSGJourneyNext?root.JSGJourneyNext.flowCopy(baseJourneyCopy!,language):baseJourneyCopy;
        const c = journeyMode ? { ...copy[language], steps: journeyCopy!.steps, hints: journeyCopy!.hints, next: journeyCopy!.next } : copy[language] || copy.ru;
        const stepState = planner();
        const pages:PlannerPages=journeyMode?(root.JSGJourneyNext?.flow||{school:0,dates:1,study:2,work:2,housing:3,plan:4}):{school:0,dates:1,plan:2};
        const finalStage = pages.plan, housingStage = journeyMode ? pages.housing! : 2, workStage=journeyMode?pages.work!:2;
        let journey:{update:()=>void}|null = null;
        result.classList.add("route-calm");
        result.classList.toggle("route-journey", journeyMode);
        result.classList.remove("route-guided","journey-next-design"); delete result.dataset.flowStage; navigate = null;
        fold(result.querySelector<HTMLElement>(".route-facts"), c.facts);
        if (!controller) {
            stepState.reset();
            result.classList.add('route-short-result');
            fold(result.querySelector<HTMLElement>(".route-result-grid"), c.reasons);
            fold(result.querySelector<HTMLElement>('.route-path-advice'), c.choice);
            fold(result.querySelector<HTMLElement>('.route-source-note'), c.sources);
            const overview = root.JSGRouteOverview?.mount(result, null, language, answers, busy);
            if (overview) overview.section.after(required<HTMLElement>(result,".route-result-actions"));
            return { update() { overview?.update(); }, go() {} };
        }
        const liveController=controller;
        const generation = stepState.configure(c.steps.length, pages, liveController.selected());
        fold(result.querySelector<HTMLElement>(".route-result-grid"), c.reasons);
        result.classList.add("route-guided");
        result.classList.toggle("route-journey", journeyMode);
        const advice = fold(result.querySelector<HTMLElement>(".route-path-advice"), c.choice);
        const mark = <T extends HTMLElement|null|undefined>(element:T, stages:string) => { if (element&&!root.JSGRouteLanguages.overviewFor(result)?.mark(element,stages)&&!layout.patch(element,{flowAt:stages})) element.dataset.flowAt = stages; return element; };
        const form=required<HTMLFormElement>(result,".study-config"),basic=required<HTMLFieldSetElement>(form,"fieldset");
        const optionalField=(name:string)=>{const input=form.elements.namedItem(name);return input&&"tagName" in input&&["INPUT","SELECT"].includes(input.tagName)?input as HTMLInputElement|HTMLSelectElement:null;};
        const fieldInput=(name:string)=>{const input=optionalField(name);if(!input)throw Error("Missing flow field: "+name);return input;};
        const current=()=>{const index=stepState.current();if(index===null)throw Error("Inactive flow navigation");return index;};
        const live=()=>result.isConnected&&root.JSGRouteLanguages.resultFlowLayoutFor(result)===layout&&stepState.active(generation);
        const expenses = fold(form.querySelectorAll("fieldset")[1]??null, c.expenses)!;
        mark(expenses, String(housingStage)); layout.patch(expenses,{expenses:true});
        if(journeyMode){ layout.patch(expenses,{label:journeyCopy!.first}); (expenses as HTMLDetailsElement).open=true; }
        const housing = form.querySelector<HTMLElement>(".housing-guide");
        if (housing) {
            expenses.before(housing);
            const title = language === "jp" ? "住居：費用と検索先" : language === "en" ? "Housing: costs and where to search" : "Жильё: стоимость и где искать";
            const housingDetails = mark(fold(housing, title), String(housingStage)); layout.patch(housingDetails??null,{housing:true});
        }
        mark(fold(result.querySelector<HTMLElement>("#schoolCompare"), c.compare), "0");
        mark(fold(result.querySelector<HTMLElement>(".study-timeline"), c.timeline), String(finalStage));
        mark(required<HTMLElement>(result,".route-result-grid").parentElement, String(finalStage));
        mark(result.querySelector<HTMLElement>(".route-result-actions"), String(finalStage));
        mark(result.querySelector<HTMLElement>(".study-tools"), String(finalStage));
        mark(result.querySelector<HTMLElement>(".study-sources"), String(finalStage));
        mark(result.querySelector<HTMLElement>(".study-plan > p"), String(finalStage));
        mark(result.querySelector<HTMLElement>(".route-source-note"), String(finalStage));
        mark(advice, "0");
        const field = (name:string) => optionalField(name)?.closest("label")??null;
        mark(field("city"), "0"); mark(field("school")?.closest<HTMLElement>(".study-wide"), "0");
        for (const name of ["months", "start", "feeOption"]) mark(field(name), "1");
        mark(result.querySelector<HTMLElement>("[data-study-duration]"), "1");
        // Keep housing with the optional living-cost fields, not in the course step.
        const housingField=field("housing");if(housingField)required<HTMLElement>(expenses,".study-fields").prepend(housingField);
        const tariff = result.querySelector<HTMLElement>(".study-tariff");
        if (tariff) { basic.append(tariff); mark(fold(tariff, c.tariff), "1"); }
        mark(result.querySelector<HTMLElement>(".study-quick-receipt"), "1");
        mark(result.querySelector<HTMLElement>(".route-academic-calendar"), "1");
        for (const element of basic.querySelectorAll<HTMLElement>(":scope > p, :scope > a, :scope > button")) mark(element, element.classList.contains("study-selection-status") || element.tagName === "BUTTON" ? "0" : "1");
        mark(basic.querySelector<HTMLElement>("[data-study-selection-actions]"), "0");
        const budget = mark(required<HTMLElement>(result,".study-budget"), String(finalStage)); form.before(budget);
        const inquiry = mark(result.querySelector<HTMLElement>(".school-inquiry"), String(finalStage)); if (inquiry) budget.after(inquiry);
        const continuation = mark(result.querySelector<HTMLElement>(".study-continuation"), "2"); if (continuation) (inquiry || budget).after(continuation);
        const overview = root.JSGRouteOverview?.mount(result, liveController, language, answers, busy, applyAlternative);
        if (overview) {
            mark(overview.section, String(finalStage));
            // The save action belongs beside the result, not below every optional detail.
            overview.section.after(required<HTMLElement>(result,".route-result-actions"));
            mark(fold(budget, overview.copy.details), String(finalStage));
            if (continuation) mark(fold(continuation, overview.copy.continuation), journeyMode ? "2 3" : "2");
        }
        const ui = root.JSGRouteLanguages.mountFlowNavigation(result, {
            journey: journeyMode, progress: c.progress, back: c.back, restart: beginner[language].restart, next: c.next,
            steps: c.steps.map((title, i) => ({ title, buttonTitle: !journeyMode && language === "ru" && i === 1 ? "Срок и цена" : title, target: Object.entries(pages).find(([,value])=>value===i)?.[0] || "" }))
        }, { current: current(), busy: busy(), heading: c.steps[current()]!, hint: c.hints[current()]! },
        { onNavigate: go, onRestart: () => { if (live()&&!busy()) result.querySelector<HTMLElement>("[data-restart-route]")?.click(); } });
        function go(value:unknown) {
            if (!live() || busy() || typeof value!=="number" || !stepState.canMove(value, generation)) return;
            if (value > 0 && !liveController.selected()) { ui.status(c.school); stepState.move(0, generation); update(); fieldInput("school").focus(); return; }
            if (value > 1) {
                const invalid = [fieldInput("months"), fieldInput("start")].find(input => (input.name === "months" && !input.value) || !input.checkValidity());
                if (invalid) { ui.status(invalid.validationMessage || c.date); stepState.move(1, generation); update(); invalid.focus(); return; }
            }
            if(journeyMode && value>2){
                const first=liveController.state(), path=root.JSGStudyContinuation.calculate(first);
                const career=root.JSGStudyCareer.normalize(answers.careerPlan);
                const blocked:[string,string,number]|null=path?.status==="choose"&&!first.continuation?.school? [journeyCopy!.secondRequired,'[name="continuation-school"]',2]
                    :path?.status==="overlap"?[journeyCopy!.overlap,'[name="continuation-start"]',2]
                    :value>workStage&&career.enabled&&career.regions.field==="undecided"?[journeyCopy!.field,'[data-work-field="undecided"]',workStage]:null;
                if(blocked){stepState.move(blocked[2],generation);update();ui.status(blocked[0]);reveal(result.querySelector<HTMLElement>(blocked[1]));return;}
                if(value>housingStage){const invalid=[...result.querySelectorAll<HTMLInputElement>('.journey-home input, .study-continuation input, .study-config input')].find(input=>input.value!==""&&!input.disabled&&!input.closest('[data-continuation-content][hidden]')&&!input.checkValidity());
                    const combined=root.JSGJourneyPlan!.calculate({...answers,studyPlan:first});
                    if(invalid||combined?.overlap){stepState.move(housingStage,generation);update();ui.status(combined?.overlap?journeyCopy!.overlap:journeyCopy!.costs);reveal(invalid||result.querySelector<HTMLElement>('[data-journey-field="work.start"]'));return;}
                }
            }
            ui.status(""); stepState.move(value, generation); update();
            ui.focus();
        }
        function reveal(target:HTMLElement|null){if(!target)return;for(let el=target.parentElement;el&&el!==result;el=el.parentElement)if(el.tagName==="DETAILS")(el as HTMLDetailsElement).open=true;target.focus();target.scrollIntoView({block:"center",behavior:"auto"});target.classList.remove("journey-attention");void target.offsetWidth;target.classList.add("journey-attention");}
        function update(latestAnswers?:RouteFlowAnswers) {
            if (!live()) return;
            if(latestAnswers?.goal)answers=latestAnswers;
            if (!liveController.selected()) stepState.move(0, generation);
            const stage = current();
            overview?.update(answers);
            result.dataset.flowStage = String(stage);
            result.dataset.flowPage = Object.entries(pages).find(([,value])=>value===stage)?.[0]||"";
            root.JSGRouteLanguages.studyCareerFor(result)?.stage(stage);
            root.JSGRouteLanguages.journeyHousingFor(result)?.stage(stage);
            root.JSGRouteLanguages.journeyIntegrationFor(result)?.stage(stage);
            root.JSGRouteLanguages.overviewFor(result)?.stage(stage);
            journey?.update();
            const catalogue = mark(result.querySelector<HTMLElement>(".route-catalog"), "0");
            // City and the complete school picker precede suggestions, including
            // when changing the city regenerates the catalogue.
            const study = required<HTMLElement>(result,".study-plan");
            if (catalogue && catalogue.previousElementSibling !== study) {
                const focused = study.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
                catalogue.before(study);
                focused?.focus({ preventScroll: true });
            }
            for (const el of result.querySelectorAll<HTMLElement>("[data-flow-at]")) if(!layout.has(el)&&!el.matches("[data-study-dates-owned],[data-study-course-status-owned],[data-flow-frame-owned],[data-study-career-owned],[data-journey-housing-owned],[data-journey-integration-owned],[data-overview-owned]")) el.classList.toggle("flow-off", !el.dataset.flowAt!.split(" ").includes(String(stage)));
            layout.visibility(stage);
            if(journeyMode&&root.JSGJourneyNext)layout.class(result.querySelector<HTMLElement>('.study-tariff')?.closest<HTMLElement>('.flow-details')??null,"dates-tariff");
            ui.update({
                current: stage, busy: busy(), heading: c.steps[stage]!,
                hint: journeyMode ? c.hints[stage]! : answers.goal === "study" && stage === 2 ? beginner[language].final
                    : answers.goal === "study" && stage === 0 && root.JSGRouteMatcher?.languagePath(answers) ? beginner[language].language : c.hints[stage]!
            });
            ui.center();
            const studyShell = root.JSGRouteLanguages.studyPlanShellFor(form);
            if (studyShell) studyShell.basicTitle(c.steps[stage]!);
            else throw Error("Study plan shell is not mounted");
            // Dynamic model output is re-created on edits; fold only the new nodes.
            root.JSGRouteLanguages.budgetReportFor(budget)?.fold(c.breakdown);
            root.JSGRouteLanguages.resultCatalogueFor(catalogue)?.fold(c.more);
            const receipt = result.querySelector<HTMLElement>(".study-quick-receipt");
            (receipt?root.JSGRouteLanguages.tuitionReceiptFor(receipt):null)?.fold(c.receipt);
            const state = liveController.state(), school = root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(item => item.id === state.school);
            const kind = school && root.JSGSchoolFees?.quote(school.name, state).status === "available" ? "exact"
                : school && root.JSGTuitionEstimate?.get(school.name, state.city, state.months).status === "estimate" ? "reference" : "missing";
            studyShell?.courseQuote({visible:Boolean(school),kind,text:feeCopy[language]?.[kind]||feeCopy.ru[kind],off:stage!==1});
            root.JSGJourneyDates?.update(result, liveController, language);
            root.JSGJourneySummary?.update(result, language);
            root.JSGJourneySchool?.update(result, liveController, language, answers);
        }
        update();
        navigate = go;
        return { update, go, attachJourney(value:{update:()=>void}){journey=value;update();}, finalStage };
    }
    // Printing must include the complete plan rather than only the current step.
    let printDetails:[HTMLDetailsElement,boolean][] = [];
    root.addEventListener("beforeprint", () => { printDetails = [...document.querySelectorAll<HTMLDetailsElement>("#routeResult details")].map(el => [el, el.open]); printDetails.forEach(([el]) => { el.open = true; }); });
    root.addEventListener("afterprint", () => { printDetails.forEach(([el, open]) => { el.open = open; }); printDetails = []; });
    const api=Object.freeze({ mount, go(value:unknown) { navigate?.(value); }, goPage(name:string){const target=planner().page(name);if(target!==null)navigate?.(target);}, reset() { planner().reset(); navigate = null; } });
    root.JSGRouteFlow=api;return api;
}
installRouteFlow(globalThis as unknown as RouteFlowModels);

