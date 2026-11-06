import type {Language} from '../route/languages';
import type {StudyContext} from '../route/study-context';
import type {MoveModel} from './model';
import type {MoveModels,InstitutionType,InstitutionFilters,FilterOption} from './types';
import {moveFilterText} from './copy';
import {MoveFilterIcon} from './MoveInstitutionContent';
import {moveRead,moveReadOption} from './read';
import type {RouteVisitorApi} from '../route/RouteVisitorText';

export type MoveFacet='field'|'level'|'extra';
export type MoveFilterGroup=MoveFacet|'search'|'teaching'|'path'|'city';
export interface MoveActiveFilter{group:MoveFilterGroup;value:string;label:string}
export type MoveFilterAction=
 |{kind:'search';value:string}|{kind:'teaching';value:InstitutionFilters['teaching']}
 |{kind:'city'|'sort';value:string}|{kind:'facet';group:MoveFacet;value:string}
 |{kind:'remove';entry:MoveActiveFilter}|{kind:'reset'}
 |{kind:'disclosure';name:'advancedOpen'|'englishHelpOpen';open:boolean};
interface Props{model:MoveModel;services:MoveModels;type:InstitutionType;language:Language;filters:InstitutionFilters;context:StudyContext;count:number;onAction:(action:MoveFilterAction)=>void;visitor?:RouteVisitorApi|null}

export function moveActiveFilters({model,type,language,filters:state,context}:Omit<Props,'services'|'count'|'onAction'>):MoveActiveFilter[]{
 const entries:MoveActiveFilter[]=[],words=(key:string)=>moveFilterText(model,language,key);
 if(state.search.trim())entries.push({group:'search',value:'',label:`${words('searchLabel')}: ${state.search}`});
 if(state.teaching==='english')entries.push({group:'teaching',value:'',label:words('teachingEnglish')});
 if(state.teaching==='japanese'||state.teaching==='both')entries.push({group:'teaching',value:'',label:model.studyContextCopy()[state.teaching]});
 if(context.path!=='all')entries.push({group:'path',value:'',label:model.studyContextCopy()[context.path]});
 if(state.city!=='all')entries.push({group:'city',value:'',label:model.getAvailableCityOptions(type).find(option=>option.value===state.city)?.label||state.city});
 const groups:[MoveFacet,readonly FilterOption[]][]=[['field',model.institutionFieldFilters[type]]];
 if(state.teaching!=='english')groups.push(['level',model.institutionLevelFilters],['extra',model.institutionExtraFilters]);
 for(const[group,options]of groups)for(const option of options)if(state[group].includes(option.value))entries.push({group,value:option.value,label:words(option.labelKey)});
 return entries;
}

