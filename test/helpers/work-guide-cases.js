import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const workGuideOwnerSemantic=node=>!node?null:node.nodeType===3?node.textContent.trim()?node.textContent:null:node.nodeType!==1?null:[node.localName,[...node.attributes].map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en')),...[...node.childNodes].map(workGuideOwnerSemantic).filter(value=>value!==null)];
/** Exact original owner capture; no DOM attributes, copy, fields or callbacks
 * are dropped or normalized beyond the pre-migration semantic representation. */
export async function workGuideOwnerCases(){
 const code=await Promise.all(['dist/client/assets/route-languages.js','assets/js/work-explorer.js','assets/js/work-guide.js'].map(file=>readFile(new URL('../../'+file,import.meta.url),'utf8'))),profiles=[],frames=[];
 for(const language of ['ru','en','jp'])for(const target of ['undecided','company','ssw','transfer','hsp','baito'])for(const locked of [false,true])for(const external of [false,true]){
  const dom=new JSDOM('<!doctype html><body><section id="owner"><div class="route-result-head"></div></section></body>',{url:'https://guide.example/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,d=w.document,calls=[];
  try{
   w.HTMLElement.prototype.scrollIntoView=function(){};for(const value of code)w.eval(value);
   const answers={goal:'work',workTarget:target,workSector:'care',education:'school',japanese:'n5',companions:'family',city:'kyoto'},settings={container:d.getElementById('owner'),externalSectorPicker:external};
   const scope=w.JSGWorkGuide.mount(settings.container,answers,language,patch=>calls.push(JSON.parse(JSON.stringify(patch))),()=>locked,settings),profile={language,target,locked,external};profiles.push(profile);
   const record=step=>frames.push({...profile,step,html:digest(workGuideOwnerSemantic(scope)),controls:[...scope.querySelectorAll('button,select')].map(node=>({tag:node.localName,value:node.value,disabled:node.disabled,pressed:node.getAttribute('aria-pressed')})),focus:d.activeElement?.id||null,calls:JSON.parse(JSON.stringify(calls))});
   record('initial');for(const details of scope.querySelectorAll('details'))details.open=true;record('disclosures');
   w.JSGRouteLanguages.workGuideSearchCity(scope,'Synthetic 勤務地');record('search-city');
   const sector=scope.querySelector('[data-work-sector]');if(sector){sector.value='other';sector.dispatchEvent(new w.Event('change',{bubbles:true}));}record('sector');
   scope.querySelector('[data-work-choose="company"]')?.click();record('path');
   const anchor=d.createElement('a');anchor.href='#work-documents';scope.prepend(anchor);anchor.click();anchor.remove();record('anchor');
   w.JSGRouteLanguages.unmountSummaries(settings.container);
  }finally{dom.window.close();}
 }
 return{profiles,frames};
}
