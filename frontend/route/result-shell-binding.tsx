import type { ReactNode } from 'react';
import {createPortal,flushSync} from 'react-dom';
import {ResultScaffold,ResultLayoutLifetime,resultTargetTags} from './ResultScaffold';
import type {ResultTargetKind} from './ResultScaffold';
import { ResultShell } from './ResultShell';
import type { ResultIntroductionSlots } from './ResultShell';
import { factKeys, resultFactPatchSchema } from './ResultIntroduction';
import type { ResultIntroductionData, ResultFactPatch } from './ResultIntroduction';
import type { SaveControlsData } from './SaveControls';
import type { SaveFeedback } from './save-feedback';
import { presentStudyOptions } from './result-study-options';
import type { ResultStudyOptionsData } from './result-study-options';
import type { ResultStudyOptionsActions } from './ResultStudyOptions';
import { normalize } from './languages';
import { resultAdviceSchema, resultWorkPreparationSchema } from './result-preparation';
import type { ResultAdviceData, ResultWorkPreparationData } from './result-preparation';
import type { PreparationAction } from './LanguageAdvice';
import { normalizePreferences, regions } from '../work/regions';
import type { WorkPreferences, WorkRegion } from '../work/regions';
import { resultCatalogueSchema, presentResultCatalogue } from './result-catalogue';
import { bindResultCatalogue } from './result-catalogue-binding';
import type { ResultCatalogueController, ResultCatalogueActions } from './result-catalogue-binding';
import { journeyNavigationSchema } from './journey-navigation';
import type { JourneyChoice, JourneyNavigationActions, JourneyNavigationData, JourneyNavigationSlots } from './journey-navigation';
import { workGuideSchema } from './work-guide';
import type { WorkGuideActions } from './work-guide';
import { bindWorkGuide } from './work-guide-binding';
import type { WorkGuideBinding } from './work-guide-binding';
import {createFlowLayout} from './flow-layout';
import type {FlowLayoutController} from './flow-layout';
import {createStudyCareer} from './study-career-controller';
import type {StudyCareerConfig,StudyCareerController} from './study-career-controller';
import {createHousingOwner} from './journey-housing-owner';
import type {HousingOwner,HousingLayoutConfig} from './journey-housing-owner';
import type {JourneyHousingActions} from './journey-housing';
import {createJourneyIntegration} from './journey-integration-controller';
import type {JourneyIntegrationConfig,JourneyIntegrationController} from './journey-integration-controller';
import {createOverview} from './overview-controller';
import type {OverviewConfig,OverviewController} from './overview-controller';
import {createComparisonOwner} from './school-comparison-owner';
import type {ComparisonOwner} from './school-comparison-owner';
import {createReadinessOwner,readinessViewSchema} from '../work/readiness-owner';
import type {ReadinessActions,ReadinessOwner} from '../work/readiness-owner';
import {createWorkPlanOwner} from '../work/plan-owner';
import type {WorkPlanConfig,WorkPlanOwner} from '../work/plan-owner';
import {createTripPlanOwner} from '../travel/trip-plan-owner';
import type {TripPlanConfig,TripPlanOwner} from '../travel/trip-plan-owner';

export interface ResultSaveActions { onSave: () => void; onRestart: () => void }
export interface ResultStudyActions extends ResultStudyOptionsActions { editable: () => boolean }
export interface ResultAdviceActions { editable: () => boolean; onChoose: (value: PreparationAction) => void }
export interface ResultWorkPreparationActions { editable: () => boolean; onChange: (value: WorkPreferences) => void; onPick: (region: WorkRegion, preferences: WorkPreferences) => void }
export interface ResultRootPorts { render: (host: HTMLElement, content: ReactNode) => void; cleanup: (host: HTMLElement, retire: () => void) => void }
interface SaveBinding { feedback: SaveFeedback; data: SaveControlsData; callbacks: ResultSaveActions; actions: HTMLElement; host: HTMLElement }
interface StudyBinding { host: HTMLElement; data: Exclude<ResultStudyOptionsData, { kind: 'none' }>; actions: ResultStudyActions }
interface AdviceBinding { host: HTMLElement; data: ResultAdviceData; actions: ResultAdviceActions }
interface WorkBinding { host: HTMLDetailsElement; data: ResultWorkPreparationData; actions: ResultWorkPreparationActions }
interface JourneyBinding { slots:JourneyNavigationSlots; data:JourneyNavigationData; actions:JourneyNavigationActions }
const bindings = new WeakMap<HTMLElement, ReturnType<typeof bindResultShell>>();

