import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import type {Root} from 'react-dom/client';
import {RoutePanel} from './RoutePanel';
import {createAccountRouteModel,personalRoutes,routeLanguage} from './route-model';
import {routeCopy,routeCompactCopy} from './route-copy';
import type {AccountRoute,AccountRoutePorts,PersonalRoute,RouteStage,RoutePresentation,RouteBudgetContext} from './route-contract';

type BrowserWindow=Window & typeof globalThis;
const controllers=new WeakMap<Document,AccountRoute>();
export function createAccountRoute(doc:Document,win:BrowserWindow,ports:AccountRoutePorts):AccountRoute{
  if(doc!==win.document)throw Error('Cannot bind account route to another document');
  const existing=controllers.get(doc);if(existing)return existing;
  const model=createAccountRouteModel(ports.models,ports.language),query=new URLSearchParams(win.location.search).get('route');
  const requestedKey=query&&['study','work','move','travel'].includes(query)?`personal:${query}`:'';
  let selectedKey='',owner:string|null=null,epoch=0,retired=false,host:HTMLElement|null=null,root:Root|null=null,ownsSummary=false;
  let stageScope='',priorLanguage='',announcement='';
  const selectedStages=new Map<string,number>(),expanded=new Map<string,boolean>(),pending=new Map<string,boolean>();
  const active=()=>!retired&&win.document===doc;
  const state=()=>{try{return ports.state();}catch{return null;}};
  function paint(value:ReturnType<typeof createElement>|null){if(root)flushSync(()=>root!.render(value));}
  function reset(){epoch++;selectedKey='';owner=null;stageScope='';priorLanguage='';announcement='';selectedStages.clear();expanded.clear();pending.clear();host?.removeAttribute('data-route-key');if(root&&active())paint(null);}
  function synchronize(){const current=state(),next=current?.user?.id??null;if(next!==owner){reset();owner=next;}return current;}
  const route=():PersonalRoute|undefined=>{const current=synchronize();if(!current?.user)return undefined;const list=personalRoutes(current);return list.find(item=>item.itemKey===selectedKey)||list.find(item=>item.itemKey===requestedKey)||list[0];};
  const currentBudget=()=>active()?model.budgetContext(route()):null;
  const live=(user:string|null,generation:number)=>active()&&Boolean(user)&&owner===user&&state()?.user?.id===user&&epoch===generation&&Boolean(host?.isConnected);
  function focus(key:string){if(!host?.isConnected||host.closest('[hidden],[inert]'))return;Array.from(host.querySelectorAll<HTMLElement>('[data-route-focus]')).find(element=>element.dataset.routeFocus===key)?.focus({preventScroll:true});}
  function stages(context:RouteBudgetContext):RouteStage[]{
    const lang=routeLanguage(ports.language()),c=routeCopy[lang],v=routeCompactCopy[lang],p=ports.models(),{route,m,a,state,study,work,trip,path}=context;
    const destination=work?work.state.city:trip?trip.state.city:study?state?.city:a.city,result:RouteStage[]=[];
    const add=(type:string,name:string,note:string,city:unknown,start:unknown)=>result.push({type,name,note,city,start,typeLabel:study?(v as Record<string,string>)[type]||c.types[type as keyof typeof c.types]||c.types[m.goal]:c.types[m.goal]});
    if(study){const school=p.study.schools(p.catalogue).find(school=>school.id===state?.school);
      add(school?.type||'study',school?p.catalogue.campusName(school,state?.city):route.title,`${state?.months} ${c.month}`,state?.city,state?.start);
      if(path&&p.continuation){const next=p.continuation.normalize(state?.continuation,state!),school=p.study.schools(p.catalogue).find(school=>school.id===next.school);add(next.type,school?p.catalogue.campusName(school,next.city):v.nextStudy,`${next.months} ${c.month}`,next.city,next.start);}
    }else add(m.goal,model.displayTitle(route,lang),'',destination,work?work.state.start:a.targetDate);
    const career=study?p.career?.summary(state!,{...a,goal:m.goal},lang):null;
    if(career)add('work',career.path,[career.sector,v.intention].filter(Boolean).join(' · '),a.careerPlan?.city,null);
    return result;
  }
  function selectRoute(key:string){if(!active())return;const current=synchronize();if(!current?.user||!personalRoutes(current).some(item=>item.itemKey===key))return;selectedKey=key;ports.overview();}
  function actions(context:RouteBudgetContext|null,stageData:readonly RouteStage[]):RoutePresentation['actions']{
    const user=owner,generation=epoch,scope=context?`${context.route.id}:${context.route.itemKey}`:'';
    const enabled=(source:HTMLElement)=>live(user,generation)&&source.ownerDocument===doc&&source.isConnected&&Boolean(host?.contains(source))&&!source.matches(':disabled,[readonly]')&&!source.closest('[hidden],[inert],fieldset[disabled]')&&ports.view()==='overview';
    const same=()=>{const current=currentBudget();return current&&`${current.route.id}:${current.route.itemKey}`===scope?current:null;};
    return{
      select:source=>{if(enabled(source))selectRoute(source.value);},
      stage:(index,source)=>{if(!enabled(source)||!same()||!stageData[index])return;selectedStages.set(scope,index);const item=stageData[index]!,lang=routeLanguage(ports.language()),city=ports.models().catalogue.cityLabel(item.city,lang)||routeCopy[lang].unknown;announcement=`${item.typeLabel}. ${item.name}. ${city}. ${item.note||''}`;render(true);},
      task:(task,source)=>{if(!enabled(source)||!same()||pending.has(task.id))return;const current=state(),fresh=current&&model.routeTasks(same()!.route,current.checklistItems).items.find(item=>item.id===task.id&&item.itemKey===task.itemKey);if(!fresh)return;
        const completed=source.checked,focusKey=source.dataset.routeFocus??'preparation';pending.set(task.id,completed);render();
        void(async()=>{try{await ports.updateTask(task.id,{completed});}finally{if(live(user,generation)){const restoreFocus=doc.activeElement===source&&Boolean(same());pending.delete(task.id);render();if(restoreFocus)focus(focusKey);}}})();
      },
      goal:source=>{if(!enabled(source))return;const current=same(),budget=current?.budget;if(!current||!budget?.complete||typeof budget.total!=='number'||!Number.isFinite(budget.total)||budget.total<0)return;
        const{work,trip,state}=current,date=work?work.state.start?`${work.state.start}-01`:'' : trip?trip.state.start:state?.start?`${state.start}-01`:'';
        ports.goal({owner:user!,name:model.displayTitle(current.route,routeLanguage(ports.language())).slice(0,100),planType:work?'move':trip?'travel':'study',total:budget.total,date});
      },
      convert:(source,text)=>{if(enabled(source)&&same()&&ports.price(text))ports.convert(source,text);},
      disclosure:(key,source)=>{if(active()&&source.ownerDocument===doc&&host?.contains(source)&&same()&&['stages','estimate','preparation'].includes(key))expanded.set(key,source.open);}
    };
  }
  function render(announce=false){
    if(!active())return;const current=synchronize();if(!current?.user||!ports.ready())return;
    const target=doc.getElementById('accountRoute');if(!target?.isConnected)return;if(host&&host!==target){retire();return;}
    if(!root){if(target.childNodes.length||target.hasAttribute('data-account-route-owned'))return;host=target;host.dataset.accountRouteOwned='';ownsSummary=!host.hasAttribute('data-summary-root');host.dataset.summaryRoot='';root=createRoot(host);observer.observe(doc.body,{childList:true,subtree:true});}
    const focused=doc.activeElement,prior=focused instanceof win.HTMLElement&&host?.contains(focused)?focused.dataset.routeFocus:undefined;
    for(const element of host!.querySelectorAll<HTMLDetailsElement>('details[data-route-section]'))expanded.set(element.dataset.routeSection!,element.open);
    const routes=personalRoutes(current),chosen=route(),context=model.budgetContext(chosen),scope=chosen?`${chosen.id}:${chosen.itemKey}`:'',lang=routeLanguage(ports.language());
    if(scope!==stageScope){expanded.clear();stageScope=scope;announcement='';}if(priorLanguage!==lang&&!announce)announcement='';priorLanguage=lang;
    if(chosen){selectedKey=chosen.itemKey;host!.dataset.routeKey=chosen.itemKey;}else{selectedKey='';host!.removeAttribute('data-route-key');}
    const stageData=context?stages(context):[],selected=selectedStages.get(scope)||0,index=stageData[selected]?selected:0;if(context)selectedStages.set(scope,index);
    const view:RoutePresentation={copy:routeCopy[lang],language:lang,routes,context,title:chosen?model.displayTitle(chosen,lang):'',destination:context?.work?context.work.state.city:context?.trip?context.trip.state.city:context?.study?context.state?.city:context?.a.city,
      stages:stageData,selectedStage:index,announcement,details:expanded,pending,tasks:chosen?model.routeTasks(chosen,current.checklistItems):{expected:0,keys:[],items:[]},models:ports.models(),ports,actions:actions(context,stageData)};
    paint(createElement(RoutePanel,{key:`${epoch}:${owner}`,p:view}));
    if(prior&&doc.activeElement!==focused){focus(prior);if(!host!.contains(doc.activeElement))focus('preparation');}
  }
  function retire(){if(retired)return;reset();retired=true;observer.disconnect();win.removeEventListener('languageChanged',changed);win.removeEventListener('jsg:exchange-rates-updated',changed);win.removeEventListener('pagehide',hide);if(root){flushSync(()=>root!.unmount());root=null;host?.removeAttribute('data-account-route-owned');if(ownsSummary)host?.removeAttribute('data-summary-root');}host=null;}
  const changed=()=>{if(state()?.user)render();},hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();},observer=new win.MutationObserver(()=>{if(host&&!host.isConnected)retire();});
  win.addEventListener('languageChanged',changed);win.addEventListener('jsg:exchange-rates-updated',changed);win.addEventListener('pagehide',hide);
  const api=Object.freeze({render:()=>render(),routeTasks:model.routeTasks,displayTitle:model.displayTitle,currentBudget,selectRoute,reset,retire,active});controllers.set(doc,api);return api;
}
