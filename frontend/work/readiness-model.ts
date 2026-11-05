import {readinessCopy} from './readiness-copy';

export interface ReadinessAnswers {
  workTarget?:string;workSector?:string;japanese?:string;education?:string;experience?:string;
  [key:string]:unknown;
}
export type ReadinessTarget='language'|'requirements'|'field'|'documents'|'search';
export interface ReadinessItem {id:'language'|'qualifications'|'employer';label:string;title:string;body:string;target:ReadinessTarget}
export interface ReadinessAssessment {items:ReadinessItem[];first:ReadinessItem}
export interface ReadinessModels {
  JSGWorkGuide:{normalize:(answers:ReadinessAnswers)=>{workTarget:string;workSector:string}};
  JSGWorkExplorer:{sectors:readonly {id:string;pending?:boolean}[]};
}
type Content=readonly [string,string];
const pendingCopy={
  ru:['Уточнить образование и опыт','Ты пока не сопоставил(а) образование со списком. Это не означает отсутствие диплома: уточни свой документ и требования выбранной работы.','Стаж не указан — это не значит, что опыта нет. Уточни длительность, обязанности и документы, которыми сможешь его подтвердить.'],
  en:['Clarify qualifications and experience','Your education has not been matched to the list. This does not mean you have no qualification: identify your document and the job requirements.','Experience is unspecified, not necessarily absent. Clarify the duration, duties and available evidence.'],
  jp:['学歴と経験を確認','学歴が一覧と照合されていません。資格がないという意味ではなく、持っている書類と仕事の条件を確認してください。','職歴は未回答であり、未経験とは限りません。期間・業務・証明書類を確認しましょう。'],
} as const;

/** Same priorities and editorial caveats as the original, borrowing the live
 * canonical normalizer and sector catalogue. Not a work-eligibility decision. */
export function createReadinessAssessment(models:ReadinessModels){
  return function assess(answers:ReadinessAnswers={},lang='ru'):ReadinessAssessment{
    const c=readinessCopy[lang as keyof typeof readinessCopy]||readinessCopy.ru;
    const {workTarget,workSector}=models.JSGWorkGuide.normalize(answers);
    const field=models.JSGWorkExplorer.sectors.find(item=>item.id===workSector);
    const beginner=answers.japanese!=='n2';
    let language:Content=answers.japanese==='n2'?c.higherLanguage:answers.japanese==='unknown'||!answers.japanese?c.unknownLanguage:c.basicLanguage;
    if(workTarget==='ssw')language=answers.japanese==='n5'?c.sswBasic:answers.japanese==='unknown'||!answers.japanese?c.unknownLanguage:c.sswLanguage;
    let qualification:Content=['bachelor','master'].includes(answers.education??'')?c.degree:c.noDegree;
    const pending=pendingCopy[lang as keyof typeof pendingCopy]||['Clarify qualifications','Check your qualification.','Check your experience.'];
    if(['unknown','other','studying'].includes(answers.education??''))qualification=[pending[0]!,pending[1]!];
    if(answers.experience==='unknown')qualification=[qualification[0],`${qualification[1]} ${pending[2]}`];
    if(workTarget==='company'&&!['bachelor','master'].includes(answers.education??''))qualification=[qualification[0],`${qualification[1]} ${answers.experience==='3plus'?c.experience:answers.experience==='none'?c.noExperience:''}`.trim()];
    let target:ReadinessTarget='requirements';
    if(workTarget==='ssw'){
      qualification=!field?c.chooseField:field.pending||workSector==='food'?c.fieldCheck:c.sswSkills;target='field';
    }else if(workTarget==='transfer')qualification=c.hr;
    else if(workTarget==='hsp')qualification=c.points;
    else if(workTarget==='baito')qualification=c.student;
    else if(workTarget==='undecided')qualification=c.choosePath;
    const row=(id:ReadinessItem['id'],label:string,content:Content,action:ReadinessTarget):ReadinessItem=>({id,label,title:content[0],body:content[1],target:action});
    const items:[ReadinessItem,ReadinessItem,ReadinessItem]=[
      row('language',c.language,language,'language'),row('qualifications',c.qualifications,qualification,target),
      row('employer',c.employer,workTarget==='transfer'?c.hrEmployer:c.employerCheck,workTarget==='transfer'?'documents':'search'),
    ];
    const chooseFirst=['undecided','transfer','hsp','baito'].includes(workTarget)||workTarget==='ssw'&&(!field||field.pending||workSector==='food');
    return {items,first:chooseFirst?items[1]:beginner?items[0]:items[1]};
  };
}
