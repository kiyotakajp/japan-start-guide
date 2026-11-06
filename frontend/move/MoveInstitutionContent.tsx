import type {Language} from '../route/languages';
import type {MoveModel} from './model';
import type {MoveModels,Institution,ListedInstitution,InstitutionType,InstitutionFilters} from './types';
import {moveFilterText,moveWorkText} from './copy';
import {moveRead} from './read';
import type {RouteVisitorApi} from '../route/RouteVisitorText';

export function MoveFilterIcon({kind='compass'}:{kind?:'search'|'compass'}){
 return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">{kind==='search'?<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>:<><circle cx="12" cy="12" r="9"/><path d="m16 8-3 5-5 3 3-5z"/></>}</svg>;
}
interface InstitutionViewProps{model:MoveModel;services:MoveModels;type:InstitutionType;language:Language;filters:InstitutionFilters;visitor?:RouteVisitorApi|null}
export function MoveInstitutionProgrammes({model,services,type,language,filters,school,expanded=false,visitor=null}:InstitutionViewProps&{school:Institution;expanded?:boolean}){
 const english=model.institutionEnglishMode(type)||filters.teaching==='both';
 const programmes=model.getInstitutionEnglishPrograms(type,school,filters,english),word=(key:string)=>moveFilterText(model,language,key),text=(value:string)=>moveRead(value,language,visitor),words=(key:string)=>text(word(key));
 if(!programmes.length)return null;
 const badge=<span className="institution-english-badge"><span aria-hidden="true">EN</span>{words('programmesLabel')}</span>;
 if(!expanded&&!english)return badge;
 const shown=expanded?programmes:programmes.slice(0,2);
 return <section className="institution-programmes" aria-label={word('programmesLabel')}>
  {badge}{shown.map(programme=><div className="institution-programme" data-english-programme={programme.id} key={programme.id}>
   <h4>{text(programme.name)}</h4><p className="institution-programme-city">{text(programme.cities.map(city=>services.JSGGuideCatalog.cityLabel(city,language)).join(' · '))}</p><p>{text(programme.summary[language])}</p>
   <a href={programme.admissions} target="_blank" rel="noopener noreferrer">{words('programmeSource')}</a>
   {expanded&&<small>{words('checked')}: {programme.checked} · <a href={programme.source} target="_blank" rel="noopener noreferrer">{model.t('officialSiteBtn')}</a></small>}
  </div>)}
  {programmes.length>shown.length&&<p className="institution-filter-hint">{words('programmeMore')}</p>}
  {expanded&&<><p className="institution-filter-hint">{words('englishDisclaimer')}</p><p className="institution-filter-hint">{words('programmeCostNote')}</p></>}
 </section>;
}

/** Render the existing sourced records, not a copied HTML string or another
 * fee calculator. This is the same profile-first fallback as detailsHtml. */
export function MoveInstitutionFacts({services,school,city,language}:{services:MoveModels;school:Institution;city:string|undefined;language:Language}){
 const record=services.JSGInstitutionData?.get(school.name,city);
 if(!record)return null;
 const labels=services.JSGInstitutionData!.labels[language],profile=services.JSGSchoolProfiles?.get(school.name,city)||record;
 return <details className="institution-facts"><summary>{labels.details}</summary><p>{labels.notice}</p>
  {(['summary','fees','requirements','deadline','housing']as const).map(key=>{const field=profile[key];return <section key={key}><h5>{labels[key]}</h5><p>{field?.text[language]||labels.pending}</p>{field&&<p><a href={field.source} target="_blank" rel="noopener noreferrer">{labels.source}</a> <small>{labels.checked}: {field.checked}</small></p>}</section>;})}
  {record.additionalSources?.map((url,index)=><p key={index}><a href={url} target="_blank" rel="noopener noreferrer">{labels.source}</a></p>)}
 </details>;
}

