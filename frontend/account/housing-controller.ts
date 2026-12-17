import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {HousingPanel} from './HousingPanel';
import {accountHousingRoutes,accountHousingModel} from './housing-model';
import type {Language} from '../lib/preferences';
import {accountHousingCopy} from './housing-copy';
import type {AccountHousing,AccountHousingPorts,AccountHousingPresentation,AccountHousingUi} from './housing-contract';
type BrowserWindow=Window & typeof globalThis;
const owners=new WeakMap<Document,AccountHousing>();
export function createAccountHousing(doc:Document,win:BrowserWindow,ports:AccountHousingPorts):AccountHousing{
 if(doc!==win.document)throw Error('Cannot bind housing to another document');const previous=owners.get(doc);if(previous)return previous;
 let host:HTMLElement|null=null,root:Root|null=null,owner:string|null=null,epoch=0,retired=false;
 const ui:AccountHousingUi={selected:'',busy:false,expanded:false};
 const active=()=>!retired&&win.document===doc,state=()=>{try{return ports.state();}catch{return null;}};
 const live=(user:string|null,generation:number)=>active()&&Boolean(user)&&owner===user&&state()?.user?.id===user&&epoch===generation&&Boolean(host?.isConnected);
 function reset(){epoch++;owner=null;ui.selected='';ui.busy=false;ui.expanded=false;if(root)flushSync(()=>root!.render(null));}
 function focus(key:string){const node=Array.from(host?.querySelectorAll<HTMLElement>('[data-housing-focus]')??[]).find(node=>node.dataset.housingFocus===key);(node??host?.querySelector<HTMLElement>('summary'))?.focus();}
 function taskTitle(key:string,title:string,lang:Language){
  const match=/^(general|personal:(?:study|work|move|travel)):housing-v1:([1-9])$/.exec(key);
  if(!match)return title;
  const current=state(),route=current&&accountHousingRoutes(current).find(row=>row.itemKey===match[1]);
  if(!route&&match[1]!=='general')return title;
  const index=Number(match[2])-1;
  const label=(language:Language,stored=false)=>{
   const c=accountHousingCopy[language],step=c.steps[index];
   const name=route?(stored?route.title:ports.title?.(route,language)??route.title):c.general;
   return step&&`${name}: ${step[0]}`.slice(0,200);
  };
  return (['ru','en','jp'] as const).some(l=>label(l,true)===title)?label(lang)??title:title;
 }
 function presentation():AccountHousingPresentation{
  const current=state()!,language=ports.language(),routes=accountHousingRoutes(current);
  if(!ui.selected)ui.selected=routes[0]?.itemKey??'general';const route=routes.find(row=>row.itemKey===ui.selected);if(!route)ui.selected='general';
  const model=accountHousingModel(route,language,current.checklistItems,ports.work),school=ports.schools().find(row=>row.id===model.state?.school),user=owner,generation=epoch,selected=ui.selected;
  const enabled=(node:HTMLElement)=>{
   if(!live(user,generation)||node.ownerDocument!==doc||!node.isConnected||!host?.contains(node)||node.matches(':disabled,[readonly]')||node.closest('[inert],fieldset[disabled]'))return false;
   for(let parent:HTMLElement|null=node;parent;parent=parent.parentElement)if(parent.hidden&&parent.id!=='view-housing')return false;return true;
  };
  const same=()=>live(user,generation)&&ui.selected===selected;
  const copy=()=>accountHousingCopy[ports.language()];
  return{language,ports,ui,routes:routes.map(row=>({...row,title:ports.title?.(row,language)??row.title})),route,model,guideContext:{city:model.city,months:model.work?.months??model.state?.months,housing:model.work?.housing??model.state?.housing,rent:model.work?.housingMode==='manual'?model.work.rent:model.state?.rent,...(school?{school:{name:school.name,url:school.url}}:{}),language,travel:route?.metadata.goal==='travel',routeUrl:route?`personal-route.html?saved=${route.metadata.goal}${model.state?'&edit=study':''}#result`:'personal-route.html'},guideActive:()=>live(user,generation),actions:{
   select:node=>{if(enabled(node)&&!ui.busy&&(node.value==='general'||routes.some(row=>row.itemKey===node.value))){ui.selected=node.value;paint();}},
   expanded:node=>{if(active()&&host?.contains(node))ui.expanded=node.open;},
   add:node=>{if(!enabled(node)||ui.busy)return;const fresh=accountHousingModel(route,ports.language(),state()!.checklistItems,ports.work),missing=fresh.steps.filter(step=>!step.task);if(!missing.length)return;
    const items=missing.map(step=>({category:'housing',itemKey:step.key,title:`${route?.title||copy().general}: ${step.title}`.slice(0,200),completed:false,dueDate:null}));ui.busy=true;paint();
    void(async()=>{try{const success=await ports.importTasks(items);if(live(user,generation))ports.notice(success?copy().added:copy().saveError,!success);}finally{if(live(user,generation)){ui.busy=false;paint();if(same())focus('next');}}})();
   },
   toggle:(step,main,node)=>{if(!enabled(node)||ui.busy)return;const fresh=accountHousingModel(route,ports.language(),state()!.checklistItems,ports.work).steps.find(row=>row.key===step.key&&row.task?.id===step.task?.id);if(!fresh?.task)return;const completed=node.checked;ui.busy=true;paint();
    void(async()=>{try{await ports.updateTask(fresh.task!.id,{completed});}finally{if(live(user,generation)){ui.busy=false;paint();if(same())focus(main?'next':step.key);}}})();
   }
  }};
 }
 function paint(){if(!root||!state()?.user)return;const expanded=host?.querySelector<HTMLDetailsElement>('[data-housing-all]');if(expanded)ui.expanded=expanded.open;const p=presentation();flushSync(()=>root!.render(createElement(HousingPanel,{p})));}
 function render(){if(!active()||!ports.ready())return;const user=state()?.user?.id??null;if(owner!==user){reset();owner=user;}if(!user){reset();return;}
  const target=doc.getElementById('housingPreparation');if(!target?.isConnected)return;if(host&&host!==target){retire();return;}
  if(!root){if(target.hasAttribute('data-account-housing-owned'))return;host=target;host.dataset.accountHousingOwned='';host.dataset.summaryRoot='';root=createRoot(host);observer.observe(doc.body,{childList:true,subtree:true});}
  const focused=doc.activeElement,key=focused instanceof win.HTMLElement&&host?.contains(focused)?focused.dataset.housingFocus:undefined;paint();if(key&&doc.activeElement!==focused)focus(key);
 }
 function retire(){if(retired)return;reset();retired=true;observer.disconnect();win.removeEventListener('languageChanged',changed);win.removeEventListener('jsg:exchange-rates-updated',changed);win.removeEventListener('pagehide',hide);if(root)flushSync(()=>root!.unmount());host?.removeAttribute('data-account-housing-owned');host?.removeAttribute('data-summary-root');root=null;}
 const changed=()=>{if(state()?.user)render();},hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();},observer=new win.MutationObserver(()=>{if(host&&!host.isConnected)retire();});
 win.addEventListener('languageChanged',changed);win.addEventListener('jsg:exchange-rates-updated',changed);win.addEventListener('pagehide',hide);
 const api=Object.freeze({taskTitle,render,reset,retire,active,model:(route:Parameters<AccountHousing['model']>[0],language:Parameters<AccountHousing['model']>[1],tasks:Parameters<AccountHousing['model']>[2])=>accountHousingModel(route,language,tasks,ports.work)});owners.set(doc,api);return api;
}
