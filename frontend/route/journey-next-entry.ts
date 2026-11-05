import type {Language} from './languages';
import type {RouteFlowCopy,RouteFlowController,RouteFlowAnswers} from './route-flow-entry';
import type {JourneyNavigationData,JourneyChoice} from './journey-navigation';
import type {WorkPreferences} from '../work/regions';
type Views=Pick<typeof import('./language-entry'),'resultFlowLayoutFor'|'mountJourneyNavigation'|'workLabel'>;
interface Answers extends RouteFlowAnswers {studyPlan?:ReturnType<RouteFlowController['state']>;careerPlan?:{enabled?:boolean;regions:WorkPreferences}}
interface Models {
 JSGJourneyHousing?:unknown;JSGRouteLanguages:Views;
 JSGJourneyPlan:{copy:Record<Language,RouteFlowCopy>;itinerary:(answers:Answers)=>Omit<JourneyNavigationData['stages'][number],'cityLabel'>[]};
 JSGStudyContinuation:{eligible:(state:ReturnType<RouteFlowController['state']>)=>boolean};
 JSGGuideCatalog:{cityLabel:(city:string,language:Language)=>string};JSGRouteFlow:{go:(value:number)=>void};
 JSGJourneyNext?:{flow:typeof flow;flowCopy:typeof flowCopy;staticPanel:typeof staticPanel;prepare:typeof prepare;update:(result:HTMLElement)=>void};
}
const root=globalThis as unknown as Models;
const views=new WeakMap<HTMLElement,{targets:{controls:HTMLElement;results:HTMLElement};update:()=>void}>();
const flow=Object.freeze({school:0,dates:1,study:2,work:3,housing:4,plan:5});
const pageCopy={
        ru:{study:"Учёба",work:"Работа",studyHint:"Добавь колледж или университет после языковой школы. Если дополнительная учёба не нужна, переходи к работе.",workHint:"Выбери сферу будущей работы и подходящий город. Если работа пока не входит в план, отключи этот этап и продолжай.",studyNext:"К учёбе →",workNext:"К работе →",studyEmpty:"Первый учебный этап уже выбран. Дополнительный колледж или университет здесь добавляется только после языковой школы.",skip:"Не добавлено · можно пропустить"},
        en:{study:"Study",work:"Work",studyHint:"Add college or university after language school. If you do not need further study, continue to work.",workHint:"Choose a work field and a suitable city. If work is not part of your plan yet, disable this stage and continue.",studyNext:"Continue to study →",workNext:"Continue to work →",studyEmpty:"Your first study stage is already selected. An extra college or university stage can be added here only after language school.",skip:"Not added · optional"},
        jp:{study:"進学",work:"就職",studyHint:"日本語学校の後の専門学校・大学を追加。進学が不要なら就職へ進みましょう。",workHint:"希望する仕事の分野と都市を選択。まだ就職を計画しない場合は、この段階を無効にして進めます。",studyNext:"進学へ →",workNext:"就職へ →",studyEmpty:"最初の留学先は選択済みです。ここで専門学校・大学を追加できるのは日本語学校の後だけです。",skip:"未追加・任意"}
    };
    function flowCopy(base:RouteFlowCopy,language:Language){
    const c=pageCopy[language]||pageCopy.ru,steps=[...base.steps],hints=[...base.hints],next=[...base.next];
        steps.splice(2,1,c.study,c.work);hints.splice(2,1,c.studyHint,c.workHint);
        next[1]=c.studyNext;next.splice(2,0,c.workNext);return {...base,steps,hints,next};
    }
