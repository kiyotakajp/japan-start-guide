import {tick} from './account-planner-fixture.js';
export const savedKinds=['empty','mixed','schools','guides','places','videos','services','search-miss','cards','notes-draft','notes-busy','notes-conflict','hsp','work-route'];
export const savedFixtures=()=>[
 {id:'school',itemType:'school',itemKey:'language-5',title:'Kyoto School',metadata:{city:'Kyoto',url:'https://school.example/',note:'Catalogue terms'},personalNote:'My school note',progressStatus:'contacted',noteVersion:2},
 {id:'guide',itemType:'study',itemKey:'guide:admission',title:'Admission',metadata:{}},
 {id:'video',itemType:'video',itemKey:'student-budget',title:'Video <script>not markup</script>',metadata:{city:'Tokyo'},personalNote:'Video note',progressStatus:'replied',noteVersion:1},
 {id:'place',itemType:'place',itemKey:'p',title:'Place',metadata:{city:'Osaka',url:'javascript:alert(1)',note:'<img src=x onerror=alert(1)>'}},
 {id:'service',itemType:'service',itemKey:'s',title:'Service',metadata:{url:'https://user:pass@example.test/'}},
 {id:'route',itemType:'route',itemKey:'personal:study',title:'My route',metadata:{goal:'study',planKey:'studyLanguage',answers:{goal:'study',studyPlan:{school:'language-5',city:'Kyoto',start:'2027-04',months:12}}}}
];
export async function configureSaved(ctx,kind,language){
 const{w,document:d,data}=ctx,s=w.testAccount.state;
 if(kind==='empty')s.savedItems=[];
 if(kind==='hsp')s.savedItems=[{id:'hsp',itemType:'study',itemKey:'tool:hsp',title:'HSP',metadata:{savedAt:'2026-11-04T05:00:00Z'}}];
 if(kind==='work-route')s.savedItems=[{id:'work',itemType:'route',itemKey:'personal:work',title:'Legacy title',metadata:{goal:'work',answers:{goal:'work',workTarget:'company',workPlan:{city:'Kyoto',start:'2027-04'}}}}];
 data.savedItems=structuredClone(s.savedItems);w.testAccount.changeLanguage(language);w.testAccount.setPlannerView('saved');w.testAccount.renderAccount();
 const filter=d.getElementById('savedFilter'),search=d.getElementById('savedSearch');
 if(['schools','guides','places','videos','services'].includes(kind)){filter.value=kind;filter.dispatchEvent(new w.Event('change'));}
 if(kind==='search-miss'){search.value='absent term';search.dispatchEvent(new w.Event('input'));}
 if(kind==='cards')d.querySelector('[data-saved-display="cards"]').click();
 if(kind.startsWith('notes-')){
   const panel=d.querySelector('[data-saved-note-id="school"]');panel.open=true;panel.dispatchEvent(new w.Event('toggle'));
   const field=panel.querySelector('textarea');field.value='Draft text';field.dispatchEvent(new w.Event('input'));
   if(kind==='notes-busy'){w.fetch=()=>new Promise(()=>{});panel.querySelector('form').dispatchEvent(new w.Event('submit',{cancelable:true}));}
   if(kind==='notes-conflict'){Object.assign(data.savedItems[0],{noteVersion:3,personalNote:'Other tab',progressStatus:'chosen'});panel.querySelector('form').dispatchEvent(new w.Event('submit',{cancelable:true}));await tick();}
 }
}
export function savedSemantic(node){
 if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;
 const attrs=Array.from(node.attributes).filter(a=>!['selected','checked','value','data-summary-root','data-account-saved-owned'].includes(a.name)&&!a.name.startsWith('data-i18n')).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en'));
 const field=['INPUT','TEXTAREA','SELECT'].includes(node.tagName)?[{value:node.value,disabled:node.disabled,required:node.required}]:[];
 return[node.localName,attrs,...field,...(node.tagName==='TEXTAREA'?[]:Array.from(node.childNodes,savedSemantic).filter(value=>value!==null))];
}
export const savedSnapshot=d=>['#view-saved > article','#overviewSaved','#overviewSavedEmpty'].map(selector=>savedSemantic(d.querySelector(selector)));
