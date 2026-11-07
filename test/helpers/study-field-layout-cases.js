import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {JSDOM,VirtualConsole} from 'jsdom';
const tree=n=>n.nodeType===3?{text:n.textContent}:n.nodeType===1?{tag:n.localName,attributes:[...n.attributes].map(a=>[a.name,a.value]).sort(([a],[b])=>a.localeCompare(b,'en')),children:[...n.childNodes].map(tree)}:{type:n.nodeType};
export async function studyFieldLayoutCases(assets){
 const sources=assets??await Promise.all(['dist/client/assets/study-budget-model.js','assets/js/route-budget.js','assets/js/school-fees.js','dist/client/assets/route-languages.js'].map(p=>readFile(new URL('../../'+p,import.meta.url),'utf8'))),frames=[],names=['tuition','rent','living','flight','setup','funds','reserve'];
 for(const language of ['ru','en','jp']){
  const errors=[],console=new VirtualConsole();console.on('jsdomError',e=>errors.push(String(e)));console.on('error',e=>errors.push(String(e)));
  const slots=names.map(name=>name==='tuition'?'<div class="study-wide"><span data-study-money-slot="tuition"></span></div>':`<span data-study-money-slot="${name}"></span>`).join('');
  const dom=new JSDOM(`<html><body><main><form class="study-config"><fieldset><div class="study-fields"><span data-study-school-slot></span><span data-study-timing-slot></span></div></fieldset><fieldset><div class="study-fields">${slots}</div></fieldset></form><aside id="adopt">keep</aside></main></body></html>`,{url:'https://guide.example/personal-route.html#result',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console}),w=dom.window,d=w.document,form=d.querySelector('form'),calls=[],identity=new WeakMap();let serial=0;
  const id=n=>n?(identity.has(n)?identity.get(n):(identity.set(n,++serial),serial)):null;
  const record=step=>frames.push({language,step,dom:tree(d.querySelector('main')),controls:[...form.elements].filter(n=>n.matches('input,select,button')).map(n=>({tag:n.localName,id:n.id,name:n.name,value:n.value,defaultValue:n.defaultValue,readOnly:n.readOnly,disabled:n.disabled,required:n.required,valid:n.validity.valid,identity:id(n),selectionStart:n.selectionStart,selectionEnd:n.selectionEnd})),formData:[...new w.FormData(form)],focus:d.activeElement?.id||d.activeElement?.tagName,calls:[...calls],budget:JSON.parse(JSON.stringify(budget??null)),fees:JSON.parse(JSON.stringify(fees??null))});
  let api,money,school,timing,budget,fees,controls,tariff;
  try{
   for(const source of sources)w.eval(source);api=w.JSGRouteLanguages;
   const schoolData={city:'Kyoto',school:'s1',cities:[{value:'Kyoto',label:'Kyoto'},{value:'Tokyo',label:'Tokyo'}],schools:[{value:'s1',label:'School1'},{value:'s2',label:'School2'}],cityLabel:language+' city',schoolLabel:language+' school',cityPlaceholder:'Choose',schoolPlaceholder:'Choose',status:'Review',confirmLabel:'Confirm',confirmed:false};
   const timingData={months:12,allowed:[6,12,24],language:true,durationLabel:'Duration',month:'months',description:language+' description',start:'2027-04',startLabel:'Arrival',dateHint:'Unknown allowed',dateLater:'Later',copy:Object.fromEntries(['title','languageLabel','details','history','next','source','checked','revise','invalid'].map(k=>[k,language+' '+k]))};
   money=api.mountStudyMoneyFields(form,{limit:100000000,placeholder:'Unknown',fields:Object.fromEntries(names.map(name=>[name,{label:language+' '+name,initial:name==='reserve'?15:name==='living'?64000:null,help:name==='tuition'?'Tuition':''}]))});
   school=api.mountStudySchool(form,schoolData,{onConfirm:()=>calls.push('confirm')});
   timing=api.mountStudyTiming(form,timingData,{onLater:()=>calls.push('later')});record('mounted');
   form.elements.rent.value='1.5';money.hint('tuition','literal <img>');record('isolated-hint');money.refresh();record('refresh');
   const rent=form.elements.rent;d.getElementById('adopt').append(rent.closest('label'));rent.focus();rent.value='-1';rent.dispatchEvent(new w.Event('input',{bubbles:true}));money.readOnly('living',true);record('moved-money');money.readOnly('living',false);
   form.elements.city.value='Tokyo';school.notice('literal <script>');record('notice-only');school.update({...schoolData,school:'s2'});record('school-update');
   const schoolInput=form.elements.school,schoolLabel=schoolInput.closest('label');d.getElementById('adopt').append(schoolLabel);schoolInput.focus();school.update({...schoolData,school:'s1'});d.querySelector('[data-confirm-study-school]').click();record('moved-school');
   const months=form.elements.months;d.getElementById('adopt').append(months.closest('label'));d.querySelector('[data-study-duration] details').open=true;timing.update({...timingData,months:48});record('moved-invalid-timing');
   const start=form.elements.start;d.getElementById('adopt').append(start.closest('label'));d.querySelector('[data-date-later]').click();record('moved-later');
   budget={living:64000};controls=w.JSGRouteBudget.controls(form,budget,language);record('budget');
   const mode=form.elements.budgetLivingMode;mode.value='categories';controls.change(mode);form.elements['budget-food'].value='42000';controls.change(form.elements['budget-food']);d.querySelector('.route-budget-living').open=true;record('categories');
   d.getElementById('adopt').append(d.querySelector('.route-budget-living'));mode.value='bundle';mode.dispatchEvent(new w.Event('change',{bubbles:true}));controls.change(mode);record('moved-budget');
   fees={city:'Kyoto',months:24,start:'2027-04',feeOption:'isi-kyoto',feeMode:'manual',tuition:1600000};tariff=api.mountStudyFees(form,fees,()=> 'ISI Japanese Language School',language,()=>calls.push('tariff'));record('tariff');
   const panel=d.querySelector('.study-tariff');d.getElementById('adopt').append(panel);d.querySelector('[data-apply-tariff]').click();record('moved-tariff-apply');
   fees.tuition=123;tariff.change('tuition');form.elements.tuition.disabled=true;d.querySelector('[data-apply-tariff]').click();record('locked-tariff');form.elements.tuition.disabled=false;
   api.unmountSummaries(d.querySelector('main'));api.unmountSummaries(d.querySelector('main'));school.notice('late');assert.equal(school.update(null),false);assert.equal(timing.update(null),false);assert.equal(money.hint('rent','late'),false);assert.equal(tariff.useOfficial(),false);assert.equal(controls.change({name:'budgetExtras',value:'0'}),false);d.querySelector('main').replaceChildren();record('retired-reset');assert.deepEqual(errors,[]);
  }finally{api?.unmountSummaries(d.documentElement);w.close();}
 }
 return JSON.parse(JSON.stringify(frames));
}
