import type {StudyFieldSchool} from './study-fields-data';
type DateViews=Pick<typeof import('./language-entry'),'studyPlanShellFor'|'flowNavigationFor'|'tuitionReceiptFor'>;
interface DatesModels {
 document:Document;JSGJourneyNext?:unknown;JSGJourneyDates?:{update:typeof update};JSGRouteLanguages:DateViews;
 JSGStudyPlan:{schools:(catalogue:unknown)=>readonly StudyFieldSchool[]};
 JSGGuideCatalog:{campusUrl:(school:StudyFieldSchool|undefined,city:string)=>string};
 JSGSchoolMedia?:{get:(name:string|undefined,city:string)=>{programs?:string}|null};
}
const root=globalThis as unknown as DatesModels;
const copy={
 ru:{title:"Ориентировочная стоимость",photo:"Фото школы · источник ↗",programs:"Программы и условия на сайте школы ↗",hint:"Укажи срок и начало обучения. Без дат общий календарь останется предварительным."},
 en:{title:"Estimated tuition",photo:"School photo · source ↗",programs:"Programmes and conditions on the school website ↗",hint:"Choose the duration and start of study. Without dates, the overall calendar remains preliminary."},
 jp:{title:"学費の目安",photo:"学校の写真・出典 ↗",programs:"学校公式サイトでコース・条件を確認 ↗",hint:"学習期間と開始月を選択してください。日程未定の場合、全体のカレンダーは仮のものです。"}
} as const;
/** Pure projection into existing React bindings: no renderer, DOM builders,
 * new answers, fee/date calculations, listeners or persistence. */
function update(result:HTMLElement,controller:{state:()=>{city:string;school:string}},language:unknown) {
 if(!result||result.ownerDocument!==root.document||!result.isConnected||!root.JSGJourneyNext||!result.classList.contains('route-journey'))return;
 const receipt=result.querySelector<HTMLElement>('.study-quick-receipt'),form=result.querySelector<HTMLFormElement>('.study-config');if(!receipt||!form)return;
 const shell=root.JSGRouteLanguages.studyPlanShellFor(form);if(!shell)return;
 const c=copy[language==='en'||language==='jp'?language:'ru'];
 shell.dates({title:c.title,off:result.dataset.flowPage!=='dates',hidden:receipt.hidden});
 if(result.dataset.flowPage==='dates')root.JSGRouteLanguages.flowNavigationFor(result)?.hint(c.hint);
 const state=controller.state(),city=state.city,school=root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(item=>item.id===state.school),media=root.JSGSchoolMedia?.get(school?.name,city);
 root.JSGRouteLanguages.tuitionReceiptFor(receipt)?.dates({school:school?.name||'',city,label:c.photo,media:media||null});
 shell.schoolLink({label:c.programs,href:media?.programs||root.JSGGuideCatalog.campusUrl(school,city)||'',visible:Boolean(school)});
}
root.JSGJourneyDates=Object.freeze({update});
