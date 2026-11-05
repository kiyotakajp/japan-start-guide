import {readStudyFixtureFile as read} from './study-budget-source.js';
import {browserFixtures,runBrowserScript as run} from './browser-fixtures.js';
import {JSDOM} from 'jsdom';
import {createContext} from 'node:vm';
import {createHash} from 'node:crypto';
const pages=browserFixtures(),names=['guide-catalog','institution-data','college-data','school-fees','school-profiles','tuition-estimate','housing-data','study-plan','route-budget','study-continuation','route-affordability'],scripts=await Promise.all(names.map(name=>read(new URL('../../assets/js/'+name+'.js',import.meta.url),'utf8'))),react=await read(new URL('../../dist/client/assets/route-languages.js',import.meta.url),'utf8');
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex'),fixed=Date.parse('2026-11-05T03:00:00Z');
export function affordabilityServices(){const root=createContext();scripts.forEach(script=>run(script,root));return root;}
export function affordabilityModelResults(inputs){const root=createContext();scripts.forEach(script=>run(script,root));return inputs.map(({index,input})=>({index,input,result:hash(root.JSGRouteAffordability.model(input,new Date(fixed)))}));}
function semantic(node){if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;return[node.localName,[...node.attributes].filter(a=>!(node.hasAttribute('data-affordability-owned')&&['data-affordability-owned','data-summary-root'].includes(a.name))).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en')),...[...node.childNodes].map(semantic).filter(v=>v!==null)];}
export async function affordabilityFixture(language){
 const dom=pages.track(new JSDOM('<body></body>',{url:'https://guide.example',runScripts:'outside-only',pretendToBeVisual:true})),w=dom.window,d=w.document,errors=[];
 const NativeDate=w.Date;w.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[fixed]));}static now(){return fixed;}};w.HTMLElement.prototype.scrollIntoView=()=>{};w.addEventListener('error',event=>errors.push(event.error));run(react,dom.getInternalVMContext());scripts.forEach(script=>run(script,dom.getInternalVMContext()));
 const school=w.JSGStudyPlan.schools(w.JSGGuideCatalog).find(s=>s.name==='ISI Japanese Language School'),base={school:school.id,confirmed:true,city:'Tokyo',months:12,start:'2028-04',housing:'apartment',tuition:2000000,feeMode:'manual',rent:100000,living:64000,flight:100000,setup:200000,funds:1000000,reserve:15,budgetOptions:{extras:0,startupMonths:3}};
 let current=structuredClone(base),busy=false,writes=0;const mounted=w.JSGRouteAffordability.mount(()=>current,language,next=>{writes++;current=next;},()=>busy);d.body.append(mounted.section);mounted.update();
 const snapshot=step=>({language,step,html:hash(semantic(mounted.section)),state:hash(current),writes,focus:d.activeElement?.className||d.activeElement?.localName,expanded:mounted.section.querySelector('.afford-toggle').getAttribute('aria-expanded'),panelHidden:mounted.section.querySelector('.afford-panel').hidden,buttons:[...mounted.section.querySelectorAll('button')].map(el=>({class:el.className,disabled:el.disabled}))});
 return{w,d,errors,mounted,base,snapshot,state:()=>current,setState:value=>{current=value;},setBusy:value=>{busy=value;},writes:()=>writes};
}
export const closeAffordabilityFixtures=()=>pages.closeAll();
