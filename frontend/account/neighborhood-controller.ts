import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {NeighborhoodPanel} from './NeighborhoodPanel';
import type {ArrivalRoute} from './arrival-model';
import type {NeighborhoodPorts,NeighborhoodDraft,NeighborhoodActions,NeighborhoodMapAction,NeighborhoodNotice,AccountNeighborhood} from './neighborhood-contract';
import type {NeighborhoodStage} from './neighborhood-model';

type BrowserWindow=Window & typeof globalThis;
interface Scope {owner:string;epoch:number;route:ArrivalRoute;stage:NeighborhoodStage;draft:NeighborhoodDraft;key:string}
const controllers=new WeakMap<Document,AccountNeighborhood>();
const language=(value:unknown)=>value==='en'||value==='jp'?value:'ru';
const initialDraft=(stage:NeighborhoodStage):NeighborhoodDraft=>({campus:stage.campuses.length===1?stage.campuses[0]!.id:stage.campuses.length?'':'manual',address:'',origin:'',mode:'transit'});
const savedText=(route:ArrivalRoute,field:'schoolAddress'|'accommodationAddress')=>{
  const state=route.arrivalState;return state&&typeof state==='object'&&typeof Reflect.get(state,field)==='string'?String(Reflect.get(state,field)):'';
};
/** Memory-only drafts. No request client, storage, geolocation or parallel saved
 * route owner exists here; map transmission is a separate confirmed effect. */