const copy={
        ru:{route:"Твой маршрут",draft:"Это план, а не подтверждённые даты поступления или работы. Выборы можно изменить.",study:"Колледж или университет",work:"Работа в Японии",other:"Другой путь ↗",choose:"Добавить следующий этап",language:"Языковая школа",college:"Колледж",university:"Университет",pending:"Нужно уточнить",city:"Город пока не выбран",unit:"мес.",workStart:"Ориентир старта",next:"Следующий шаг",optional:"Учёба и работа — по желанию",optionalHint:"Можно перейти к жилью без дополнительных этапов.",housing:"Жильё и переезды",housingHint:"Тип жилья и расходы на каждый этап",plan:"Мой план",planHint:"Общий маршрут, сроки и расчёт",continue:"Продолжить →",save:"Сохранить черновик в кабинет",saving:"Сохраняем…",saved:"План сохранён",dream:"Большие мечты начинаются с плана",dreamHint:"Шаг за шагом — к твоей жизни в Японии.",selected:"Выбрано"},
        en:{route:"Your route",draft:"A plan, not confirmed admission or employment dates. You can change your choices.",study:"College or university",work:"Work in Japan",other:"Another path ↗",choose:"Add a next stage",language:"Language school",college:"College",university:"University",pending:"To be confirmed",city:"City not selected",unit:"months",workStart:"Planned start",next:"Next step",optional:"Further study and work are optional",optionalHint:"You can go to housing without adding another stage.",housing:"Housing and moves",housingHint:"Housing type and costs for each stage",plan:"My plan",planHint:"Your whole route, dates and estimate",continue:"Continue →",save:"Save draft to account",saving:"Saving…",saved:"Plan saved",dream:"Big dreams start with a plan",dreamHint:"Step by step towards your life in Japan.",selected:"Selected"},
        jp:{route:"あなたのルート",draft:"入学・就職が確定した日程ではなく、計画です。選択は変更できます。",study:"専門学校・大学",work:"日本で働く",other:"別の道 ↗",choose:"次のステップを追加",language:"日本語学校",college:"専門学校",university:"大学",pending:"要確認",city:"都市未選択",unit:"か月",workStart:"開始の目安",next:"次のステップ",optional:"進学・就職は任意",optionalHint:"追加せずに住居の設定へ進むこともできます。",housing:"住居・引越し",housingHint:"各段階の住居タイプと費用",plan:"マイプラン",planHint:"ルート全体・日程・試算",continue:"次へ →",save:"下書きをアカウントに保存",saving:"保存中…",saved:"保存済み",dream:"大きな夢は計画から",dreamHint:"日本での暮らしへ、一歩ずつ。",selected:"選択済み"}
    };

function required(scope:ParentNode,selector:string) {const node=scope.querySelector<HTMLElement>(selector);if(!node)throw Error('Missing journey target: '+selector);return node;}
function staticPanel(details:HTMLElement|null,level:'h3'|'h4'='h3'){const result=details?.closest<HTMLElement>('#routeResult');return result?root.JSGRouteLanguages.resultFlowLayoutFor(result)?.staticPanel(details,level)||details:details;}
/** Existing controllers own choices/calculations; JSX owns all step columns,
 * empty outlets and navigation. Only complete retained targets are reparented. */
