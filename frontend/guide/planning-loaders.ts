import type { ComponentType } from 'react';
import { planningChecked, type PlannerId } from './planning-documents';

export type PlanningTool = { Component: ComponentType; checked: string; HeadingArt?: ComponentType<{ caption: string }> };

// Keep imports literal so the production build can split each tool and its data.
// Merely opening/searching the catalogue does not start any of these requests.
const loaders: Record<PlannerId, () => Promise<PlanningTool>> = {
  'documents-helper': async () => ({ Component: (await import('./BasicPlanningTools')).DocumentsTool, checked: planningChecked }),
  'preparation-calendar': async () => ({ Component: (await import('./BasicPlanningTools')).CalendarTool, checked: planningChecked }),
  'urgent-help': async () => ({ Component: (await import('./BasicPlanningTools')).UrgentTool, checked: planningChecked }),
  'after-school': async () => ({ Component: (await import('./AfterSchool')).AfterSchool, checked: planningChecked }),
  'everyday-japanese': async () => ({ Component: (await import('./EverydayJapanese')).EverydayJapanese, checked: planningChecked }),
  'work-problems': async () => ({ Component: (await import('./WorkProblems')).WorkProblems, checked: planningChecked }),
  'hsp-calculator': async () => {
    const [view, data, art] = await Promise.all([import('./HspCalculator'), import('./hsp-model'), import('./HspVisuals')]);
    return { Component: view.HspCalculator, checked: data.hspChecked, HeadingArt: art.HspHeadingArt };
  },
  scholarships: async () => {
    const [view, data] = await Promise.all([import('./ScholarshipTool'), import('./scholarships')]);
    return { Component: view.ScholarshipTool, checked: data.scholarshipChecked };
  },
  'study-funding': async () => {
    const [view, data] = await Promise.all([import('./StudyFundingTool'), import('./study-funding')]);
    return { Component: view.StudyFundingTool, checked: data.fundingChecked };
  },
  'rental-help': async () => {
    const [view, data] = await Promise.all([import('./RentalHelp'), import('./rental-help')]);
    return { Component: view.RentalHelp, checked: data.rentalChecked };
  },
  'student-work': async () => {
    const [view, data] = await Promise.all([import('./StudentWork'), import('./student-work-model')]);
    return { Component: view.StudentWork, checked: data.studentWorkChecked };
  },
  'jlpt-calendar': async () => {
    const [view, data] = await Promise.all([import('./JlptCalendar'), import('./jlpt-calendar')]);
    return { Component: view.JlptCalendar, checked: data.jlptChecked };
  },
  'family-life': async () => {
    const [view, data] = await Promise.all([import('./FamilyLife'), import('./family-life')]);
    return { Component: view.FamilyLife, checked: data.familyChecked };
  },
  'arrival-apps': async () => {
    const [view, data] = await Promise.all([import('./ArrivalApps'), import('./arrival-apps')]);
    return { Component: view.ArrivalApps, checked: data.appsChecked };
  },
  'income-abroad': async () => {
    const [view, data] = await Promise.all([import('./IncomeAbroad'), import('./income-abroad')]);
    return { Component: view.IncomeAbroad, checked: data.incomeChecked };
  },
  'japanese-letters': async () => {
    const [view, data] = await Promise.all([import('./JapaneseLetters'), import('./japanese-letters')]);
    return { Component: view.JapaneseLetters, checked: data.lettersChecked };
  },
  'pension-help': async () => {
    const [view, data] = await Promise.all([import('./PensionHelp'), import('./pension-help')]);
    return { Component: view.PensionHelp, checked: data.pensionChecked };
  },
};

const pending = new Map<PlannerId, Promise<PlanningTool>>();
export function loadPlanningTool(id: PlannerId): Promise<PlanningTool> {
  let request = pending.get(id);
  if (!request) {
    request = loaders[id]().catch(error => { pending.delete(id); throw error; });
    pending.set(id, request);
  }
  return request;
}