export function createAccountNeighborhood(doc:Document,win:BrowserWindow,ports:NeighborhoodPorts):AccountNeighborhood {
  if(doc!==win.document)throw Error('Cannot bind school neighbourhood to another document');
  const previous=controllers.get(doc);if(previous)return previous;
  const drafts=new Map<string,NeighborhoodDraft>(),selections=new Map<string,string>(),revisions=new Map<string,number>(),notices=new Map<string,NeighborhoodNotice>();
  let owner:string|null=null,epoch=0,clearSerial=0,retired=false,host:HTMLElement|null=null,root:Root|null=null,ownsSummary=false;
  const active=()=>!retired&&win.document===doc;
  const account=()=>{try{return ports.state();}catch{return null;}};
  const words=()=>ports.model.copy(ports.language());
  const stages=(route:ArrivalRoute|undefined)=>ports.model.stages(route,ports.catalogue(),ports.schools());
  const routes=()=>account()?.savedItems.filter(route=>route.itemType==='route'&&['study','work','move','travel'].includes(String(route.metadata?.goal))&&route.itemKey===`personal:${route.metadata?.goal}`)??[];
  function paint(view:ReturnType<typeof createElement>|null){
    if(!active())return;
    const target=doc.getElementById('schoolNeighborhood');if(!target?.isConnected)return;
    if(host&&host!==target){retire();return;}
    if(!root){if(target.childNodes.length||target.hasAttribute('data-account-neighborhood-owned'))return;host=target;host.dataset.accountNeighborhoodOwned='';ownsSummary=!host.hasAttribute('data-summary-root');host.dataset.summaryRoot='';root=createRoot(host);observer.observe(doc.body,{childList:true,subtree:true});}
    flushSync(()=>root!.render(view));
  }
  function reset(){epoch++;owner=null;drafts.clear();selections.clear();revisions.clear();notices.clear();clearSerial++;if(root&&active())paint(null);}
  function current(scope:Scope){
    if(!active()||scope.epoch!==epoch||owner!==scope.owner||account()?.user?.id!==scope.owner||!host?.isConnected)return false;
    const route=ports.currentRoute();if(route?.id!==scope.route.id||!account()?.savedItems.some(item=>item.id===route.id)||selections.get(route.id)!==scope.stage.identity||drafts.get(scope.key)!==scope.draft)return false;
    return stages(route).some(stage=>stage.identity===scope.stage.identity);
  }
  const enabled=(source:HTMLElement,scope:Scope)=>current(scope)&&source.ownerDocument===doc&&source.isConnected&&Boolean(host?.contains(source))
    &&!source.matches(':disabled,[readonly]')&&!source.closest('[hidden],[inert],fieldset[disabled]');
  function announce(scope:Scope,notice:NeighborhoodNotice){if(current(scope)){notices.set(scope.key,notice);render();}}
  function map(scope:Scope,source:HTMLButtonElement,action:NeighborhoodMapAction){
    if(!enabled(source,scope))return;
    const c=words(),draft=scope.draft,stage=stages(ports.currentRoute()).find(item=>item.identity===scope.stage.identity);
    const selected=stage?.campuses.find(campus=>campus.id===draft.campus),destination=ports.model.address(draft.campus==='manual'?draft.address:selected?.address);
    const start=action.kind==='directions'?ports.model.address(draft.origin):'',end=action.kind==='station'?action.station.query:destination;
    if(action.kind==='station'&&!selected?.stations.some(station=>station.query===action.station.query&&station.source===action.station.source))return;
    const url=action.kind==='directions'?ports.model.directions(start,end,draft.mode):ports.model.search(end,action.kind==='nearby'?action.category:'');
    if(!url){announce(scope,'invalid');return;}
    const details=[c.consent,start?`${c.from}: ${start}`:'',`${c.to}: ${end}`,action.kind==='nearby'?`${c.searchFor}: ${c[action.category==='stations'?'stationsCategory':action.category]}`:''].filter(Boolean).join('\n\n');
    let consent=false;try{consent=win.confirm(details)===true;}catch{/* No confirmation means no transmission. */}
    if(!consent){announce(scope,'cancelled');return;}
    if(!enabled(source,scope))return;
    // Only this short-lived effect anchor contains a private URL. It is outside
    // the React root, appears after confirmation, and is always removed.
    const anchor=doc.createElement('a');anchor.textContent='Google Maps';anchor.className='neighborhood-link';anchor.href=url;anchor.target='_blank';anchor.rel='noopener noreferrer';anchor.referrerPolicy='no-referrer';
    try{doc.body.append(anchor);anchor.click();announce(scope,'opened');}finally{anchor.remove();}
  }
  function actions(scope:Scope|null):NeighborhoodActions {
    const run=(source:HTMLElement,action:()=>void)=>{if(scope?enabled(source,scope):active()&&account()?.user?.id===owner&&source.isConnected&&Boolean(host?.contains(source))&&!source.closest('[hidden],[inert],fieldset[disabled]')&&!source.matches(':disabled,[readonly]'))action();};
    const update=()=>{if(scope){notices.delete(scope.key);render();}};
    const importField=(source:HTMLButtonElement,field:'schoolAddress'|'accommodationAddress')=>run(source,()=>{
      if(!scope||field==='schoolAddress'&&scope.stage.key!=='first')return;
      const route=ports.currentRoute();if(!route)return;const value=savedText(route,field);if(!ports.model.address(value))return;
      if(field==='schoolAddress'){scope.draft.address=value;scope.draft.campus='manual';}else scope.draft.origin=value;
      revisions.set(scope.key,(revisions.get(scope.key)??0)+1);update();
    });
    return{
      route:source=>run(source,()=>{const chosen=routes().find(route=>route.id===source.value);if(chosen?.itemKey)ports.selectRoute(chosen.itemKey);}),
      stage:source=>run(source,()=>{const route=ports.currentRoute();if(route&&stages(route).some(stage=>stage.identity===source.value)){selections.set(route.id,source.value);render();}}),
      campus:source=>run(source,()=>{if(scope&&(source.value==='manual'||source.value===''&&scope.stage.campuses.length>0||scope.stage.campuses.some(campus=>campus.id===source.value))){scope.draft.campus=source.value;update();}}),
      edit:(field,source)=>run(source,()=>{if(scope){scope.draft[field]=source.value;update();}}),
      mode:source=>run(source,()=>{if(scope&&['transit','walking','bicycling'].includes(source.value)){scope.draft.mode=source.value as NeighborhoodDraft['mode'];update();}}),
      importSchool:source=>importField(source,'schoolAddress'),importHousing:source=>importField(source,'accommodationAddress'),
      map:(source,action)=>{if(scope)map(scope,source,action);},
      clear:source=>run(source,()=>{if(scope){drafts.clear();revisions.clear();notices.clear();clearSerial++;notices.set(scope.key,'cleared');render();}})
    };
  }
  function render(){
    if(!active())return;const store=account();if(!store?.user){if(owner!==null)reset();return;}
    if(owner!==store.user.id){reset();owner=store.user.id;}
    const available=routes(),selectedRoute=ports.currentRoute(),route=available.find(route=>route.id===selectedRoute?.id),schoolStages=stages(route),valid=new Set(available.flatMap(route=>stages(route).map(stage=>`${route.id}|${stage.identity}`)));
    for(const key of drafts.keys())if(!valid.has(key)){drafts.delete(key);revisions.delete(key);notices.delete(key);}
    for(const key of selections.keys())if(!available.some(route=>route.id===key))selections.delete(key);
    const stage=schoolStages.find(stage=>stage.identity===selections.get(route?.id??''))??schoolStages[0]??null;
    let scope:Scope|null=null;
    if(route&&stage){selections.set(route.id,stage.identity);const key=`${route.id}|${stage.identity}`;if(!drafts.has(key))drafts.set(key,initialDraft(stage));scope={owner:owner!,epoch,route,stage,draft:drafts.get(key)!,key};}
    const draft=scope?.draft??{campus:'',address:'',origin:'',mode:'transit'},selected=stage?.campuses.find(campus=>campus.id===draft.campus),focus=doc.activeElement;
    const prior=focus instanceof win.HTMLElement&&host?.contains(focus)?focus.dataset.neighborhoodFocus:undefined;
    const lang=language(ports.language());
    paint(createElement(NeighborhoodPanel,{key:`${epoch}:${owner}:${scope?.key??route?.id??''}`,copy:words(),language:lang,routes:available.map(route=>({id:route.id,title:ports.routeTitle(route,lang)})),routeId:route?.id??'',stages:schoolStages,stage,selected,draft,
      draftKey:`${clearSerial}:${scope?.key??''}:${revisions.get(scope?.key??'')??0}`,hasSchoolAddress:Boolean(route&&ports.model.address(savedText(route,'schoolAddress'))),hasHousingAddress:Boolean(route&&ports.model.address(savedText(route,'accommodationAddress'))),
      destinationValid:Boolean(ports.model.address(draft.campus==='manual'?draft.address:selected?.address)),originValid:Boolean(ports.model.address(draft.origin)),notice:scope?notices.get(scope.key)??null:null,actions:actions(scope)}));
    if(prior&&doc.activeElement!==focus)Array.from(host?.querySelectorAll<HTMLElement>('[data-neighborhood-focus]')??[]).find(node=>node.dataset.neighborhoodFocus===prior)?.focus({preventScroll:true});
  }
  function open(){if(active()&&account()?.user)ports.setView();}
  function retire(){if(retired)return;reset();retired=true;observer.disconnect();win.removeEventListener('pagehide',hide);if(root){flushSync(()=>root!.unmount());root=null;host?.removeAttribute('data-account-neighborhood-owned');if(ownsSummary)host?.removeAttribute('data-summary-root');}host=null;}
  const observer=new win.MutationObserver(()=>{if(host&&!host.isConnected)retire();}),hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();};win.addEventListener('pagehide',hide);
  const api=Object.freeze({render,reset,open,label:()=>words().title,retire,active});controllers.set(doc,api);return api;
}