/** View lifecycle only: no answers, prices, account writes or persistence live here. */
export function bindResultShell(container: HTMLElement, introduction: ResultIntroductionData | null, roots: ResultRootPorts) {
  let retired = false, unsubscribe = () => {}, save: SaveBinding | null = null, options: StudyBinding | null = null;
  let advice: AdviceBinding | null = null, work: WorkBinding | null = null;
  let catalogue: { host: HTMLElement; controller: ResultCatalogueController } | null = null;
  let journey:JourneyBinding|null=null;
  const guides = new Map<HTMLElement, WorkGuideBinding>();
  let flow:FlowLayoutController|null=null;
  let career:StudyCareerController|null=null;
  let housing:HousingOwner|null=null;
  let integration:JourneyIntegrationController|null=null;
  let overview:OverviewController|null=null;
  let comparison:ComparisonOwner|null=null;
  const readiness=new Map<HTMLElement,ReadinessOwner>();let readinessSerial=0;
  let workPlan:WorkPlanOwner|null=null;
  let tripPlan:TripPlanOwner|null=null;
  const doc = container.ownerDocument;
  const host = doc.createElement('span'); host.hidden = true; host.dataset.resultShellRoot = '';
  if (introduction) container.replaceChildren(host);
  else container.append(host);
  interface Layout { view:ReactNode; target:HTMLElement|null; child:HTMLDivElement|null; parent:Node; own:{parent:Node;children:Node[]}[] }
  let serial=0,content:ReactNode=null;
  const layouts=new Map<number,Layout>();
  const release=()=>{if(retired)for(const frame of layouts.values())if(frame.target)frame.parent.appendChild(frame.target);};
  const renderTree=()=>flushSync(()=>roots.render(host,<ResultLayoutLifetime release={release}>{[...layouts.values()].map(frame=>frame.view)}{content}</ResultLayoutLifetime>));
  const mount=<K extends ResultTargetKind,>(kind:K)=>{
    const key=++serial,frame:Layout={view:null,target:null,child:null,parent:container,own:[]};
    frame.view=createPortal(<ResultScaffold kind={kind} target={node=>{if(node)frame.target=node;}} child={node=>{if(node)frame.child=node;}}/>,container,'result-layout-'+key);
    layouts.set(key,frame);renderTree();
    const target=frame.target;if(!target||target.localName!==resultTargetTags[kind])throw Error('Missing committed result target: '+kind);
    frame.own=[target,...target.querySelectorAll('*')].map(parent=>({parent,children:[...parent.childNodes]}));
    return {target:target as HTMLElementTagNameMap[typeof resultTargetTags[K]],child:frame.child};
  };
  const restore=(frame:Layout)=>{for(const{parent,children}of frame.own)for(const child of children)parent.appendChild(child);if(frame.target&&frame.target.parentNode!==frame.parent)frame.parent.appendChild(frame.target);};
  const remove=(target:HTMLElement)=>{for(const[key,frame]of layouts)if(frame.target===target){restore(frame);layouts.delete(key);renderTree();return;}};
  const slots:ResultIntroductionSlots|null=introduction?{heading:mount('heading').target,facts:mount('facts').target,reasons:mount('reasons').target,source:mount('source').target}:null;
  if(slots)container.append(host);
  const active = () => !retired && container.isConnected && host.isConnected && container.contains(host);
  const saveActive = () => active() && !!save && container.contains(save.host) && save.host.isConnected;
  const commitSave = () => { if (saveActive() && save && !['saving', 'saved'].includes(save.feedback.snapshot().phase)) save.callbacks.onSave(); };
  // Flow navigation intentionally forwards global save/reset actions to this toolbar,
  // even while its page is hidden. Keep these global proxies, but respect real locks.
  const onSave = () => { if (save && !save.host.closest('[inert],fieldset[disabled]')) commitSave(); };
  const onRestart = () => { if (saveActive() && save && !save.host.closest('[inert],fieldset[disabled]') && save.feedback.snapshot().phase !== 'saving') save.callbacks.onRestart(); };
  const optionsEditable = () => !!options && options.actions.editable() && save?.feedback.snapshot().phase !== 'saving';
  const optionsLive = () => active() && !!options && options.host.isConnected && container.contains(options.host) && !options.host.closest('[hidden],[inert],.flow-off,fieldset[disabled]') && optionsEditable();
  const onChoose = (value: 'college' | 'university') => { if (optionsLive() && options?.data.kind === 'choice' && (value === 'college' || value === 'university')) options.actions.onChoose(value); };
  const onJapanese = () => { if (optionsLive() && options?.data.kind === 'english' && normalize(options.data.answers).studyTeaching === 'both') options.actions.onJapanese(); };
  const editable = (view: AdviceBinding | WorkBinding | null) => !!view && view.actions.editable() && save?.feedback.snapshot().phase !== 'saving';
  // These are route-edit actions, including existing folded-page proxies. Do not
  // confuse CSS flow pages with a real lock or revive detached/retired targets.
  const live = (view: AdviceBinding | WorkBinding | null) => active() && !!view && view.host.isConnected && container.contains(view.host) && !view.host.closest('[inert],fieldset[disabled]') && editable(view);
  const onPreparation = (value: PreparationAction) => {
    if (live(advice) && advice && !advice.data.advice.disabled && ['optional', 'required'].includes(advice.data.advice.kind) && advice.data.advice.actions.some(item => item.value === value)) advice.actions.onChoose(value);
  };
  const onRegions = (value: WorkPreferences) => { if (live(work) && work && !work.data.disabled) work.actions.onChange(normalizePreferences(value)); };
  const onRegion = (value: WorkRegion, preferences: WorkPreferences) => {
    const region = regions.find(region => region.id === value.id);
    if (region && live(work) && work && !work.data.disabled) work.actions.onPick(region, normalizePreferences(preferences));
  };
  const journeyLive=(view:JourneyBinding|null,target:HTMLElement|undefined)=>active()&&!!view&&journey===view&&!!target&&container.contains(target)&&target.isConnected&&!target.closest('[hidden],[inert],.flow-off,fieldset[disabled]')&&view.actions.editable()&&save?.feedback.snapshot().phase!=='saving';
  const paint = () => {
    if (!active()) return;
    const currentJourney=journey;
    content=<ResultShell introduction={introduction} slots={slots} save={save ? { host: save.host, state: save.feedback.snapshot(), data: save.data, onSave, onRestart } : null} options={options ? { host: options.host, data: options.data, disabled: !optionsEditable(), onChoose, onJapanese } : null}
      advice={advice ? { host: advice.host, data: advice.data, disabled: advice.data.advice.disabled || !editable(advice), onChoose: onPreparation } : null}
      work={work ? { host: work.host, data: work.data, disabled: work.data.disabled || !editable(work), onChange: onRegions, onPick: onRegion } : null}
      catalogue={catalogue ? { host: catalogue.host, props: catalogue.controller.snapshot() } : null}
      guides={[...guides.values()].map(guide => guide.snapshot())} flow={flow?.snapshot()??null} career={career?.snapshot()??null} housing={housing?.snapshot()??null} integration={integration?.snapshot()??null} overview={overview?.snapshot()??null} comparison={comparison?.snapshot()??null} readiness={[...readiness.values()].map(owner=>owner.snapshot())} workPlan={workPlan?.snapshot()??null} tripPlan={tripPlan?.snapshot()??null}
      journey={currentJourney&&save?{slots:currentJourney.slots,data:currentJourney.data,disabled:!currentJourney.actions.editable()||save.feedback.snapshot().phase==='saving',save:{host:save.host,state:save.feedback.snapshot(),data:save.data,onSave,onRestart},onChoose:(choice:JourneyChoice)=>{const target=choice==='study'?currentJourney.slots.choices:currentJourney.slots.workChoice;if(journeyLive(currentJourney,target)&&(choice!=='study'||currentJourney.data.eligible))currentJourney.actions.onChoose(choice);},onAdvance:()=>{if(journeyLive(currentJourney,currentJourney.slots.panel))currentJourney.actions.onAdvance();},onSave:()=>{if(journeyLive(currentJourney,currentJourney.slots.panel))commitSave();}}:null} />;renderTree();
  };
  const binding = {
    active,
    flowLayout:()=>active()?flow:null,
    studyCareer:()=>active()?career:null,
    housing:()=>active()?housing:null,
    journeyIntegration:()=>active()?integration:null,
    overview:()=>active()?overview:null,
    workPlan:()=>active()?workPlan:null,
    tripPlan:()=>active()?tripPlan:null,
    attachTripPlan(config:TripPlanConfig){
      if(!active())throw Error('Result owner is retired');if(tripPlan||workPlan)throw Error('A plan is already mounted');
      if(config.answers.goal!=='travel'||!['ru','en','jp'].includes(config.language)||save&&save.data.language!==config.language||introduction&&introduction.language!==config.language)throw Error('Trip plan needs this result and language');
      const owner=createTripPlanOwner(container,config,{active:()=>active()&&tripPlan===owner,busy:()=>save?.feedback.snapshot().phase==='saving',paint,notice:message=>save?.feedback.notice(message),saved:()=>save?.feedback.snapshot().phase==='saved'});
      tripPlan=owner;paint();owner.prepare();const target=owner.snapshot().elements.section;if(!target)throw Error('Trip plan section is not mounted');
      roots.cleanup(target,()=>{if(tripPlan===owner){tripPlan=null;owner.retire();paint();}});return owner.binding;
    },
    attachWorkPlan(config:WorkPlanConfig){
      if(!active())throw Error('Result owner is retired');if(workPlan||tripPlan)throw Error('Work plan is already mounted');
      if(config.answers.goal!=='work'||config.answers.languagePath==='school'||save&&save.data.language!==config.language||introduction&&introduction.language!==config.language)throw Error('Work plan needs this result and language');
      const host=container.querySelector<HTMLElement>('.work-guide'),guide=host?guides.get(host)??null:null;
      const owner=createWorkPlanOwner(container,config,guide,{active:()=>active()&&workPlan===owner,busy:()=>save?.feedback.snapshot().phase==='saving',paint,notice:message=>save?.feedback.notice(message)});
      workPlan=owner;paint();owner.prepare();
      const target=owner.snapshot().elements.section;if(!target)throw Error('Work plan section is not mounted');
      roots.cleanup(target,()=>{if(workPlan===owner){workPlan=null;owner.retire();paint();}});return owner.binding;
    },
    attachReadiness(target:HTMLElement,value:unknown,actions:ReadinessActions){
      if(!active())throw Error('Result owner is retired');
      const data=readinessViewSchema.parse(value);
      if(target===container||target.ownerDocument!==doc||target.isConnected&&!container.contains(target)||target.childNodes.length||readiness.has(target))throw Error('Readiness needs an empty target in this result');
      if(save&&save.data.language!==data.language||introduction&&introduction.language!==data.language)throw Error('Readiness needs this result language');
      if([...readiness.values()].some(owner=>owner.snapshot().data.language!==data.language))throw Error('Readiness cannot mix result languages');
      const controller=createReadinessOwner(`work-readiness-${++readinessSerial}`,target,data,actions,{
        active:()=>active()&&readiness.get(target)===controller,contains:()=>container.contains(target),busy:()=>save?.feedback.snapshot().phase==='saving',paint,
        onRetire:()=>{if(readiness.get(target)===controller){readiness.delete(target);paint();}},
      });
      readiness.set(target,controller);roots.cleanup(target,controller.retire);paint();return controller;
    },
    attachComparisonHost(){
      if(!active())throw Error('Result owner is retired');if(comparison)throw Error('Comparison already belongs to this result');
      const before=container.querySelector<HTMLElement>('.study-plan');if(!before)throw Error('Comparison needs the study target');
      comparison=createComparisonOwner(container,before,{active,paint,language:()=>save?.data.language??introduction?.language});paint();return comparison;
    },
    attachOverview(config:OverviewConfig){
      if(!active())return null;if(overview)throw Error('Overview is already mounted');
      if(!container.contains(config.parent)||save&&save.data.language!==config.language||introduction&&introduction.language!==config.language)throw Error('Overview needs this result and language');
      overview=createOverview(container,config,{active,paint});paint();overview.prepare();return overview;
    },
    attachJourneyIntegration(config:JourneyIntegrationConfig){
      if(!active())return null;if(integration)throw Error('Journey integration is already mounted');
      if([config.future,config.pathParent,config.legalParent,...config.secondParent?[config.secondParent]:[]].some(target=>!container.contains(target))||save&&save.data.language!==config.language||introduction&&introduction.language!==config.language)throw Error('Journey integration needs this result and language');
      integration=createJourneyIntegration(container,config,{active,paint});paint();integration.prepare();return integration;
    },
    attachHousing(config:HousingLayoutConfig|null,actions:JourneyHousingActions,existing?:{host:HTMLElement;report:HTMLElement}){
      if(!active())return null;if(housing)throw Error('Housing is already mounted');
      if(config&&(!container.contains(config.future)||!container.contains(config.overview)||save&&save.data.language!==config.language||introduction&&introduction.language!==config.language))throw Error('Housing needs this result and language');
      if(existing&&(!container.contains(existing.host)||!container.contains(existing.report)||existing.host===existing.report||existing.host.childNodes.length||existing.report.childNodes.length))throw Error('Housing targets must be empty and belong to this result');
      housing=createHousingOwner(container,config,actions,{active,paint},existing);paint();return housing;
    },
    attachStudyCareer(config:StudyCareerConfig){
      if(!active())return null;if(career)throw Error('Career is already mounted');
      if(config.layout!==flow||save&&save.data.language!==config.language||introduction&&introduction.language!==config.language)throw Error('Career needs the current result language and layout');
      career=createStudyCareer(container,config,{active,paint});paint();career.prepare();return career;
    },
    createWorkGuide(scope:HTMLElement,parent?:HTMLElement){
      if(!active())return null;
      if(scope!==container&&!container.contains(scope)||parent&&!scope.contains(parent))throw Error('Work guide parent is outside its container');
      const target=mount('guide').target;target.remove();
      if(scope.classList.contains('route-guided')){target.dataset.flowAt='2';target.classList.toggle('flow-off',scope.dataset.flowStage!=='2');}
      if(parent)parent.append(target);
      else if(scope.classList.contains('route-guided'))scope.querySelector('.route-result-actions')?.before(target);
      else(scope.querySelector('.route-overview')??scope.querySelector('.route-result-head'))?.after(target);
      if(!scope.contains(target)){remove(target);return null;}
      return {target,release:()=>{const guide=guides.get(target);if(guide){guide.retire();guides.delete(target);paint();}remove(target);}};
    },
    attachWorkGuide(target: HTMLElement, value: unknown, actions: WorkGuideActions) {
      if (!active()) return null;
      const data = workGuideSchema.parse(value);
      if ((introduction && introduction.language !== data.language) || (save && save.data.language !== data.language)) {
        throw Error('Work guide needs the current result language');
      }
      if (!container.contains(target) || target.childNodes.length) throw Error('Work guide target must be empty and belong to this result');
      // A legacy stage refresh may remove the entire old target, never its React
      // children. Retire that detached portal before registering its replacement.
      const previousTargets:HTMLElement[]=[];
      for (const [previous, guide] of guides) if (!container.contains(previous)) { guide.retire(); guides.delete(previous); previousTargets.push(previous); }
      const controller = bindWorkGuide(target, container, data, actions, {
        paint, live: () => active() && guides.get(target) === controller,
        busy: () => save?.feedback.snapshot().phase === 'saving',
      });
      guides.set(target, controller); target.dataset.summaryRoot = ''; target.dataset.workGuideRoot = '';
      roots.cleanup(target, () => { controller.retire(); if (guides.get(target) === controller) { guides.delete(target); paint(); } });
      paint(); for(const previous of previousTargets)remove(previous); controller.prepare(); return controller;
    },
    attachJourneyNavigation(targets:JourneyNavigationSlots,value:unknown,actions:JourneyNavigationActions){
      if(!active())return null;
      const data=journeyNavigationSchema.parse(value);
      if(!save||save.data.language!==data.language||introduction&&introduction.language!==data.language)throw Error('Journey navigation needs matching save controls');
      if(journey||Object.values(targets).some(target=>!container.contains(target)||target.childNodes.length))throw Error('Journey slots must be empty and belong to this result');
      const view:JourneyBinding={slots:targets,data,actions};journey=view;
      for(const target of Object.values(targets))target.dataset.summaryRoot='';
      const retire=()=>{if(journey!==view)return;journey=null;paint();};
      roots.cleanup(targets.panel,retire);paint();
      return {update(value:unknown){if(!active()||journey!==view||!container.contains(targets.panel))return false;const next=journeyNavigationSchema.parse(value);if(next.language!==save?.data.language||next.language!==data.language)throw Error('Journey language changed without replacing the result');view.data=next;paint();return true;},retire};
    },
    catalogue(value: unknown, actions?: ResultCatalogueActions): boolean {
      if (!active()) return false;
      // Validate/project before retiring the current catalogue: a malformed refresh
      // must not discard its inspection state, selection or live comparison handle.
      const packet = value === null ? null : resultCatalogueSchema.parse(value);
      if (packet && !actions) throw Error('Catalogue actions are required');
      if (packet && (!slots || !container.contains(slots.reasons) || introduction?.language !== packet.language)) throw Error('Catalogue needs a matching result shell');
      const data = packet ? presentResultCatalogue(packet) : null, previous = catalogue;
      previous?.controller.retire();
      if (previous) roots.cleanup(previous.host, () => {});
      catalogue = null;
      if (data && slots && actions) {
        const target = mount('catalogue').target;
        (container.querySelector('.study-plan') || slots.reasons).before(target);
        const controller = bindResultCatalogue(target, data, actions, { paint, live: () => active() && container.contains(target), busy: () => save?.feedback.snapshot().phase === 'saving' });
        catalogue = { host: target, controller };
        roots.cleanup(target, () => { controller.retire(); if (catalogue?.controller === controller) { catalogue = null; paint(); } });
      }
      paint(); if(previous)remove(previous.host); return true;
    },
    preparationAdvice(value: unknown, actions: ResultAdviceActions): boolean {
      if (!active()) return false;
      const data = resultAdviceSchema.parse(value);
      if (!slots || !container.contains(slots.facts) || introduction?.language !== data.language) throw new Error('Advice needs a matching result shell');
      const target = advice?.host ?? mount('advice').target;
      target.className = `route-path-advice${data.advice.kind === 'required' ? ' route-language-required' : ''}`;
      target.dataset.summaryRoot = ''; target.dataset.resultLanguageAdvice = ''; target.hidden = data.advice.kind === 'hidden';
      if (!advice) slots.facts.after(target);
      advice = { host: target, data, actions }; paint(); return true;
    },
    workPreparation(value: unknown, actions: ResultWorkPreparationActions): boolean {
      if (!active()) return false;
      const data = resultWorkPreparationSchema.parse(value);
      if (data.kind === 'none') { const previous = work; work = null; paint(); if(previous)remove(previous.host); return true; }
      if (!save || !container.contains(save.actions) || introduction?.language !== data.language) throw new Error('Work preparation needs a matching result shell');
      const target = work?.host ?? mount('work').target;
      if (!work) {
        target.className = 'flow-details'; target.dataset.flowAt = '2'; target.classList.toggle('flow-off', container.dataset.flowStage !== '2');
        target.dataset.summaryRoot = ''; target.dataset.resultWorkPreparation = ''; save.actions.after(target);
      }
      work = { host: target, data, actions }; paint(); return true;
    },
    studyOptions(value: unknown, actions: ResultStudyActions): boolean {
      if (!active()) return false;
      const next = presentStudyOptions(value);
      if (next.kind === 'none') { const previous = options; options = null; paint(); if(previous)remove(previous.host); return true; }
      if (!slots || !container.contains(slots.reasons) || introduction?.language !== next.language) throw new Error('Study options need a matching result shell');
      const target = options?.host ?? mount('options').target; target.dataset.summaryRoot = ''; target.dataset.resultStudyOptions = '';
      delete target.dataset.studyChoice; delete target.dataset.languageProgrammes;
      if (next.kind === 'choice') target.dataset.studyChoice = ''; else target.dataset.languageProgrammes = '';
      if (!options) slots.reasons.before(target);
      options = { host: target, data: next, actions }; paint(); return true;
    },
    updateFacts(value: ResultFactPatch): boolean {
      if (!active() || !introduction || !slots || !container.contains(slots.facts)) return false;
      const patch = resultFactPatchSchema.parse(value), facts = { ...introduction.facts };
      for (const key of factKeys) if (patch[key] !== undefined) facts[key] = { ...facts[key], value: patch[key] };
      introduction = { ...introduction, facts }; paint(); return true;
    },
    attachSave(feedback: SaveFeedback, data: SaveControlsData, callbacks: ResultSaveActions): HTMLElement | null {
      if (!active()) return null;
      if(journey&&journey.data.language!==data.language)throw Error('Save controls cannot change the journey cohort language');
      if ([...guides.values()].some(guide => guide.snapshot().data.language !== data.language)) throw Error('Save controls cannot change the work guide cohort language');
      if([...readiness.values()].some(owner=>owner.snapshot().data.language!==data.language))throw Error('Save controls cannot change the readiness cohort language');
      if (!save) {
        const frame = mount('save'), actions = frame.target, target = frame.child;
        if(!target)throw Error('Missing committed save target');
        save = { feedback, data, callbacks, actions, host: target };
      } else save = { ...save, feedback, data, callbacks };
      unsubscribe(); unsubscribe = feedback.subscribe(paint); paint(); return save.actions;
    },
    // A visible sidebar may save while the main toolbar is on another flow page.
    saving() { return saveActive() && save ? { feedback: save.feedback, data: save.data, onSave: commitSave } : null; },
  };
  roots.cleanup(host, () => { retired = true;tripPlan?.retire();tripPlan=null;workPlan?.retire();workPlan=null;for(const owner of readiness.values())owner.retire();readiness.clear(); comparison?.retire();comparison=null;overview?.retire();overview=null;integration?.retire();integration=null;housing?.retire();housing=null;career?.retire();career=null;flow?.retire(); unsubscribe(); unsubscribe = () => {}; for (const guide of guides.values()) guide.retire(); guides.clear(); catalogue?.controller.retire(); if (catalogue) roots.cleanup(catalogue.host, () => {}); catalogue = null; journey=null; save = null; options = null; advice = null; work = null; introduction = null; if (bindings.get(container) === binding) bindings.delete(container); content=null;renderTree();for(const frame of layouts.values())restore(frame); });
  flow=createFlowLayout(container,{active,paint});
  bindings.set(container, binding); paint(); return binding;
}
export function resultShellFor(container: HTMLElement) { const binding = bindings.get(container); return binding?.active() ? binding : null; }
