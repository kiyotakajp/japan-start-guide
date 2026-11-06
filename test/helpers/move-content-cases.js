import {JSDOM} from 'jsdom';
import {emptyMoveFilters,moveTypes,moveLanguages} from './move-model-cases.js';

/** Keep every element, attribute, visible text and form value. Only formatting
 * whitespace/comments and equivalent CSS serialisation are normalised. */
export function moveContentTree(html){
 const fragment=JSDOM.fragment(html);
 function tree(node){
  if(node.nodeType===3){const text=node.textContent.replace(/\s+/gu,' ').trim();return text?{text}:null;}
  if(node.nodeType!==1)return null;
  const attributes=[...node.attributes].map(({name,value})=>[name,name==='style'?node.style.cssText:value]).sort(([a],[b])=>a.localeCompare(b));
  const children=[...node.childNodes].map(tree).filter(Boolean);
  const frame={tag:node.localName,attributes,children};
  if(node.localName==='input')Object.assign(frame,{value:node.value,checked:node.checked,disabled:node.disabled});
  if(node.localName==='select')Object.assign(frame,{value:node.value,options:[...node.options].map(option=>({value:option.value,selected:option.selected,disabled:option.disabled}))});
  return frame;
 }
 return [...fragment.childNodes].map(tree).filter(Boolean);
}

export function moveContentCases(fixture,render){
 const frames=[];
 function take(kind,parameters,html){frames.push({kind,...parameters,tree:moveContentTree(html)});}
 for(const language of moveLanguages){
  fixture.setLanguage(language);render.setLanguage?.(language);
  const reset=(type,state=emptyMoveFilters(),context={path:type})=>{fixture.setState(state);fixture.setContext(context);render.setState?.(state);render.setContext?.(context);};
  for(const type of moveTypes){
   reset(type);take('requirements',{language,type},render.requirements(type));
   for(const teaching of ['all','japanese','english','both']){
    const state={...emptyMoveFilters(),teaching};reset(type,state);
    take('filters',{language,type,teaching},render.filters(type));
    take('cards',{language,type,teaching},render.cards(type));
   }
   reset(type,{...emptyMoveFilters(),city:'beppu',teaching:'english',search:'<script>'});
   take('filters-empty',{language,type},render.filters(type));take('cards-empty',{language,type},render.cards(type));
   reset(type,{...emptyMoveFilters(),city:'kyoto',field:fixture.model.institutionFieldFilters[type].slice(0,2).map(item=>item.value),level:['n2','n3'],extra:fixture.model.institutionExtraFilters.slice(0,2).map(item=>item.value),advancedOpen:true,sort:'priceDesc'});
   take('filters-active',{language,type},render.filters(type));
   reset(type,{...emptyMoveFilters(),teaching:'english',englishHelpOpen:true},{path:type==='language'?'language-university':type});
   take('filters-chain',{language,type},render.filters(type));
   reset(type);
   for(const [index]of fixture.model.data[type].institutions.entries())take('details',{language,type,index},render.details(type,index));
  }
  for(const path of ['baito','ssw','career'])take('work',{language,path},render.work(path));
  for(const tab of ['arrival','cityhall','workpermit','mynumber','pension','parttime','housing','useful'])take('student',{language,tab},render.student(tab));
  for(const done of [[],['residence','address'],['residence','address','insurance','phone-bank','unknown-id']])take('arrival',{language,done},render.arrival(done));
 }
 return frames;
}
