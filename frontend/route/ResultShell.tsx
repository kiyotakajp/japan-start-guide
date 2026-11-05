import { createPortal } from 'react-dom';
import {FlowLayout} from './FlowLayout';
import {StudyCareer} from './StudyCareer';
import {JourneyHousingShell} from './JourneyHousingShell';
import {JourneyIntegration} from './JourneyIntegration';
import {RouteOverview} from './RouteOverview';
import {SchoolComparisonHost} from './SchoolComparisonHost';
import type {ComparisonOwnerFrame} from './school-comparison-owner';
import {WorkReadiness} from '../work/WorkReadiness';
import type {ReadinessFrame} from '../work/readiness-owner';
import {WorkPlan} from '../work/WorkPlan';
import type {WorkPlanFrame} from '../work/plan-owner';
import {TripPlan} from '../travel/TripPlan';
import type {TripPlanFrame} from '../travel/trip-plan-owner';
import type {OverviewFrame} from './overview-controller';
import type {JourneyIntegrationFrame} from './journey-integration-controller';
import type {HousingOwnerFrame} from './journey-housing-owner';
import type {StudyCareerFrame} from './study-career-controller';
import type {FlowLayoutSnapshot} from './flow-layout';
import { z } from 'zod';
import { ResultHeading, ResultFacts, ResultReasons, ResultSource, resultIntroductionSchema } from './ResultIntroduction';
import type { ResultIntroductionData } from './ResultIntroduction';
import { SaveControls, saveControlsSchema } from './SaveControls';
import type { SaveControlsData } from './SaveControls';
import type { SaveFeedbackState } from './save-feedback';
import { ResultStudyOptions } from './ResultStudyOptions';
import type { ResultStudyOptionsActions } from './ResultStudyOptions';
import type { ResultStudyOptionsData } from './result-study-options';
import { LanguageAdvice } from './LanguageAdvice';
import type { PreparationAction } from './LanguageAdvice';
import { WorkRegionPicker } from '../work/WorkRegionPicker';
import type { WorkPreferences, WorkRegion } from '../work/regions';
import { workPreparationTitle } from './result-preparation';
import type { ResultAdviceData, ResultWorkPreparationData } from './result-preparation';
import { ResultCatalogue } from './ResultCatalogue';
import type { ResultCatalogueProps } from './ResultCatalogue';
import { JourneyNavigation } from './JourneyNavigation';
import type { JourneyNavigationProps } from './JourneyNavigation';
import { WorkGuidePortals } from './WorkGuide';
import type { WorkGuideView } from './work-guide';

export const resultShellSchema = z.object({ introduction: resultIntroductionSchema, save: saveControlsSchema })
  .refine(data => data.introduction.language === data.save.language, 'Result and save controls must use one language');
export interface ResultIntroductionSlots { heading: HTMLElement; facts: HTMLElement; reasons: HTMLElement; source: HTMLElement }
export interface ResultSaveView { host: HTMLElement; data: SaveControlsData; state: SaveFeedbackState; onSave: () => void; onRestart: () => void }
export interface ResultStudyOptionsView extends ResultStudyOptionsActions { host: HTMLElement; data: ResultStudyOptionsData; disabled: boolean }
export interface ResultAdviceView { host: HTMLElement; data: ResultAdviceData; disabled: boolean; onChoose: (value: PreparationAction) => void }
export interface ResultWorkPreparationView { host: HTMLElement; data: ResultWorkPreparationData; disabled: boolean; onChange: (value: WorkPreferences) => void; onPick: (region: WorkRegion, preferences: WorkPreferences) => void }

/** One render tree; native layout/print code may move whole portal targets only. */
export function ResultShell({ introduction, slots, save, options = null, advice = null, work = null, catalogue = null, journey = null, guides = [], flow = null,career=null,housing=null,integration=null,overview=null,comparison=null,readiness=[],workPlan=null,tripPlan=null }: { introduction: ResultIntroductionData | null; slots: ResultIntroductionSlots | null; save: ResultSaveView | null; options?: ResultStudyOptionsView | null; advice?: ResultAdviceView | null; work?: ResultWorkPreparationView | null; catalogue?: { host: HTMLElement; props: ResultCatalogueProps } | null; journey?: JourneyNavigationProps | null; guides?: readonly WorkGuideView[];flow?:FlowLayoutSnapshot|null;career?:StudyCareerFrame|null;housing?:HousingOwnerFrame|null;integration?:JourneyIntegrationFrame|null;overview?:OverviewFrame|null;comparison?:ComparisonOwnerFrame|null;readiness?:readonly ReadinessFrame[];workPlan?:WorkPlanFrame|null;tripPlan?:TripPlanFrame|null }) {
  return <>
    {flow&&<FlowLayout view={flow}/>}
    {career&&<StudyCareer frame={career}/>}
    {housing&&<JourneyHousingShell frame={housing}/>}
    {integration&&<JourneyIntegration frame={integration}/>}
    {overview&&<RouteOverview frame={overview}/>}
    {comparison&&<SchoolComparisonHost frame={comparison}/>}
    {readiness.map(frame=>createPortal(<WorkReadiness host={frame.host} data={frame.data} disabled={frame.disabled} onOpen={frame.onOpen}/>,frame.host,frame.key))}
    {workPlan&&<WorkPlan frame={workPlan}/>}
    {tripPlan&&<TripPlan frame={tripPlan}/>}
    {introduction && slots && <>
      {createPortal(<ResultHeading data={introduction} />, slots.heading, 'heading')}
      {createPortal(<ResultFacts facts={introduction.facts} language={introduction.language} />, slots.facts, 'facts')}
      {createPortal(<ResultReasons data={introduction} />, slots.reasons, 'reasons')}
      {createPortal(<ResultSource data={introduction} />, slots.source, 'source')}
    </>}
    {save && createPortal(<SaveControls state={save.state} data={save.data} onSave={save.onSave} onRestart={save.onRestart} />, save.host, 'save')}
    {options && createPortal(<ResultStudyOptions data={options.data} disabled={options.disabled} onChoose={options.onChoose} onJapanese={options.onJapanese} />, options.host, 'study-options')}
    {catalogue && createPortal(<ResultCatalogue {...catalogue.props} />, catalogue.host, 'catalogue')}
    {journey && <JourneyNavigation {...journey}/>}
    {guides.map(guide => <WorkGuidePortals {...guide} key={guide.key}/>)}
    {advice && createPortal(<LanguageAdvice data={{ ...advice.data.advice, disabled: advice.disabled }} onChoose={advice.onChoose} />, advice.host, 'preparation-advice')}
    {work && createPortal(<><summary>{workPreparationTitle[work.data.language]}</summary><div>
      <WorkRegionPicker language={work.data.language} value={work.data.value} city={work.data.city} profile={work.data.profile} rents={work.data.rents} study disabled={work.disabled} onChange={work.onChange} onPick={work.onPick} />
    </div></>, work.host, 'work-preparation')}
  </>;
}
