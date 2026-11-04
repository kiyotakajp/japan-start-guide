export const salaryKinds=['signed-out','empty','valid','zero','negative-remaining','forged-total','bad-version','bad-kind','bad-values','deductions-over-gross','valid-date','invalid-date'];
export const salaryOptions=kind=>({empty:true,signedIn:kind!=='signed-out',fixedNow:'2026-11-04T12:00:00Z',plainReadings:true});
// The shared fixture runs classic files together in one eval. This later file
// borrows those same state/language ports; the two formatters are copied from
// the original account source verbatim by the capture script, not reauthored.
export function installSalary(ctx,source,formatters){const w=ctx.w;w.accountState=w.testAccount.state;Object.defineProperty(w,'currentLanguage',{configurable:true,get:()=>w.appI18n.getLanguage()});w.eval(formatters+'\n'+source);}
export function configureSalary(ctx,kind,language){
 const values={gross:'300000',insurance:'45000',incomeTax:'6000',residentTax:'12000',other:'2000',expenses:'160000'};
 const metadata={version:1,kind:'guide-tool',values};
 if(kind==='zero')for(const key of Object.keys(values))values[key]='0';
 if(kind==='negative-remaining')values.expenses='300000';
 if(kind==='forged-total'){metadata.net=999999999;metadata.remaining=999999999;}
 if(kind==='bad-version')metadata.version=2;
 if(kind==='bad-kind')metadata.kind='other';
 if(kind==='bad-values')values.gross='Infinity';
 if(kind==='deductions-over-gross')values.insurance='400000';
 if(kind==='valid-date')metadata.savedAt='2026-11-04T12:00:00Z';
 if(kind==='invalid-date')metadata.savedAt='not-a-date';
 ctx.w.testAccount.state.savedItems=['empty','signed-out'].includes(kind)?[]:[{id:'salary-snapshot',itemType:'study',itemKey:'tool:salary',title:'Synthetic salary scenario',metadata}];
 ctx.w.testAccount.changeLanguage(language);ctx.w.JSGAccountGuideTools.render();
}
export function salarySemantic(node){
 if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;
 const attrs=Array.from(node.attributes).filter(a=>!['data-summary-root','data-account-guide-tools-owned'].includes(a.name)).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en'));
 return[node.localName,attrs,...Array.from(node.childNodes,salarySemantic).filter(value=>value!==null)];
}
