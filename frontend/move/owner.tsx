import {createPortal} from 'react-dom';
import {joinTravelTree} from '../travel/view-tree';
import {useRouteVisitor} from '../route/RouteVisitorText';
import type {RouteVisitorApi} from '../route/RouteVisitorText';
import type {Language} from '../route/languages';
import type {StudyContext} from '../route/study-context';
import type {MoveModels,InstitutionFilters,InstitutionType,ListedInstitution,StudentTab,WorkPath} from './types';
import {createMoveModel} from './model';
import type {MoveModel} from './model';
import {MovePage} from './MovePage';
import {MoveWorkContent} from './MoveWorkContent';
import {MoveStudentContent,MoveArrivalChecklist} from './MoveStudentContent';
import {MoveRequirements} from './MoveRequirements';
import {MoveInstitutionFilters} from './MoveInstitutionFilters';
import type {MoveFilterAction} from './MoveInstitutionFilters';
import {MoveInstitutionCards,MoveInstitutionDialogContent} from './MoveInstitutionContent';
import type {MovePagePresentation} from './page-types';

interface SavedItem{itemType:string;itemKey:string;title:string;metadata:Record<string,string|number|null>}
export type MoveWindow=Window&typeof globalThis&MoveModels&{
 translations?:Record<Language,Record<string,string>>;
 JapanStartAccount?:{saveItem:(item:SavedItem)=>unknown;removeItem:(type:string,key:string)=>unknown};
 JSGVisitorTools?:RouteVisitorApi;
};
interface InstitutionFrame{type:InstitutionType;language:Language;model:MoveModel;schools:ListedInstitution[];filterRevision:number;requirementRevision:number}
interface DialogFrame{type:InstitutionType;school:ListedInstitution;language:Language;model:MoveModel;filters:InstitutionFilters;revision:number}
const emptyFilters=():InstitutionFilters=>({search:'',teaching:'all',advancedOpen:false,englishHelpOpen:false,city:'all',field:[],level:[],extra:[],sort:'default'});
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const typeOf=(value:unknown):value is InstitutionType=>value==='language'||value==='university'||value==='college';
const documents=new WeakMap<Document,ReturnType<typeof installMovePage>>();

/** One controller for the whole page. It borrows catalogues, costs, navigation
 * and account services; the only persisted values are the existing three keys. */
export function mountMovePage(doc:Document,win:MoveWindow){
 const previous=documents.get(doc);if(previous)return previous.active()?previous:null;
 const main=doc.getElementById('siteMain'),dialog=doc.getElementById('institutionDialog');
 if(!(main instanceof win.HTMLElement)||!(dialog instanceof win.HTMLDialogElement)||win.document!==doc||!win.JSGGuideCatalog||!win.JSGStudyContext)return null;
 const binding=installMovePage(doc,win,main,dialog);if(binding)documents.set(doc,binding);return binding;
}

