import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { AfterSchool } from './AfterSchool';
import { ScholarshipTool } from './ScholarshipTool';
import { scholarshipChecked } from './scholarships';
import { StudyFundingTool } from './StudyFundingTool';
import { fundingChecked } from './study-funding';
import { RentalHelp } from './RentalHelp';
import { StudentWork } from './StudentWork';
import { JlptCalendar } from './JlptCalendar';
import { jlptChecked } from './jlpt-calendar';
import { FamilyLife } from './FamilyLife';
import { familyChecked } from './family-life';
import { ArrivalApps } from './ArrivalApps';
import { appsChecked } from './arrival-apps';
import { IncomeAbroad } from './IncomeAbroad';
import { JapaneseLetters } from './JapaneseLetters';
import { lettersChecked } from './japanese-letters';
import { PensionHelp } from './PensionHelp';
import { pensionChecked } from './pension-help';
import { incomeChecked } from './income-abroad';
import { studentWorkChecked } from './student-work-model';
import { rentalChecked } from './rental-help';
import { EverydayJapanese } from './EverydayJapanese';
import { WorkProblems } from './WorkProblems';
import { HspCalculator } from './HspCalculator';
import { HspHeadingArt } from './HspVisuals';
import { hspChecked } from './hsp-model';
import { planningChecked, type PlannerId } from './planning-documents';

import { PlanningLayout } from './PlanningLayout';
import { DocumentsTool, CalendarTool, UrgentTool } from './BasicPlanningTools';

export function PlanningPage({ id }: { id: PlannerId }) {
  const { language } = usePreferences();
  const checked = id === 'pension-help' ? pensionChecked : id === 'japanese-letters' ? lettersChecked : id === 'income-abroad' ? incomeChecked : id === 'arrival-apps' ? appsChecked : id === 'family-life' ? familyChecked : id === 'jlpt-calendar' ? jlptChecked : id === 'student-work' ? studentWorkChecked : id === 'hsp-calculator' ? hspChecked : id === 'scholarships' ? scholarshipChecked : id === 'study-funding' ? fundingChecked : id === 'rental-help' ? rentalChecked : planningChecked;
  return <PlanningLayout id={id} checked={checked} artwork={id === 'hsp-calculator' ? <HspHeadingArt caption={l('Больше возможностей в Японии', 'More possibilities in Japan', '日本で広がる可能性')[language]}/> : undefined}>
    {id === 'pension-help' ? <PensionHelp/> : id === 'japanese-letters' ? <JapaneseLetters/> : id === 'income-abroad' ? <IncomeAbroad/> : id === 'arrival-apps' ? <ArrivalApps/> : id === 'documents-helper' ? <DocumentsTool/> : id === 'preparation-calendar' ? <CalendarTool/> : id === 'urgent-help' ? <UrgentTool/> : id === 'after-school' ? <AfterSchool/> : id === 'everyday-japanese' ? <EverydayJapanese/> : id === 'hsp-calculator' ? <HspCalculator/> : id === 'scholarships' ? <ScholarshipTool/> : id === 'study-funding' ? <StudyFundingTool/> : id === 'rental-help' ? <RentalHelp/> : id === 'student-work' ? <StudentWork/> : id === 'jlpt-calendar' ? <JlptCalendar/> : id === 'family-life' ? <FamilyLife/> : <WorkProblems/>}

  </PlanningLayout>;
}
