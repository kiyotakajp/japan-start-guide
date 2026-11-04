export const housingGuideKinds=['apartment','dorm-other-school','dorm-isi','share','travel','no-city','unsupported-city','browsed-city','duration-24','stale','manual-rent','filled-costs','invalid-rent','estimated-fill','share-tab','confirmation','applied','basis-open','update-city','update-period'];
export function configureHousingGuide(w,host,kind,language){
 const calls=[],context={language,city:'Kyoto',months:12,housing:'apartment',rent:40000,onApply:value=>calls.push(value)};
 if(kind==='dorm-other-school'){context.housing='dorm';context.school={name:'Kyoto Minsai',url:'https://school.example/'};}
 if(kind==='dorm-isi'){context.housing='dorm';context.school={name:'ISI Japanese Language School',url:'https://www.isi-education.com/'};}
 if(kind==='share')context.housing='share';
 if(kind==='travel')context.travel=true;
 if(kind==='no-city')context.city='';
 if(['unsupported-city','browsed-city'].includes(kind))context.city='Tsukuba';
 if(kind==='duration-24')context.months=24;
 if(kind==='stale')w.Date.now=()=>Date.parse('2027-01-01T12:00:00Z');
 const controller=w.JSGHousingGuide.mount(host,context);
 const input=(key,value)=>{const node=host.querySelector(`[data-housing-input="${key}"]`);node.value=value;node.dispatchEvent(new w.Event('input'));};
 if(kind==='browsed-city'){const select=host.querySelector('[data-housing-city]');select.value='Kyoto';select.dispatchEvent(new w.Event('change'));}
 if(kind==='manual-rent')input('rent','12345');
 if(kind==='filled-costs')for(const[key,value]of Object.entries({rent:'50000',utilities:'8000',management:'1000',fees:'90000',deposit:'50000'}))input(key,value);
 if(kind==='invalid-rent')input('rent','-1');
 if(kind==='estimated-fill')host.querySelector('[data-housing-fill]').click();
 if(kind==='share-tab')host.querySelector('[data-housing-type="share"]').click();
 if(['confirmation','applied'].includes(kind)){host.querySelector('[data-housing-apply]').click();if(kind==='applied')host.querySelector('.housing-confirm button').click();}
 if(kind==='basis-open')host.querySelector('.housing-planning details').open=true;
 if(kind==='update-city')controller.update({city:'Fukuoka',months:24});
 if(kind==='update-period')controller.update({months:24});
 return{controller,calls};
}
export function housingGuideSemantic(node){
 if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;
 const attrs=Array.from(node.attributes).filter(a=>!['selected','checked','value','data-summary-root','data-housing-guide-owned'].includes(a.name)).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en'));
 const field=['INPUT','SELECT','PROGRESS'].includes(node.tagName)?[{value:node.value,disabled:node.disabled??false,required:node.required??false,readOnly:node.readOnly??false,checked:node.type==='checkbox'?node.checked:undefined}]:[];
 return[node.localName,attrs,...field,...Array.from(node.childNodes,housingGuideSemantic).filter(value=>value!==null)];
}
