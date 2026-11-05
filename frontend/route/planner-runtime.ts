import {createPlannerCopy} from './planner-copy';
import {createPlannerModel} from './planner-model';
import type {PlannerRuntime,PlannerAnswers,PlannerFlow} from './planner-types';
import type {Language} from './languages';
import type {CollectedAnswers} from './answers';
import type {ResultAnswers} from './result-coordinator';
import type {StudyRuntimeController} from './study-runtime';
import type {WorkPlanBinding} from '../work/plan-owner';
import type {TripPlanBinding} from '../travel/trip-plan-owner';
import type {Answers} from './languages';
import type {PlannerTextKey} from './planner-copy';
import type {WorkBudgetState} from './work-budget-model';
import type {ComparisonAmounts} from './school-comparison-controller';
const required=<T,>(value:T|null|undefined):T=>{if(value==null)throw Error('Planner dependency has retired');return value;};
/** Whole planner installation. One canonical route session, borrowed React
 * views/calculators and the original persistence/request controllers. */
export function installPlannerEntry(window:PlannerRuntime){
 const {document,location,history,JSGRouteLanguages,JSGRouteQuiz,JSGGuideCatalog,JSGRouteMatcher,JSGRoutePath,JSGStudyPlan,JSGWorkGuide,JSGStudyCareer,JSGRouteFlow,JSGTripPlan,JSGWorkPlan,JSGWorkBudget,JSGHousingData,JSGRouteImpact,JSGEnglishPrograms,JSGJourneyPlan}=window;
 const{draftKey,resultKey}=JSGRouteLanguages;
 const formTarget=document.getElementById('routeForm') as HTMLFormElement|null,resultTarget=document.getElementById('routeResult');
 if(!formTarget||!resultTarget||formTarget.dataset.routeInitialized==='true')return;
 const form=formTarget,result=resultTarget;
 let retired=false;
 const live=()=>!retired&&form.isConnected&&result.isConnected;
 form.dataset.routeInitialized='true';form.hidden=true;form.setAttribute('inert','');
 const field=(name:string)=>{const value=form.elements.namedItem(name);if(value&&'value' in value&&typeof value.value==='string')return value;throw Error('Missing planner field: '+name);};
 const{localeData,catalogCopy}=createPlannerCopy();
 const{recommendation,officialSource,dateLabel,formatBudget,selectedLabel}=createPlannerModel(window,{copy,language,quizCopy:()=>quiz.copy()});
    // Destinations added with the shared study catalogue must also be selectable
    // in the first questionnaire, not only after a route has been generated.
    for (const lang of ['ru','en','jp'] as const) {
        const copy=localeData[lang];
        for (const city of ["Nagoya", "Kobe", "Kanazawa", "Hiroshima", "Higashihiroshima", "Yokohama", "Tsukuba", "Nagano", "Okazaki", "Sendai", "Beppu", "Nara", "Kumamoto", "Kagoshima"]) {
            copy.options.city.push([city.toLowerCase(), JSGGuideCatalog.cityLabel(city, lang)]);
        }
    }
    let currentAnswers:PlannerAnswers|null = null;
    const current=()=>required(currentAnswers);
    const accountSave = JSGRouteLanguages.createRouteAccountSave();
    const saveFeedback = JSGRouteLanguages.createSaveFeedback();
    const resetConfirmation = JSGRouteLanguages.createRouteReset({ language, busy: () => accountSave.busy, onConfirm: restart, onUnavailable: message => saveFeedback.notice(message) });
    let studyController:StudyRuntimeController|null = null;
    let careerController:{update:()=>void}|null = null;
    let compareController:ReturnType<PlannerRuntime['JSGSchoolCompare']['mount']>|null = null;
    let flowController:PlannerFlow|null = null;
    let tripController:TripPlanBinding|null = null;
    let workController:WorkPlanBinding|null = null;
    let impactController:ReturnType<PlannerRuntime['JSGRouteImpact']['mount']>|null = null;
    let updateWorkRegions = () => {};
    const resultCoordinator = JSGRouteLanguages.createResultCoordinator({
        valid: validAnswers, live, busy: () => accountSave.busy,
        read: () => currentAnswers, commit: value => { currentAnswers = value as PlannerAnswers; },
        preview: () => impactController?.current() || null, change: changePlan,
        before: () => { impactController?.destroy(); impactController = null; },
        feedback: saveFeedback, write: storeLocally, href: () => location.href,
        replaceURL: path => history.replaceState(null, "", path)
    });
    const nativeFields=required(JSGRouteLanguages.mountQuestionnaireFields(form,questionnaireFieldsData(copy().budgetLabel)));
    const shell=required(JSGRouteLanguages.mountPlannerShell(form,result,shellData(),{
        onContinue:()=>boot.continueLocal(),onReady:()=>quiz.render(),onRetire:retire
    }));
    const quiz = window.JSGRouteQuiz.mount(form, language, () => copy(), {
        canEdit:()=>!accountSave.busy,
        onNext: () => questionnaire.advance(),
        onBack: () => questionnaire.back(),onError:message=>shell.error(message)
    });
    const routeStore=JSGRouteLanguages.createRouteStore(()=>window.localStorage,storageWarning);
    const questionnaire=required(JSGRouteLanguages.mountQuestionnaireForm(form,quiz,{
        active:()=>live()&&!accountSave.busy,continueLocal:continueLocally,advice:updateLanguageAdvice,
        clearError:()=>shell.clearError(),invalid:()=>shell.notice("validation"),
        draft:saveDraft,links:refreshStudyLinks,answers:getAnswers,valid:validAnswers,
        prefersEnglish:()=>JSGRouteLanguages.considersEnglish(getAnswers() as Answers),
        complete:answers=>{renderResult(applyRequestedSchool(answers));result.focus();}
    }));
    const boot=JSGRouteLanguages.createPlannerRestore({
        href:()=>location.href,replaceURL:path=>history.replaceState(null,"",path),
        workTargets:()=>JSGWorkGuide.options("en").workTarget.map(([id])=>id!),readLocal,
        restoreForm:value=>JSGRouteLanguages.restoreForm(form,value),profile:updateProfiles,question:value=>quiz.restore(value),
        patch:values=>{for(const [name,value] of Object.entries(values))field(name).value=value;},
        valid:validAnswers,result:renderResult,localStage:()=>flowController?.go(tripController?1:2),
        accountStage:editStudy=>{
            if(studyController&&editStudy){
                flowController?.go(0);const settings=result.querySelector<HTMLElement>(".study-config");
                settings?.scrollIntoView({block:"start",behavior:"auto"});settings?.querySelector("select")?.focus({preventScroll:true});
            }else flowController?.go(tripController?1:flowController?.finalStage??2);
        },
        load:goal=>window.JapanStartAccount?.loadPersonalRoute?.(goal),loading:pending=>shell.loading(pending),ready:()=>{shell.ready();refreshStudyLinks();},
        notice:kind=>shell.notice(kind),localFocused:()=>shell.localFocused(),focusQuestion:()=>quiz.focus()
    });

    function validAnswers(data:unknown):data is PlannerAnswers {
        const options=Object.fromEntries(["city","companions","age","education","japanese","experience","travelStyle"].map(group=>[
            group,(JSGRouteLanguages.options(group,"en",localeData.en.options[group])||localeData.en.options[group]!).map(([key])=>key)
        ]));
        return JSGRouteLanguages.validateRouteAnswers(data,options);
    }

    function storeLocally(key:string,value:unknown) { return routeStore.write(key,value); }

    function language():Language {
        let preference;
        try { preference = window.localStorage.getItem("siteLanguage"); } catch { /* Optional preference. */ }
        const value = window.appI18n?.getLanguage?.() || preference || "ru";
        return value==='ru'||value==='en'||value==='jp' ? value : "ru";
    }

    function storageWarning() { shell.storageWarning(); }
    function copy() { return localeData[language()]; }
    function shellData() {
        const c=copy(),q=JSGRouteQuiz.copy[language()];
        return {language:language(),intro:{eyebrow:c.eyebrow,title:q.title,text:q.intro,privacy:c.privacy},validation:c.error,login:c.login,failed:c.saveFailed};
    }
    function continueLocally() { boot.continueLocal(); }

    function questionnaireFieldsData(budgetLabel:string) {
        const c=copy(),lang=language(),path=JSGRoutePath.copy[lang];
        const labels=Object.fromEntries(["age","education","japanese","experience","travelStyle","tripDays","city","companions"].map(name=>[name,c[`${name}Label` as PlannerTextKey]]));
        labels.budget=budgetLabel;labels.targetDate=c.targetLabel;labels.studyTarget=path.target;
        for(const name of ["workTarget","workSector"] as const)labels[name]=JSGWorkGuide.questions(lang)[name][0];
        for(const name of ["studyTeaching","english"] as const)labels[name]=JSGRouteLanguages.question(name,lang)![0];
        const options=Object.fromEntries(["age","workTarget","workSector","education","japanese","studyTeaching","english","experience","travelStyle","city","companions"].map(name=>[
            name,JSGRouteLanguages.options(name,lang,c.options[name])||c.options[name]||(name==='workTarget'||name==='workSector'?JSGWorkGuide.options(lang)[name]:undefined)
        ]));
        options.studyTarget=["undecided","language","college","university"].map((value,index)=>[value,path.targets[index]]);
        return {prompt:c.select,labels,options};
    }

    function renderCopy() {
        if(!live())return;
        shell.localize(shellData());boot.refresh();
        nativeFields.update(questionnaireFieldsData(catalogCopy[language()].budgetLabel));
        document.title = `${copy().title} — Japan Start Guide`;
        updateLanguageAdvice();
        quiz.refresh();
        if (currentAnswers) renderResult(currentAnswers, false);
        resetConfirmation.refresh();
    }

    function updateProfiles() { questionnaire.profile(); }

    function updateLanguageAdvice() {
        if (!window.JSGRoutePath) return;
        JSGRoutePath.panel(document.getElementById("routeLanguageAdvice"), getAnswers(), language(), value => questionnaire.preparation(value), { questionnaire: true });
    }

    function getAnswers() { return JSGRouteLanguages.readRouteAnswers(form); }

    // School-detail links are only applied after the visitor completes the chosen
    // route. They never open a second calculator or override a different city/goal.
    function applyRequestedSchool(answers:CollectedAnswers) {
        const request = window.JSGTuitionEstimate?.readRequest(location.search);
        if (!request || !JSGRouteMatcher.languagePath(answers) || answers.studyPlan?.confirmed) return answers;
        const school = JSGStudyPlan.schools(JSGGuideCatalog).find(item => item.id === request.school);
        const city = JSGGuideCatalog.schoolCities(school).find(value => value.toLowerCase() === answers.city);
        if (!city || request.city && request.city !== city) return answers;
        return { ...answers, studyPlan: { ...JSGStudyPlan.normalize(undefined, answers, JSGGuideCatalog), school: request.school, confirmed: true, city, months: request.months } };
    }

    function refreshStudyLinks() {
        if(!live())return;
        const selected = form.hidden ? currentAnswers : getAnswers();
        if (!selected || selected.goal === "travel" || selected.goal === "work" && !JSGRouteMatcher.languagePath(selected)) {
            for (const link of document.querySelectorAll<HTMLAnchorElement>('#siteNavigation a[data-study-navigation]')) link.href = link.dataset.studyNavigation!;
            return;
        }
        const context = JSGRouteLanguages.studyContext.fromAnswers({ ...selected, languagePath: JSGRouteMatcher.languagePath(selected) ? "school" : selected.languagePath } as Parameters<typeof JSGRouteLanguages.studyContext.fromAnswers>[0]);
        for (const link of document.querySelectorAll<HTMLAnchorElement>('#routeResult a[href], #siteNavigation a[href]')) {
            if(link.closest('[data-result-catalog-root]'))continue;
            const url = new URL(link.href, location.href);
            if (url.origin !== location.origin) continue;
            if (link.closest('#siteNavigation') && ['/map.html', '/move.html'].includes(url.pathname)) {
                link.dataset.studyNavigation = url.pathname;
                link.href = url.pathname === '/map.html' ? JSGRouteLanguages.studyContext.mapUrl(context) : JSGRouteLanguages.studyContext.catalogueUrl(context);
                continue;
            }
            if (url.pathname === "/map.html" && !url.searchParams.has("mode")) link.href = JSGRouteLanguages.studyContext.mapUrl(context);
            if (url.pathname === "/move.html" && (url.hash === "#study" || url.searchParams.has("school"))) link.href = JSGRouteLanguages.studyContext.catalogueUrl(context, url.searchParams.get("school")??undefined);
        }
    }
    // Also covers React islands and links re-rendered after a school/city change.
    result.addEventListener("click", refreshStudyLinks, true);
    document.getElementById("siteNavigation")?.addEventListener("click", refreshStudyLinks, true);

    function renderCatalog(data:PlannerAnswers, introduction:ReturnType<PlannerRuntime['JSGRouteLanguages']['mountResultShell']>) {
        if (JSGRouteLanguages.exploresEnglish(data) || JSGRouteLanguages.needsStudyChoice(data, JSGRouteMatcher.languagePath(data))) return introduction.catalogue(null);
        if (!window.JSGRouteMatcher || !window.JSGGuideCatalog) return introduction.catalogue(null);
        if (data.goal === "work" && !JSGRouteMatcher.languagePath(data)) return introduction.catalogue(null);
        if ((data.goal === "study" || JSGRouteMatcher.languagePath(data)) && data.studyPlan) data = { ...data, city: data.studyPlan.city?.toLowerCase() || "any" };
        const selection = JSGRouteMatcher.match(data, JSGGuideCatalog);
        const c = catalogCopy[language()];
        introduction.catalogue({
            language:language(),city:data.city,anyCity:copy().anyCity,workTitle:copy().goalWork,canChoose:Boolean(window.JSGStudyPlan),
            navigation:JSGRouteLanguages.studyContext.fromAnswers(data),copy:c,
            selection:{...selection,items:selection.items.map(item=>({...item,
                ...(item.kind==="school"?{hasFees:Boolean(window.JSGSchoolFees?.list(item.schoolName,item.campusCity||undefined).length),media:window.JSGSchoolMedia?.get(item.schoolName,item.campusCity)}:{})
            }))}
        },{onChoose:selectStudySchool,busy:()=>accountSave.busy});
    }

    function selectStudySchool(id:string) {
        if(accountSave.busy||!studyController)return;
        studyController.selectSchool(id);
        if (studyController.selected()) flowController?.go(1);
    }

    function changePlan(next:ResultAnswers, commit:()=>unknown) {
        if(!live())return;
        const apply = () => { if (commit() !== false) impactController?.remember(); };
        if (!impactController?.request(next, apply)) apply();
    }

    function renderResult(value:unknown, persist = true) {
        if(!live())return;
        const session = resultCoordinator.begin(value, persist);
        if (!session) return;
        const tripStep = session.data.goal === "travel" ? Number(result.querySelector<HTMLElement>(".trip-plan")?.dataset.tripStep) : null;
        const workStep = session.data.goal === "work" ? Number(result.querySelector<HTMLElement>(".work-plan")?.dataset.workStep) : null;
        const data = session.data as PlannerAnswers;
        const { englishRoute, studyChoice } = session;
        flowController = null;
        tripController = null;
        workController = null;
        updateWorkRegions = () => {};
        careerController = null;
        const c = copy();
        const rec = recommendation(data);
        const source = officialSource(data.goal);
        result.classList.remove('route-short-result');
        const introduction = JSGRouteLanguages.mountResultShell(result, { introduction: {
            language: language(), copy: c, recommendation: rec, source,
            facts: {
                date: { label: c.factDate, value: dateLabel(data.targetDate) },
                city: { label: c.factCity, value: data.studyPlan?.city || (data.city === "any" ? c.anyCity : selectedLabel("city", data.city)) },
                budget: { label: c.factBudget, value: formatBudget(data.budget) },
                context: { label: c.factContext, value: rec.context }
            }
        }, save: {
            language: language(), copy: c,
            success: { career: JSGStudyCareer.copy[language()].accountSaved, work: window.JSGWorkPlan?.copy[language()].saveDone || c.accountSaved, travel: window.JSGTripPlan?.copy[language()].saveDone || c.accountSaved }
        } }, saveFeedback, { onSave: saveToAccount, onRestart: requestRestart });
        form.hidden = true;
        quiz.hideNote();
        if (window.JSGRoutePath) {
            introduction.preparationAdvice({ language: language(), advice: JSGRoutePath.adviceData(data, language()) }, { editable: () => session.active() && !accountSave.busy, onChoose: value => {
                const action = session.preparation(value);
                if (!action) return;
                if (action.kind === "inspect") {
                    flowController?.go(0);
                    result.querySelector<HTMLElement>(".route-catalog")?.scrollIntoView({ block: "start", behavior: "auto" });
                    result.querySelector<HTMLElement>("[data-study-school]")?.focus({ preventScroll: true });
                    return;
                }
                window.JSGSchoolCompare?.reset();
                const next = action.answers;
                field('languageSchool').value = "";
                field('languagePath').value = value;
                field('studyTarget').value = next.studyTarget || "undecided";
                renderResult(next);
                result.querySelector<HTMLElement>(".route-path-advice")?.querySelector<HTMLElement>(`[data-language-path="${value}"]`)?.focus();
            } });
        }
        renderCatalog(data, introduction);
        compareController = null;
        studyController = !englishRoute && !studyChoice && window.JSGStudyPlan?.mount(result, data, language(), (state, message, storageError) => {
            session.study(state, { saved: message, storage: storageError }, ({ state, cityChanged, dateChanged }) => {
                if (dateChanged) field('targetDate').value = state.start;
                if (dateChanged || cityChanged) introduction.updateFacts({
                    ...(dateChanged ? { date: dateLabel(state.start) } : {}),
                    ...(cityChanged ? { city: state.city || copy().anyCity } : {})
                });
                if (cityChanged) {
                    renderCatalog({ ...current(), city: state.city.toLowerCase() || "any" }, introduction);
                    refreshStudyLinks();
                }
            }, () => {
                compareController?.update();
                careerController?.update();
                flowController?.update(currentAnswers!);
            });
        }) || null;
        if (studyController) {
            session.adoptStudy(studyController.state());
            result.querySelectorAll<HTMLFieldSetElement>(".study-config fieldset, .study-continuation fieldset").forEach(field => { field.disabled = accountSave.busy; });
            JSGRouteLanguages.resultCatalogueFor(result.querySelector<HTMLElement>(".route-catalog"))?.lock(accountSave.busy);
            compareController = window.JSGSchoolCompare?.mount(result, () => required(studyController).state(), (id, programme, amounts:Partial<ComparisonAmounts> = {}) => {
                if (accountSave.busy) return;
                required(studyController).selectSchool(id);
                const field = result.querySelector<HTMLSelectElement>("#study-feeOption");
                if (programme && field && [...field.options].some(option => option.value === programme)) {
                    field.value = programme;
                    field.dispatchEvent(new window.Event("change", { bubbles: true }));
                }
                for (const key of ["rent", "living", "flight", "setup", "reserve"] as const) {
                    if (!Object.hasOwn(amounts, key)) continue;
                    const input = result.querySelector<HTMLInputElement>(`#study-${key}`)!;
                    input.value = amounts[key] as string;
                    input.dispatchEvent(new window.Event("change", { bubbles: true }));
                }
                flowController?.go(1);
            }, language(), () => accountSave.busy, JSGRouteMatcher.languagePath(data) ? "language" : data.languagePath === "skip" || ["college", "university"].includes(data.studyTarget!) ? JSGRouteMatcher.studyType(data) : null) || null;
        }
        introduction.studyOptions(englishRoute ? {
            kind: "english", language: language(), answers: data, catalogue: JSGEnglishPrograms.programmes,
            schoolNames: Object.fromEntries(JSGStudyPlan.schools(JSGGuideCatalog).map(s => [s.id, s.name]))
        } : studyChoice ? { kind: "choice", language: language() } : { kind: "none" }, {
            editable: () => !accountSave.busy,
            onJapanese() {
                const next = session.preferences({ studyTeaching: 'japanese', languagePath: '' });
                if (!next) return;
                field('studyTeaching').value = 'japanese'; field('languagePath').value = '';
                renderResult(next);
            },
            onChoose(value) {
                const next = session.preferences({ studyTarget: value });
                if (!next) return;
                field('studyTarget').value = value;
                renderResult(next);
                result.querySelector<HTMLElement>('#study-school')?.focus();
            }
        });
        document.querySelector<HTMLElement>(".route-progress-wrap")!.hidden = true;
        result.hidden = false;
        if (data.goal === "travel" && window.JSGTripPlan) {
            result.classList.remove("route-guided", "route-calm"); delete result.dataset.flowStage;
            window.JSGRouteFlow?.reset();
            tripController = required(JSGTripPlan.mount(result, current(), language(), (state, message, storageError) => {
                session.plan("tripPlan", state, { saved: message, storage: storageError });
            }, () => accountSave.busy, tripStep??undefined));
            session.adopt("tripPlan", tripController.state());
            flowController = tripController;
        } else if (data.goal === "work" && !studyController && window.JSGWorkPlan) {
            result.classList.remove("route-guided", "route-calm"); delete result.dataset.flowStage;
            window.JSGRouteFlow?.reset();
        } else if (englishRoute || studyChoice) {
            result.classList.remove('route-guided', 'route-calm'); delete result.dataset.flowStage;
            window.JSGRouteFlow?.reset();
            flowController = JSGRouteFlow.mount(result, null, language(), () => accountSave.busy, current());
        } else flowController = window.JSGRouteFlow?.mount(result, studyController, language(), () => accountSave.busy, current(), (studyPlan, message) => {
            session.alternative(studyPlan, next => {
                field('targetDate').value = next.targetDate!;
                renderResult(next);
                flowController?.go(flowController?.finalStage??2);
                if (saveFeedback.snapshot().phase !== "storage") saveFeedback.dirty(message);
                result.querySelector<HTMLElement>("#route-overview-heading")?.focus();
            });
        }) || null;
        careerController=JSGStudyCareer.mount(result,studyController,current,language(),careerPlan=>{
            const c = JSGStudyCareer.copy[language()];
            session.career(careerPlan, { saved: c.saved, storage: c.storage }, () => {
                careerController?.update();
                flowController?.update(currentAnswers!);
            });
        },()=>accountSave.busy);
        if(window.JSGJourneyPlan&&studyController&&data.goal==="study"){
            const journey=JSGJourneyPlan.mount(result,studyController,current,language(),(journeyPlan,message)=>{
                session.journey(journeyPlan, { saved: message, storage: JSGStudyCareer.copy[language()].storage }, () => {
                    flowController?.update(currentAnswers!);
                });
            },()=>accountSave.busy);
            flowController?.attachJourney?.(journey);
        }
        JSGWorkGuide.mount(result, current(), language(), patch => {
            const next = session.workChoice(patch);
            if (!next) return;
            field('workTarget').value = next.workTarget; field('workSector').value = next.workSector;
            updateProfiles();
            renderResult(next);
            workController?.go(0);
            result.querySelector<HTMLElement>(".work-guide h3")?.focus();
        }, () => accountSave.busy);
        if (data.goal === "work" && !studyController && window.JSGWorkPlan) {
            workController = required(JSGWorkPlan.mount(result, current(), language(), (state, message, storageError) => {
                session.plan("workPlan", state, { saved: message, storage: storageError });
            }, () => accountSave.busy, workStep));
            session.adopt("workPlan", workController.state());
            flowController = workController;
        }
        // A worker who chooses language preparation still needs a future work city.
        // Keep that city in workPlan, never in the selected school/campus settings.
        if (data.goal === "work" && studyController) {
            session.adopt("workPlan", JSGWorkBudget.normalize(current().workPlan,{...current(),city:""}));
            const workState=()=>required(current().workPlan);
            const change = (patch:Partial<WorkBudgetState>) => {
                if (!session.active() || !currentAnswers) return;
                session.plan("workPlan", JSGWorkBudget.normalize({ ...currentAnswers.workPlan, ...patch }),
                    { saved: copy().localSaved, storage: JSGWorkPlan.copy[language()].storage }, updateWorkRegions);
            };
            updateWorkRegions=()=>introduction.workPreparation({
                kind:"work",language:language(),value:workState().regions,city:workState().city,profile:currentAnswers,disabled:accountSave.busy,
                rents:JSGHousingData.cities.flatMap(city=>JSGHousingData.get(city).examples).filter(item=>item.type==="apartment"&&item.high!==null).map(item=>({...item,area:item.area[{ru:0,en:1,jp:2}[language()]]})),
            },{editable:()=>session.active()&&!accountSave.busy,
                onChange:regions=>change({regions}),onPick:(region,regions)=>change({city:region.city,regions,...(region.city!==workState().city?Object.fromEntries(JSGWorkBudget.housingKeys.map(key=>[key,null])):{})})
            });
            updateWorkRegions();
        }
        if (studyController && window.JSGRouteImpact) impactController = JSGRouteImpact.mount(result,current,language(),(previous,stage,trigger)=>{
            renderResult(previous,false);
            if (stage !== undefined && Number.isInteger(Number(stage))) flowController?.go(Number(stage));
            const focus=[...result.querySelectorAll<HTMLElement>('[id], [name], [data-study-school]')].find(el=>trigger&&(trigger.id&&el.id===trigger.id||trigger.name&&el.getAttribute('name')===trigger.name||trigger.school&&el.dataset.studySchool===trigger.school));
            focus?.focus({preventScroll:true});
        },()=>accountSave.busy);
        session.finish();
        refreshStudyLinks();
    }

    async function saveToAccount() {
        if(!live())return;
        if (impactController?.isPending()) return;
        if (accountSave.busy || !currentAnswers) return;
        if (tripController && !tripController.valid()) return;
        if (workController && !workController.valid()) return;
        const journey=currentAnswers.goal==="study"?window.JSGJourneyPlan?.calculate(currentAnswers):null;
        if(journey?.overlap){saveFeedback.notice(JSGJourneyPlan.copy[language()].overlap);flowController?.go(journey.path?.status==="overlap"?2:3);return;}
        const invalidDuration = result.querySelector<HTMLSelectElement>("#study-months");
        if (studyController && invalidDuration && !invalidDuration.checkValidity()) {
            saveFeedback.notice(invalidDuration.validationMessage);
            flowController?.go(1); invalidDuration.focus(); invalidDuration.reportValidity(); return;
        }
        const invalidCost = [...result.querySelectorAll<HTMLInputElement>(".study-config input, .study-continuation:not([hidden]) input, .journey-home:not([hidden]) input")].find(field => !field.disabled && !field.closest('[data-continuation-content][hidden]') && field.value !== "" && !field.validity.valid);
        if (invalidCost) {
            saveFeedback.notice({ ru: "Исправь выделенную сумму или дату перед сохранением.", en: "Correct the highlighted amount or date before saving.", jp: "保存前に強調された金額・日付を修正してください。" }[language()]);
            flowController?.go(invalidCost.name === "start" ? 1 : currentAnswers.goal==="study"&&window.JSGJourneyPlan?3:2);
            for (let parent = invalidCost.parentElement; parent && parent !== result; parent = parent.parentElement) if (parent.tagName === "DETAILS") (parent as HTMLDetailsElement).open = true;
            invalidCost.focus(); invalidCost.reportValidity(); return;
        }
        if (studyController && !studyController.selected()) {
            saveFeedback.notice({ ru: "Сначала выбери и подтверди школу и город в настройках обучения.", en: "Choose and confirm your school and city in the study settings first.", jp: "最初に留学設定で学校と都市を選択・確認してください。" }[language()]);
            result.querySelector<HTMLElement>(".study-config")?.scrollIntoView({ block: "start", behavior: "auto" });
            result.querySelector<HTMLElement>("#study-school")?.focus();
            return;
        }
        if (!saveFeedback.begin()) return;
        const kind = workController ? "work" : currentAnswers.goal === "study" && currentAnswers.careerPlan?.enabled ? "career" : tripController ? "travel" : studyController ? "study" : "general";
        const completion = accountSave.save(window.JapanStartAccount, () => JSGRouteLanguages.prepareRouteSave(currentAnswers, language(), {
            recommendation: recommendation(current()),
            study: studyController ? { title: studyController.title(), tasks: studyController.tasks() } : null,
            trip: tripController ? { title: tripController.title(), tasks: tripController.tasks() } : null,
            work: workController ? { title: workController.title(), tasks: workController.tasks() } : null
        }));
        resetConfirmation.refresh();
        tripController?.update();
        workController?.update();
        updateWorkRegions();
        careerController?.update();
        compareController?.update();
        flowController?.update(currentAnswers!);
        result.querySelectorAll<HTMLFieldSetElement>(".study-config fieldset, .study-continuation fieldset").forEach(field => { field.disabled = true; });
        JSGRouteLanguages.resultCatalogueFor(result.querySelector<HTMLElement>(".route-catalog"))?.lock(true);
        try {
            const outcome = await completion;
            if(live())saveFeedback.finish(outcome.status === "busy" ? "failed" : outcome.status, kind);
        } catch {
            if(live())saveFeedback.finish("failed");
        } finally {
            if(live()){
            resetConfirmation.refresh();
            result.querySelectorAll<HTMLFieldSetElement>(".study-config fieldset, .study-continuation fieldset").forEach(field => { field.disabled = false; });
            JSGRouteLanguages.resultCatalogueFor(result.querySelector<HTMLElement>(".route-catalog"))?.lock(false);
            tripController?.update();
            workController?.update();
            updateWorkRegions();
            careerController?.update();
            compareController?.update();
            flowController?.update(currentAnswers!);
            }
        }
    }

    function saveDraft() { storeLocally(draftKey,JSGRouteLanguages.captureDraft(form,quiz.current())); }

    function readLocal(key:string) { return routeStore.read(key); }


    function requestRestart() { resetConfirmation.open(); }

    function restart() {
        if(!live())return;
        if (accountSave.busy) return;
        resultCoordinator.invalidate();
        impactController?.destroy(); impactController = null;
        continueLocally();
        window.JSGRouteFlow?.reset(); flowController = null;
        window.JSGSchoolCompare?.reset();
        compareController = null;
        routeStore.remove(resultKey);
        currentAnswers = null;
        updateWorkRegions = () => {};
        result.hidden = true;
        JSGRouteLanguages.unmountSummaries(result);
        result.replaceChildren();
        form.hidden = false;
        document.querySelector<HTMLElement>(".route-progress-wrap")!.hidden = false;
        quiz.reset();
        shell.clearError();
        history.replaceState(null, "", location.pathname);
        form.querySelector<HTMLInputElement>("[name=goal]")!.focus();
    }

    function setDefaultTarget() {
        const target = form.querySelector<HTMLInputElement>('[name="targetDate"]')!;
        target.min = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
        target.max = "2099-12";
        // Never turn an unchosen date into an apparently confirmed arrival month.
    }

    window.addEventListener("languageChanged", renderCopy);
    const hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();};
    window.addEventListener('pagehide',hide);
    function retire(){
        if(retired)return;retired=true;
        resultCoordinator.invalidate();boot.destroy();questionnaire.destroy();
        impactController?.destroy();impactController=null;
        window.removeEventListener('languageChanged',renderCopy);
        window.removeEventListener('pagehide',hide);
        result.removeEventListener('click',refreshStudyLinks,true);
        document.getElementById('siteNavigation')?.removeEventListener('click',refreshStudyLinks,true);
    }

    renderCopy();
    setDefaultTarget();
    boot.run();
    return{retire,live};

}
