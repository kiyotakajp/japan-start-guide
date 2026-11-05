import {readinessCopy} from './readiness-copy';
import {createReadinessAssessment} from './readiness-model';
import type {ReadinessAnswers,ReadinessModels,ReadinessTarget} from './readiness-model';
import type {ReadinessContext,ReadinessViewData} from './readiness-owner';
import type {Language} from '../route/languages';

const root=globalThis as unknown as ReadinessModels&{
  JSGWorkReadiness?:unknown;
  JSGRouteLanguages?:{mountWorkReadiness:(host:HTMLElement,value:ReadinessViewData,onOpen:(target:ReadinessTarget)=>void,context:ReadinessContext)=>unknown};
};
const assess=createReadinessAssessment(root);
function mount(host:HTMLElement,answers:ReadinessAnswers,lang:Language,onOpen:(target:ReadinessTarget)=>void,context:ReadinessContext={}){
  const data=assess(answers,lang),copy=readinessCopy[lang]||readinessCopy.ru;
  if(!root.JSGRouteLanguages?.mountWorkReadiness)throw Error('React work readiness is not ready');
  root.JSGRouteLanguages.mountWorkReadiness(host,{language:lang,copy,items:data.items},onOpen,context);
  return data;
}
root.JSGWorkReadiness=Object.freeze({copy:readinessCopy,assess,mount});
