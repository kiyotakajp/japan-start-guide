import type {Language} from './languages';
import type {ResultAnswers,ResultJourneyState} from './result-coordinator';
import type {StudyRuntimeController,StudyRuntimeState} from './study-runtime';
import type {StudyFieldSchool} from './study-fields-data';
import type {CollectedAnswers} from './answers';
import type {ResultCatalogueInput} from './result-catalogue';
import type {RouteAccount} from './route-account-save';
import type {QuizController} from './quiz-adapter';
import type {QuizGoalCopy} from './quiz-adapter';
import type {WorkPlanBinding,WorkPlanRuntimeModels} from '../work/plan-owner';
import type {TripPlanBinding} from '../travel/trip-plan-owner';
import type {WorkPlanAnswers} from '../work/plan-model';
import type {TripPlanAnswers,TripPlanState} from '../travel/trip-plan-model';
import type {WorkBudgetState} from './work-budget-model';
import type {workPlanCopy} from '../work/plan-copy';
import type {tripPlanCopy} from '../travel/trip-plan-copy';
import type {careerCopy} from './study-career-copy';
import type {CareerState} from './study-career-model';
import type {GuideExplorer} from '../work/guide-model';
import type {createWorkGuideModel,WorkGuideSettings,WorkGuideAnswers} from '../work/guide-model';
import type {WorkGuidePatch} from './work-guide';
import type {WorkPreferences} from '../work/regions';
import type {HousingDataApi} from '../housing/model';
import type {PlannerPlan} from './planner-copy';
import type {createSchoolComparisonController} from './school-comparison-controller';
export interface PlannerAnswers extends ResultAnswers {
 budget:number|null;city:string;age:string;companions:string;education:string;japanese:string;experience:string;
 targetDate:string;travelStyle:string;tripDays:number|null;tripDaysUnknown?:boolean;
 workTarget?:string;workSector?:string;studyTarget?:string;
 workPlan?:WorkBudgetState&{regions:WorkPreferences};tripPlan?:TripPlanState;
}
export interface PlannerFlow {go:(step:number)=>void;update:(answers?:PlannerAnswers)=>unknown;finalStage?:number;attachJourney?:(value:{update:()=>void}|null)=>void}
export interface PlannerImpact {current:()=>PlannerAnswers;isPending:()=>boolean;remember:()=>void;request:(next:ResultAnswers,apply:()=>void)=>boolean;destroy:()=>void}
type Matched=ResultCatalogueInput['selection']['items'][number];
export type PlannerSelection=Omit<ResultCatalogueInput['selection'],'items'>&{items:(Omit<Extract<Matched,{kind:'school'}>,'hasFees'|'media'>|Extract<Matched,{kind:'route'}>)[]};
export interface PlannerPathCopy {target:string;targets:string[];language:string;optional:string;skipped:string;college:string;university:string;work:string;move:string}
export interface PlannerRuntime extends Pick<Window,'document'|'localStorage'|'location'|'history'|'addEventListener'|'removeEventListener'> {
 Event:typeof Event;
 appI18n?:{getLanguage?:()=>string};
 JSGRouteLanguages:typeof import('./language-entry');
 JSGRouteQuiz:{copy:typeof import('./quiz-copy').quizCopy;mount:(form:HTMLFormElement,language:()=>Language,copy:()=>QuizGoalCopy,actions:{canEdit:()=>boolean;onNext:()=>void;onBack:()=>void;onError:(message:string)=>void})=>QuizController};
 JSGGuideCatalog:{cityLabel:(city:string,language:Language)=>string;schoolCities:(school:StudyFieldSchool|undefined)=>string[]};
 JSGRouteMatcher:{languagePath:(answers:ResultAnswers|CollectedAnswers)=>boolean;studyType:(answers:ResultAnswers)=>'language'|'college'|'university'|null;match:(answers:ResultAnswers,catalogue:unknown)=>PlannerSelection};
 JSGRoutePath:{copy:Record<Language,PlannerPathCopy>;panel:(host:HTMLElement|null,answers:CollectedAnswers,language:Language,notify:(value:'school'|'skip'|'english')=>void,settings:{questionnaire:true})=>unknown;adviceData:(answers:PlannerAnswers,language:Language)=>unknown};
 JSGStudyPlan:{schools:(catalogue:unknown)=>StudyFieldSchool[];normalize:(value:unknown,answers:CollectedAnswers,catalogue:unknown)=>StudyRuntimeState;mount:(host:HTMLElement,answers:PlannerAnswers,language:Language,notify:(state:StudyRuntimeState,saved:string,storage:string)=>void)=>StudyRuntimeController|null};
 JSGWorkGuide:ReturnType<typeof createWorkGuideModel>&{mount:(host:HTMLElement,answers:WorkGuideAnswers,language:Language,notify:(patch:WorkGuidePatch)=>void,busy:()=>boolean,settings?:WorkGuideSettings)=>unknown};
 JSGWorkExplorer:GuideExplorer;
 JSGStudyCareer:{copy:typeof careerCopy;normalize:(value:unknown)=>CareerState;mount:(host:HTMLElement,study:StudyRuntimeController|null,answers:()=>PlannerAnswers,language:Language,notify:(state:CareerState)=>void,busy:()=>boolean)=>{update:()=>void}|null};
 JSGRouteFlow:{reset:()=>void;mount:(host:HTMLElement,study:StudyRuntimeController|null,language:Language,busy:()=>boolean,answers:PlannerAnswers,alternative?:(state:StudyRuntimeState,message:string)=>void)=>PlannerFlow};
 JSGTripPlan:{copy:typeof tripPlanCopy;mount:(host:HTMLElement,answers:TripPlanAnswers,language:Language,notify:(state:TripPlanState,saved:string,storage:string)=>void,busy:()=>boolean,step?:number)=>TripPlanBinding|null};
 JSGWorkPlan:{copy:typeof workPlanCopy;mount:(host:HTMLElement,answers:WorkPlanAnswers,language:Language,notify:(state:WorkBudgetState,saved:string,storage:string)=>void,busy:()=>boolean,step?:number|null)=>WorkPlanBinding|null};
 JSGWorkBudget:WorkPlanRuntimeModels['JSGWorkBudget'];JSGHousingData:HousingDataApi;
 JSGSchoolCompare:ReturnType<typeof createSchoolComparisonController>;
 JSGJourneyPlan:{copy:Record<Language,{overlap:string}>;calculate:(answers:PlannerAnswers)=>{overlap?:boolean;path?:{status?:string}}|null;mount:(host:HTMLElement,study:StudyRuntimeController,answers:()=>PlannerAnswers,language:Language,notify:(state:ResultJourneyState,saved:string)=>void,busy:()=>boolean)=>{update:()=>void}|null};
 JSGRouteImpact:{mount:(result:HTMLElement,answers:()=>PlannerAnswers,language:Language,onCancel:(answers:PlannerAnswers,stage?:string,trigger?:{id:string;name:string|null;school?:string}|null)=>void,busy:()=>boolean)=>PlannerImpact};
 JSGEnglishPrograms:{programmes:unknown};
 JSGSchoolFees?:{list:(name:string,city?:string)=>unknown[]};JSGSchoolMedia?:{get:(name:string,city:string)=>unknown};
 JSGTuitionEstimate?:{readRequest:(search:string)=>{school:string;city?:string;months:number}|null};
 JapanStartAccount?:RouteAccount&{loadPersonalRoute?:(goal:string)=>Promise<unknown>};
}
export type PlannerRecommendation={planKey:string;title:string;summary:string;baseReasons:PlannerPlan[2];reasons:string[];actions:[string,string][];context:string};
