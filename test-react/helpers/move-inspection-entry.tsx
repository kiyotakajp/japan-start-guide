import {renderToStaticMarkup} from 'react-dom/server';
import {createMoveModel} from '../../frontend/move/model';
import {MoveInstitutionDetails} from '../../frontend/move/MoveInstitutionContent';
import type {MoveModels,InstitutionFilters,InstitutionType,Institution} from '../../frontend/move/types';
import type {Language} from '../../frontend/route/languages';

/** Test-only compatibility for unchanged historical JS assertions. This entry
 * is emitted outside the served client directory. It projects the real typed
 * model and serialises the real JSX; it never installs a controller or root. */
const root=window as unknown as Window&MoveModels;
const language=():Language=>root.appI18n?.getLanguage()||'ru';
const state:InstitutionFilters={search:'',teaching:'all',advancedOpen:false,englishHelpOpen:false,city:'all',field:[],level:[],extra:[],sort:'default'};
const model=createMoveModel(root,{initialLanguage:language(),language,state,context:()=>root.JSGStudyContext.read(root.location.search)||root.JSGStudyContext.normalize()});
const noop=()=>{};
export {model};
export function renderInstitutionDetails(type:InstitutionType,school:Institution&{originalIndex:number}){
 const doc=root.document;
 state.search=doc.querySelector<HTMLInputElement>('#institutionSearchInput')?.value||'';
 state.city=doc.querySelector<HTMLSelectElement>('#institutionCitySelect')?.value||'all';
 const teaching=doc.querySelector<HTMLButtonElement>('[data-teaching][aria-pressed="true"]')?.dataset.teaching;
 state.teaching=teaching==='english'||teaching==='japanese'||teaching==='both'?teaching:'all';
 for(const group of ['field','level','extra']as const)state[group]=[...doc.querySelectorAll<HTMLElement>(`[data-filter-group="${group}"][aria-pressed="true"]`)].map(node=>node.dataset.filterValue!).filter(value=>value!=='all');
 return renderToStaticMarkup(<MoveInstitutionDetails model={model} services={root} type={type} language={language()} filters={state} school={{...school,estimatedCost:Infinity}} selectedId={undefined} favorite={false} onSelect={noop} onFavorite={noop}/>);
}