interface DetailActions{selectedId:string|undefined;favorite:boolean;onSelect:()=>void;onFavorite:()=>void;dialog?:boolean}
export function MoveInstitutionDetails(props:InstitutionViewProps&DetailActions&{school:ListedInstitution}){
 const {model,services,type,language,filters,school,selectedId,favorite,onSelect,onFavorite,dialog=false}=props,view=model.getLocalizedInstitution(school),t=model.t;
 const cities=services.JSGGuideCatalog.schoolCities(school),city=cities.find(value=>value.toLowerCase()===filters.city.toLowerCase())||(filters.city==='all'&&cities.length===1?cities[0]:'');
 const context=model.currentStudyContext(),costUrl=services.JSGStudyContext.routeUrl({...context,city:city||context.city},`${type}-${school.originalIndex}`,city);
 const costLabel={ru:'Посчитать стоимость обучения',en:'Estimate study costs',jp:'学費を概算する'}[language],selected=selectedId===`${type}-${school.originalIndex}`;
 return <>
  <MoveInstitutionProgrammes {...props} expanded/>
  <div className="institution-tags institution-tags-expanded">{view.tags.map((tag,index)=><span key={index}>{tag}</span>)}</div>
  <div className="institution-info"><p><strong>{t('labelLanguage')}</strong> {view.level}</p><p><strong>{t('labelCost')}</strong> {view.cost}</p>{view.entrance&&<p><strong>{t('labelEntrance')}</strong> {view.entrance}</p>}<p><strong>{t('labelAudience')}</strong> {view.audience}</p><p><strong>{t('labelReview')}</strong> {view.review||t('defaultReview')}</p></div>
  <MoveInstitutionFacts services={services} school={school} city={city} language={language}/>
  <div className="institution-actions">
   <a className="btn btn-secondary institution-cost-link" href={costUrl}>{type==='language'?costLabel:model.studyContextCopy().route}</a>
   <button className={`institution-select-study-btn${selected?' selected':''}`} type="button" data-select-study-index={school.originalIndex} data-study-option-id={`${type}-${school.originalIndex}`} data-institution-focus={dialog?'select':undefined} onClick={event=>{event.stopPropagation();onSelect();}}>{t(selected?'selectedStudyChosenBtn':'selectStudyForProfileBtn')}</button>
   <button className={`institution-favorite-btn${favorite?' saved':''}`} type="button" data-favorite-index={school.originalIndex} data-institution-focus={dialog?'favorite':undefined} aria-label={t(favorite?'removeFavoriteBtn':'addFavoriteBtn')} title={t(favorite?'removeFavoriteBtn':'addFavoriteBtn')} onClick={onFavorite}>★</button>
   <a href={school.url} target="_blank" rel="noopener noreferrer" className="institution-link" data-institution-focus={dialog?'website':undefined}>{t('officialSiteBtn')}</a>
  </div>
 </>;
}

export function MoveInstitutionDialogContent(props:InstitutionViewProps&DetailActions&{school:ListedInstitution;onClose:()=>void}){
 const {model,school,type,language,onClose}=props,view=model.getLocalizedInstitution(school);
 return <>
  <header className="institution-dialog-header"><div><span className="institution-tile-type">{model.getInstitutionTypeLabel(type)}</span><h2 id="institutionDialogTitle" tabIndex={-1} data-institution-focus="title">{view.name}</h2><p className="institution-tile-city">{view.city}</p></div><button className="institution-dialog-close" type="button" aria-label={moveWorkText(model,language,'closeAction')} data-institution-close="" data-institution-focus="close" onClick={onClose}>×</button></header>
  <div className="institution-dialog-content"><p className="institution-dialog-direction"><strong>{model.t('labelDirection')}</strong> {view.direction}</p><MoveInstitutionDetails {...props} dialog/></div>
 </>;
}

export function MoveInstitutionCards(props:InstitutionViewProps&{schools:readonly ListedInstitution[];openId:string|null;onOpen:(school:ListedInstitution)=>void;onReset:()=>void;onEnglish:()=>void}){
 const {model,services,type,language,filters,schools,openId,onOpen,onReset,onEnglish,visitor=null}=props,text=(value:string)=>moveRead(value,language,visitor),words=(key:string)=>text(moveFilterText(model,language,key));
 if(!schools.length)return <div className="institution-empty-state"><span className="institution-empty-symbol" aria-hidden="true"><MoveFilterIcon kind="search"/></span><h3>{words('noResultsTitle')}</h3><p>{words(filters.teaching==='english'&&type!=='university'?'noEnglish':'noResultsText')}</p><button type="button" className="btn btn-secondary" id="institutionEmptyReset" onClick={onReset}>{words('reset')}</button>{filters.teaching==='english'&&type!=='university'&&<button type="button" className="btn" id="institutionShowEnglish" onClick={onEnglish}>{words('showEnglishUniversities')}</button>}</div>;
 return <>{schools.map((school,index)=>{
  const view=model.getLocalizedInstitution(school),cover={language:'language-school-bg',university:'university-bg',college:'senmon-bg'}[type];
  const programmes=model.getInstitutionEnglishPrograms(type,school,filters,true),english=model.institutionEnglishMode(type)||(filters.teaching==='both'&&programmes.length>0);
  const cities=[...new Set(programmes.flatMap(programme=>programme.cities))],id=`${type}-${school.originalIndex}`;
  return <article className="institution-card institution-tile" data-institution-card-index={index} key={id}>
   <div className="institution-tile-cover" aria-hidden="true"><img src={`assets/images/institutions/${cover}.webp`} alt="" width="1200" height="675" loading="lazy" decoding="async"/></div>
   <div className="institution-tile-body"><span className="institution-tile-type">{text(model.getInstitutionTypeLabel(type))}</span><h3>{text(view.name)}</h3><p className="institution-tile-city">{text(english?cities.map(city=>services.JSGGuideCatalog.cityLabel(city,language)).join(' · '):view.city)}</p><MoveInstitutionProgrammes {...props} school={school}/>{!english&&<p className="institution-tile-direction"><strong>{text(model.t('labelDirection'))}</strong> {text(view.direction)}</p>}<footer className="institution-tile-footer"><button className="btn btn-secondary" type="button" data-institution-toggle="" data-institution-id={id} aria-haspopup="dialog" aria-expanded={openId===id} aria-controls="institutionDialog" onClick={()=>onOpen(school)}><span>{text(model.t('institutionDetailsBtn'))}</span><span aria-hidden="true">↗</span></button></footer></div>
  </article>;
 })}</>;
}
