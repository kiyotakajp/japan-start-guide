import {createContext,runInContext} from 'node:vm';
/** Dispatch-only oracle. Existing independent calculator tests remain the
 * authority for monetary maths; this captures the native bridge's live ports,
 * copy, key order/arities, argument identity and borrowed aliases. */
export function routeBudgetBridgeCases(source){
 const frames=[],calls=[],copyIds=new WeakMap();let sequence=0,global;
 const id=value=>value&&(typeof value==='object'||typeof value==='function')?(copyIds.has(value)?copyIds.get(value):(copyIds.set(value,++sequence),sequence)):null;
 const serialize=value=>JSON.parse(JSON.stringify(value,(_key,v)=>v===undefined?{kind:'undefined'}:typeof v==='symbol'?{kind:'symbol',value:String(v)}:typeof v==='function'?{kind:'function',arity:v.length}:v));
 function model(version){
  const current={routeBudgetSource:'source-'+version,routeBudgetLivingDefaults:{food:32000,transport:4000,version},studyNumeric:function(value){return{operation:'amount',version,value};},
   normalizeRouteBudget:function(value){calls.push({operation:'normalize',version,receiver:this===current,value});return{operation:'normalize',version,value};},
   calculateRouteBudget:function(state,school,now,root){calls.push({operation:'calculate',version,receiver:this===current,root:root===global,state,school,now});return{operation:'calculate',version,state,school,now};}};
  return current;
 }
 function view(version){return{renderBudgetReport:function(host,budget,language,copy,context){calls.push({operation:'render',version,host,budget,language,copy,context,copyIdentity:id(copy)});return{operation:'render',version,host,budget};},mountBudgetControls:function(form,state,copy,source){calls.push({operation:'controls',version,form,state,copy,source,copyIdentity:id(copy)});return{operation:'controls',version,form,state};}};}
 const first=model(1),ctx=createContext({JSGStudyBudgetModel:first,JSGRouteLanguages:view(1)});global=runInContext('globalThis',ctx);
 const install=()=>typeof source==='string'?runInContext(source,ctx):source(global);install();
 const packet=(label,value)=>frames.push(serialize({label,value,calls:calls.splice(0)}));
 function metadata(label,api){packet(label,{keys:Object.keys(api),frozen:Object.isFrozen(api),arity:Object.fromEntries(Object.entries(api).filter(([,v])=>typeof v==='function').map(([k,v])=>[k,v.length])),descriptors:Object.fromEntries(Object.keys(api).map(k=>{const d=Object.getOwnPropertyDescriptor(api,k);return[k,{enumerable:d.enumerable,configurable:d.configurable,writable:d.writable}];})),defaultsBorrowed:api.defaults===ctx.JSGStudyBudgetModel.routeBudgetLivingDefaults,amountBorrowed:api.amount===ctx.JSGStudyBudgetModel.studyNumeric});}
 const api=ctx.JSGRouteBudget,host={id:'host'},form={id:'form'},state={id:'state',budgetOptions:{extras:null,startupMonths:3}},school={id:'school'};metadata('installed',api);
 for(const value of [undefined,null,0,'0',-1,NaN,Infinity,{},state])packet('normalize-'+frames.length,{result:api.normalize(value),inputIdentity:api.normalize(value).value===value});
 packet('calculate',{result:api.calculate(state,school,'2026-11-07'),stateIdentity:api.calculate(state,school,undefined).state===state});
 for(const language of ['ru','en','jp','unsupported',undefined,null,0,'constructor','__proto__','toString',Symbol('probe')]){
  const render=api.render(host,state,language);packet('render-'+String(language),{result:render,budgetIdentity:render.budget===state});
  const controls=api.controls(form,state,language);packet('controls-'+String(language),{result:controls,stateIdentity:controls.state===state});
 }
 packet('context',{result:api.render(host,state,'en','context <script>literal</script>')});packet('amount',{result:api.amount('123')});
 ctx.JSGStudyBudgetModel=model(2);ctx.JSGRouteLanguages=view(2);
 packet('live-model-ports',{normalize:api.normalize(state),calculate:api.calculate(state,school,null),defaultsStillFirst:api.defaults===first.routeBudgetLivingDefaults,amountStillFirst:api.amount===first.studyNumeric});
 packet('live-view-ports',{render:api.render(host,state,'en'),controls:api.controls(form,state,'jp')});
 const former=ctx.JSGRouteBudget;install();metadata('reevaluated',ctx.JSGRouteBudget);packet('new-api',{different:ctx.JSGRouteBudget!==former,normalize:ctx.JSGRouteBudget.normalize(state)});
 return frames;
}
