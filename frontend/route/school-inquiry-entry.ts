import {buildSchoolInquiry} from './school-inquiry-model';
import type {SchoolInquiryModels} from './school-inquiry-model';
import type {Language} from './languages';
interface Models extends SchoolInquiryModels {
 document:Document;navigator:Navigator;
 JSGRouteLanguages?:Pick<typeof import('./language-entry'),'studyPlanShellFor'>;
 JSGSchoolInquiry?:{build:typeof build;mount:typeof mount};
}
const root=globalThis as unknown as Models;
function build(state:unknown,answers:unknown,language:unknown='en'){return buildSchoolInquiry(state,answers,language,root);}
function mount(section:HTMLElement,read:()=>unknown,answers:unknown,language:Language) {
 if(!section||section.ownerDocument!==root.document||!section.isConnected)return null;
 const form=section.querySelector<HTMLFormElement>('.study-config'),shell=form&&root.JSGRouteLanguages?.studyPlanShellFor(form);
 if(!shell||shell.section!==section)return null;
 const record=answers&&typeof answers==='object'?answers as Record<string,unknown>:{};
 return shell.inquiry({language:language==='en'||language==='jp'?language:'ru',japanese:typeof record.japanese==='string'?record.japanese:null,read,build,
  write:async value=>{if(!root.navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await root.navigator.clipboard.writeText(value);},
 });
}
root.JSGSchoolInquiry=Object.freeze({build,mount});