function installMovePage(doc:Document,win:MoveWindow,main:HTMLElement,dialog:HTMLDialogElement){
 let disposed=false,observer:MutationObserver|null=null;
 const live=()=>!disposed&&doc===win.document&&main.isConnected&&dialog.isConnected;
 const languageNow=():Language=>{const value=win.appI18n?.getLanguage();return value==='en'||value==='jp'?value:'ru';};
 const initialLanguage=languageNow(),filters=emptyFilters();let language=initialLanguage;
 let context:StudyContext=win.JSGStudyContext.read(win.location.search)||win.JSGStudyContext.normalize();
 filters.city=context.city==='any'?'all':context.city;filters.teaching=context.teaching==='any'?'all':context.teaching;
 const model=(lang:Language,projectionFilters:InstitutionFilters=filters,projectionContext:()=>StudyContext=()=>context)=>{
  const services:MoveModels={JSGGuideCatalog:win.JSGGuideCatalog,JSGStudyContext:win.JSGStudyContext,appI18n:{getLanguage:()=>lang,t:key=>{
   const dictionary=win.translations;
   return dictionary?(Object.hasOwn(dictionary[lang],key)&&dictionary[lang][key]||Object.hasOwn(dictionary.ru,key)&&dictionary.ru[key]||key):win.appI18n?.t(key)||key;
  }}};
  for(const name of ['JSGInstitutionData','JSGSchoolProfiles','JSGEnglishPrograms','moveDetailTranslations']as const)if(win[name])Object.assign(services,{[name]:win[name]});
  return createMoveModel(services,{initialLanguage,state:projectionFilters,language:()=>lang,context:projectionContext});
 };
 let layoutModel=model(language),goal:'study'|'work'|null=null,studyVisible=false,workVisible=false,resultVisible=false,type:InstitutionType|null=null,workPath:WorkPath|null=null;
 let institution:InstitutionFrame|null=null,work:{path:WorkPath;language:Language;model:MoveModel;revision:number}|null=null;
 let details:DialogFrame|null=null,activeDetails:{type:InstitutionType;id:string;name:string}|null=null,backdropPress=false;
 let revision=0,studentOpen=false,tab:StudentTab='arrival',studentRevision=0,arrivalRevision=0,notice=false;
 let resultTitle=layoutModel.t('moveResultTitle'),resultText=layoutModel.t('moveResultText');
 function read(key:string):unknown{try{return JSON.parse(win.localStorage.getItem(key)||'null');}catch{return null;}}
 function array(key:string):unknown[]{const value=read(key);return Array.isArray(value)?value:[];}
 function save(key:string,value:unknown){try{win.localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
 let done=array('jsgArrivalChecklistV1'),selected=read('jsgSelectedStudyOption'),favorites=array('japanFavoriteInstitutions');
 const selectedId=()=>object(selected)&&typeof selected.id==='string'?selected.id:undefined;
 const favorite=(value:DialogFrame)=>favorites.some(item=>object(item)&&item.name===value.school.name&&item.type===value.type);
 const listeners:(()=>void)[]=[];
 function listen(target:EventTarget,event:string,handler:EventListener){target.addEventListener(event,handler);listeners.push(()=>target.removeEventListener(event,handler));}
 function dispose(){if(disposed)return;disposed=true;observer?.disconnect();observer=null;for(const remove of listeners.splice(0))remove();}
 const owner=joinTravelTree(main,dispose);
 if(!owner)throw Error('The move page cannot claim a detached or retired presentation tree');
 const getVisitor=()=>win.JSGVisitorTools;
 function View(){
  const api=useRouteVisitor(doc,getVisitor),visitor=api?{...api,readingLanguage:language}:null,frame=institution,dialogFrame=details;
  const slots:MovePagePresentation['slots']={
   work:work?<MoveWorkContent model={work.model} path={work.path} language={work.language} visitor={visitor} key={work.revision}/>:null,
   filters:frame?<MoveInstitutionFilters model={frame.model} services={win} type={frame.type} language={frame.language} filters={filters} context={context} count={frame.schools.length} onAction={filterAction} visitor={visitor} key={frame.filterRevision}/>:null,
   cards:frame?<MoveInstitutionCards model={frame.model} services={win} type={frame.type} language={frame.language} filters={filters} schools={frame.schools} openId={activeDetails?.id||null} onOpen={school=>openDetails(frame.type,school)} onReset={()=>{resetFilters();updateInstitutions(frame.type);focus('institutionSearchInput');}} onEnglish={()=>{showInstitutions('university');filters.teaching='english';updateInstitutions('university');focus('institutionTeachingEnglish');}} visitor={visitor} key={frame.filterRevision}/>:null,
   requirements:frame?<MoveRequirements model={frame.model} type={frame.type} language={frame.language} visitor={visitor} key={frame.requirementRevision}/>:null,
   arrival:<MoveArrivalChecklist model={layoutModel} language={language} done={done} onToggle={toggleArrival} onReset={()=>{if(!live())return;done=[];save('jsgArrivalChecklistV1',done);arrivalRevision++;paint();}} visitor={visitor} key={arrivalRevision}/>,
   student:<MoveStudentContent model={layoutModel} language={language} tab={tab} visitor={visitor} key={studentRevision}/>
  };
  return <>{createPortal(<MovePage model={layoutModel} language={language} goal={goal} studyVisible={studyVisible} workVisible={workVisible} resultVisible={resultVisible} type={type} workPath={workPath} studentOpen={studentOpen} tab={tab} done={done} notice={notice} resultTitle={resultTitle} resultText={resultText} slots={slots} actions={actions} visitor={visitor}/>,main,'move-main')}
   {createPortal(dialogFrame?<MoveInstitutionDialogContent model={dialogFrame.model} services={win} type={dialogFrame.type} language={dialogFrame.language} filters={dialogFrame.filters} school={dialogFrame.school} selectedId={selectedId()} favorite={favorite(dialogFrame)} onSelect={selectStudy} onFavorite={toggleFavorite} onClose={()=>{if(live()&&dialog.open)dialog.close();}} key={dialogFrame.revision}/>:null,dialog,'move-institution-dialog')}
  </>;
 }
 function paint(){if(live())owner!.render(<View/>);}
 function focus(id:string){doc.getElementById(id)?.focus({preventScroll:true});}
 function scroll(id:string){doc.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'});}
 function clearWork(){workPath=null;work=null;}
 function showGoal(value:'study'|'work'|null){
  if(!live())return;if(value)goal=value;studyVisible=value==='study';workVisible=value==='work';resultVisible=false;clearWork();paint();scroll(value==='study'?'studyOptions':value==='work'?'workEmptyBox':'goalOptions');
 }
 function updateUrl(schools:readonly ListedInstitution[],currentType:InstitutionType){
  const url=new win.URL(win.location.href),params=win.JSGStudyContext.params(model(language).currentStudyContext());
  for(const key of ['path','teaching','city','goal','preparation']){url.searchParams.delete(key);const value=params.get(key);if(value!==null)url.searchParams.set(key,value);}
  if(url.searchParams.has('school')&&!schools.some(school=>`${currentType}-${school.originalIndex}`===url.searchParams.get('school')))url.searchParams.delete('school');
  win.history.replaceState(null,'',`${url.pathname}${url.search}${url.hash}`);
  for(const link of doc.querySelectorAll<HTMLAnchorElement>('#siteNavigation a[href]'))if(new win.URL(link.href,win.location.href).pathname==='/map.html')link.href=win.JSGStudyContext.mapUrl(model(language).currentStudyContext());
 }
 function updateInstitutions(currentType:InstitutionType,resetRequirements=false){
  if(!live())return;
  const advanced=doc.getElementById('institutionAdvanced'),help=doc.getElementById('institutionEnglishHelp');
  if(advanced instanceof win.HTMLDetailsElement)filters.advancedOpen=advanced.open;
  if(help instanceof win.HTMLDetailsElement)filters.englishHelpOpen=help.open;
  const focused=doc.activeElement instanceof win.HTMLElement&&doc.getElementById('institutionFilters')?.contains(doc.activeElement)?doc.activeElement:null;
  const identity=focused?{id:focused.id,group:focused.dataset.filterGroup,value:focused.dataset.filterValue,start:focused instanceof win.HTMLInputElement?focused.selectionStart:null,end:focused instanceof win.HTMLInputElement?focused.selectionEnd:null}:null;
  const projection=model(language),schools=projection.getFilteredInstitutions(currentType);
  const requirementRevision=resetRequirements||!institution?++revision:institution.requirementRevision;
  institution={type:currentType,language,model:projection,schools,filterRevision:++revision,requirementRevision};
  const opened=dialog.open&&activeDetails?.type===currentType?schools.find(school=>school.name===activeDetails?.name):undefined;
  if(dialog.open&&!opened)dialog.close();
  updateUrl(schools,currentType);paint();
  if(opened)openDetails(currentType,opened);
  if(identity){
   const target=(identity.id?doc.getElementById(identity.id):[...doc.querySelectorAll<HTMLElement>('#institutionFilters [data-filter-group]')].find(node=>node.dataset.filterGroup===identity.group&&node.dataset.filterValue===identity.value))||doc.getElementById('institutionSearchInput');
   target?.focus({preventScroll:true});if(identity.id==='institutionSearchInput'&&identity.start!==null&&target instanceof win.HTMLInputElement)target.setSelectionRange(identity.start,identity.end);
  }
 }
 function showInstitutions(next:InstitutionType,applyingContext=false){
  if(!live())return;
  if(institution?.type!==next){
   filters.search='';filters.field=[];filters.level=[];filters.extra=[];
   const chain=context.path===`language-${next}`||next==='language'&&model(language).isLanguagePreparation(next)||context.path==='study-work';
   if(!chain&&!applyingContext)context={...context,path:next};
  }
  type=next;resultTitle=layoutModel.t(layoutModel.getMoveResultTitleKey(next));resultText=layoutModel.t(layoutModel.getMoveResultTextKey(next));
  resultVisible=true;updateInstitutions(next,true);scroll('moveResult');
 }
 function resetFilters(){
  context=win.JSGStudyContext.normalize();doc.getElementById('institutionAdvanced')?.removeAttribute('open');doc.getElementById('institutionEnglishHelp')?.removeAttribute('open');Object.assign(filters,emptyFilters());
 }
 function filterAction(action:MoveFilterAction){
  if(!live()||!institution)return;
  if(action.kind==='disclosure'){filters[action.name]=action.open;return;}
  if(action.kind==='search')filters.search=action.value;
  else if(action.kind==='teaching'){filters.teaching=action.value;if((action.value==='english'||action.value==='both')&&filters.sort.startsWith('price'))filters.sort='default';}
  else if(action.kind==='city'||action.kind==='sort')filters[action.kind]=action.value;
  else if(action.kind==='facet'){const values=filters[action.group];filters[action.group]=action.value==='all'?[]:values.includes(action.value)?values.filter(value=>value!==action.value):[...values,action.value];}
  else if(action.kind==='reset')resetFilters();
  else if(action.kind==='remove'){
   const {group,value}=action.entry;if(group==='path')context={...context,path:'all'};
   else if(group==='field'||group==='level'||group==='extra')filters[group]=filters[group].filter(item=>item!==value);
   else if(group==='search')filters.search='';else if(group==='city')filters.city='all';else filters.teaching='all';
  }
  updateInstitutions(institution.type);
 }
 function openDetails(currentType:InstitutionType,school:ListedInstitution){
  if(!live())return;
  const wasOpen=dialog.open,focused=dialog.contains(doc.activeElement)&&doc.activeElement instanceof win.HTMLElement?doc.activeElement.dataset.institutionFocus:null,top=dialog.scrollTop;
  selected=read('jsgSelectedStudyOption');favorites=array('japanFavoriteInstitutions');
  const detailFilters={...filters},detailContext={...context};
  details={type:currentType,school,language,model:model(language,detailFilters,()=>detailContext),filters:detailFilters,revision:++revision};activeDetails={type:currentType,id:`${currentType}-${school.originalIndex}`,name:school.name};
  dialog.dataset.ready='true';paint();if(!wasOpen)dialog.showModal();
  [...dialog.querySelectorAll<HTMLElement>('[data-institution-focus]')].find(node=>node.dataset.institutionFocus===(focused||'title'))?.focus({preventScroll:true});dialog.scrollTop=wasOpen?top:0;
 }
 function selectStudy(){
  if(!live()||!details)return;const {type:currentType,school,model:projection}=details,view=projection.getLocalizedInstitution(school);
  const option={id:`${currentType}-${school.originalIndex}`,type:currentType,typeLabel:projection.getInstitutionTypeLabel(currentType),name:school.name,title:view.name||school.name,city:projection.getPrimaryInstitutionCity(school.city),cityText:view.city||school.city||'',annualCost:projection.getAnnualStudyCost(currentType,school),costText:view.cost||school.cost||'',url:school.url||'',selectedAt:new win.Date().toISOString()};
  selected=option;save('jsgSelectedStudyOption',option);
  win.JapanStartAccount?.saveItem({itemType:'study',itemKey:String(option.id||`${option.type}:${option.name}`).slice(0,160),title:String(option.title||option.name).slice(0,180),metadata:{type:option.type||'',city:option.cityText||option.city||'',annualCost:option.annualCost??null,url:option.url||''}});
  win.dispatchEvent(new win.CustomEvent('selectedStudyChanged',{detail:option}));paint();
 }
 function toggleFavorite(){
  if(!live()||!details)return;const {type:currentType,school,model:projection}=details;favorites=array('japanFavoriteInstitutions');
  if(favorite(details)){favorites=favorites.filter(item=>!(object(item)&&item.name===school.name&&item.type===currentType));save('japanFavoriteInstitutions',favorites);win.JapanStartAccount?.removeItem('school',`${currentType}:${school.name}`.slice(0,160));}
  else{favorites.push({type:currentType,typeLabel:projection.getInstitutionTypeLabel(currentType),name:school.name,city:school.city,url:school.url});save('japanFavoriteInstitutions',favorites);win.JapanStartAccount?.saveItem({itemType:'school',itemKey:`${currentType}:${school.name}`.slice(0,160),title:String(school.name).slice(0,180),metadata:{type:currentType,city:school.city||'',url:school.url||''}});}
  paint();
 }
 function toggleArrival(id:string,checked:boolean){
  if(!live())return;const stored=array('jsgArrivalChecklistV1');done=checked?[...new Set([...stored,id])]:stored.filter(value=>value!==id);save('jsgArrivalChecklistV1',done);paint();
 }
 const actions:MovePagePresentation['actions']={
  start(){showGoal(null);focus('moveGoalTitle');},goal:showGoal,study:showInstitutions,
  work(path){if(!live())return;workPath=path;work={path,language,model:model(language),revision:++revision};paint();scroll('workPathResult');},
  back(){if(!live())return;resultVisible=false;studyVisible=true;paint();scroll('studyOptions');},
  toggleStudent(){if(!live())return;studentOpen=!studentOpen;if(studentOpen)studentRevision++;paint();if(studentOpen){focus('studentLifePanel');doc.getElementById('studentLifePanel')?.scrollIntoView({block:'start',behavior:win.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}},
  studentTab(value){if(!live())return;tab=value;studentRevision++;paint();},arrival:toggleArrival
 };
 function hashChanged(){const hash=win.location.hash.replace('#','').trim().toLowerCase();if(hash==='start'||hash==='goal')showGoal(null);else if(hash==='study'||hash==='work')showGoal(hash);}
 function localized(){
  if(!live())return;language=languageNow();layoutModel=model(language);resultTitle=layoutModel.t('moveResultTitle');resultText=layoutModel.t('moveResultText');done=array('jsgArrivalChecklistV1');arrivalRevision++;studentRevision++;
  if(resultVisible&&type)showInstitutions(type);if(work&&workPath)actions.work(workPath);paint();
 }
 function backdrop(event:MouseEvent){const rect=dialog.getBoundingClientRect();return event.target===dialog&&(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom);}
 main.dataset.movePageOwned='';dialog.dataset.moveDialogOwned='';main.replaceChildren();dialog.replaceChildren();
 listen(win,'languageChanged',localized);listen(win,'hashchange',hashChanged);
 listen(dialog,'close',()=>{if(!live()||dialog.open)return;const opener=activeDetails?.id;activeDetails=null;paint();if(opener)[...main.querySelectorAll<HTMLElement>('[data-institution-toggle]')].find(node=>node.dataset.institutionId===opener)?.focus({preventScroll:true});});
 listen(dialog,'pointerdown',event=>{backdropPress=live()&&backdrop(event as PointerEvent);});
 listen(dialog,'click',event=>{if(live()&&backdropPress&&backdrop(event as MouseEvent))dialog.close();backdropPress=false;});
 paint();hashChanged();
 const query=new win.URLSearchParams(win.location.search),requested=query.get('school'),recommended=/^(language|college|university)-(\d+)$/.exec(requested||''),candidateType=recommended?.[1],index=Number(recommended?.[2]);
 if(requested!==null){
  const school=typeOf(candidateType)?win.JSGGuideCatalog.study[candidateType].institutions[index]:undefined;
  if(school&&typeOf(candidateType)){showInstitutions(candidateType,Boolean(win.JSGStudyContext.read(win.location.search)));if(institution!.schools.some(item=>item.originalIndex===index))openDetails(candidateType,{...school,originalIndex:index,estimatedCost:Infinity});}
  else{showGoal('study');if(typeOf(candidateType))showInstitutions(candidateType);notice=true;paint();}
 }else if(win.JSGStudyContext.read(win.location.search)){
  const next=context.path.startsWith('language')||context.path==='study-work'?'language':context.path;if(typeOf(next))showInstitutions(next,true);
 }
 observer=new win.MutationObserver(()=>{if(!live())owner.retire();});observer.observe(doc.body,{childList:true,subtree:true});
 return Object.freeze({active:live,retire:()=>owner.retire()});
}
