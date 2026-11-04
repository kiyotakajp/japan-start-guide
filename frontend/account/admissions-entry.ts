import {createAccountAdmissions} from './admissions-controller';
import type {AccountReactRuntime} from './runtime';
import type {AccountAdmissions,AdmissionsPorts,AdmissionCatalogue} from './admissions-contract';
import type {AdmissionsModel} from './admissions-model';
import type {NeighborhoodSchool} from './neighborhood-model';
import type {Language} from '../lib/preferences';

declare const accountState:ReturnType<AdmissionsPorts['state']>;
declare const currentLanguage:unknown;
declare const plannerUi:{view:unknown};
declare const translations:Record<Language,Record<string,string>>;
declare const accountApi:AdmissionsPorts['api'];
type AdmissionsWindow=Window & typeof globalThis & {JSGAccountReact?:AccountReactRuntime;JSGAdmissions:AdmissionsModel;JSGAccountAdmissions?:AccountAdmissions;JSGGuideCatalog?:AdmissionCatalogue;JSGStudyPlan?:{schools:(catalogue:AdmissionCatalogue|null)=>readonly NeighborhoodSchool[]}};
const host=window as AdmissionsWindow,runtime=host.JSGAccountReact;
if(host.JSGAccountAdmissions)throw Error('An admissions controller is already installed');
if(!runtime?.react||!runtime.jsx||!runtime.client||!runtime.dom)throw Error('Load the shared account React runtime before the admissions entry');
host.JSGAccountAdmissions=createAccountAdmissions(document,host,{
  state:()=>accountState,view:()=>plannerUi.view,language:()=>currentLanguage,model:host.JSGAdmissions,
  catalogue:()=>host.JSGGuideCatalog??null,schools:catalogue=>host.JSGStudyPlan?.schools(catalogue)??[],
  api:(path,options)=>accountApi(path,options),uuid:()=>host.crypto.randomUUID(),now:()=>new host.Date(),
  readText:runtime.readText,plainText:runtime.plainText
});
for(const lang of ['ru','en','jp'] as const){const c=host.JSGAdmissions.copy(lang);Object.assign(translations[lang],{viewAdmissions:c.title,admissionsDescription:c.description});}