export function MoveInstitutionFilters(props:Props){
 const {model,services,type,language,filters:state,count,onAction,visitor=null}=props,word=(key:string)=>moveFilterText(model,language,key),text=(value:string)=>moveRead(value,language,visitor),words=(key:string)=>text(word(key)),option=(key:string)=>moveReadOption(word(key),language,visitor);
 const cities=model.getAvailableCityOptions(type).map(city=>({value:city.value,label:city.label}));
 if(state.city!=='all'&&!cities.some(city=>city.value===state.city))cities.push({value:state.city,label:model.institutionCityLabel(state.city)});
 const english=model.institutionEnglishMode(type),englishCount=new Set((services.JSGEnglishPrograms?.programmes||[]).filter(programme=>programme.schoolId.startsWith(`${type}-`)).map(programme=>programme.schoolId)).size;
 const entries=moveActiveFilters(props);
 // The retained catalogue also accepts explicitly dispatched, non-bubbling
 // change events (e.g. existing handoffs). A ref-bound listener keeps that
 // native control contract; React owns the element and cleans up the binding.
 const select=(kind:'city'|'sort')=>(node:HTMLSelectElement|null)=>{
  if(!node)return;const changed=()=>onAction({kind,value:node.value});
  node.addEventListener('change',changed);return()=>node.removeEventListener('change',changed);
 };
 function group(label:string,name:MoveFacet,options:readonly FilterOption[],allKey='all'){
  return <div className="institution-chip-group"><span>{words(label)}</span><div role="group" aria-label={word(label)} aria-describedby="institutionMultiHint">{[{value:'all',labelKey:allKey},...options].map(option=>{
   const active=option.value==='all'?state[name].length===0:state[name].includes(option.value);
   const total=model.getFilteredInstitutions(type,{...state,[name]:option.value==='all'?[]:[option.value]}).length;
   return <button className={`institution-filter-chip ${active?'active':''}`} type="button" aria-pressed={active} data-filter-group={name} data-filter-value={option.value} onClick={()=>onAction({kind:'facet',group:name,value:option.value})} key={option.value}><span>{words(option.labelKey)}</span><small aria-hidden="true">{total}</small></button>;
  })}</div></div>;
 }
 return <>
  <div className="institution-filter-head"><div className="institution-explorer-title"><span className="institution-explorer-symbol"><MoveFilterIcon/></span><div><h3>{words('title')}</h3><p>{words('intro')}</p></div></div><div className="institution-filter-count" role="status" aria-live="polite" aria-atomic="true">{words('results')} <strong>{count}</strong></div></div>
  <div className="institution-teaching-options" role="group" aria-label={word('teachingLabel')}>
   <button id="institutionTeachingAll" className="institution-teaching-option" type="button" data-teaching="all" aria-pressed={state.teaching==='all'} onClick={()=>onAction({kind:'teaching',value:'all'})}><span className="institution-teaching-symbol" aria-hidden="true"><MoveFilterIcon/></span><span><strong>{words('teachingAll')}</strong><small>{words('teachingAllHint')}</small></span><span className="institution-mode-count" aria-hidden="true">{model.data[type].institutions.length}</span></button>
   <button id="institutionTeachingEnglish" className="institution-teaching-option" type="button" data-teaching="english" aria-pressed={state.teaching==='english'} onClick={()=>onAction({kind:'teaching',value:'english'})}><span className="institution-teaching-symbol" aria-hidden="true">EN</span><span><strong>{words('teachingEnglish')}</strong><small>{words('teachingEnglishHint')}</small></span><span className="institution-mode-count" aria-hidden="true">{englishCount}</span></button>
   {(['japanese','both']as const).map(mode=><button id={`institutionTeaching-${mode}`} className="institution-teaching-option" type="button" data-teaching={mode} aria-pressed={state.teaching===mode} onClick={()=>onAction({kind:'teaching',value:mode})} key={mode}><span className="institution-teaching-symbol" aria-hidden="true">{mode==='japanese'?'JP':'↔'}</span><span><strong>{text(model.studyContextCopy()[mode])}</strong></span></button>)}
  </div>
  {model.isLanguagePreparation(type)&&<p className="institution-filter-hint">{text(model.studyContextCopy().first)}</p>}
  <div className="route-catalog-actions institution-handoff"><a className="btn btn-secondary" data-study-map="" href={services.JSGStudyContext.mapUrl(model.currentStudyContext())}>{text(model.studyContextCopy().map)}</a><a className="btn btn-secondary" data-study-route="" href={services.JSGStudyContext.routeUrl(model.currentStudyContext())}>{text(model.studyContextCopy().route)}</a></div>
  <div className="institution-filter-grid institution-explorer-search">
   <label className="institution-filter-field institution-search-field"><span>{words('searchLabel')}</span><span className="institution-search-input"><MoveFilterIcon kind="search"/><input type="search" id="institutionSearchInput" maxLength={120} autoComplete="off" placeholder={word('searchPlaceholder')} defaultValue={state.search} onInput={event=>{if(!(event.nativeEvent as InputEvent).isComposing)onAction({kind:'search',value:event.currentTarget.value.slice(0,120)});}} onCompositionEnd={event=>onAction({kind:'search',value:event.currentTarget.value.slice(0,120)})}/></span></label>
   <label className="institution-filter-field"><span>{words('cityLabel')}</span><select id="institutionCitySelect" defaultValue={state.city==='all'?undefined:state.city} ref={select('city')}><option value="all">{option('anyCity')}</option>{cities.map(city=><option value={city.value} key={city.value}>{moveReadOption(city.label,language,visitor)}</option>)}</select></label>
   <label className="institution-filter-field"><span>{words('sortLabel')}</span><select id="institutionSortSelect" defaultValue={state.sort} ref={select('sort')}><option value="default">{option('sortDefault')}</option><option value="name">{option('sortName')}</option><option value="priceAsc" disabled={english||state.teaching==='both'}>{option('sortCheap')}</option><option value="priceDesc" disabled={english||state.teaching==='both'}>{option('sortExpensive')}</option></select></label>
  </div>
  <div className="institution-interest-section">{group('fieldLabel','field',model.institutionFieldFilters[type])}<p className="institution-filter-hint">{words('fieldHint')}</p></div>
  {english?<div className="institution-english-note"><span aria-hidden="true">EN</span><div><p id="institutionMultiHint">{words('englishIntro')}</p><details id="institutionEnglishHelp" open={state.englishHelpOpen} onToggle={event=>{if(event.currentTarget.isConnected)onAction({kind:'disclosure',name:'englishHelpOpen',open:event.currentTarget.open});}}><summary id="institutionEnglishHelpSummary">{words('englishDetails')}</summary><p>{words('englishNote')}</p><p>{words('englishPriceNote')}</p></details></div></div>:
   <details className="institution-advanced" id="institutionAdvanced" open={state.advancedOpen} onToggle={event=>{if(event.currentTarget.isConnected)onAction({kind:'disclosure',name:'advancedOpen',open:event.currentTarget.open});}}><summary id="institutionAdvancedSummary"><span>{words('advanced')}</span><span className="institution-advanced-count">{state.level.length+state.extra.length||'+'}</span></summary><div className="institution-advanced-body">{group('levelLabel','level',model.institutionLevelFilters)}{group('extraLabel','extra',model.institutionExtraFilters,'anyExtra')}<p className="institution-filter-hint" id="institutionMultiHint">{words('multiHint')}</p><p className="institution-filter-hint institution-filter-source" id="institutionSourceHint">{words('sourceHint')}</p></div></details>}
  <div className="institution-selection-row"><div className="institution-active-filters" role="group" aria-label={word('activeLabel')}>{entries.map((entry,index)=><button type="button" className="institution-active-chip" id={`institutionRemove-${entry.group}-${entry.value||'value'}`} data-remove-filter={index} aria-label={`${word('removeFilter')}: ${entry.label}`} onClick={()=>onAction({kind:'remove',entry})} key={`${entry.group}-${entry.value}`}><span>{text(entry.label)}</span><span aria-hidden="true">×</span></button>)}</div><button className="institution-reset-btn" type="button" id="institutionResetFilters" onClick={()=>onAction({kind:'reset'})}>{words('reset')}</button></div>
 </>;
}
