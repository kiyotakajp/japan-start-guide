import {createWorkGuideModel,guideTarget,guideText} from './guide-model';
import type {GuideExplorer,WorkGuideAnswers,WorkGuideSettings} from './guide-model';
import type {Language} from '../route/languages';
import type {WorkGuidePatch} from '../route/work-guide';
import {createGuideEntryBinding} from './guide-entry-binding';
import type {WorkGuideEntryWindow} from './guide-entry-binding';
const root=globalThis as unknown as Omit<WorkGuideEntryWindow,'JSGRouteLanguages'>&{JSGWorkExplorer:GuideExplorer;JSGRouteLanguages:Pick<typeof import('../route/language-entry'),'mountWorkGuide'|'mountWorkGuideEntry'>;JSGWorkGuide?:unknown};
const model=createWorkGuideModel(root.JSGWorkExplorer);let entries:ReturnType<typeof createGuideEntryBinding>|undefined;
function mount(result:HTMLElement,answers:WorkGuideAnswers,language:Language,onChange:(patch:WorkGuidePatch)=>void,busy:()=>boolean=()=>false,settings:WorkGuideSettings={}){
 if(answers.goal!=='work')return null;
 return root.JSGRouteLanguages.mountWorkGuide(result,model.viewData(answers,language,settings),onChange,busy,settings.container);
}
function entry(host:HTMLElement|null,target:unknown,language:Language){
 if(!host)return;
 const copy=guideText(language);entries??=createGuideEntryBinding(root);
 entries.entry(host,{target:guideTarget(target),heading:copy.heading,note:copy.note,choose:copy.choose,sswLanguage:copy.sswLanguage,foodWarning:copy.foodWarning,source:model.sources.food});
}
root.JSGWorkGuide=Object.freeze({...model,mount,entry});
