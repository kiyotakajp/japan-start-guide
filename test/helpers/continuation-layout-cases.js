import {datesFixture,datesTick,closeDatesFixtures} from './journey-dates-cases.js';
const semantic=node=>node.nodeType===3?node.textContent:node.nodeType===1?[node.localName,[...node.attributes].map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en')),...[...node.childNodes].map(semantic)]:null;
export async function continuationLayoutCases(){
 const frames=[];
 for(const kind of ['language','undated','unconfirmed'])for(const language of ['ru','en','jp']){
  const ctx=await datesFixture(kind,language);
  try{
   const {d,w}=ctx,host=d.querySelector('[data-continuation-root]'),city=host.querySelector('[name="continuation-city"]'),field=name=>host.querySelector(`[name="continuation-${name}"]`),before=ctx.answers();
   if(!host)throw Error('Missing native continuation');
   const snapshot=step=>frames.push({kind,language,step,dom:semantic(host),connected:host.isConnected,fields:[...host.querySelectorAll('input,select,textarea')].map(e=>({name:e.name,value:e.value,defaultValue:e.defaultValue,checked:e.checked,defaultChecked:e.defaultChecked,disabled:e.disabled,valid:e.validity.valid})),sameCity:field('city')===city,focus:d.activeElement?.getAttribute('name')??null,answers:ctx.answers(),saved:ctx.saved,errors:ctx.errors.map(e=>String(e))});
   snapshot('initial');field('city').focus();snapshot('focus');
   const edit=(name,value)=>{const input=field(name);input.value=value;input.dispatchEvent(new w.Event('change',{bubbles:true}));};
   edit('city','Tokyo');snapshot('city');edit('type','university');snapshot('type');edit('city','Kyoto');snapshot('university-city');
   const schools=[...field('school').options].map(e=>e.value).filter(Boolean);if(schools.length)edit('school',schools[0]);snapshot('school');
   host.querySelector('[data-continuation-april]').click();snapshot('april');
   ctx.w.JSGRouteLanguages.configureStudyContinuation(host,()=>true);edit('city','Tokyo');snapshot('busy');ctx.w.JSGRouteLanguages.configureStudyContinuation(host,()=>false);snapshot('unlocked');
   const parent=d.createElement('div');host.parentElement.append(parent);parent.append(host);edit('city','Tokyo');snapshot('adopted');
   w.JSGRouteLanguages.unmount(host);const after=ctx.answers();city.value='Kyoto';city.dispatchEvent(new w.Event('change',{bubbles:true}));snapshot('retired');
   if(JSON.stringify(after)!==JSON.stringify(ctx.answers()))throw Error('Retired continuation changed answers');
   await datesTick();if(ctx.saved.length)throw Error('Unexpected account write');
   if(!before)throw Error('Missing initial answers');
  }finally{closeDatesFixtures();}
 }
 return JSON.parse(JSON.stringify(frames));
}