function prepare(result:HTMLElement,future:HTMLElement,controller:RouteFlowController,getAnswers:()=>Answers,language:Language,busy:()=>boolean) {
 if(!root.JSGJourneyHousing)return null;
 const layout=root.JSGRouteLanguages.resultFlowLayoutFor(result);if(!layout)return null;
 const c=copy[language],pages=pageCopy[language],career=required(result,'#study-career'),continuation=result.querySelector<HTMLElement>('.study-continuation');
 const studyWrapper=continuation?.closest<HTMLElement>('.next-static-panel,details')??null;
 const oldHeading=required(future,':scope > h3'),oldHint=required(future,':scope > p');oldHeading.remove();oldHint.remove();
 career.querySelectorAll('.career-choices,.career-context,.career-guide-details').forEach(element=>element.remove());
 const frame=layout.nextLayout({future,retained:Array.from(future.children) as HTMLElement[],guideParent:required(career,'.career-content'),choose:c.choose});if(!frame)throw Error('Journey layout is already mounted or unavailable');
 const target=(name:keyof typeof frame.elements)=>{const node=frame.elements[name];if(!node)throw Error('Missing React journey outlet: '+name);return node;};
 const controls=target('controls'),cities=target('cities'),workMain=target('workMain'),headingSlot=target('heading'),hintSlot=target('hint'),selectors=target('choices'),workChoices=target('workChoices'),studyEmpty=target('empty'),panel=target('panel'),guideHost=target('guides');
 result.classList.add('journey-next-design');future.dataset.flowAt='2 3';
 if(!layout.class(studyWrapper,'next-study-panel'))studyWrapper?.classList.add('next-study-panel');
 if(studyWrapper){if(!layout.patch(studyWrapper,{flowAt:'2'}))studyWrapper.dataset.flowAt='2';for(const el of studyWrapper.querySelectorAll<HTMLElement>('[data-flow-at]'))el.dataset.flowAt='2';}
 workMain.append(career);career.dataset.flowAt='3';
 const costs=staticPanel(result.querySelector<HTMLElement>('.continuation-costs'),'h4');
 for(const[body,kind]of [[studyWrapper,'study'],[career,'work'],[costs,'route']] as const)if(body&&!body.closest('[data-continuation-root]')){if(!layout.patch(body,{icon:kind}))layout.icon(body.querySelector<HTMLElement>(':scope > .next-panel-heading, :scope > summary'),kind);}
 const live=()=>result.isConnected&&root.JSGRouteLanguages.resultFlowLayoutFor(result)===layout&&!busy();
 function choose(kind:JourneyChoice){
  if(!live())return;
  const input=kind==='study'?continuation?.querySelector<HTMLInputElement>('[name="continuation-enabled"]'):career.querySelector<HTMLInputElement>('[data-career-enabled]');
  if(!input||input.disabled||input.closest('[hidden],[inert],fieldset[disabled]'))return;
  const body=kind==='study'?studyWrapper:career;if(!body)return;if(body.tagName==='DETAILS')(body as HTMLDetailsElement).open=true;
  if(!input.checked)input.click();
  const focus=input.checked?(kind==='study'?continuation?.querySelector<HTMLElement>('[name="continuation-type"]'):controls.querySelector<HTMLElement>('[data-work-field][aria-pressed="true"]')):input;
  (focus||input).focus({preventScroll:true});(focus||input).scrollIntoView({block:'nearest',behavior:'auto'});
 }
 const currentLabel={ru:"Сейчас настраиваешь",en:"Editing now",jp:"現在設定中"}[language];
 function packet():JourneyNavigationData {
  const answers={...getAnswers(),studyPlan:controller.state()},pageFlow=flowCopy(root.JSGJourneyPlan.copy[language],language),page=(result.dataset.flowPage||'study') as keyof typeof flow;
  const eligible=root.JSGStudyContinuation.eligible(answers.studyPlan);
  return {language,copy:c,pages,currentLabel,page,next:pageFlow.next[flow[page]]||c.continue,
   eligible,studyEnabled:Boolean(answers.studyPlan.continuation?.enabled&&eligible),careerEnabled:Boolean(answers.careerPlan?.enabled),
   stages:root.JSGJourneyPlan.itinerary(answers).map(item=>({...item,cityLabel:root.JSGGuideCatalog.cityLabel(item.city,language)||c.city,...item.type==='work'?{description:root.JSGRouteLanguages.workLabel(answers.careerPlan!.regions,language)||c.pending}:{}})),
  };
 }
 const navigation=root.JSGRouteLanguages.mountJourneyNavigation(result,{heading:headingSlot,hint:hintSlot,choices:selectors,workChoice:workChoices,empty:studyEmpty,panel,guides:guideHost},packet(),{editable:live,onChoose:choose,onAdvance:()=>{if(live())root.JSGRouteFlow.go(Number(result.dataset.flowStage)+1);}});
 function update(){if(!result.isConnected||root.JSGRouteLanguages.resultFlowLayoutFor(result)!==layout)return;const value=packet();frame!.update({careerEnabled:value.careerEnabled,eligible:value.eligible});navigation?.update(value);}
 const view={targets:{controls,results:cities},update};views.set(result,view);update();return view;
}
root.JSGJourneyNext=Object.freeze({flow,flowCopy,staticPanel,prepare,update(result:HTMLElement){views.get(result)?.update();}});

