import {flowFixture,flowTick,closeFlowFixtures} from './flow-layout-cases.js';
import {createHash} from 'node:crypto';
export {flowFixture as journeyFixture,flowTick as journeyTick,closeFlowFixtures as closeJourneyFixtures};
export const journeyHash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function semantic(node){
 if(!node)return null;if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;
 return[node.localName,[...node.attributes].filter(a=>!(node.hasAttribute('data-journey-integration-owned')&&['data-journey-integration-owned','data-summary-root'].includes(a.name))).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en')),...[...node.childNodes].map(semantic).filter(v=>v!==null)];
}
export function journeyModels(f,kind,language){const api=f.w.JSGJourneyPlan,value=JSON.parse(f.answers());return{kind,language,normalize:journeyHash(api.normalize(value?.journeyPlan)),calculation:journeyHash(api.calculate(value)),itinerary:journeyHash(api.itinerary(value))};}
export function journeySnapshot(f,kind,language,page){
 const result=f.d.querySelector('#routeResult'),elements=['.journey-path','.journey-profession',...kind==='legacy'?['.journey-work-home','.continuation-costs > .journey-home']:[]];
 return{kind,language,page,...result.dataset.flowPage===undefined?{}:{actualPage:result.dataset.flowPage},elements:Object.fromEntries(elements.map(selector=>[selector,journeyHash(semantic(f.d.querySelector(selector)))])),fields:[...result.querySelectorAll('[data-journey-field]')].map(field=>({key:field.dataset.journeyField,tag:field.localName,type:field.type,value:field.value,disabled:field.disabled,invalid:field.getAttribute('aria-invalid')})),answers:createHash('sha256').update(f.answers()??'').digest('hex'),calculation:journeyHash(f.w.JSGJourneyPlan.calculate(JSON.parse(f.answers()))),focus:f.d.activeElement?.getAttribute('data-journey-field')??null};
}
