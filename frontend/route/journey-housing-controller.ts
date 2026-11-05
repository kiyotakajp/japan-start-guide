import type {Language} from './languages';
import type {RouteFlowController} from './route-flow-entry';
import type {JourneyAnswers,JourneyResult,JourneySettings} from './journey-plan-model';
import type {HousingOwner} from './journey-housing-owner';
import {housingCopy,housingDesign,osakaDorm,housingMovingSource} from './journey-housing-copy';

type CurrentAnswers=JourneyAnswers&{studyPlan:ReturnType<RouteFlowController['state']>};
export interface HousingControllerModels {
 JSGRouteLanguages:Pick<typeof import('./language-entry'),'resultFlowLayoutFor'|'mountJourneyHousingLayout'|'configureStudyContinuation'|'studyCareerFor'>;
 JSGJourneyNext?:{flow:{housing:number;plan:number}};
 JSGJourneyPlan:{normalize:(value:unknown)=>JourneySettings;calculate:(answers:JourneyAnswers)=>JourneyResult|null;copy:Record<Language,{overlap:string}>};
 JSGRouteBudget:{render:(target:HTMLElement,value:unknown,language:Language)=>unknown};
 JSGGuideCatalog:{cityLabel:(city:string,language:Language)=>string};
}
/** Live coordinator only: it projects canonical models and forwards explicit
 * edits to the original session, without a second settings or budget owner. */
export function mountJourneyHousingController(root:HousingControllerModels,result:HTMLElement,controller:RouteFlowController,getAnswers:()=>JourneyAnswers,language:Language,notify:(value:JourneySettings,message:string)=>void,busy:()=>boolean){
 const c=housingCopy[language],design=housingDesign[language],layout=root.JSGRouteLanguages.resultFlowLayoutFor(result),future=result.querySelector<HTMLElement>('.flow-future'),overview=result.querySelector<HTMLElement>('#route-overview');
 if(!layout||!future||!overview)throw Error('Housing needs this result layout and overview');
 const facts=result.querySelector('.route-facts')?.closest('details');if(facts){layout.class(facts,'housing-answers');layout.patch(facts,{answers:design.answers});}
 root.JSGRouteLanguages.studyCareerFor(result)?.futureStages(root.JSGJourneyNext?'2 3':'2');
 let view:HousingOwner|null=null;
 const current=():CurrentAnswers=>({...getAnswers(),studyPlan:controller.state()});
 const allowed=(key:string)=>!busy()&&!!view?.active()&&root.JSGJourneyPlan.calculate(current())?.housing.some(stage=>stage.key===key);
 view=root.JSGRouteLanguages.mountJourneyHousingLayout(result,{language,stage:root.JSGJourneyNext?.flow.housing??3,title:c.title,future,overview},{busy,
  type(key,type){if(!allowed(key))return;const latest=root.JSGJourneyPlan.normalize(getAnswers().journeyPlan);latest[key].housing=type;notify(latest,c.title);update();},
  buffer(months){if(!allowed('work'))return;const latest=root.JSGJourneyPlan.normalize(getAnswers().journeyPlan);latest.work.months=months;notify(latest,c.title);update();},
 });
 if(!view)throw Error('Housing owner is retired');
 layout.fold(view.snapshot().targets.report,c.grand,'journey-housing-report');
 result.querySelectorAll('.journey-home').forEach(element=>element.remove());
 const expenses=result.querySelector<HTMLDetailsElement>('[data-flow-expenses]');if(expenses){layout.patch(expenses,{flowAt:String(root.JSGJourneyNext?.flow.plan??4),label:({ru:'Уточнить обучение, перелёт и остальные расходы',en:'Refine tuition, flights and other costs',jp:'学費・航空券・その他の費用を調整'})[language]});expenses.open=false;}
 const guide=result.querySelector<HTMLElement>('[data-flow-housing]');if(guide)layout.remove(guide);
 for(const name of ['residenceCity','housing','rent','setup']){const label=result.querySelector(`.study-config [name="${name}"]`)?.closest('label');if(label)label.hidden=true;}
 const costs=result.querySelector<HTMLElement>('.continuation-costs');if(costs)costs.dataset.flowAt='2';
 root.JSGRouteLanguages.configureStudyContinuation(result,busy);
 function update(){
  if(!view?.active())return;
  const answers=current(),value=root.JSGJourneyPlan.calculate(answers);if(!value)return;
  const budget=result.querySelector<HTMLElement>('.study-budget');if(budget)root.JSGRouteBudget.render(budget,value.budget,language);
  root.JSGRouteLanguages.configureStudyContinuation(result,busy);
  const career=answers.careerPlan as {enabled?:unknown}|null|undefined;
  const incomplete=Boolean(answers.studyPlan.continuation?.enabled&&!value.housing.some(stage=>stage.key==='second')||career?.enabled&&!value.housing.some(stage=>stage.key==='work'));
  const gap=value.path?.status==='ready'?Number(value.path.gapMonths)*value.housing[0]!.monthly:0;
  const total=value.housing.reduce((sum,stage)=>sum+stage.total+(stage.moving?.total||0),0)+gap;
  view.update({language,busy:busy(),copy:c,design,incomplete,approximate:incomplete||!value.datesReady,overlap:value.overlap?root.JSGJourneyPlan.copy[language].overlap:null,total,gap:gap?{months:value.path!.gapMonths,amount:gap}:null,
   sources:[{title:c.moveSource,href:housingMovingSource},{title:c.feesSource,href:'guide.html#rental-help'}],
   stages:value.housing.map(stage=>{
    const basis=({ru:stage.example?'Пример оператора, в том числе цена «от»; не подтверждённый тариф твоего общежития.':`${stage.regional?'Региональный':'Общенациональный'} ориентир JASSO 2023 + плановый коэффициент типа жилья.`,en:stage.example?"Operator example, possibly a starting rate; not your dormitory's confirmed quote.":`${stage.regional?'Regional':'National'} JASSO 2023 reference with a planning factor.`,jp:stage.example?'事業者の例・最低表示料金の場合があります。選択した寮の確定料金ではありません。':`JASSO 2023の${stage.regional?'地域':'全国'}値＋計画係数。`})[language];
    return{...stage,cityLabel:root.JSGGuideCatalog.cityLabel(stage.city,language),fromLabel:root.JSGGuideCatalog.cityLabel(value.transitions.find(transition=>transition.stage===stage.key)?.from||'',language),basis:stage.rentBasis==='osaka-dorm-plan'?osakaDorm.basis[language]:basis,note:stage.rentBasis==='osaka-dorm-plan'?osakaDorm.label[language]:null};
   }),
  });
 }
 update();return{update,element:view.snapshot().targets.host};
}
